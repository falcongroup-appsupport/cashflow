import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  RefreshCw,
  ArrowLeft,
  Building2,
  Download,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { icApi } from "../api/ic.api";
import { managerIcApi } from "../api/managerIc.api";
import { approvalApi } from "../../manager-approval/api/approval.api";
import { masterApi } from "../../register-master/api/master.api";
import { useAuth } from "../../auth/hooks/useAuth";
import { Button } from "../../../shared/components/ui/Button";
import { ConfirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { ICModal } from "../components/ICModal";
import { ICApprovalModal } from "../components/ICApprovalModal";
import { ManagerICModal } from "../components/ManagerICModal";
import { CompanyDirectoryView } from "../../../shared/components/company/CompanyDirectoryView";
import { useMasterData } from "../../../shared/context/MasterDataContext";
import { UnapprovedICSettlementsSection } from "../components/UnapprovedICSettlementsSection";
import { ICSettlementTable } from "../components/ICSettlementTable";
import {
  exportICCompanyDirectory,
  exportICSettlementData,
} from "../utils/icExportToExcel";

export function ICSettlementPage() {
  const { companyId: routeCompanyId } = useParams();
  const navigate = useNavigate();
  const { isManager, role, user, isAdmin, isManagement } = useAuth();
  const roleUpper = String(role || user?.role || "").toUpperCase();
  const userIsManager = isManager || roleUpper === "MANAGER";
  const userIsAdmin = isAdmin || roleUpper === "ADMIN";
  const userIsManagement = isManagement || roleUpper === "MANAGEMENT";

  // Admin and Management view manager-verified database in read-only preview mode (no approvals, no edits)
  const isReadOnlyView = userIsAdmin || userIsManagement;
  const isManagerMode = userIsManager || isReadOnlyView;

  const {
    companies: masterCompanies,
    bankAccounts: masterBankAccounts,
    getCompanyCode,
    getCompanyName,
    getBankAccountName,
    getBankAccountNumber,
  } = useMasterData();

  // Data states
  const [accountantRecords, setAccountantRecords] = useState([]);
  const [managerApprovedRecords, setManagerApprovedRecords] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);

  // Resilient fallback to MasterDataContext
  const effectiveCompanies = useMemo(() => {
    return companies.length > 0 ? companies : masterCompanies || [];
  }, [companies, masterCompanies]);

  const effectiveBankAccounts = useMemo(() => {
    return bankAccounts.length > 0 ? bankAccounts : masterBankAccounts || [];
  }, [bankAccounts, masterBankAccounts]);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Filters for Main / Approved table
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 25;

  // Filter for Unapproved section
  const [unapprovedSearch, setUnapprovedSearch] = useState("");

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [modalReadOnly, setModalReadOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  const [approvalModalRecord, setApprovalModalRecord] = useState(null);
  const [approving, setApproving] = useState(false);

  const [managerAddOpen, setManagerAddOpen] = useState(false);
  const [managerSaving, setManagerSaving] = useState(false);

  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    id: null,
    title: "",
    name: "",
    loading: false,
  });

  const { success, error: toastError } = useToast();

  const loadInitialData = useCallback(async () => {
    try {
      const [comps, banks] = await Promise.all([
        masterApi.getCompanies().catch(() => []),
        masterApi.getBankAccounts().catch(() => []),
      ]);
      setCompanies(Array.isArray(comps) ? comps : comps?.content || []);
      setBankAccounts(Array.isArray(banks) ? banks : banks?.content || []);
    } catch (err) {
      console.warn("Failed to load companies / banks:", err);
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isManagerMode) {
        if (routeCompanyId && routeCompanyId !== "all") {
          const [acctRes, mgrRes] = await Promise.allSettled([
            icApi.getByCompany(routeCompanyId, { page: 0, size: 2000, sort: "id,desc" }),
            managerIcApi.getByCompany(routeCompanyId, { page: 0, size: 2000, sort: "id,desc" }),
          ]);
          const acctList =
            acctRes.status === "fulfilled"
              ? acctRes.value.content || (Array.isArray(acctRes.value) ? acctRes.value : [])
              : [];
          const mgrList =
            mgrRes.status === "fulfilled"
              ? mgrRes.value.content || (Array.isArray(mgrRes.value) ? mgrRes.value : [])
              : [];
          setAccountantRecords(acctList);
          setManagerApprovedRecords(mgrList);
        } else {
          const [acctRes, mgrRes] = await Promise.allSettled([
            icApi.getAll({ page: 0, size: 2000, sort: "id,desc" }),
            managerIcApi.getAll({ page: 0, size: 2000, sort: "id,desc" }),
          ]);
          let acctList =
            acctRes.status === "fulfilled"
              ? acctRes.value.content || (Array.isArray(acctRes.value) ? acctRes.value : [])
              : [];
          let mgrList =
            mgrRes.status === "fulfilled"
              ? mgrRes.value.content || (Array.isArray(mgrRes.value) ? mgrRes.value : [])
              : [];

          if (acctList.length === 0 && effectiveCompanies.length > 0) {
            const results = await Promise.allSettled(
              effectiveCompanies.map((c) => icApi.getByCompany(c.id, { page: 0, size: 1000 }))
            );
            const aggregated = [];
            results.forEach((res) => {
              if (res.status === "fulfilled" && res.value) {
                const list = res.value.content || (Array.isArray(res.value) ? res.value : []);
                aggregated.push(...list);
              }
            });
            acctList = aggregated;
          }

          if (mgrList.length === 0 && effectiveCompanies.length > 0) {
            const results = await Promise.allSettled(
              effectiveCompanies.map((c) =>
                managerIcApi.getByCompany(c.id, { page: 0, size: 1000 })
              )
            );
            const aggregated = [];
            results.forEach((res) => {
              if (res.status === "fulfilled" && res.value) {
                const list = res.value.content || (Array.isArray(res.value) ? res.value : []);
                aggregated.push(...list);
              }
            });
            mgrList = aggregated;
          }

          setAccountantRecords(acctList);
          setManagerApprovedRecords(mgrList);
        }
      } else {
        let res;
        if (routeCompanyId && routeCompanyId !== "all") {
          res = await icApi.getByCompany(routeCompanyId, {
            page: 0,
            size: 2000,
            sort: "id,desc",
          });
        } else {
          res = await icApi.getAll({ page: 0, size: 2000, sort: "id,desc" });
        }
        let list = res.content || (Array.isArray(res) ? res : []);
        if (list.length === 0 && (!routeCompanyId || routeCompanyId === "all") && effectiveCompanies.length > 0) {
          const results = await Promise.allSettled(
            effectiveCompanies.map((c) => icApi.getByCompany(c.id, { page: 0, size: 1000 }))
          );
          const aggregated = [];
          results.forEach((r) => {
            if (r.status === "fulfilled" && r.value) {
              const items = r.value.content || (Array.isArray(r.value) ? r.value : []);
              aggregated.push(...items);
            }
          });
          list = aggregated;
        }
        setAccountantRecords(list);
      }
    } catch (err) {
      console.error("Failed to load IC settlement records:", err);
      setError(err.message || "Failed to load settlement records");
    } finally {
      setLoading(false);
    }
  }, [routeCompanyId, isManagerMode, effectiveCompanies]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const currentCompany = useMemo(() => {
    if (!routeCompanyId || routeCompanyId === "all") return null;
    return effectiveCompanies.find((c) => String(c.id) === String(routeCompanyId)) || null;
  }, [effectiveCompanies, routeCompanyId]);

  const companyMap = useMemo(() => {
    const map = {};
    effectiveCompanies.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [effectiveCompanies]);

  const bankMap = useMemo(() => {
    const map = {};
    effectiveBankAccounts.forEach((b) => {
      map[b.id] = b;
    });
    return map;
  }, [effectiveBankAccounts]);

  const approvedBpvSet = useMemo(() => {
    const set = new Set();
    managerApprovedRecords.forEach((item) => {
      if (item.bpv) set.add(String(item.bpv).trim().toLowerCase());
    });
    return set;
  }, [managerApprovedRecords]);

  const unapprovedRecords = useMemo(() => {
    if (!isManagerMode) return [];
    return accountantRecords.filter((item) => {
      const bpv = String(item.bpv || "").trim().toLowerCase();
      if (!bpv) return true;
      return !approvedBpvSet.has(bpv);
    });
  }, [isManagerMode, accountantRecords, approvedBpvSet]);

  const filteredUnapprovedRecords = useMemo(() => {
    if (!unapprovedSearch.trim()) return unapprovedRecords;
    const q = unapprovedSearch.toLowerCase().trim();
    return unapprovedRecords.filter((item) => {
      const bpv = String(item.bpv || "").toLowerCase();
      const month = String(item.month || "").toLowerCase();
      const bank = String(item.bankName || "").toLowerCase();
      const comp = companyMap[item.companyNameId || item.company?.id];
      const compCode = String(comp?.code || "").toLowerCase();
      return bpv.includes(q) || month.includes(q) || bank.includes(q) || compCode.includes(q);
    });
  }, [unapprovedRecords, unapprovedSearch, companyMap]);

  const unapprovedTotalAmount = useMemo(() => {
    return unapprovedRecords.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);
  }, [unapprovedRecords]);

  const mainTablePool = useMemo(() => {
    return isManagerMode ? managerApprovedRecords : accountantRecords;
  }, [isManagerMode, managerApprovedRecords, accountantRecords]);

  const filteredRecords = useMemo(() => {
    return mainTablePool.filter((item) => {
      const clearedVal = item.cleartedDate || item.clearedDate;
      const isCleared = !!clearedVal;
      if (statusFilter === "CLEARED" && !isCleared) return false;
      if (statusFilter === "UNCLEARED" && isCleared) return false;

      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      const bpv = String(item.bpv || "").toLowerCase();
      const month = String(item.month || "").toLowerCase();
      const bank = String(item.bankName || "").toLowerCase();
      const interComp = String(item.interCompanyName || "").toLowerCase();
      const comp = companyMap[item.companyNameId || item.companyId || item.company?.id];
      const compName = String(comp?.name || comp?.code || "").toLowerCase();

      return (
        bpv.includes(q) ||
        month.includes(q) ||
        bank.includes(q) ||
        interComp.includes(q) ||
        compName.includes(q)
      );
    });
  }, [mainTablePool, statusFilter, search, companyMap]);

  const paginatedRecords = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  const groupedSettlementRecords = useMemo(() => {
    if (routeCompanyId !== "all") return null;

    const groupsMap = new Map();
    filteredRecords.forEach((item) => {
      const cId = String(
        item.companyId ||
          item.companyNameId ||
          item.company?.id ||
          item.companyName ||
          "unknown",
      );
      if (!groupsMap.has(cId)) {
        const comp =
          companyMap[cId] ||
          effectiveCompanies.find(
            (c) =>
              String(c.id) === cId ||
              (c.name && c.name.toLowerCase() === cId.toLowerCase()) ||
              (c.code && c.code.toLowerCase() === cId.toLowerCase()),
          ) ||
          item.company;
        const compCode =
          getCompanyCode(cId) ||
          comp?.code ||
          comp?.name ||
          (cId !== "unknown" ? `Company #${cId}` : "Other");
        const compName =
          comp?.businessEntity ||
          comp?.name ||
          (comp?.code
            ? `${comp.code} — ${comp.name || comp.businessEntity || ""}`
            : compCode);

        groupsMap.set(cId, {
          companyId: cId,
          companyCode: compCode,
          companyName: compCode !== compName ? `${compCode} — ${compName}` : compName,
          records: [],
          totalSettlement: 0,
          totalPayable: 0,
          totalReceivable: 0,
          clearedSettlement: 0,
        });
      }

      const group = groupsMap.get(cId);
      const amt = Number(item.amount) || 0;
      const payable = Number(item.amountPayable) || 0;
      const receivable = Number(item.amountReceivable) || 0;
      const netEffective = payable || receivable ? payable + receivable : amt;

      group.records.push(item);
      group.totalSettlement += netEffective;
      group.totalPayable += payable;
      group.totalReceivable += receivable;

      const clearedVal = item.cleartedDate || item.clearedDate;
      if (clearedVal) {
        group.clearedSettlement += netEffective;
      }
    });

    return Array.from(groupsMap.values());
  }, [
    filteredRecords,
    routeCompanyId,
    companyMap,
    effectiveCompanies,
    getCompanyCode,
  ]);

  const metrics = useMemo(() => {
    let totalSettlement = 0;
    let totalPayable = 0;
    let totalReceivable = 0;
    let clearedSettlement = 0;
    let unclearedSettlement = 0;

    filteredRecords.forEach((item) => {
      const amt = Number(item.amount) || 0;
      const payable = Number(item.amountPayable) || 0;
      const receivable = Number(item.amountReceivable) || 0;

      totalPayable += payable;
      totalReceivable += receivable;
      const netEffective = payable || receivable ? payable + receivable : amt;
      totalSettlement += netEffective;

      const clearedVal = item.cleartedDate || item.clearedDate;
      if (clearedVal) {
        clearedSettlement += netEffective;
      } else {
        unclearedSettlement += netEffective;
      }
    });

    const ratio = totalSettlement > 0 ? (clearedSettlement / totalSettlement) * 100 : 0;

    return {
      totalSettlement,
      totalPayable,
      totalReceivable,
      clearedSettlement,
      unclearedSettlement,
      ratio,
    };
  }, [filteredRecords]);

  // Handlers
  const handleOpenAdd = () => {
    if (isManagerMode) {
      setManagerAddOpen(true);
    } else {
      setEditingRecord(null);
      setModalReadOnly(false);
      setModalOpen(true);
    }
  };

  const handleManagerSave = async (payload) => {
    setManagerSaving(true);
    try {
      const finalPayload = {
        ...payload,
        companyNameId: currentCompany ? currentCompany.id : payload.companyNameId,
      };
      await managerIcApi.create(finalPayload);
      success("Manager IC Settlement registered successfully");
      setManagerAddOpen(false);
      loadRecords();
    } catch (err) {
      console.error("Manager IC save error:", err);
      toastError(err.message || "Failed to save Manager IC Settlement");
    } finally {
      setManagerSaving(false);
    }
  };

  const handleOpenEdit = (rec) => {
    setEditingRecord(rec);
    setModalReadOnly(false);
    setModalOpen(true);
  };

  const handleOpenView = (rec) => {
    setEditingRecord(rec);
    setModalReadOnly(true);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      const finalPayload = {
        ...payload,
        companyNameId: currentCompany ? currentCompany.id : payload.companyNameId,
      };
      if (editingRecord) {
        await icApi.update(editingRecord.id, finalPayload);
        success("IC Settlement updated successfully");
      } else {
        await icApi.create(finalPayload);
        success("IC Settlement registered successfully");
      }
      setModalOpen(false);
      loadRecords();
    } catch (err) {
      toastError(err.message || "Failed to save IC Settlement");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveRecord = async (payload) => {
    setApproving(true);
    try {
      try {
        await managerIcApi.create(payload);
      } catch (createErr) {
        console.warn("managerIcApi.create failed, trying approvalApi fallback:", createErr);
        const sourceId = payload.sourceRecordId || payload.id;
        if (sourceId) {
          try {
            await approvalApi.approve("IC", [sourceId]);
          } catch {
            throw createErr;
          }
        } else {
          throw createErr;
        }
      }
      success(`IC Settlement #${payload.bpv} approved and saved to Manager Database!`);
      setApprovalModalRecord(null);
      await loadRecords();
    } catch (err) {
      console.error("Manager IC approval error:", err);
      toastError(err.message || "Failed to approve IC settlement");
    } finally {
      setApproving(false);
    }
  };

  const handleRejectRecord = async (rec) => {
    try {
      toastError(
        `IC Settlement #${rec.bpv || rec.id} rejected: ${rec.rejectReason || "Rejected by Manager"}`
      );
      setApprovalModalRecord(null);
    } catch (err) {
      toastError(err.message || "Failed to process rejection");
    }
  };

  const handleConfirmDelete = (rec) => {
    setDeleteDialog({
      open: true,
      id: rec.id,
      title: "Delete IC Settlement",
      name: `${rec.bpv || "Record"} (${rec.month || rec.interCompanyName || ""})`,
      loading: false,
    });
  };

  const handleExecuteDelete = async () => {
    setDeleteDialog((prev) => ({ ...prev, loading: true }));
    try {
      await icApi.delete(deleteDialog.id);
      success("Settlement record deleted");
      setDeleteDialog({ open: false, id: null, title: "", name: "", loading: false });
      loadRecords();
    } catch (err) {
      toastError(err.message || "Failed to delete record");
      setDeleteDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  // Export handlers
  const handleExportCompanyDirectory = () => {
    return exportICCompanyDirectory({
      isManagerMode,
      companies,
      bankAccounts,
      getCompanyCode,
      getBankAccountName,
      fetchClient: isManagerMode ? managerIcApi : icApi,
      success,
      toastError,
    });
  };

  const handleExportData = () => {
    return exportICSettlementData({
      isManagerMode,
      currentCompany,
      routeCompanyId,
      groupedSettlementRecords,
      filteredRecords,
      metrics,
      getCompanyName,
      getCompanyCode,
      getBankAccountName,
      success,
      toastError,
      onExportCompanyDirectory: handleExportCompanyDirectory,
    });
  };

  // STEP 1: If no company is selected in URL route, show Company Directory
  if (!routeCompanyId) {
    return (
      <div className="space-y-4">
        <CompanyDirectoryView
          title="IC Settlements Directory"
          subtitle={
            isManagerMode
              ? "Select an entity to review unapproved accountant transfers and verified IC settlement balances."
              : "Select a company entity to inspect inter-company settlements and fund movements."
          }
          moduleName="IC Settlement"
          companies={companies}
          bankAccounts={bankAccounts}
          loading={loadingInitial}
          onRetry={loadInitialData}
          onSelectCompany={(comp) => navigate(`/ic-settlement/${comp.id}`)}
          onSelectAll={() => navigate("/ic-settlement/all")}
          onExport={handleExportCompanyDirectory}
        />
      </div>
    );
  }

  // STEP 2: Company-specific or Consolidated IC Settlement Register
  return (
    <div className="space-y-6">
      {/* Main Content Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-stone-200/60 dark:border-stone-800">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => navigate("/ic-settlement")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 transition-colors cursor-pointer"
              title="Return to Company Listing"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Companies</span>
            </button>

            <span className="text-stone-300 dark:text-stone-700">|</span>

            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C88A35] bg-[#C88A35]/10 dark:bg-[#C88A35]/20 px-2.5 py-0.5 rounded-full border border-[#C88A35]/30">
              <Building2 className="h-3.5 w-3.5" />
              <span>
                {currentCompany ? `${currentCompany.code} — ${currentCompany.name}` : "Consolidated Group View"}
              </span>
            </span>

            {/* View Mode Indicator */}
            {userIsAdmin ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-800 dark:text-purple-300 bg-purple-100 dark:bg-purple-950/60 px-2.5 py-0.5 rounded-full border border-purple-300 dark:border-purple-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Admin View (Read-Only)</span>
              </span>
            ) : userIsManagement ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-300 dark:border-amber-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Management View (Read-Only)</span>
              </span>
            ) : isManagerMode ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                <ShieldCheck className="h-3 w-3" />
                <span>Verified Mode</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-2.5 py-0.5 rounded-full border border-stone-300 dark:border-stone-700">
                <UserCog className="h-3 w-3" />
                <span>Accountant Entry Mode</span>
              </span>
            )}
          </div>

          <p className="text-xs text-stone-600 dark:text-stone-400 mt-1.5">
            {isManagerMode
              ? "Audit unapproved accountant transfers and inspect manager-verified IC settlement payables & receivables."
              : "Record, track, and manage inter-company payables and receivables across entities."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" size="md" onClick={loadRecords} className="gap-1.5" disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            variant="secondary"
            size="md"
            onClick={handleExportData}
            className="gap-1.5 border-[#E6E4DD] dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-[#FAF9F5] dark:bg-[#141923] hover:bg-stone-100/70 dark:hover:bg-stone-800 shadow-2xs cursor-pointer font-semibold"
            disabled={loading || filteredRecords.length === 0}
            title="Export IC settlement records to Excel"
          >
            <Download className="h-4 w-4 text-[#C88A35]" />
            <span>Export Excel</span>
          </Button>

          {!isReadOnlyView && (
            <Button
              variant="primary"
              size="md"
              onClick={handleOpenAdd}
              className="gap-1.5 bg-[#1E1C1A] dark:bg-[#C88A35] dark:text-stone-950 font-bold"
            >
              <Plus className="h-4 w-4" />
              <span>{isManagerMode ? "Manual Entry" : "New Settlement"}</span>
            </Button>
          )}
        </div>
      </div>

      {/* MANAGER VIEW: SECTION 1 - UNAPPROVED IC SETTLEMENTS (ACCOUNTANT) */}
      {isManagerMode && !isReadOnlyView && (
        <UnapprovedICSettlementsSection
          unapprovedRecords={unapprovedRecords}
          filteredUnapprovedRecords={filteredUnapprovedRecords}
          unapprovedSearch={unapprovedSearch}
          setUnapprovedSearch={setUnapprovedSearch}
          unapprovedTotalAmount={unapprovedTotalAmount}
          companyMap={companyMap}
          getBankAccountName={getBankAccountName}
          onApproveRecord={(item) => setApprovalModalRecord(item)}
        />
      )}

      {/* SECTION 2: APPROVED / MAIN IC SETTLEMENT REGISTER */}
      <div className="space-y-3">
        {isManagerMode && (
          <div className="flex items-center gap-2 pt-2">
            <div className="h-7 w-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Approved IC Settlement Register (Verified Database)
              </h2>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">
                Official inter-company settlements verified in the database.
              </p>
            </div>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs p-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1">
                Clearing Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(0);
                }}
                className="w-full h-8.5 rounded-md border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] px-2.5 text-xs text-stone-800 dark:text-stone-200 font-medium focus:outline-hidden focus:border-[#C88A35]"
              >
                <option value="ALL">All Statuses</option>
                <option value="CLEARED">Cleared</option>
                <option value="UNCLEARED">Uncleared</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
                <input
                  type="text"
                  placeholder={
                    isManagerMode
                      ? "Search BPV #, Counterparty, Bank..."
                      : "Search BPV #, Bank, Month..."
                  }
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(0);
                  }}
                  className="w-full h-8.5 pl-8 pr-2.5 rounded-md border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400 focus:outline-hidden focus:border-[#C88A35]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Settlement Table Component */}
        <ICSettlementTable
          loading={loading}
          error={error}
          filteredRecords={filteredRecords}
          routeCompanyId={routeCompanyId}
          isManagerMode={isManagerMode}
          readOnly={isReadOnlyView}
          groupedSettlementRecords={groupedSettlementRecords}
          paginatedRecords={paginatedRecords}
          metrics={metrics}
          companyMap={companyMap}
          bankMap={bankMap}
          getCompanyCode={getCompanyCode}
          getBankAccountName={getBankAccountName}
          getBankAccountNumber={getBankAccountNumber}
          currentPage={currentPage}
          pageSize={pageSize}
          setCurrentPage={setCurrentPage}
          onRetry={loadRecords}
          onOpenAdd={handleOpenAdd}
          onOpenView={handleOpenView}
          onOpenEdit={handleOpenEdit}
          onConfirmDelete={handleConfirmDelete}
        />
      </div>

      {/* IC Modal */}
      <ICModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        record={editingRecord}
        companies={effectiveCompanies}
        bankAccounts={effectiveBankAccounts}
        preselectedCompanyId={currentCompany ? currentCompany.id : null}
        saving={saving}
        readOnly={modalReadOnly}
      />

      {/* Manager Approval Modal */}
      <ICApprovalModal
        open={!!approvalModalRecord}
        record={approvalModalRecord}
        onClose={() => setApprovalModalRecord(null)}
        onApprove={handleApproveRecord}
        onReject={handleRejectRecord}
        approving={approving}
        companies={effectiveCompanies}
        bankAccounts={effectiveBankAccounts}
      />

      {/* Manager Manual Entry Modal */}
      <ManagerICModal
        open={managerAddOpen}
        onClose={() => setManagerAddOpen(false)}
        onSave={handleManagerSave}
        onSubmit={handleManagerSave}
        companies={effectiveCompanies}
        bankAccounts={effectiveBankAccounts}
        defaultCompanyId={currentCompany ? currentCompany.id : ""}
        preselectedCompanyId={currentCompany ? currentCompany.id : null}
        loading={managerSaving}
        saving={managerSaving}
      />

      {/* Delete Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        title={deleteDialog.title}
        message={`Are you sure you want to delete settlement ${deleteDialog.name}? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleteDialog.loading}
        onConfirm={handleExecuteDelete}
        onCancel={() => setDeleteDialog({ open: false, id: null, title: "", name: "", loading: false })}
      />
    </div>
  );
}
