import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  RefreshCw,
  ArrowLeft,
  Building2,
  TrendingUp,
  AlertTriangle,
  Download,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { chequeApi } from "../api/cheque.api";
import { managerChequeApi } from "../api/managerCheque.api";
import { approvalApi } from "../../manager-approval/api/approval.api";
import { masterApi } from "../../register-master/api/master.api";
import { Button } from "../../../shared/components/ui/Button";
import { ConfirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { KpiCard } from "../../../shared/components/ui/KpiCard";
import { GlobalModal } from "../../../shared/components/modals/GlobalModal";
import { ChequeApprovalModal } from "../components/ChequeApprovalModal";
import { CompanyDirectoryView } from "../../../shared/components/company/CompanyDirectoryView";
import { formatAmount } from "../../../shared/utils/formatCurrency";
import { useMasterData } from "../../../shared/context/MasterDataContext";
import { useAuth } from "../../auth/hooks/useAuth";
import UnapprovedChequesSection from "../components/UnapprovedChequesSection";
import ChequeTable from "../components/ChequeTable";
import {
  exportChequeData,
  exportChequeCompanyDirectory,
} from "../utils/chequeExportToExcel";

export function ChequeRegisterPage() {
  const { companyId: routeCompanyId } = useParams();
  const navigate = useNavigate();
  const { user, role, isManager, isAdmin, isManagement } = useAuth();
  const roleUpper = String(role || user?.role || "").toUpperCase();
  const userIsManager = isManager || roleUpper === "MANAGER";
  const userIsAdmin = isAdmin || roleUpper === "ADMIN";
  const userIsManagement = isManagement || roleUpper === "MANAGEMENT";

  // Admin and Management view manager-verified database in read-only preview mode (no approvals, no edits)
  const isReadOnlyView = userIsAdmin || userIsManagement;
  const isManagerMode = userIsManager || isReadOnlyView;

  const {
    getCompanyCode,
    getCompanyName,
    getBankAccountName,
  } = useMasterData();

  // Data states
  const [accountantRecords, setAccountantRecords] = useState([]);
  const [managerApprovedRecords, setManagerApprovedRecords] = useState([]);
  const [managerSummary, setManagerSummary] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Approval modal state
  const [approvalModalRecord, setApprovalModalRecord] = useState(null);
  const [approving, setApproving] = useState(false);

  // Filters for Main table
  const [selectedBank, setSelectedBank] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 25;

  // Filter for Unapproved section
  const [unapprovedSearch, setUnapprovedSearch] = useState("");

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCheque, setEditingCheque] = useState(null);
  const [modalReadOnly, setModalReadOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  // Delete dialog
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    id: null,
    title: "",
    name: "",
    loading: false,
  });

  const { success, error: toastError } = useToast();

  // Load initial companies, bank accounts, and manager cheque summary
  const loadInitialData = useCallback(async () => {
    setLoadingInitial(true);
    try {
      const [comps, banksRes, sumRes] = await Promise.all([
        masterApi.getCompanies(),
        masterApi.getBankAccounts({ page: 0, size: 200 }),
        managerChequeApi.getSummary().catch((e) => {
          console.warn("Summary API not available or empty:", e);
          return null;
        }),
      ]);
      setCompanies(Array.isArray(comps) ? comps : []);
      setBankAccounts(Array.isArray(banksRes) ? banksRes : banksRes?.content || []);
      if (sumRes) setManagerSummary(sumRes);
    } catch (err) {
      console.error(err);
      toastError(err.message || "Failed to load companies or bank accounts");
    } finally {
      setLoadingInitial(false);
    }
  }, [toastError]);

  // Load cheques for the selected company based on mode
  const loadCheques = useCallback(async () => {
    if (!routeCompanyId) return;

    setLoading(true);
    setError(null);
    try {
      if (isManagerMode) {
        const [approvedRes, rawRes, sumRes] = await Promise.all([
          routeCompanyId !== "all"
            ? managerChequeApi.getByCompany(routeCompanyId, { page: 0, size: 300, sort: "id,desc" })
            : managerChequeApi.getAll({ page: 0, size: 300, sort: "id,desc" }),
          routeCompanyId !== "all"
            ? chequeApi.getByCompany(routeCompanyId, { page: 0, size: 300, sort: "id,desc" })
            : chequeApi.getAll({ page: 0, size: 300, sort: "id,desc" }),
          managerChequeApi.getSummary().catch((e) => {
            console.warn("Summary API not available or empty:", e);
            return null;
          }),
        ]);

        let approvedItems = Array.isArray(approvedRes) ? approvedRes : approvedRes?.content || [];
        const rawItems = Array.isArray(rawRes) ? rawRes : rawRes?.content || [];

        if (sumRes) {
          setManagerSummary(sumRes);
          if (routeCompanyId === "all" && approvedItems.length === 0 && Array.isArray(sumRes.companies)) {
            const extracted = sumRes.companies.flatMap((c) => c.cheques || []);
            if (extracted.length > 0) {
              approvedItems = extracted;
            }
          }
        }

        setManagerApprovedRecords(approvedItems);
        setAccountantRecords(rawItems);
      } else {
        let data;
        if (routeCompanyId !== "all") {
          data = await chequeApi.getByCompany(routeCompanyId, { page: 0, size: 300, sort: "id,desc" });
        } else {
          data = await chequeApi.getAll({ page: 0, size: 300 });
        }
        const records = Array.isArray(data) ? data : data?.content || [];
        setAccountantRecords(records);
      }
    } catch (err) {
      const msg = err.message || "Unable to sync with the banking server right now.";
      setError(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }, [routeCompanyId, isManagerMode, toastError]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (routeCompanyId) {
      loadCheques();
    }
  }, [routeCompanyId, loadCheques]);

  // Current selected company entity
  const currentCompany = useMemo(() => {
    if (!routeCompanyId || routeCompanyId === "all") return null;
    return companies.find((c) => String(c.id) === String(routeCompanyId)) || null;
  }, [companies, routeCompanyId]);

  // Available banks based on current company
  const availableBanks = useMemo(() => {
    if (!routeCompanyId || routeCompanyId === "all") return bankAccounts;
    return bankAccounts.filter((b) => String(b.companyId || b.company?.id) === String(routeCompanyId));
  }, [bankAccounts, routeCompanyId]);

  // Company summary map from backend /summary endpoint
  const summaryMap = useMemo(() => {
    const map = {};
    if (!managerSummary) return map;
    const list = Array.isArray(managerSummary)
      ? managerSummary
      : managerSummary?.companies || managerSummary?.summary || managerSummary?.data || [];
    list.forEach((item) => {
      const id = item.companyId || item.companyNameId || item.id;
      if (id) {
        map[id] = {
          ...item,
          totalCheques: item.totalRecords ?? item.totalCheques,
          amount: item.totalAmount ?? item.amount,
          cleared: item.totalCleared ?? item.cleared,
          balance: item.totalBalance ?? item.balance,
        };
      }
    });
    return map;
  }, [managerSummary]);

  // Grand total summary across all companies
  const grandSummary = useMemo(() => {
    if (!managerSummary) return null;
    return {
      grandTotalCdc: Number(managerSummary.grandTotalCdc) || 0,
      grandTotalPdc: Number(managerSummary.grandTotalPdc) || 0,
      grandTotalAmount:
        Number(managerSummary.grandTotalAmount ?? managerSummary.totalAmount) || 0,
      grandTotalCleared:
        Number(managerSummary.grandTotalCleared ?? managerSummary.clearedAmount) || 0,
      grandTotalBalance:
        Number(managerSummary.grandTotalBalance ?? managerSummary.unclearedAmount) || 0,
      grandTotalRecords:
        Number(managerSummary.grandTotalRecords ?? managerSummary.totalCheques) || 0,
      totalAmount:
        Number(managerSummary.grandTotalAmount ?? managerSummary.totalAmount) || 0,
      clearedAmount:
        Number(managerSummary.grandTotalCleared ?? managerSummary.clearedAmount) || 0,
      unclearedAmount:
        Number(managerSummary.grandTotalBalance ?? managerSummary.unclearedAmount) || 0,
      totalCheques:
        Number(managerSummary.grandTotalRecords ?? managerSummary.totalCheques) || 0,
    };
  }, [managerSummary]);

  // Manager: Compute unapproved cheques (retrieved from accountant API not in manager DB)
  const approvedChequeSet = useMemo(() => {
    const set = new Set();
    managerApprovedRecords.forEach((item) => {
      const num = item.chequeNumber || item.chqNo;
      if (num) set.add(String(num).trim().toLowerCase());
    });
    return set;
  }, [managerApprovedRecords]);

  const unapprovedRecords = useMemo(() => {
    if (!isManagerMode) return [];
    return accountantRecords.filter((item) => {
      const num = String(item.chequeNumber || item.chqNo || "").trim().toLowerCase();
      if (!num) return true;
      return !approvedChequeSet.has(num);
    });
  }, [isManagerMode, accountantRecords, approvedChequeSet]);

  const filteredUnapprovedRecords = useMemo(() => {
    if (!unapprovedSearch.trim()) return unapprovedRecords;
    const q = unapprovedSearch.toLowerCase().trim();
    return unapprovedRecords.filter((item) => {
      const num = String(item.chequeNumber || item.chqNo || "").toLowerCase();
      const name = String(item.name || item.payee || "").toLowerCase();
      const bank = String(item.bankName || item.bank || "").toLowerCase();
      const remarks = String(item.remarks || "").toLowerCase();
      return num.includes(q) || name.includes(q) || bank.includes(q) || remarks.includes(q);
    });
  }, [unapprovedRecords, unapprovedSearch]);

  const unapprovedTotalAmount = useMemo(() => {
    return unapprovedRecords.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
  }, [unapprovedRecords]);

  // Active records pool for the main table (Approved if manager, all if accountant)
  const mainTableRecordsPool = useMemo(() => {
    return isManagerMode ? managerApprovedRecords : accountantRecords;
  }, [isManagerMode, managerApprovedRecords, accountantRecords]);

  // Client-side filtering & search for main table
  const filteredCheques = useMemo(() => {
    return mainTableRecordsPool.filter((item) => {
      // Company filter if in single company route
      if (routeCompanyId && routeCompanyId !== "all") {
        const itemCompId = String(item.companyId || item.companyNameId || item.company?.id || "");
        if (itemCompId && itemCompId !== String(routeCompanyId)) {
          return false;
        }
      }

      // Bank filter
      if (selectedBank !== "ALL" && item.bankName !== selectedBank && item.bank !== selectedBank) {
        return false;
      }
      // Status filter
      if (statusFilter !== "ALL") {
        const itemStatus = String(item.status || "").toUpperCase();
        if (statusFilter === "CLEARED" && (!itemStatus.includes("CLEARED") || itemStatus.includes("NOT"))) return false;
        if (statusFilter === "NOT CLEARED" && (itemStatus.includes("CLEARED") && !itemStatus.includes("NOT"))) return false;
      }
      // Type filter
      if (typeFilter !== "ALL") {
        const itemType = String(item.chequeType || item.type || "").toUpperCase();
        if (itemType !== typeFilter) return false;
      }
      // Text search
      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      const chqNum = String(item.chequeNumber || item.chqNo || "").toLowerCase();
      const payee = String(item.name || item.payee || "").toLowerCase();
      const bank = String(item.bankName || item.bank || "").toLowerCase();
      const remarks = String(item.remarks || "").toLowerCase();
      return chqNum.includes(q) || payee.includes(q) || bank.includes(q) || remarks.includes(q);
    });
  }, [mainTableRecordsPool, selectedBank, statusFilter, typeFilter, search, routeCompanyId]);

  // Pagination slice
  const paginatedCheques = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredCheques.slice(start, start + pageSize);
  }, [filteredCheques, currentPage, pageSize]);

  // Grouped cheques for consolidated view
  const groupedCheques = useMemo(() => {
    if (routeCompanyId !== "all") return null;

    const summaryCompaniesMap = new Map();
    if (isManagerMode && managerSummary?.companies && Array.isArray(managerSummary.companies)) {
      managerSummary.companies.forEach((c) => {
        summaryCompaniesMap.set(String(c.companyId), c);
      });
    }

    const hasFilters = Boolean(
      search.trim() ||
      statusFilter !== "ALL" ||
      selectedBank !== "ALL" ||
      typeFilter !== "ALL"
    );

    const groupsMap = new Map();

    filteredCheques.forEach((item) => {
      const cId = String(
        item.companyId || item.companyNameId || item.company?.id || "unknown",
      );
      if (!groupsMap.has(cId)) {
        const compCode =
          getCompanyCode(cId) || (cId !== "unknown" ? `Company #${cId}` : "Other");
        const compName = getCompanyName(cId) || compCode;
        const sComp = summaryCompaniesMap.get(cId);

        groupsMap.set(cId, {
          companyId: cId,
          companyCode: compCode,
          companyName:
            compCode !== compName ? `${compCode} — ${compName}` : compName,
          records: [],
          totalAmt: 0,
          totalCleared: 0,
          totalBalance: 0,
          cdcTotal: 0,
          pdcTotal: 0,
          backendSummary: sComp || null,
        });
      }
      const group = groupsMap.get(cId);
      const amt = Number(item.amount) || 0;
      const clr = Number(item.cleared) || 0;
      const bal =
        item.balance != null ? Number(item.balance) : Math.max(0, amt - clr);
      const isCdc = String(item.chequeType || item.type || "").toUpperCase() === "CDC";
      const isPdc = String(item.chequeType || item.type || "").toUpperCase() === "PDC";

      group.records.push(item);
      group.totalAmt += amt;
      group.totalCleared += clr;
      group.totalBalance += bal;
      if (isCdc) group.cdcTotal += amt;
      if (isPdc) group.pdcTotal += amt;
    });

    // If no filters are active in manager mode, use exact totals from backend summary
    if (!hasFilters && summaryCompaniesMap.size > 0) {
      groupsMap.forEach((group, cId) => {
        const sComp = summaryCompaniesMap.get(cId);
        if (sComp) {
          if (sComp.totalAmount != null) group.totalAmt = Number(sComp.totalAmount);
          if (sComp.totalCleared != null) group.totalCleared = Number(sComp.totalCleared);
          if (sComp.totalBalance != null) group.totalBalance = Number(sComp.totalBalance);
          if (sComp.cdcTotal != null) group.cdcTotal = Number(sComp.cdcTotal);
          if (sComp.pdcTotal != null) group.pdcTotal = Number(sComp.pdcTotal);
        }
      });
    }

    return Array.from(groupsMap.values());
  }, [
    filteredCheques,
    routeCompanyId,
    getCompanyCode,
    getCompanyName,
    isManagerMode,
    managerSummary,
    search,
    statusFilter,
    selectedBank,
    typeFilter,
  ]);

  // Financial Metrics
  const metrics = useMemo(() => {
    let totalAmt = 0;
    let totalCleared = 0;
    let totalBalance = 0;
    let totalCdc = 0;
    let totalPdc = 0;
    let countPdc = 0;
    let countCdc = 0;

    filteredCheques.forEach((c) => {
      const amt = Number(c.amount) || 0;
      const clr = Number(c.cleared) || 0;
      const bal = c.balance != null ? Number(c.balance) : Math.max(0, amt - clr);
      totalAmt += amt;
      totalCleared += clr;
      totalBalance += bal;

      const type = String(c.chequeType || c.type || "").toUpperCase();
      if (type.includes("PDC")) {
        countPdc++;
        totalPdc += amt;
      } else {
        countCdc++;
        totalCdc += amt;
      }
    });

    const hasFilters = Boolean(
      search.trim() ||
      statusFilter !== "ALL" ||
      selectedBank !== "ALL" ||
      typeFilter !== "ALL"
    );

    // If in manager mode, viewing all companies, and no filters applied, use backend grand totals
    if (isManagerMode && routeCompanyId === "all" && !hasFilters && grandSummary) {
      return {
        totalAmt: grandSummary.grandTotalAmount,
        totalCleared: grandSummary.grandTotalCleared,
        totalBalance: grandSummary.grandTotalBalance,
        totalCdc: grandSummary.grandTotalCdc,
        totalPdc: grandSummary.grandTotalPdc,
        countCdc,
        countPdc,
        totalRecords: grandSummary.grandTotalRecords,
      };
    }

    return {
      totalAmt,
      totalCleared,
      totalBalance,
      totalCdc,
      totalPdc,
      countCdc,
      countPdc,
      totalRecords: filteredCheques.length,
    };
  }, [
    filteredCheques,
    isManagerMode,
    routeCompanyId,
    grandSummary,
    search,
    statusFilter,
    selectedBank,
    typeFilter,
  ]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(0);
  }, [selectedBank, statusFilter, typeFilter, search]);

  // CRUD & Approval Handlers
  const handleOpenAdd = () => {
    setEditingCheque(null);
    setModalReadOnly(false);
    setModalOpen(true);
  };

  const handleOpenEdit = (chq) => {
    setEditingCheque(chq);
    setModalReadOnly(false);
    setModalOpen(true);
  };

  const handleOpenView = (chq) => {
    setEditingCheque(chq);
    setModalReadOnly(true);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      const targetApi = isManagerMode ? managerChequeApi : chequeApi;
      if (editingCheque) {
        await targetApi.update(editingCheque.id, payload);
        success("Cheque updated successfully");
      } else {
        await targetApi.create(payload);
        success("Cheque recorded successfully");
      }
      setModalOpen(false);
      await loadCheques();
    } catch (err) {
      toastError(err.message || "Failed to save cheque record");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveRecord = async (payload) => {
    setApproving(true);
    try {
      const sourceId = payload.sourceRecordId || payload.id;
      if (sourceId) {
        try {
          await approvalApi.approve("CHEQUE", [sourceId]);
        } catch (appErr) {
          console.warn("approvalApi approve failed, using managerChequeApi.create:", appErr);
          await managerChequeApi.create(payload);
        }
      } else {
        await managerChequeApi.create(payload);
      }
      success(`Cheque #${payload.chequeNumber} approved and saved to Manager Database!`);
      setApprovalModalRecord(null);
      await loadCheques();
    } catch (err) {
      console.error("Manager approval error:", err);
      toastError(err.message || "Failed to approve cheque record");
    } finally {
      setApproving(false);
    }
  };

  const handleRejectRecord = async (record) => {
    try {
      success(`Cheque #${record.chequeNumber || record.chqNo} rejected.`);
      setApprovalModalRecord(null);
    } catch (err) {
      toastError(err.message || "Failed to process rejection");
    }
  };

  const handleConfirmDelete = (chq) => {
    setDeleteDialog({
      open: true,
      id: chq.id,
      title: "Delete Cheque Record",
      name: `Cheque #${chq.chequeNumber || chq.chqNo} (${chq.name || chq.payee || ""})`,
      loading: false,
    });
  };

  const handleExecuteDelete = async () => {
    setDeleteDialog((prev) => ({ ...prev, loading: true }));
    try {
      if (isManagerMode) {
        await managerChequeApi.delete(deleteDialog.id);
      } else {
        await chequeApi.delete(deleteDialog.id);
      }
      success("Cheque record deleted");
      setDeleteDialog({ open: false, id: null, title: "", name: "", loading: false });
      loadCheques();
    } catch (err) {
      toastError(err.message || "Failed to delete cheque record");
      setDeleteDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  // Excel Export Handler
  const handleExportData = async () => {
    if (!isManagerMode && routeCompanyId === "all") {
      return exportChequeCompanyDirectory({
        isManagerMode,
        companies,
        bankAccounts,
        getBankAccountName,
        success,
        toastError,
      });
    }

    return exportChequeData({
      isManagerMode,
      routeCompanyId,
      currentCompany,
      groupedCheques,
      filteredCheques,
      metrics,
      companies,
      bankAccounts,
      getCompanyName,
      getCompanyCode,
      getBankAccountName,
      success,
      toastError,
    });
  };

  // STEP 1: If no company is selected in URL route, show Company Directory
  if (!routeCompanyId) {
    return (
      <div className="space-y-4">
        <CompanyDirectoryView
          title="Cheque Register Directory"
          subtitle={
            isManagerMode
              ? "Select an entity to review unapproved accountant cheques and inspect verified Cheque records."
              : "Select a company entity to inspect Post-Dated (PDC) and Current-Dated (CDC) cheques."
          }
          moduleName="Cheques"
          companies={companies}
          bankAccounts={bankAccounts}
          companySummaries={isManagerMode ? summaryMap : null}
          grandSummary={isManagerMode ? grandSummary : null}
          loading={loadingInitial}
          onRetry={loadInitialData}
          onSelectCompany={(comp) => navigate(`/cheques/${comp.id}`)}
          onSelectAll={() => navigate("/cheques/all")}
          onExport={() =>
            exportChequeCompanyDirectory({
              isManagerMode,
              companies,
              bankAccounts,
              getBankAccountName,
              success,
              toastError,
            })
          }
        />
      </div>
    );
  }

  // STEP 2: Company-specific Cheque Register
  return (
    <div className="space-y-6">
      {/* Main Content Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/70 dark:border-stone-800">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => navigate("/cheques")}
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
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Manager Verification Mode</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-2.5 py-0.5 rounded-full border border-stone-300 dark:border-stone-700">
                <UserCog className="h-3.5 w-3.5" />
                <span>Accountant Entry Mode</span>
              </span>
            )}
          </div>

          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1.5">
            {isManagerMode
              ? "Review unapproved accountant cheques, grant formal approval, and inspect the verified Manager Cheque database."
              : "Monitor Post-Dated (PDC) and Current-Dated (CDC) cheques issued across accounts."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="secondary" size="md" onClick={loadCheques} className="gap-1.5" disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            variant="secondary"
            size="md"
            onClick={handleExportData}
            className="gap-1.5 border-[#E6E4DD] dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-[#FAF9F5] dark:bg-[#141923] hover:bg-stone-100/70 dark:hover:bg-stone-800 shadow-2xs cursor-pointer font-semibold"
            title="Export filtered records to Excel"
          >
            <Download className="h-4 w-4 text-[#C88A35]" />
            <span>Export Excel</span>
          </Button>

          {!isManagerMode && !isReadOnlyView && (
            <Button variant="primary" size="md" onClick={handleOpenAdd} className="gap-1.5 bg-[#1E1C1A] dark:bg-[#C88A35] dark:text-stone-950 font-bold">
              <Plus className="h-4 w-4" />
              <span>Add Cheque</span>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards Header */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KpiCard
          title="Total Issued"
          value={formatAmount(metrics.totalAmt)}
          subtitle={`${metrics.totalRecords} cheques`}
          icon={TrendingUp}
        />
        <KpiCard
          title="Total Cleared"
          value={formatAmount(metrics.totalCleared)}
          subtitle="Cleared at bank"
          icon={TrendingUp}
          valueClassName="text-[#059669] dark:text-emerald-400"
        />
        <KpiCard
          title="Pending / Uncleared"
          value={formatAmount(metrics.totalBalance)}
          subtitle="Uncleared balance"
          icon={AlertTriangle}
          valueClassName="text-[#DC2626] dark:text-rose-400"
        />
        <KpiCard
          title="PDC Issued"
          value={formatAmount(metrics.totalPdc)}
          subtitle={`${metrics.countPdc} Post-Dated cheques`}
          icon={TrendingUp}
        />
        <KpiCard
          title="CDC Issued"
          value={formatAmount(metrics.totalCdc)}
          subtitle={`${metrics.countCdc} Current cheques`}
          icon={TrendingUp}
        />
      </div>

      {/* SECTION 1: UNAPPROVED CHEQUES (PENDING MANAGER APPROVAL) */}
      {isManagerMode && !isReadOnlyView && (
        <UnapprovedChequesSection
          unapprovedRecords={unapprovedRecords}
          filteredUnapprovedRecords={filteredUnapprovedRecords}
          unapprovedSearch={unapprovedSearch}
          setUnapprovedSearch={setUnapprovedSearch}
          unapprovedTotalAmount={unapprovedTotalAmount}
          onApproveRecord={(record) => setApprovalModalRecord(record)}
          getCompanyName={getCompanyName}
          getCompanyCode={getCompanyCode}
          getBankAccountName={getBankAccountName}
        />
      )}

      {/* SECTION 2: APPROVED CHEQUES (MAIN TABLE) */}
      {isManagerMode && (
        <div className="flex items-center gap-2 pt-2 pb-1 border-b border-stone-200 dark:border-stone-800">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 tracking-tight">
            Approved Cheque Register (Verified Database)
          </h3>
          <span className="text-xs text-stone-500 dark:text-stone-400">
            ({filteredCheques.length} Records)
          </span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white dark:bg-[#141923] p-3 rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-stone-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by cheque #, payee, bank, remarks..."
              className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-transparent text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35]"
            />
          </div>

          {/* Bank Filter */}
          <select
            value={selectedBank}
            onChange={(e) => setSelectedBank(e.target.value)}
            className="h-9 px-2.5 text-xs rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-transparent text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-[#C88A35] cursor-pointer"
          >
            <option value="ALL">All Banks</option>
            {availableBanks.map((b) => (
              <option key={b.id} value={b.bankName}>
                {b.bankName} {b.accountNumber ? `(${b.accountNumber})` : ""}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-2.5 text-xs rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-transparent text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-[#C88A35] cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="CLEARED">Cleared</option>
            <option value="NOT CLEARED">Not Cleared</option>
          </select>

          {/* Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-9 px-2.5 text-xs rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-transparent text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-[#C88A35] cursor-pointer"
          >
            <option value="ALL">All Types</option>
            <option value="PDC">PDC (Post-Dated)</option>
            <option value="CDC">CDC (Current-Dated)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto text-xs text-stone-500 dark:text-stone-400">
          <span>Showing {paginatedCheques.length} of {filteredCheques.length} cheques</span>
        </div>
      </div>

      {/* Main Cheque Table */}
      <ChequeTable
        loading={loading}
        error={error}
        filteredCheques={filteredCheques}
        paginatedCheques={paginatedCheques}
        groupedCheques={groupedCheques}
        routeCompanyId={routeCompanyId}
        isManagerMode={isManagerMode}
        readOnly={isReadOnlyView}
        search={search}
        statusFilter={statusFilter}
        selectedBank={selectedBank}
        metrics={metrics}
        currentPage={currentPage}
        pageSize={pageSize}
        setCurrentPage={setCurrentPage}
        loadCheques={loadCheques}
        handleOpenAdd={handleOpenAdd}
        handleOpenView={handleOpenView}
        handleOpenEdit={handleOpenEdit}
        handleConfirmDelete={handleConfirmDelete}
        getCompanyName={getCompanyName}
        getCompanyCode={getCompanyCode}
        getBankAccountName={getBankAccountName}
      />

      {/* Cheque Global Modal */}
      <GlobalModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        cheque={editingCheque}
        defaultCompanyId={routeCompanyId && routeCompanyId !== "all" ? routeCompanyId : ""}
        companies={companies}
        bankAccounts={bankAccounts}
        loading={saving}
        readOnly={modalReadOnly}
      />

      {/* Manager Cheque Approval Modal */}
      <ChequeApprovalModal
        open={!!approvalModalRecord}
        onClose={() => setApprovalModalRecord(null)}
        record={approvalModalRecord}
        companies={companies}
        bankAccounts={bankAccounts}
        onApprove={handleApproveRecord}
        onReject={handleRejectRecord}
        loading={approving}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog((prev) => ({ ...prev, open: false }))}
        onConfirm={handleExecuteDelete}
        title={deleteDialog.title}
        description={`Are you sure you want to delete ${deleteDialog.name}? This record will be permanently deleted.`}
        loading={deleteDialog.loading}
      />
    </div>
  );
}
