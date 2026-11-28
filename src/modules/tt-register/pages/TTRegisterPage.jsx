import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  RefreshCw,
  Send,
  ArrowLeft,
  Building2,
  Download,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { ttApi } from "../api/tt.api";
import { managerTtApi, extractTtRecords } from "../api/managerTt.api";
import { masterApi } from "../../register-master/api/master.api";
import { Button } from "../../../shared/components/ui/Button";
import { ConfirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { TTModal } from "../components/TTModal";
import { TTApprovalModal } from "../components/TTApprovalModal";
import { CompanyDirectoryView } from "../../../shared/components/company/CompanyDirectoryView";
import { formatAmount } from "../../../shared/utils/formatCurrency";
import { useAuth } from "../../auth/hooks/useAuth";
import UnapprovedTTSection from "../components/UnapprovedTTSection";
import TTTable from "../components/TTTable";
import {
  exportTTData,
  exportTTCompanyDirectory,
} from "../utils/ttExportToExcel";

export function TTRegisterPage() {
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

  // Data states
  const [accountantRecords, setAccountantRecords] = useState([]);
  const [managerApprovedRecords, setManagerApprovedRecords] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Approval modal state
  const [approvalModalRecord, setApprovalModalRecord] = useState(null);
  const [approving, setApproving] = useState(false);

  // Filters for Approved table / Accountant table
  const [selectedBank, setSelectedBank] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 25;

  // Filter for Unapproved section
  const [unapprovedSearch, setUnapprovedSearch] = useState("");

  // Modals for CRUD
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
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

  // Load initial companies and bank accounts
  const loadInitialData = useCallback(async () => {
    setLoadingInitial(true);
    try {
      const [comps, banksRes] = await Promise.all([
        masterApi.getCompanies(),
        masterApi.getBankAccounts({ page: 0, size: 200 }),
      ]);
      setCompanies(Array.isArray(comps) ? comps : []);
      setBankAccounts(
        Array.isArray(banksRes) ? banksRes : banksRes?.content || [],
      );
    } catch (err) {
      console.error(err);
      toastError(err.message || "Failed to load companies or bank accounts");
    } finally {
      setLoadingInitial(false);
    }
  }, [toastError]);

  // Load TTs for selected company
  const loadTTs = useCallback(async () => {
    if (!routeCompanyId) return;

    setLoading(true);
    setError(null);
    try {
      if (isManagerMode) {
        const [approvedRes, rawRes] = await Promise.all([
          routeCompanyId !== "all"
            ? managerTtApi.getByCompany(routeCompanyId, {
                page: 0,
                size: 200,
                sort: "id,desc",
              })
            : managerTtApi.getAll({ page: 0, size: 200, sort: "id,desc" }),
          routeCompanyId !== "all"
            ? ttApi.getByCompany(routeCompanyId, {
                page: 0,
                size: 200,
                sort: "id,desc",
              })
            : ttApi.getAll({ page: 0, size: 200, sort: "id,desc" }),
        ]);

        const approvedList = extractTtRecords(approvedRes);
        const rawList = extractTtRecords(rawRes);

        setManagerApprovedRecords(approvedList);
        setAccountantRecords(rawList);
      } else {
        let data;
        if (routeCompanyId !== "all") {
          data = await ttApi.getByCompany(routeCompanyId, {
            page: 0,
            size: 200,
            sort: "id,desc",
          });
        } else {
          data = await ttApi.getAll({ page: 0, size: 200, sort: "id,desc" });
        }
        setAccountantRecords(extractTtRecords(data));
      }
    } catch (err) {
      const msg =
        err.message || "Unable to sync with the banking server right now.";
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
      loadTTs();
    }
  }, [routeCompanyId, loadTTs]);

  // Current company entity
  const currentCompany = useMemo(() => {
    if (!routeCompanyId || routeCompanyId === "all") return null;
    return (
      companies.find((c) => String(c.id) === String(routeCompanyId)) || null
    );
  }, [companies, routeCompanyId]);

  // Fast Bank Map
  const bankMap = useMemo(() => {
    const map = {};
    bankAccounts.forEach((b) => {
      map[b.id] = b;
    });
    return map;
  }, [bankAccounts]);

  // Fast Company Map
  const companyMap = useMemo(() => {
    const map = {};
    companies.forEach((c) => {
      map[c.id] = c;
      if (c.code) map[c.code] = c;
      if (c.name) map[c.name] = c;
    });
    return map;
  }, [companies]);

  // Helper to extract company info from TT record
  const getCompanyInfo = useCallback(
    (item) => {
      const rawComp =
        item.companyNameId ||
        item.companyCode ||
        item.companyId ||
        item.company?.id;
      const matched =
        companyMap[rawComp] ||
        companies.find(
          (c) =>
            String(c.id) === String(rawComp) ||
            String(c.code).toLowerCase() === String(rawComp).toLowerCase() ||
            String(c.name).toLowerCase() === String(rawComp).toLowerCase(),
        );

      const code = matched?.code || item.companyCode || rawComp || "—";
      const name = matched?.name || item.companyName || code;
      const full =
        matched?.businessEntity ||
        (code !== name ? `${code} — ${name}` : name);

      return {
        companyId: matched?.id || rawComp,
        companyCode: code,
        companyName: name,
        fullCompanyName: full,
      };
    },
    [companyMap, companies],
  );

  // Available banks for current company
  const availableBanks = useMemo(() => {
    if (!routeCompanyId || routeCompanyId === "all") return bankAccounts;
    return bankAccounts.filter((b) => {
      const cId = b.companyId || b.company?.id;
      return String(cId) === String(routeCompanyId);
    });
  }, [bankAccounts, routeCompanyId]);

  // Manager: Compute unapproved vouchers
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
      if (!item.bpv) return true;
      return !approvedBpvSet.has(String(item.bpv).trim().toLowerCase());
    });
  }, [isManagerMode, accountantRecords, approvedBpvSet]);

  const filteredUnapprovedRecords = useMemo(() => {
    if (!unapprovedSearch.trim()) return unapprovedRecords;
    const q = unapprovedSearch.toLowerCase().trim();
    return unapprovedRecords.filter((item) => {
      const bpv = String(item.bpv || "").toLowerCase();
      const sup = String(item.supplierName || "").toLowerCase();
      const bank = String(
        item.bankName ||
          (item.bankAccountId ? bankMap[item.bankAccountId]?.bankName : "") ||
          "",
      ).toLowerCase();
      const rem = String(item.remarks || "").toLowerCase();
      return (
        bpv.includes(q) || sup.includes(q) || bank.includes(q) || rem.includes(q)
      );
    });
  }, [unapprovedRecords, unapprovedSearch, bankMap]);

  // Main table records pool (Approved records if Manager, raw records if Accountant)
  const mainRecordsPool = useMemo(() => {
    return isManagerMode ? managerApprovedRecords : accountantRecords;
  }, [isManagerMode, managerApprovedRecords, accountantRecords]);

  // Client-side filtering & search for main table
  const filteredMainRecords = useMemo(() => {
    return mainRecordsPool.filter((item) => {
      if (routeCompanyId && routeCompanyId !== "all") {
        const itemCompId =
          item.companyNameId ||
          item.companyId ||
          item.companyCode ||
          item.company?.id;
        if (itemCompId && String(itemCompId) !== String(routeCompanyId)) {
          const comp = companyMap[itemCompId];
          if (!comp || String(comp.id) !== String(routeCompanyId)) {
            return false;
          }
        }
      }

      if (selectedBank !== "ALL") {
        const bId = item.bankAccountId;
        const bName = item.bankName || (bId ? bankMap[bId]?.bankName : null);
        if (bName !== selectedBank && String(bId) !== String(selectedBank)) {
          return false;
        }
      }

      if (statusFilter !== "ALL") {
        const isCleared = !!item.clearedDate;
        if (statusFilter === "CLEARED" && !isCleared) return false;
        if (statusFilter === "UNCLEARED" && isCleared) return false;
      }

      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      const bpv = String(item.bpv || "").toLowerCase();
      const sup = String(item.supplierName || "").toLowerCase();
      const bank = String(
        item.bankName ||
          (item.bankAccountId ? bankMap[item.bankAccountId]?.bankName : "") ||
          "",
      ).toLowerCase();
      const rem = String(item.remarks || "").toLowerCase();
      return (
        bpv.includes(q) || sup.includes(q) || bank.includes(q) || rem.includes(q)
      );
    });
  }, [
    mainRecordsPool,
    selectedBank,
    statusFilter,
    search,
    bankMap,
    routeCompanyId,
    companyMap,
  ]);

  // Pagination slice
  const paginatedMainRecords = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredMainRecords.slice(start, start + pageSize);
  }, [filteredMainRecords, currentPage, pageSize]);

  // Grouped records for consolidated view
  const groupedMainRecords = useMemo(() => {
    if (routeCompanyId !== "all") return null;

    const groupsMap = new Map();

    filteredMainRecords.forEach((item) => {
      const compInfo = getCompanyInfo(item);
      const cId = String(compInfo.companyId || "unknown");

      if (!groupsMap.has(cId)) {
        groupsMap.set(cId, {
          companyId: cId,
          companyCode: compInfo.companyCode,
          companyName: compInfo.companyName,
          fullCompanyName: compInfo.fullCompanyName,
          records: [],
          totalAmount: 0,
          clearedAmount: 0,
          unclearedAmount: 0,
        });
      }

      const grp = groupsMap.get(cId);
      const amt = Number(item.amount) || 0;
      grp.records.push(item);
      grp.totalAmount += amt;
      if (item.clearedDate) {
        grp.clearedAmount += amt;
      } else {
        grp.unclearedAmount += amt;
      }
    });

    return Array.from(groupsMap.values());
  }, [filteredMainRecords, routeCompanyId, getCompanyInfo]);

  // Summary Metrics
  const mainMetrics = useMemo(() => {
    const totalAmount = filteredMainRecords.reduce(
      (acc, c) => acc + (Number(c.amount) || 0),
      0,
    );
    const cleared = filteredMainRecords.filter((c) => !!c.clearedDate);
    const uncleared = filteredMainRecords.filter((c) => !c.clearedDate);
    const clearedAmount = cleared.reduce(
      (acc, c) => acc + (Number(c.amount) || 0),
      0,
    );
    const unclearedAmount = uncleared.reduce(
      (acc, c) => acc + (Number(c.amount) || 0),
      0,
    );
    const ratio = totalAmount > 0 ? (clearedAmount / totalAmount) * 100 : 0;

    return {
      totalAmount,
      clearedCount: cleared.length,
      unclearedCount: uncleared.length,
      clearedAmount,
      unclearedAmount,
      ratio,
    };
  }, [filteredMainRecords]);

  // Handlers for CRUD
  const handleOpenAdd = () => {
    setEditingRecord(null);
    setModalReadOnly(false);
    setModalOpen(true);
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
      const targetApi = isManagerMode ? managerTtApi : ttApi;
      if (editingRecord) {
        await targetApi.update(editingRecord.id, payload);
        success("TT voucher updated successfully");
      } else {
        await targetApi.create(payload);
        success("TT voucher recorded successfully");
      }
      setModalOpen(false);
      await loadTTs();
    } catch (err) {
      toastError(err.message || "Failed to save TT record");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = (rec) => {
    setDeleteDialog({
      open: true,
      id: rec.id,
      title: isManagerMode
        ? "Delete Verified TT Record"
        : "Delete TT Record",
      name: `${rec.bpv} (${rec.supplierName})`,
      loading: false,
    });
  };

  const handleExecuteDelete = async () => {
    setDeleteDialog((prev) => ({ ...prev, loading: true }));
    try {
      if (isManagerMode) {
        await managerTtApi.delete(deleteDialog.id);
        success("Manager TT record removed");
      } else {
        await ttApi.delete(deleteDialog.id);
        success("TT record removed");
      }
      setDeleteDialog({
        open: false,
        id: null,
        title: "",
        name: "",
        loading: false,
      });
      loadTTs();
    } catch (err) {
      toastError(err.message || "Failed to delete record");
      setDeleteDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  // Manager Approval & Rejection Handlers
  const handleApproveRecord = async (payload) => {
    setApproving(true);
    try {
      await managerTtApi.create(payload);
      success(
        `TT Transfer #${payload.bpv} approved and saved to Manager Database!`,
      );
      setApprovalModalRecord(null);
      await loadTTs();
    } catch (err) {
      console.error("Manager approval error:", err);
      toastError(err.message || "Failed to approve TT record");
    } finally {
      setApproving(false);
    }
  };

  const handleRejectRecord = async (record) => {
    try {
      success(`TT Transfer #${record.bpv} rejected.`);
      setApprovalModalRecord(null);
    } catch (err) {
      toastError(err.message || "Failed to process rejection");
    }
  };

  // Excel Export Handler
  const handleExportData = async () => {
    if (!isManagerMode && routeCompanyId === "all") {
      return exportTTCompanyDirectory({
        isManagerMode,
        companies,
        bankAccounts,
        bankMap,
        success,
        toastError,
      });
    }

    return exportTTData({
      isManagerMode,
      routeCompanyId,
      currentCompany,
      groupedMainRecords,
      filteredMainRecords,
      mainMetrics,
      bankMap,
      success,
      toastError,
    });
  };

  // STEP 1: Company Directory View
  if (!routeCompanyId) {
    return (
      <div className="space-y-4">
        <CompanyDirectoryView
          title="TT Register Directory"
          subtitle={
            isManagerMode
              ? "Select an entity to review unapproved accountant wire transfers and inspect verified Telegraphic Transfer records."
              : "Select a company entity to inspect wire transfers (TT) and Bank Payment Vouchers (BPV)."
          }
          moduleName="TT Register"
          companies={companies}
          bankAccounts={bankAccounts}
          loading={loadingInitial}
          onRetry={loadInitialData}
          onSelectCompany={(comp) => navigate(`/tt-register/${comp.id}`)}
          onSelectAll={() => navigate("/tt-register/all")}
          onExport={() =>
            exportTTCompanyDirectory({
              isManagerMode,
              companies,
              bankAccounts,
              bankMap,
              success,
              toastError,
            })
          }
        />
      </div>
    );
  }

  // STEP 2: Company-specific TT Register
  return (
    <div className="space-y-6">
      {/* Main Content Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/70 dark:border-stone-800">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => navigate("/tt-register")}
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
                {currentCompany
                  ? `${currentCompany.code} — ${currentCompany.name}`
                  : "Consolidated Group View"}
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
              ? "Review unapproved accountant wire transfers, grant formal manager sign-off, and inspect the verified Manager TT database."
              : "Track telegraphic wire transfers, supplier payments, and BPV clearance records."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="md"
            onClick={loadTTs}
            className="gap-1.5"
            disabled={loading}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </Button>

          <Button
            variant="secondary"
            size="md"
            onClick={handleExportData}
            className="gap-1.5 border-[#E6E4DD] dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-[#FAF9F5] dark:bg-[#141923] hover:bg-stone-100/70 dark:hover:bg-stone-800 shadow-2xs cursor-pointer font-semibold"
            disabled={loading || filteredMainRecords.length === 0}
            title="Export TT register records to Excel / CSV"
          >
            <Download className="h-4 w-4 text-[#C88A35]" />
            <span>Export Excel</span>
          </Button>

          {!isReadOnlyView && (
            <Button
              variant="primary"
              size="md"
              onClick={handleOpenAdd}
              className="gap-1.5 bg-[#1E1C1A] dark:bg-[#C88A35] dark:text-stone-950 font-bold cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{isManagerMode ? "Add Manager TT" : "Record TT"}</span>
            </Button>
          )}
        </div>
      </div>

      {/* SECTION 1: UNAPPROVED TT REGISTERS (AWAITING MANAGER APPROVAL) */}
      {isManagerMode && !isReadOnlyView && (
        <UnapprovedTTSection
          unapprovedRecords={unapprovedRecords}
          filteredUnapprovedRecords={filteredUnapprovedRecords}
          unapprovedSearch={unapprovedSearch}
          setUnapprovedSearch={setUnapprovedSearch}
          bankMap={bankMap}
          getCompanyInfo={getCompanyInfo}
          onApproveRecord={(rec) => setApprovalModalRecord(rec)}
        />
      )}

      {/* SECTION 2: APPROVED TT REGISTERS (MAIN TABLE) */}
      <div className="space-y-4">
        {isManagerMode && (
          <div className="flex items-center gap-2 pt-2 pb-1 border-b border-stone-200 dark:border-stone-800">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 tracking-tight">
              Approved Wire Transfers (Verified Database)
            </h3>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              ({filteredMainRecords.length} Records)
            </span>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="p-3 bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Bank Filter */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                Bank Account
              </label>
              <select
                value={selectedBank}
                onChange={(e) => {
                  setSelectedBank(e.target.value);
                  setCurrentPage(0);
                }}
                className="w-full h-8.5 rounded-md border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] px-2.5 text-xs text-stone-800 dark:text-stone-200 font-medium focus:outline-hidden focus:border-[#C88A35]"
              >
                <option value="ALL">All Banks ({availableBanks.length})</option>
                {availableBanks.map((b) => (
                  <option key={b.id} value={b.bankName}>
                    {b.bankName} {b.accountNumber ? `(${b.accountNumber})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                Transfer Status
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
                <option value="CLEARED">Cleared Only</option>
                <option value="UNCLEARED">Uncleared Only</option>
              </select>
            </div>

            {/* Search */}
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                Search
              </label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search BPV #, supplier, bank, remarks..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(0);
                  }}
                  className="w-full h-8.5 pl-8 pr-2.5 rounded-md border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] text-xs text-stone-800 dark:text-stone-200 placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Main TT Table */}
        <TTTable
          loading={loading}
          error={error}
          filteredMainRecords={filteredMainRecords}
          paginatedMainRecords={paginatedMainRecords}
          groupedMainRecords={groupedMainRecords}
          routeCompanyId={routeCompanyId}
          isManagerMode={isManagerMode}
          readOnly={isReadOnlyView}
          bankMap={bankMap}
          getCompanyInfo={getCompanyInfo}
          mainMetrics={mainMetrics}
          currentPage={currentPage}
          pageSize={pageSize}
          setCurrentPage={setCurrentPage}
          loadTTs={loadTTs}
          handleOpenAdd={handleOpenAdd}
          handleOpenView={handleOpenView}
          handleOpenEdit={handleOpenEdit}
          handleConfirmDelete={handleConfirmDelete}
        />
      </div>

      {/* Standard TT Modal (Accountant CRUD or Manager Edit) */}
      <TTModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        record={editingRecord}
        initialData={editingRecord}
        ttRecord={editingRecord}
        defaultCompanyId={
          routeCompanyId && routeCompanyId !== "all" ? routeCompanyId : ""
        }
        companies={companies}
        bankAccounts={bankAccounts}
        loading={saving}
        readOnly={modalReadOnly}
      />

      {/* Manager Approval Modal */}
      <TTApprovalModal
        open={!!approvalModalRecord}
        onClose={() => setApprovalModalRecord(null)}
        record={approvalModalRecord}
        companies={companies}
        bankAccounts={bankAccounts}
        onApprove={handleApproveRecord}
        onReject={handleRejectRecord}
        loading={approving}
      />

      {/* Delete Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog((prev) => ({ ...prev, open: false }))}
        onConfirm={handleExecuteDelete}
        title={deleteDialog.title}
        description={`Are you sure you want to delete TT voucher ${deleteDialog.name}?`}
        loading={deleteDialog.loading}
      />
    </div>
  );
}
