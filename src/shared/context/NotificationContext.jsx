import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { siApi } from "../../modules/si-auto-debit/api/si.api";
import { managerSiApi } from "../../modules/si-auto-debit/api/managerSi.api";
import { approvalApi } from "../../modules/manager-approval/api/approval.api";
import { useAuth } from "../../modules/auth/hooks/useAuth";
import { useMasterData } from "./MasterDataContext";
import {
  SOUND_OPTIONS,
  getSelectedSoundId,
  setSelectedSoundId,
  playSoundById,
  playCurrentNotificationSound,
  unlockAudio,
} from "../utils/sound";
import {
  announceSiNotifications,
  testVoiceAnnouncement,
  isVoiceAnnouncementEnabled,
  setVoiceAnnouncementEnabled,
} from "../utils/voiceAnnouncement";

const NotificationContext = createContext(null);

/**
 * Calculates EMI status from emiDate (e.g. "10", 10, "10th")
 * Returns:
 * - isDueToday: boolean
 * - isDueSoon: boolean (within 1 to 5 days)
 * - daysPending: number (0 = today, 1..5 = upcoming, >5 = future)
 */
export function getEmiDueInfo(emiDateVal) {
  if (emiDateVal == null || emiDateVal === "") {
    return { isDueToday: false, isDueSoon: false, daysPending: null };
  }
  const day = parseInt(String(emiDateVal).replace(/\D/g, ""), 10);
  if (isNaN(day) || day < 1 || day > 31) {
    return { isDueToday: false, isDueSoon: false, daysPending: null };
  }

  const today = new Date();
  const currentDay = today.getDate();
  const daysInCurrentMonth = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0,
  ).getDate();

  let diff = day - currentDay;
  if (diff < 0) {
    diff += daysInCurrentMonth;
  }

  return {
    isDueToday: diff === 0,
    isDueSoon: diff > 0 && diff <= 5,
    daysPending: diff,
    day,
  };
}

/**
 * Calculates Maturity date status from loanEndDate (e.g. "2026-11-27T00:00:00" or "2026-11-30")
 * Returns:
 * - isMaturedToday: boolean (only true on the exact maturing day, diffDays === 0)
 * - isPastMaturity: boolean (diffDays < 0)
 * - isMaturityDueSoon: boolean (diffDays > 0 && diffDays <= 7)
 * - daysToMaturity: number
 */
export function getMaturityInfo(loanEndDateStr) {
  if (!loanEndDateStr) {
    return {
      isMaturedToday: false,
      isPastMaturity: false,
      isMaturityDueSoon: false,
      daysToMaturity: null,
    };
  }
  const end = new Date(loanEndDateStr);
  if (isNaN(end.getTime())) {
    return {
      isMaturedToday: false,
      isPastMaturity: false,
      isMaturityDueSoon: false,
      daysToMaturity: null,
    };
  }

  const today = new Date();
  // Strip time for exact date comparison
  const todayZero = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const endZero = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  const diffMs = endZero.getTime() - todayZero.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  return {
    isMaturedToday: diffDays === 0,
    isPastMaturity: diffDays < 0,
    isMaturityDueSoon: diffDays > 0 && diffDays <= 7,
    daysToMaturity: diffDays,
  };
}

/**
 * Builds normalized SI loan notifications array from raw loan objects
 */
export function buildLoanNotifications(loansList = []) {
  if (!Array.isArray(loansList) || loansList.length === 0) return [];
  const list = [];

  loansList.forEach((loan) => {
    const emiInfo = getEmiDueInfo(loan.emiDate);
    const matInfo = getMaturityInfo(loan.loanEndDate);
    const loanName =
      loan.vehicleLoans ||
      loan.vehicleLoan ||
      loan.loanName ||
      `Loan #${loan.id}`;

    // 1. EMI Due Today
    if (emiInfo.isDueToday) {
      list.push({
        id: `emi-today-${loan.id}`,
        type: "emi_today",
        category: "si",
        priority: "high",
        title: `EMI Due Today (Day ${emiInfo.day})`,
        loanName,
        amount: loan.emiMonthlyAmount || loan.monthlyInstallment || 0,
        bank: loan.emiFromBank || loan.bankName || "Bank",
        daysPending: 0,
        loanId: loan.id,
        link: "/si-auto-debit",
      });
    }
    // 2. EMI Due Within 5 Days
    else if (emiInfo.isDueSoon) {
      list.push({
        id: `emi-soon-${loan.id}`,
        type: "emi_soon",
        category: "si",
        priority: "medium",
        title: `EMI Due in ${emiInfo.daysPending} day${emiInfo.daysPending === 1 ? "" : "s"} (${emiInfo.day}th)`,
        loanName,
        amount: loan.emiMonthlyAmount || loan.monthlyInstallment || 0,
        bank: loan.emiFromBank || loan.bankName || "Bank",
        daysPending: emiInfo.daysPending,
        loanId: loan.id,
        link: "/si-auto-debit",
      });
    }

    // 3. Maturity Date Due: ONLY show on exact day
    if (matInfo.isMaturedToday) {
      list.push({
        id: `mat-today-${loan.id}`,
        type: "maturity_today",
        category: "si",
        priority: "high",
        title: "Loan Matures TODAY",
        loanName,
        amount: loan.amount || loan.principleLoanAmount || 0,
        bank: loan.emiFromBank || loan.bankName || "Bank",
        daysPending: 0,
        loanId: loan.id,
        link: "/si-auto-debit",
      });
    }
  });

  return list;
}

function extractLoans(data) {
  if (!data) return [];
  if (Array.isArray(data)) {
    if (data.length > 0 && Array.isArray(data[0].loans)) {
      return data.flatMap((group) =>
        (group.loans || []).map((loan) => ({
          ...loan,
          companyNameId: loan.companyNameId || group.companyNameId,
        })),
      );
    }
    if (data.length > 0 && Array.isArray(data[0].records)) {
      return data.flatMap((group) =>
        (group.records || []).map((loan) => ({
          ...loan,
          companyNameId: loan.companyNameId || group.companyNameId,
        })),
      );
    }
    return data;
  }
  if (data.companies && Array.isArray(data.companies)) {
    return data.companies.flatMap((group) =>
      (group.records || group.loans || []).map((loan) => ({
        ...loan,
        companyNameId: loan.companyNameId || group.companyNameId,
      })),
    );
  }
  if (data.records && Array.isArray(data.records)) return data.records;
  if (data.loans && Array.isArray(data.loans)) return data.loans;
  if (data.content && Array.isArray(data.content))
    return extractLoans(data.content);
  if (data.id) return [data];
  return [];
}

export function NotificationProvider({ children }) {
  const { isManager, role, user, isAuthenticated } = useAuth();
  const userIsManager =
    isManager || String(role || user?.role || "").toUpperCase() === "MANAGER";
  const { getCompanyName, getCompanyCode, getBankAccountName } =
    useMasterData();

  // SI Loans State
  const [loans, setLoans] = useState([]);
  const [loadingLoans, setLoadingLoans] = useState(false);

  // Approval Dashboard Changes State
  const [approvalItems, setApprovalItems] = useState([]);
  const [approvalSummary, setApprovalSummary] = useState(null);
  const [loadingApprovals, setLoadingApprovals] = useState(false);

  // Sound selection state
  const [selectedSoundId, setSelectedSound] = useState(getSelectedSoundId);
  const [voiceAnnouncementEnabled, setVoiceAnnouncementEnabledState] = useState(
    isVoiceAnnouncementEnabled
  );

  const toggleVoiceAnnouncement = useCallback(() => {
    setVoiceAnnouncementEnabledState((prev) => {
      const next = !prev;
      setVoiceAnnouncementEnabled(next);
      return next;
    });
  }, []);

  const changeSound = useCallback((soundId) => {
    setSelectedSoundId(soundId);
    setSelectedSound(soundId);
    playSoundById(soundId);
  }, []);

  // Sound & change tracking refs
  const prevApprovalMapRef = useRef(new Map());
  const prevLoanIdsRef = useRef(new Set());
  const isFirstApprovalCheckRef = useRef(true);
  const isFirstLoanCheckRef = useRef(true);

  // Initial login alert coordination refs
  const loansReadyRef = useRef(false);
  const approvalsReadyRef = useRef(!userIsManager);
  const pendingSiNotifsRef = useRef([]);
  const pendingApprovalsCountRef = useRef(0);
  const initialAlertDoneRef = useRef(false);

  // Trigger login alert according to rules:
  // - If approval alert only: just the bell ring (no speech voice)
  // - If both alerts: first bell ring, then the SI announcement
  // - If only SI auto: announcement only (no bell ring)
  const triggerInitialLoginAlertIfReady = useCallback(() => {
    if (initialAlertDoneRef.current) return;
    if (!loansReadyRef.current || !approvalsReadyRef.current) return;
    initialAlertDoneRef.current = true;

    const hasApprovals = pendingApprovalsCountRef.current > 0;
    const hasSiAuto = pendingSiNotifsRef.current.length > 0;

    if (hasApprovals && hasSiAuto) {
      // Both alerts: first bell ring, then the SI announcement
      playCurrentNotificationSound();
      setTimeout(() => {
        announceSiNotifications(pendingSiNotifsRef.current);
      }, 750);
    } else if (hasApprovals) {
      // Approval alert only: just the bell ring
      playCurrentNotificationSound();
    } else if (hasSiAuto) {
      // Only SI auto: announcement only
      announceSiNotifications(pendingSiNotifsRef.current);
    }
  }, []);

  // Reset tracking state on logout so sound & voice re-trigger on next login
  useEffect(() => {
    if (!isAuthenticated) {
      isFirstApprovalCheckRef.current = true;
      isFirstLoanCheckRef.current = true;
      loansReadyRef.current = false;
      approvalsReadyRef.current = !userIsManager;
      pendingSiNotifsRef.current = [];
      pendingApprovalsCountRef.current = 0;
      initialAlertDoneRef.current = false;
      prevLoanIdsRef.current = new Set();
      prevApprovalMapRef.current = new Map();
      setApprovalItems([]);
      setLoans([]);
    } else {
      approvalsReadyRef.current = !userIsManager;
    }
  }, [isAuthenticated, userIsManager]);

  // 1. Refresh SI Loans
  const refreshLoans = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingLoans(true);
    try {
      let raw = [];
      try {
        if (userIsManager) {
          try {
            raw = await managerSiApi.getAll();
          } catch {
            raw = await siApi.getAll();
          }
        } else {
          try {
            raw = await siApi.getAll();
          } catch {
            raw = await managerSiApi.getAll();
          }
        }
      } catch (err) {
        console.warn("NotificationProvider: primary SI load failed, trying fallback:", err);
        try {
          raw = userIsManager ? await siApi.getAll() : await managerSiApi.getAll();
        } catch {}
      }

      let list = extractLoans(raw);
      if (list.length === 0) {
        try {
          const fallbackRaw = userIsManager ? await siApi.getAll() : await managerSiApi.getAll();
          const fallbackList = extractLoans(fallbackRaw);
          if (fallbackList.length > 0) list = fallbackList;
        } catch {}
      }

      setLoans(list);
      const loanNotifs = buildLoanNotifications(list);

      // On login / initial check:
      if (isFirstLoanCheckRef.current) {
        isFirstLoanCheckRef.current = false;
        prevLoanIdsRef.current = new Set(loanNotifs.map((n) => n.id));
        pendingSiNotifsRef.current = loanNotifs;
        loansReadyRef.current = true;
        triggerInitialLoginAlertIfReady();
      } else {
        // Subsequent periodic polling check: detect newly arrived loan notifications
        const prevSet = prevLoanIdsRef.current;
        const newLoanNotifs = loanNotifs.filter((n) => !prevSet.has(n.id));
        if (newLoanNotifs.length > 0) {
          // If manager also has approval alerts, ring bell then announce, else announcement only
          const hasApprovals = userIsManager && approvalItems.length > 0;
          if (hasApprovals) {
            playCurrentNotificationSound();
            setTimeout(() => {
              announceSiNotifications(newLoanNotifs);
            }, 750);
          } else {
            announceSiNotifications(newLoanNotifs);
          }
        }
        prevLoanIdsRef.current = new Set(loanNotifs.map((n) => n.id));
      }
    } catch (err) {
      console.warn(
        "NotificationProvider: failed to load SI Auto Debit records:",
        err,
      );
    } finally {
      setLoadingLoans(false);
    }
  }, [isAuthenticated, userIsManager, triggerInitialLoginAlertIfReady]);

  // 2. Refresh Approval Changes (For Manager) & Detect New / Changed Items
  const refreshApprovals = useCallback(async () => {
    if (!isAuthenticated || !userIsManager) {
      setApprovalItems([]);
      return;
    }

    setLoadingApprovals(true);
    try {
      const [sumRes, ttChanges, chqChanges] = await Promise.all([
        approvalApi.getSummary().catch(() => null),
        approvalApi.getChanges("TT").catch(() => []),
        approvalApi.getChanges("CHEQUE").catch(() => []),
      ]);

      if (sumRes) setApprovalSummary(sumRes);

      const ttList = Array.isArray(ttChanges)
        ? ttChanges.map((t) => ({ ...t, module: "TT" }))
        : [];
      const chqList = Array.isArray(chqChanges)
        ? chqChanges.map((c) => ({ ...c, module: "CHEQUE" }))
        : [];
      const combined = [...ttList, ...chqList];

      // Relevant items for manager: NEW, MODIFIED, or DELETED
      const actionableItems = combined.filter((item) => {
        const st = String(item.status || "").toUpperCase();
        return st === "NEW" || st === "MODIFIED" || st === "DELETED";
      });

      // Track item signatures to detect any new item arrival or status change
      const currentMap = new Map();
      let hasStatusChangeOrNewItem = false;
      const modifiedItemsDetected = [];

      actionableItems.forEach((item) => {
        const isChq = item.module === "CHEQUE";
        const rec = Array.isArray(item.record)
          ? item.record
          : item.record && typeof item.record === "object"
            ? item.record
            : item;
        const isArr = Array.isArray(item.record);
        const docNo = isArr
          ? rec[1]
          : isChq
            ? item.chequeNumber || rec.chequeNumber || item.chqNo || rec.chqNo
            : item.bpv || rec.bpv || item.bpvNumber || rec.bpvNumber;
        const amt = isArr
          ? isChq
            ? rec[8]
            : rec[6]
          : (item.amount ??
            rec.amount ??
            (isChq ? item.chequeAmount : item.amountAed || item.amountUsd));
        const companyId = isArr
          ? rec[0]
          : item.companyNameId || item.companyId || rec.companyNameId || rec.companyId;

        const uniqueKey = `${item.module}-${item.sourceRecordId || item.id || docNo}`;
        const signature = `${item.status}-${amt}`;
        currentMap.set(uniqueKey, signature);

        const isModified = String(item.status || "").toUpperCase() === "MODIFIED";

        if (!isFirstApprovalCheckRef.current) {
          const prevSig = prevApprovalMapRef.current.get(uniqueKey);
          if (!prevSig) {
            // New item arrived in manager dashboard
            hasStatusChangeOrNewItem = true;
            if (isModified) {
              modifiedItemsDetected.push({ item, docNo, amt, companyId });
            }
          } else if (prevSig !== signature) {
            // Existing item status changed
            hasStatusChangeOrNewItem = true;
            if (isModified) {
              modifiedItemsDetected.push({ item, docNo, amt, companyId });
            }
          }
        }
      });

      // Alert behavior:
      // 1. Initial check (login / initial load):
      if (isFirstApprovalCheckRef.current) {
        isFirstApprovalCheckRef.current = false;
        pendingApprovalsCountRef.current = actionableItems.length;
        approvalsReadyRef.current = true;
        triggerInitialLoginAlertIfReady();
      } else if (modifiedItemsDetected.length > 0 || hasStatusChangeOrNewItem) {
        // 2. An accountant made updates or new item arrived in approval dashboard:
        // Rule: If we have approval alert only, just the bell ring (no details announced)
        playCurrentNotificationSound();
      }

      prevApprovalMapRef.current = currentMap;
      setApprovalItems(actionableItems);
    } catch (err) {
      console.warn(
        "NotificationProvider: failed to load manager approval changes:",
        err,
      );
    } finally {
      setLoadingApprovals(false);
    }
  }, [isAuthenticated, userIsManager, triggerInitialLoginAlertIfReady]);

  // Combined refresher
  const refreshAll = useCallback(() => {
    refreshLoans();
    if (userIsManager) refreshApprovals();
  }, [refreshLoans, refreshApprovals, userIsManager]);

  // Initial load and periodic polling
  useEffect(() => {
    refreshAll();

    // Poll SI loans every 5 minutes
    const loansInterval = setInterval(refreshLoans, 5 * 60 * 1000);

    // Poll Manager Approvals every 20 seconds for responsive notification & bell alert
    let approvalInterval;
    if (userIsManager) {
      approvalInterval = setInterval(refreshApprovals, 20 * 1000);
    }

    return () => {
      clearInterval(loansInterval);
      if (approvalInterval) clearInterval(approvalInterval);
    };
  }, [refreshAll, refreshLoans, refreshApprovals, userIsManager]);

  // Compute SI Notifications
  const siNotifications = useMemo(() => {
    return buildLoanNotifications(loans);
  }, [loans]);

  // Compute Approval Notifications (for Manager)
  const approvalNotifications = useMemo(() => {
    if (!userIsManager) return [];

    return approvalItems.map((item) => {
      const isCheque = item.module === "CHEQUE";
      const idKey = item.sourceRecordId || item.id;
      const rec = Array.isArray(item.record)
        ? item.record
        : item.record && typeof item.record === "object"
          ? item.record
          : item;
      const isArray = Array.isArray(item.record);

      let docNo = "";
      let amount = 0;
      let companyId = null;
      let bankName = "";
      let date = "";

      if (isArray) {
        if (isCheque) {
          // Cheque table array layout:
          // [0: compId, 1: chqNum, 2: chqDate, 3: payee, 4: issuedDate, 5: bank, 6: ?, 7: type, 8: amount, 9: cleared, 10: balance, 11: status]
          companyId = rec[0];
          docNo = rec[1] || (idKey ? `CHQ-${idKey}` : "Cheque");
          date = rec[2] || "";
          bankName = rec[5] || "";
          amount = Number(rec[8]) || 0;
        } else {
          // TT table array layout:
          // [0: compId, 1: bpv, 2: bpvDate, 3: payee, 4: bank, 5: ?, 6: amount, 7: clearedDate, 8: ?, 9: remarks]
          companyId = rec[0];
          docNo = rec[1] || (idKey ? `BPV-${idKey}` : "TT");
          date = rec[2] || "";
          bankName = rec[4] || "";
          amount = Number(rec[6]) || 0;
        }
      } else {
        // Object record format fallback
        if (isCheque) {
          docNo =
            item.chequeNumber ||
            rec.chequeNumber ||
            item.chqNo ||
            rec.chqNo ||
            (idKey ? `CHQ-${idKey}` : "Cheque");
          amount = Number(
            item.amount ??
              rec.amount ??
              item.chequeAmount ??
              rec.chequeAmount ??
              0,
          );
          bankName =
            item.bankName || rec.bankName || item.bank || rec.bank || "";
          companyId =
            item.companyNameId ||
            rec.companyNameId ||
            item.companyId ||
            rec.companyId;
          date =
            item.chequeDate || rec.chequeDate || item.date || rec.date || "";
        } else {
          docNo =
            item.bpv ||
            rec.bpv ||
            item.bpvNumber ||
            rec.bpvNumber ||
            (idKey ? `BPV-${idKey}` : "TT");
          amount = Number(
            item.amount ??
              rec.amount ??
              item.amountAed ??
              rec.amountAed ??
              item.amountUsd ??
              rec.amountUsd ??
              0,
          );
          bankName =
            item.bankName || rec.bankName || item.bank || rec.bank || "";
          companyId =
            item.companyNameId ||
            rec.companyNameId ||
            item.companyId ||
            rec.companyId;
          date = item.bpvDate || rec.bpvDate || item.date || rec.date || "";
        }
      }

      // Format Company Name cleanly
      let company = "";
      if (companyId != null && companyId !== "") {
        const foundName = getCompanyName ? getCompanyName(companyId) : null;
        const foundCode = getCompanyCode ? getCompanyCode(companyId) : null;
        if (foundName && !foundName.startsWith("Company #")) {
          company = foundName;
        } else if (foundCode && !foundCode.startsWith("ID:")) {
          company = foundCode;
        } else {
          company =
            item.companyName ||
            rec.companyName ||
            item.company ||
            foundName ||
            `Company #${companyId}`;
        }
      } else {
        company =
          item.companyName || rec.companyName || item.company || "Company";
      }

      // Format Bank Name cleanly
      let bank = String(bankName || "").trim();
      if (!bank || /^\d+$/.test(bank)) {
        const bankIdNum = Number(
          bank ||
            item.bankId ||
            rec.bankId ||
            item.bankAccountId ||
            rec.bankAccountId,
        );
        if (bankIdNum > 0 && getBankAccountName) {
          bank = getBankAccountName(bankIdNum);
        }
      }
      if (!bank) {
        bank = item.bankName || rec.bankName || item.bank || rec.bank || "";
      }

      const status = String(item.status || "NEW").toUpperCase();

      let title = "";
      if (status === "NEW") {
        title = `New ${isCheque ? "Cheque" : "TT"} Requires Approval`;
      } else if (status === "MODIFIED") {
        title = `${isCheque ? "Cheque" : "TT"} Modified (Pending Approval)`;
      } else if (status === "DELETED") {
        title = `${isCheque ? "Cheque" : "TT"} Marked for Deletion`;
      } else {
        title = `${isCheque ? "Cheque" : "TT"} Status Changed (${status})`;
      }

      // Redirect target:
      // If notification is from TT -> go to /tt-register (with companyId if valid)
      // If notification is from Cheque -> go to /cheques (with companyId if valid)
      const validCompId = companyId && Number(companyId) > 0 ? companyId : null;
      const link = isCheque
        ? validCompId
          ? `/cheques/${validCompId}`
          : "/cheques"
        : validCompId
          ? `/tt-register/${validCompId}`
          : "/tt-register";

      return {
        id: `approval-${item.module}-${idKey}`,
        type: "approval",
        category: "approval",
        module: item.module,
        status,
        priority: status === "NEW" ? "high" : "medium",
        title,
        docNo,
        amount,
        company,
        companyId,
        bank,
        date,
        link,
      };
    });
  }, [
    approvalItems,
    userIsManager,
    getCompanyName,
    getCompanyCode,
    getBankAccountName,
  ]);

  // Combined notifications list
  const notifications = useMemo(() => {
    return [...approvalNotifications, ...siNotifications];
  }, [approvalNotifications, siNotifications]);

  const handleTestVoiceAnnouncement = useCallback(() => {
    return testVoiceAnnouncement();
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        loans,
        notifications,
        siNotifications,
        approvalNotifications,
        approvalSummary,
        unreadCount: notifications.length,
        approvalCount: approvalNotifications.length,
        siCount: siNotifications.length,
        refreshLoans,
        refreshApprovals,
        refreshAll,
        playBellSound: playCurrentNotificationSound,
        soundOptions: SOUND_OPTIONS,
        selectedSoundId,
        changeSound,
        playSound: playSoundById,
        voiceAnnouncementEnabled,
        toggleVoiceAnnouncement,
        testVoiceAnnouncement: handleTestVoiceAnnouncement,
        loading: loadingLoans || loadingApprovals,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    return {
      loans: [],
      notifications: [],
      siNotifications: [],
      approvalNotifications: [],
      approvalSummary: null,
      unreadCount: 0,
      approvalCount: 0,
      siCount: 0,
      refreshLoans: () => {},
      refreshApprovals: () => {},
      refreshAll: () => {},
      playBellSound: () => {},
      soundOptions: SOUND_OPTIONS,
      selectedSoundId: "classic_bell",
      changeSound: () => {},
      playSound: () => {},
      voiceAnnouncementEnabled: true,
      toggleVoiceAnnouncement: () => {},
      testVoiceAnnouncement: () => {},
      loading: false,
    };
  }
  return context;
}
