import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  CalendarClock,
  Car,
  Pencil,
  Trash2,
  Download,
  AlertTriangle,
  AlertCircle,
  Clock,
  ShieldCheck,
  UserCog,
  FileCheck2,
  Building2,
  CheckCircle2,
} from "lucide-react";
import { siApi } from "../api/si.api";
import { managerSiApi } from "../api/managerSi.api";
import { masterApi } from "../../register-master/api/master.api";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";
import { Loader } from "../../../shared/components/feedback/Loader";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { ConfirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { Pagination } from "../../../shared/components/tables/Pagination";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { KpiCard } from "../../../shared/components/ui/KpiCard";
import { SIModal } from "../components/SIModal";
import { formatAmount, formatCurrency } from "../../../shared/utils/formatCurrency";
import { formatDate, formatDateTime } from "../../../shared/utils/formatDate";
import { exportSingleTableToExcel } from "../../../shared/utils/exportToExcel";
import { cn } from "../../../shared/utils/cn";
import { useAuth } from "../../auth/hooks/useAuth";
import { getEmiDueInfo, getMaturityInfo } from "../../../shared/context/NotificationContext";

/**
 * Checks if an EMI day (1-31) falls within the next 5 days from today
 */
function isEmiDueSoon(emiDateStr) {
  if (!emiDateStr) return false;
  const day = parseInt(String(emiDateStr).replace(/\D/g, ""), 10);
  if (isNaN(day) || day < 1 || day > 31) return false;
  const today = new Date();
  const currentDay = today.getDate();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

  let diff = day - currentDay;
  if (diff < 0) {
    diff += daysInMonth;
  }
  return diff >= 0 && diff <= 5;
}

/**
 * Extracts and flattens loan records from the API response
 */
function extractLoans(data) {
  if (!data) return [];
  if (Array.isArray(data)) {
    if (data.length > 0 && Array.isArray(data[0].loans)) {
      return data.flatMap((group) =>
        (group.loans || []).map((loan) => ({
          ...loan,
          companyNameId: loan.companyNameId || group.companyNameId,
        }))
      );
    }
    if (data.length > 0 && Array.isArray(data[0].records)) {
      return data.flatMap((group) =>
        (group.records || []).map((loan) => ({
          ...loan,
          companyNameId: loan.companyNameId || group.companyNameId,
        }))
      );
    }
    return data;
  }
  if (data.companies && Array.isArray(data.companies)) {
    return data.companies.flatMap((group) =>
      (group.records || group.loans || []).map((loan) => ({
        ...loan,
        companyNameId: loan.companyNameId || group.companyNameId,
      }))
    );
  }
  if (data.records && Array.isArray(data.records)) {
    return data.records;
  }
  if (data.loans && Array.isArray(data.loans)) {
    return data.loans.map((loan) => ({
      ...loan,
      companyNameId: loan.companyNameId || data.companyNameId,
    }));
  }
  if (data.content && Array.isArray(data.content)) {
    return extractLoans(data.content);
  }
  if (data.id) {
    return [data];
  }
  return [];
}

export function SIAutoDebitPage() {
  const { user, role, isManager, isAdmin, isManagement } = useAuth();
  const roleUpper = String(role || user?.role || "").toUpperCase();
  const userIsManager = isManager || roleUpper === "MANAGER";
  const userIsAdmin = isAdmin || roleUpper === "ADMIN";
  const userIsManagement = isManagement || roleUpper === "MANAGEMENT";

  // Admin and Management view manager-verified database in read-only preview mode (no approvals, no edits)
  const isReadOnlyView = userIsAdmin || userIsManagement;
  const isManagerMode = userIsManager || isReadOnlyView;

  // Data states
  const [records, setRecords] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [selectedCompany, setSelectedCompany] = useState("ALL");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 25;

  // Modals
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

  const loadInitialData = useCallback(async () => {
    try {
      const [comps, banksRes] = await Promise.all([
        masterApi.getCompanies(),
        masterApi.getBankAccounts({ page: 0, size: 200 }),
      ]);
      setCompanies(Array.isArray(comps) ? comps : []);
      setBankAccounts(Array.isArray(banksRes) ? banksRes : banksRes?.content || []);
    } catch (err) {
      console.error(err);
      toastError(err.message || "Failed to load companies or bank accounts");
    }
  }, [toastError]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let data = [];
      if (isManagerMode) {
        // Try Manager SI API first, fallback to standard SI API
        try {
          if (selectedCompany !== "ALL") {
            data = await managerSiApi.getByCompany(selectedCompany);
          } else {
            data = await managerSiApi.getAll();
          }
        } catch (mErr) {
          console.warn("Manager SI API fetch failed, querying standard SI API:", mErr);
          if (selectedCompany !== "ALL") {
            data = await siApi.getByCompany(selectedCompany);
          } else {
            data = await siApi.getAll();
          }
        }
      } else {
        if (selectedCompany !== "ALL") {
          data = await siApi.getByCompany(selectedCompany);
        } else {
          data = await siApi.getAll();
        }
      }

      let flattened = extractLoans(data);
      // If manager list is empty, also try to fetch standard accountant loans so manager can view them
      if (isManagerMode && flattened.length === 0) {
        try {
          const raw = selectedCompany !== "ALL" ? await siApi.getByCompany(selectedCompany) : await siApi.getAll();
          flattened = extractLoans(raw);
        } catch {}
      }

      setRecords(flattened);
    } catch (err) {
      const msg = err.message || "Failed to load SI auto debit records from backend.";
      setError(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedCompany, isManagerMode, toastError]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // Company map
  const companyMap = useMemo(() => {
    const map = {};
    companies.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [companies]);

  // Bank map by ID
  const bankMap = useMemo(() => {
    const map = {};
    bankAccounts.forEach((b) => {
      map[b.id] = b;
    });
    return map;
  }, [bankAccounts]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (
        selectedCompany !== "ALL" &&
        String(item.companyNameId || item.companyId || item.company?.id) !== String(selectedCompany)
      ) {
        return false;
      }

      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      const desc = String(item.vehicleLoans || item.vehicleLoan || item.loanName || "").toLowerCase();
      const debit = String(item.emiFromBank || item.bankName || "").toLowerCase();
      const comp = companyMap[item.companyNameId || item.company?.id];
      const compCode = String(comp?.code || "").toLowerCase();
      const compName = String(comp?.name || "").toLowerCase();

      return desc.includes(q) || debit.includes(q) || compCode.includes(q) || compName.includes(q);
    });
  }, [records, selectedCompany, search, companyMap]);

  // Paginated records
  const paginatedRecords = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // Financial KPIs and Alert Metrics
  const metrics = useMemo(() => {
    let totalContractAmount = 0;
    let totalMonthlyEMI = 0;
    let dueTodayCount = 0;
    let upcomingEmiCount = 0;
    let maturityDueCount = 0;

    filteredRecords.forEach((item) => {
      const amt = Number(item.amount || item.principleLoanAmount) || 0;
      const emi = Number(item.emiMonthlyAmount || item.monthlyInstallment) || 0;
      totalContractAmount += amt;
      totalMonthlyEMI += emi;

      const emiInfo = getEmiDueInfo(item.emiDate);
      if (emiInfo.isDueToday) {
        dueTodayCount += 1;
      } else if (emiInfo.isDueSoon) {
        upcomingEmiCount += 1;
      }

      const matInfo = getMaturityInfo(item.loanEndDate);
      if (matInfo.isMaturedToday) {
        maturityDueCount += 1;
      }
    });

    return {
      totalContractAmount,
      totalMonthlyEMI,
      dueTodayCount,
      upcomingEmiCount,
      maturityDueCount,
    };
  }, [filteredRecords]);

  // Action Handlers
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
      if (editingRecord) {
        if (isManagerMode) {
          try {
            await managerSiApi.update(editingRecord.id, payload);
          } catch (mErr) {
            console.warn("Manager update failed, trying standard siApi:", mErr);
            await siApi.update(editingRecord.id, payload);
          }
        } else {
          await siApi.update(editingRecord.id, payload);
        }
        success("Standing instruction updated successfully");
      } else {
        if (isManagerMode) {
          try {
            await managerSiApi.create(payload);
          } catch (mErr) {
            console.warn("Manager create failed, trying standard siApi:", mErr);
            await siApi.create(payload);
          }
        } else {
          await siApi.create(payload);
        }
        success("Standing instruction registered successfully");
      }
      setModalOpen(false);
      loadRecords();
    } catch (err) {
      toastError(err.message || "Failed to save standing instruction");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = (rec) => {
    const loanName = rec.vehicleLoans || rec.vehicleLoan || rec.loanName || "this loan";
    setDeleteDialog({
      open: true,
      id: rec.id,
      title: "Delete Standing Instruction",
      name: loanName,
      loading: false,
    });
  };

  const handleExecuteDelete = async () => {
    setDeleteDialog((prev) => ({ ...prev, loading: true }));
    try {
      if (isManagerMode) {
        try {
          await managerSiApi.delete(deleteDialog.id);
        } catch (mErr) {
          await siApi.delete(deleteDialog.id);
        }
      } else {
        await siApi.delete(deleteDialog.id);
      }
      success("Standing instruction deleted");
      setDeleteDialog({ open: false, id: null, title: "", name: "", loading: false });
      loadRecords();
    } catch (err) {
      toastError(err.message || "Failed to delete standing instruction");
      setDeleteDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleExportData = async () => {
    try {
      const selectedCompObj = companies.find((c) => String(c.id) === String(selectedCompany));
      const filename = selectedCompObj
        ? `SI_AutoDebit_${selectedCompObj.code}`
        : "SI_AutoDebit_Consolidated";

      const headers = [
        "Srl.",
        "Company",
        "Date of Loan",
        "EMI DATE",
        "Tenure- mnt",
        "EMI Monthly",
        "LOAN END DATE",
        "EMI from Bank",
      ];

      const rows = filteredRecords.map((item, idx) => {
        const comp = companyMap[item.companyNameId || item.company?.id];
        const companyFullName =
          comp?.businessEntity ||
          comp?.name ||
          item.companyName ||
          item.company?.name ||
          comp?.code ||
          (item.companyNameId ? `Company #${item.companyNameId}` : "—");
        const emi = Number(item.emiMonthlyAmount || item.monthlyInstallment) || 0;
        const bankName = item.emiFromBank || item.bankName || "—";
        const emiDateVal = item.emiDate != null && item.emiDate !== "" ? item.emiDate : "—";

        return [
          idx + 1,
          companyFullName,
          formatDate(item.dateOfLoan),
          emiDateVal,
          item.tenureMonth != null && item.tenureMonth !== "" ? item.tenureMonth : "—",
          emi,
          formatDate(item.loanEndDate),
          bankName,
        ];
      });

      const totals = [
        "TOTAL",
        "",
        "",
        "",
        "",
        metrics.totalMonthlyEMI,
        "",
        "",
      ];

      await exportSingleTableToExcel({
        filename: `${filename}.xlsx`,
        sheetName: "SI_AutoDebit",
        title: `${selectedCompObj?.businessEntity || selectedCompObj?.name || "Falcon Group"} - Standing Instructions Register`,
        headers,
        rows,
        totals,
        amountColIndices: [5],
      });

      success("Standing instructions exported to Excel successfully");
    } catch (err) {
      console.error("Export SI data error:", err);
      toastError("Failed to export standing instructions to Excel");
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/70 dark:border-stone-800">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C88A35] bg-[#C88A35]/10 dark:bg-[#C88A35]/20 px-2.5 py-0.5 rounded-full border border-[#C88A35]/30">
              <CalendarClock className="h-3.5 w-3.5" />
              <span>SI Auto Debit & Vehicle Loans</span>
            </span>

            {isManagerMode ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                <ShieldCheck className="h-3 w-3" />
                <span>Manager View</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-2.5 py-0.5 rounded-full border border-stone-300 dark:border-stone-700">
                <UserCog className="h-3 w-3" />
                <span>Accountant View</span>
              </span>
            )}

            {metrics.dueTodayCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-rose-700 dark:text-rose-200 bg-rose-100 dark:bg-rose-950/60 px-2.5 py-0.5 rounded-full border border-rose-300 dark:border-rose-800 shadow-2xs">
                <AlertCircle className="h-3.5 w-3.5 text-rose-600 animate-pulse" />
                <span>{metrics.dueTodayCount} EMI Due TODAY</span>
              </span>
            )}

            {metrics.upcomingEmiCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-950/50 px-2.5 py-0.5 rounded-full border border-amber-300 dark:border-amber-800">
                <Clock className="h-3 w-3 text-amber-600 animate-pulse" />
                <span>{metrics.upcomingEmiCount} EMIs Due within 5 Days</span>
              </span>
            )}

            {metrics.maturityDueCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-purple-700 dark:text-purple-200 bg-purple-100 dark:bg-purple-950/60 px-2.5 py-0.5 rounded-full border border-purple-300 dark:border-purple-800 shadow-2xs">
                <AlertCircle className="h-3.5 w-3.5 text-purple-600 animate-pulse" />
                <span>{metrics.maturityDueCount} Loan Matures TODAY</span>
              </span>
            )}
          </div>

          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1.5">
            Monitor standing instructions, vehicle financing installments, tenure schedules, and automated monthly debits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Manager / Accountant View toggle commented out
          {userIsManager && (
            <div className="inline-flex items-center p-1 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 mr-1">
              <button
                onClick={() => setActiveMode("manager")}
                className={cn(
                  "px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer",
                  isManagerMode
                    ? "bg-white dark:bg-stone-900 text-[#C88A35] shadow-2xs"
                    : "text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
                )}
              >
                Manager View
              </button>
              <button
                onClick={() => setActiveMode("accountant")}
                className={cn(
                  "px-2.5 py-1 rounded text-xs font-bold transition-all cursor-pointer",
                  !isManagerMode
                    ? "bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-2xs"
                    : "text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
                )}
              >
                Accountant View
              </button>
            </div>
          )}
          */}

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
            title="Export to Excel"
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
              <span>New Standing Instruction</span>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <KpiCard
          title="Active Standing Instructions"
          value={filteredRecords.length.toString()}
          subtitle="Vehicles and automated facility contracts"
          icon={Car}
          color="gold"
        />
        <KpiCard
          title="Monthly Commitment (EMI)"
          value={formatCurrency(metrics.totalMonthlyEMI)}
          subtitle="Automated monthly outflow across active loans"
          icon={CalendarClock}
          color="green"
        />
        <KpiCard
          title="Total Contract Principal"
          value={formatCurrency(metrics.totalContractAmount)}
          subtitle="Cumulative principal financed amount"
          icon={Building2}
          color="blue"
        />
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
              Company Filter
            </label>
            <select
              value={selectedCompany}
              onChange={(e) => {
                setSelectedCompany(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full h-8.5 rounded-md border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] px-2.5 text-xs text-stone-800 dark:text-stone-200 font-medium focus:outline-hidden focus:border-[#C88A35]"
            >
              <option value="ALL">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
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
                placeholder="Search Vehicle, Model, Bank, Loan Name..."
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

      {/* Unified Table */}
      <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
        {loading ? (
          <Loader label="Retrieving standing instructions..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadRecords} />
        ) : filteredRecords.length === 0 ? (
          <EmptyState
            title="No standing instructions found"
            description="Create an SI record to track automated vehicle financing loans and debits."
            actionLabel="New Standing Instruction"
            onAction={handleOpenAdd}
            icon={Car}
          />
        ) : (
          <div className="overflow-x-auto relative">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-stone-50/75 dark:bg-[#191F2B] text-stone-600 dark:text-stone-300 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-3">Company</th>
                  <th className="py-3 px-3">Vehicle / Loan Description</th>
                  <th className="py-3 px-3">Loan Start</th>
                  <th className="py-3 px-3">Maturity Date</th>
                  <th className="py-3 px-3">EMI Schedule</th>
                  <th className="py-3 px-3 text-center">Tenure</th>
                  <th className="py-3 px-3 text-center">Monthly EMI</th>
                  <th className="py-3 px-3 text-center">Contract Amount</th>
                  <th className="py-3 px-3">Debit Bank</th>
                  <th className="py-3 px-3 text-center w-24">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-[#1E2533]">
                {paginatedRecords.map((item) => {
                  const comp = companyMap[item.companyNameId || item.company?.id];
                  const compCode = comp?.code || (item.companyNameId ? `ID:${item.companyNameId}` : "—");
                  const emi = Number(item.emiMonthlyAmount || item.monthlyInstallment) || 0;
                  const totalAmt = Number(item.amount || item.principleLoanAmount) || 0;
                  
                  const emiInfo = getEmiDueInfo(item.emiDate);
                  const matInfo = getMaturityInfo(item.loanEndDate);

                  const bankName = item.emiFromBank || item.bankName || "—";
                  const loanDesc = item.vehicleLoans || item.vehicleLoan || item.loanName || "—";

                  // Row background style based on alert priority
                  const rowBgClass = emiInfo.isDueToday
                    ? "bg-rose-100/70 dark:bg-rose-950/40 hover:bg-rose-200/60 dark:hover:bg-rose-950/60 border-l-4 border-l-rose-600 font-medium"
                    : matInfo.isMaturedToday
                    ? "bg-purple-100/70 dark:bg-purple-950/40 hover:bg-purple-200/60 dark:hover:bg-purple-950/60 border-l-4 border-l-purple-600 font-medium"
                    : matInfo.isPastMaturity
                    ? "bg-stone-200/50 dark:bg-stone-800/40 hover:bg-stone-200/70 dark:hover:bg-stone-800/60 border-l-4 border-l-stone-400 dark:border-l-stone-600 opacity-80"
                    : emiInfo.isDueSoon
                    ? "bg-amber-100/60 dark:bg-amber-950/30 hover:bg-amber-200/50 dark:hover:bg-amber-950/50 border-l-4 border-l-amber-500"
                    : "hover:bg-[#EEF2F6] dark:hover:bg-[#1C2537]";

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleOpenView(item)}
                      className={cn(
                        "transition-colors cursor-pointer",
                        rowBgClass
                      )}
                    >
                      <td className="py-2.5 px-3">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
                          {compCode}
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "h-6 w-6 rounded flex items-center justify-center shrink-0",
                            emiInfo.isDueToday
                              ? "bg-rose-600 text-white"
                              : emiInfo.isDueSoon
                              ? "bg-amber-500 text-white"
                              : "bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300"
                          )}>
                            <Car className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <span className={cn(
                              "font-bold block",
                              emiInfo.isDueToday
                                ? "text-rose-950 dark:text-rose-100"
                                : "text-stone-900 dark:text-stone-100"
                            )}>
                              {loanDesc}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-stone-700 dark:text-stone-300 font-mono text-[11px]">
                        {formatDate(item.dateOfLoan)}
                      </td>

                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span className={cn(
                            matInfo.isMaturedToday
                              ? "text-purple-700 dark:text-purple-300 font-bold"
                              : matInfo.isPastMaturity
                              ? "text-stone-500 dark:text-stone-400 line-through"
                              : "text-stone-700 dark:text-stone-300"
                          )}>
                            {formatDate(item.loanEndDate)}
                          </span>
                          {matInfo.isMaturedToday ? (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-purple-200 dark:bg-purple-900 text-purple-900 dark:text-purple-200 animate-pulse">
                              Matures Today
                            </span>
                          ) : matInfo.isPastMaturity ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-300">
                              Matured
                            </span>
                          ) : null}
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          {emiInfo.isDueToday ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white font-mono text-xs font-black shadow-xs animate-pulse">
                              <AlertCircle className="h-3 w-3" />
                              <span>TODAY ({item.emiDate || emiInfo.day}th)</span>
                            </span>
                          ) : emiInfo.isDueSoon ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-200 dark:bg-amber-900 text-amber-950 dark:text-amber-100 font-mono text-xs font-bold border border-amber-300 dark:border-amber-700">
                              <Clock className="h-3 w-3 text-amber-700 dark:text-amber-300" />
                              <span>{item.emiDate || emiInfo.day}th ({emiInfo.daysPending}d left)</span>
                            </span>
                          ) : (
                            <span className="font-mono font-medium text-stone-800 dark:text-stone-200">
                              {item.emiDate ? `${item.emiDate}th of month` : "—"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono text-stone-600 dark:text-stone-400">
                        {item.tenureMonth ? `${item.tenureMonth}m` : "—"}
                      </td>

                      <td className={cn(
                        "py-2.5 px-3 text-center font-mono font-bold tabular-nums",
                        emiInfo.isDueToday
                          ? "text-rose-700 dark:text-rose-300 text-sm font-extrabold"
                          : "text-emerald-600 dark:text-emerald-400"
                      )}>
                        {formatAmount(emi)}
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                        {formatAmount(totalAmt)}
                      </td>

                      <td className="py-2.5 px-3 text-stone-700 dark:text-stone-300">
                        <span className="font-medium">{bankName}</span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        {isReadOnlyView ? (
                          <span className="text-[10px] text-stone-400 font-mono italic">View</span>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEdit(item);
                              }}
                              className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-900 dark:text-white bg-stone-100 dark:bg-stone-800 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black border border-stone-300 dark:border-stone-600 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                              title="Edit standing instruction"
                            >
                              <Pencil className="h-4 w-4 stroke-[2]" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleConfirmDelete(item);
                              }}
                              className="h-8 w-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white border border-rose-200 dark:border-rose-900/60 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                              title="Delete standing instruction"
                            >
                              <Trash2 className="h-4 w-4 stroke-[2]" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-stone-300 dark:border-stone-700 bg-[#FAF9F5] dark:bg-[#1A2234] font-bold text-xs">
                <tr>
                  <td className="py-2.5 px-3 uppercase tracking-wider text-stone-700 dark:text-stone-300">
                    TOTAL ({filteredRecords.length})
                  </td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatAmount(metrics.totalMonthlyEMI)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-stone-900 dark:text-stone-100">
                    {formatAmount(metrics.totalContractAmount)}
                  </td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(filteredRecords.length / pageSize)}
          totalElements={filteredRecords.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Modal for Creating / Editing */}
      <SIModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        record={editingRecord}
        initialData={editingRecord}
        companies={companies}
        bankAccounts={bankAccounts}
        loading={saving}
        readOnly={modalReadOnly}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog((prev) => ({ ...prev, open: false }))}
        onConfirm={handleExecuteDelete}
        title={deleteDialog.title}
        description={`Are you sure you want to delete ${deleteDialog.name}?`}
        loading={deleteDialog.loading}
      />
    </div>
  );
}
