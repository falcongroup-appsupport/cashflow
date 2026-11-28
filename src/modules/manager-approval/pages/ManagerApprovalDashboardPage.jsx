import { useState, useEffect, useCallback, useMemo } from "react";
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  Send,
  CreditCard,
  History,
  FileCheck2,
  AlertCircle,
  Building2,
  CheckCheck,
  Filter,
  Search,
} from "lucide-react";
import { approvalApi } from "../api/approval.api";
import { masterApi } from "../../register-master/api/master.api";
import { useMasterData } from "../../../shared/context/MasterDataContext";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";
import { Loader } from "../../../shared/components/feedback/Loader";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { formatAmount } from "../../../shared/utils/formatCurrency";
import { formatDate, formatDateTime } from "../../../shared/utils/formatDate";
import { cn } from "../../../shared/utils/cn";

export function ManagerApprovalDashboardPage() {
  const { success, error: toastError } = useToast();
  const { getCompanyCode, getCompanyName } = useMasterData();

  const [activeTab, setActiveTab] = useState("TT"); // "TT" | "CHEQUE" | "HISTORY"
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);

  // Data states
  const [summary, setSummary] = useState({
    CHEQUE: { NEW: 0, MODIFIED: 0, DELETED: 0, "NO CHANGE": 0 },
    TT: { NEW: 0, MODIFIED: 0, DELETED: 0, "NO CHANGE": 0 },
  });
  const [ttChanges, setTtChanges] = useState([]);
  const [chequeChanges, setChequeChanges] = useState([]);
  const [history, setHistory] = useState([]);
  const [companies, setCompanies] = useState([]);

  // Selection states for batch approval
  const [selectedTtIds, setSelectedTtIds] = useState([]);
  const [selectedChequeIds, setSelectedChequeIds] = useState([]);

  // Search & Filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL | NEW | MODIFIED | DELETED | NO CHANGE

  // Load all dashboard data
  const loadDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [sumRes, ttRes, chqRes, histRes, comps] = await Promise.all([
        approvalApi.getSummary().catch((e) => {
          console.warn("Summary API failed:", e);
          return null;
        }),
        approvalApi.getChanges("TT").catch((e) => {
          console.warn("TT Changes API failed:", e);
          return [];
        }),
        approvalApi.getChanges("CHEQUE").catch((e) => {
          console.warn("Cheque Changes API failed:", e);
          return [];
        }),
        approvalApi.getHistory().catch((e) => {
          console.warn("History API failed:", e);
          return [];
        }),
        masterApi.getCompanies().catch(() => []),
      ]);

      if (sumRes) setSummary(sumRes);
      setTtChanges(Array.isArray(ttRes) ? ttRes : []);
      setChequeChanges(Array.isArray(chqRes) ? chqRes : []);
      setHistory(Array.isArray(histRes) ? histRes : []);
      setCompanies(Array.isArray(comps) ? comps : []);
      setSelectedTtIds([]);
      setSelectedChequeIds([]);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to load manager approval dashboard");
      toastError("Failed to fetch approval records");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toastError]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Handle single record approval
  const handleApproveSingle = async (module, sourceRecordId) => {
    setActionLoading(true);
    try {
      await approvalApi.approve(module, [sourceRecordId]);
      success(`${module} record #${sourceRecordId} approved successfully`);
      if (module === "TT") {
        setSelectedTtIds((prev) => prev.filter((id) => id !== sourceRecordId));
      }
      if (module === "CHEQUE") {
        setSelectedChequeIds((prev) => prev.filter((id) => id !== sourceRecordId));
      }
      loadDashboardData(true);
    } catch (err) {
      toastError(err.message || `Failed to approve ${module} record`);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle selected batch approval
  const handleApproveSelected = async (module) => {
    const ids = module === "TT" ? selectedTtIds : selectedChequeIds;
    if (ids.length === 0) {
      toastError(`Please select at least one ${module} record to approve`);
      return;
    }

    setActionLoading(true);
    try {
      await approvalApi.approve(module, ids);
      success(`${ids.length} ${module} record${ids.length > 1 ? "s" : ""} approved successfully`);
      if (module === "TT") setSelectedTtIds([]);
      if (module === "CHEQUE") setSelectedChequeIds([]);
      loadDashboardData(true);
    } catch (err) {
      toastError(err.message || `Failed to approve selected ${module} records`);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle bulk approve all (approves all records without needing checkboxes checked)
  const handleApproveAll = async (module) => {
    const list = module === "TT" ? ttChanges : chequeChanges;
    if (list.length === 0) {
      toastError(`No records found to approve in ${module}`);
      return;
    }

    const pendingCount = list.filter((item) => item.status === "NEW" || item.status === "MODIFIED").length;
    const confirmMsg = pendingCount > 0
      ? `Are you sure you want to approve all records in ${module} (${pendingCount} pending)? This will approve all items in the table.`
      : `Are you sure you want to approve all records in ${module}?`;

    if (!window.confirm(confirmMsg)) {
      return;
    }

    setActionLoading(true);
    try {
      // Backend approve-all API accepts { module, sourceRecordIds: [] }
      await approvalApi.approveAll(module, []);
      success(`All ${module} records approved successfully`);
      if (module === "TT") setSelectedTtIds([]);
      if (module === "CHEQUE") setSelectedChequeIds([]);
      loadDashboardData(true);
    } catch (err) {
      toastError(err.message || `Failed to approve all ${module} records`);
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered TT items (excluding items with DELETED status)
  const filteredTtItems = useMemo(() => {
    return ttChanges.filter((item) => {
      const s = String(item.status || "").toUpperCase();
      if (s === "DELETED") return false;
      if (statusFilter !== "ALL" && s !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const rec = item.record || [];
      const bpv = String(rec[1] || "").toLowerCase();
      const payee = String(rec[3] || "").toLowerCase();
      const bank = String(rec[4] || "").toLowerCase();
      return (
        bpv.includes(q) ||
        payee.includes(q) ||
        bank.includes(q) ||
        String(item.sourceRecordId).includes(q)
      );
    });
  }, [ttChanges, statusFilter, search]);

  // Filtered Cheque items (excluding items with DELETED status)
  const filteredChequeItems = useMemo(() => {
    return chequeChanges.filter((item) => {
      const s = String(item.status || "").toUpperCase();
      if (s === "DELETED") return false;
      if (statusFilter !== "ALL" && s !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const rec = item.record || [];
      const chqNum = String(rec[1] || "").toLowerCase();
      const payee = String(rec[3] || "").toLowerCase();
      const bank = String(rec[5] || "").toLowerCase();
      return (
        chqNum.includes(q) ||
        payee.includes(q) ||
        bank.includes(q) ||
        String(item.sourceRecordId).includes(q)
      );
    });
  }, [chequeChanges, statusFilter, search]);

  // Filtered History items
  const filteredHistory = useMemo(() => {
    if (!search.trim()) return history;
    const q = search.toLowerCase();
    return history.filter((item) => {
      return (
        String(item.module || "").toLowerCase().includes(q) ||
        String(item.action || "").toLowerCase().includes(q) ||
        String(item.approvedBy || "").toLowerCase().includes(q) ||
        String(item.sourceId || "").includes(q) ||
        String(item.managerId || "").includes(q)
      );
    });
  }, [history, search]);

  // Checkbox helpers for TT
  const isAllTtSelected =
    filteredTtItems.length > 0 &&
    filteredTtItems.every((item) => selectedTtIds.includes(item.sourceRecordId));

  const toggleSelectAllTt = () => {
    if (isAllTtSelected) {
      setSelectedTtIds([]);
    } else {
      setSelectedTtIds(filteredTtItems.map((item) => item.sourceRecordId).filter(Boolean));
    }
  };

  const toggleSelectTt = (id) => {
    setSelectedTtIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Checkbox helpers for Cheque
  const isAllChequeSelected =
    filteredChequeItems.length > 0 &&
    filteredChequeItems.every((item) => selectedChequeIds.includes(item.sourceRecordId));

  const toggleSelectAllCheque = () => {
    if (isAllChequeSelected) {
      setSelectedChequeIds([]);
    } else {
      setSelectedChequeIds(filteredChequeItems.map((item) => item.sourceRecordId).filter(Boolean));
    }
  };

  const toggleSelectCheque = (id) => {
    setSelectedChequeIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case "NEW":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            NEW
          </span>
        );
      case "MODIFIED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-400 dark:border-amber-700">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            MODIFIED (Changed)
          </span>
        );
      case "DELETED":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            DELETED
          </span>
        );
      case "NO CHANGE":
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400 border border-stone-300 dark:border-stone-700">
            APPROVED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-700">
            {status || "—"}
          </span>
        );
    }
  };

  const totalPending =
    (summary?.TT?.NEW || 0) +
    (summary?.TT?.MODIFIED || 0) +
    (summary?.CHEQUE?.NEW || 0) +
    (summary?.CHEQUE?.MODIFIED || 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-stone-200/70 dark:border-stone-800">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C88A35] bg-[#C88A35]/10 dark:bg-[#C88A35]/20 px-2.5 py-0.5 rounded-full border border-[#C88A35]/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Manager Approval Central</span>
            </span>

            {totalPending > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-0.5 rounded-full border border-amber-300 dark:border-amber-800 animate-pulse">
                <AlertCircle className="h-3 w-3" />
                <span>{totalPending} Pending Approvals</span>
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100 tracking-tight mt-1">
            Approval Summary & Action Center
          </h1>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            Audit changes from accountant entries, verify new submissions, approve records individually or in bulk, and review audit history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            onClick={() => loadDashboardData(true)}
            disabled={loading || refreshing}
            className="gap-1.5"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards: Summary of Pending Items */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* TT Summary Card */}
        <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
                <Send className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  TT Register
                </h3>
                <p className="text-[11px] text-stone-500">Pending Actions</p>
              </div>
            </div>
            <span className="text-2xl font-mono font-bold text-stone-900 dark:text-stone-100">
              {(summary?.TT?.NEW || 0) + (summary?.TT?.MODIFIED || 0)}
            </span>
          </div>

          <div className="mt-3 pt-3 border-t border-stone-100 dark:border-stone-800 grid grid-cols-4 gap-2 text-center text-xs">
            <div>
              <span className="block text-[10px] text-stone-400 font-semibold">NEW</span>
              <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {summary?.TT?.NEW || 0}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-stone-400 font-semibold">MODIFIED</span>
              <span className="font-bold font-mono text-amber-600 dark:text-amber-400">
                {summary?.TT?.MODIFIED || 0}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-stone-400 font-semibold">DELETED</span>
              <span className="font-bold font-mono text-rose-600 dark:text-rose-400">
                {summary?.TT?.DELETED || 0}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-stone-400 font-semibold">APPROVED</span>
              <span className="font-bold font-mono text-stone-500">
                {summary?.TT?.["NO CHANGE"] || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Cheque Summary Card */}
        <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-[#C88A35] flex items-center justify-center border border-[#C88A35]/30">
                <CreditCard className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  Cheque Register
                </h3>
                <p className="text-[11px] text-stone-500">Pending Actions</p>
              </div>
            </div>
            <span className="text-2xl font-mono font-bold text-stone-900 dark:text-stone-100">
              {(summary?.CHEQUE?.NEW || 0) + (summary?.CHEQUE?.MODIFIED || 0)}
            </span>
          </div>

          <div className="mt-3 pt-3 border-t border-stone-100 dark:border-stone-800 grid grid-cols-4 gap-2 text-center text-xs">
            <div>
              <span className="block text-[10px] text-stone-400 font-semibold">NEW</span>
              <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {summary?.CHEQUE?.NEW || 0}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-stone-400 font-semibold">MODIFIED</span>
              <span className="font-bold font-mono text-amber-600 dark:text-amber-400">
                {summary?.CHEQUE?.MODIFIED || 0}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-stone-400 font-semibold">DELETED</span>
              <span className="font-bold font-mono text-rose-600 dark:text-rose-400">
                {summary?.CHEQUE?.DELETED || 0}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-stone-400 font-semibold">APPROVED</span>
              <span className="font-bold font-mono text-stone-500">
                {summary?.CHEQUE?.["NO CHANGE"] || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Audit Log Count Card */}
        <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 flex items-center justify-center border border-stone-200 dark:border-stone-700">
                <History className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  Audit History
                </h3>
                <p className="text-[11px] text-stone-500">Approved Logs Recorded</p>
              </div>
            </div>
            <span className="text-2xl font-mono font-bold text-stone-900 dark:text-stone-100">
              {history.length}
            </span>
          </div>

          <div className="mt-3 pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs text-stone-500">
            <span>Last activity:</span>
            <span className="font-mono font-semibold text-stone-800 dark:text-stone-200">
              {history.length > 0 && history[0].approvedAt ? formatDateTime(history[0].approvedAt) : "None"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setActiveTab("TT");
              setStatusFilter("ALL");
              setSearch("");
            }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
              activeTab === "TT"
                ? "bg-[#1E1C1A] text-white dark:bg-[#C88A35] dark:text-stone-950 shadow-sm"
                : "text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
            )}
          >
            <Send className="h-3.5 w-3.5" />
            <span>TT Approvals</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 font-mono">
              {ttChanges.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("CHEQUE");
              setStatusFilter("ALL");
              setSearch("");
            }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
              activeTab === "CHEQUE"
                ? "bg-[#1E1C1A] text-white dark:bg-[#C88A35] dark:text-stone-950 shadow-sm"
                : "text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
            )}
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Cheque Approvals</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 font-mono">
              {chequeChanges.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("HISTORY");
              setStatusFilter("ALL");
              setSearch("");
            }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
              activeTab === "HISTORY"
                ? "bg-[#1E1C1A] text-white dark:bg-[#C88A35] dark:text-stone-950 shadow-sm"
                : "text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
            )}
          >
            <History className="h-3.5 w-3.5" />
            <span>Approval History Log</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 font-mono">
              {history.length}
            </span>
          </button>
        </div>

        {/* Global Filter & Search */}
        <div className="flex items-center gap-2">
          {activeTab !== "HISTORY" && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8.5 rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] px-2.5 text-xs text-stone-800 dark:text-stone-200 font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="NEW">New</option>
              <option value="MODIFIED">Modified</option>
              <option value="NO CHANGE">Approved (No Change)</option>
            </select>
          )}

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              placeholder="Search changes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8.5 w-44 sm:w-56 pl-8 pr-2.5 rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400"
            />
          </div>
        </div>
      </div>

      {/* TAB 1: TT APPROVALS */}
      {activeTab === "TT" && (
        <div className="space-y-3">
          {/* Action Bar for Batch Approval */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 dark:bg-stone-900/60 p-3 rounded-xl border border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">
                Total Changes: <strong className="text-stone-900 dark:text-stone-100">{filteredTtItems.length}</strong> records
                {ttChanges.filter((t) => t.status === "MODIFIED").length > 0 && (
                  <span className="ml-1.5 text-amber-600 dark:text-amber-400 font-bold">
                    ({ttChanges.filter((t) => t.status === "MODIFIED").length} modified)
                  </span>
                )}
              </span>
              {selectedTtIds.length > 0 && (
                <span className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                  {selectedTtIds.length} selected
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleApproveSelected("TT")}
                disabled={selectedTtIds.length === 0 || actionLoading}
                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve Selected {selectedTtIds.length > 0 ? `(${selectedTtIds.length})` : ""}</span>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleApproveAll("TT")}
                disabled={ttChanges.length === 0 || actionLoading}
                className="gap-1.5 border-[#C88A35] text-[#C88A35] hover:bg-[#C88A35]/10 font-bold cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Approve All TT</span>
              </Button>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
            {loading ? (
              <Loader label="Loading TT approval changes..." />
            ) : filteredTtItems.length === 0 ? (
              <EmptyState
                title="No pending TT changes"
                description="All TT payments are up to date or match current filters."
                icon={Send}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-stone-50/75 dark:bg-[#191F2B] text-stone-600 dark:text-stone-300 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={isAllTtSelected}
                          onChange={toggleSelectAllTt}
                          className="h-4 w-4 rounded border-stone-300 dark:border-stone-600 text-[#C88A35] focus:ring-[#C88A35]/30 cursor-pointer accent-[#C88A35]"
                          title="Select / Deselect all"
                        />
                      </th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-center">Source ID</th>
                      <th className="py-3 px-3 text-center">Company</th>
                      <th className="py-3 px-3 text-center">BPV #</th>
                      <th className="py-3 px-3 text-center">BPV Date</th>
                      <th className="py-3 px-3 text-center">Supplier / Payee</th>
                      <th className="py-3 px-3 text-center">Bank</th>
                      <th className="py-3 px-3 text-center">Amount</th>
                      <th className="py-3 px-3 text-center">Cleared Date</th>
                      <th className="py-3 px-3 text-center">Remarks</th>
                      <th className="py-3 px-3 text-center w-28">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-[#1E2533]">
                    {filteredTtItems.map((item) => {
                      const rec = item.record || [];
                      const isModified = item.status === "MODIFIED";
                      const isSelected = selectedTtIds.includes(item.sourceRecordId);
                      const compId = rec[0];
                      const compCode = getCompanyCode(compId) || `ID:${compId}`;
                      const amt = Number(rec[6]) || 0;

                      return (
                        <tr
                          key={item.sourceRecordId}
                          className={cn(
                            "transition-colors",
                            isSelected
                              ? "bg-amber-50/80 dark:bg-amber-950/30"
                              : isModified
                              ? "bg-amber-100/70 dark:bg-amber-950/40 border-l-4 border-l-amber-500 hover:bg-amber-200/50 dark:hover:bg-amber-900/50"
                              : item.status === "NEW"
                              ? "hover:bg-stone-50/80 dark:hover:bg-[#1C2537]"
                              : "opacity-85 hover:bg-stone-50/40"
                          )}
                        >
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectTt(item.sourceRecordId)}
                              className="h-4 w-4 rounded border-stone-300 dark:border-stone-600 text-[#C88A35] focus:ring-[#C88A35]/30 cursor-pointer accent-[#C88A35]"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-center">{renderStatusBadge(item.status)}</td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100">
                            #{item.sourceRecordId}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                              {compCode}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100">
                            {rec[1] || "—"}
                          </td>
                          <td className="py-2.5 px-3 text-center text-stone-700 dark:text-stone-300 font-mono text-[11px]">
                            {formatDate(rec[2])}
                          </td>
                          <td className="py-2.5 px-3 text-center font-medium text-stone-900 dark:text-stone-100">
                            {rec[3] || "—"}
                          </td>
                          <td className="py-2.5 px-3 text-center text-stone-700 dark:text-stone-300">
                            {rec[4] || "—"}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100">
                            {formatAmount(amt)}
                          </td>
                          <td className="py-2.5 px-3 text-center text-stone-700 dark:text-stone-400 font-mono text-[11px]">
                            {formatDate(rec[7])}
                          </td>
                          <td className="py-2.5 px-3 text-center text-stone-600 dark:text-stone-400 max-w-[140px] truncate" title={rec[9]}>
                            {rec[9] || "—"}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {item.status !== "NO CHANGE" ? (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleApproveSingle("TT", item.sourceRecordId)}
                                disabled={actionLoading}
                                className="h-7 px-2.5 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Approve
                              </Button>
                            ) : (
                              <span className="text-[11px] font-semibold text-stone-400">
                                Approved
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CHEQUE APPROVALS */}
      {activeTab === "CHEQUE" && (
        <div className="space-y-3">
          {/* Action Bar for Batch Approval */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 dark:bg-stone-900/60 p-3 rounded-xl border border-stone-200 dark:border-stone-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-stone-600 dark:text-stone-400">
                Total Changes: <strong className="text-stone-900 dark:text-stone-100">{filteredChequeItems.length}</strong> records
                {chequeChanges.filter((c) => c.status === "MODIFIED").length > 0 && (
                  <span className="ml-1.5 text-amber-600 dark:text-amber-400 font-bold">
                    ({chequeChanges.filter((c) => c.status === "MODIFIED").length} modified)
                  </span>
                )}
              </span>
              {selectedChequeIds.length > 0 && (
                <span className="text-xs px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                  {selectedChequeIds.length} selected
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleApproveSelected("CHEQUE")}
                disabled={selectedChequeIds.length === 0 || actionLoading}
                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve Selected {selectedChequeIds.length > 0 ? `(${selectedChequeIds.length})` : ""}</span>
              </Button>

              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleApproveAll("CHEQUE")}
                disabled={chequeChanges.length === 0 || actionLoading}
                className="gap-1.5 border-[#C88A35] text-[#C88A35] hover:bg-[#C88A35]/10 font-bold cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Approve All Cheques</span>
              </Button>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
            {loading ? (
              <Loader label="Loading Cheque approval changes..." />
            ) : filteredChequeItems.length === 0 ? (
              <EmptyState
                title="No pending Cheque changes"
                description="All cheques are up to date or match current filters."
                icon={CreditCard}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-stone-50/75 dark:bg-[#191F2B] text-stone-600 dark:text-stone-300 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={isAllChequeSelected}
                          onChange={toggleSelectAllCheque}
                          className="h-4 w-4 rounded border-stone-300 dark:border-stone-600 text-[#C88A35] focus:ring-[#C88A35]/30 cursor-pointer accent-[#C88A35]"
                          title="Select / Deselect all"
                        />
                      </th>
                      <th className="py-3 px-3 text-center">Status</th>
                      <th className="py-3 px-3 text-center">Source ID</th>
                      <th className="py-3 px-3 text-center">Company</th>
                      <th className="py-3 px-3 text-center">Cheque #</th>
                      <th className="py-3 px-3 text-center">Type</th>
                      <th className="py-3 px-3 text-center">Payee</th>
                      <th className="py-3 px-3 text-center">Bank</th>
                      <th className="py-3 px-3 text-center">Amount</th>
                      <th className="py-3 px-3 text-center">Cleared</th>
                      <th className="py-3 px-3 text-center">Balance</th>
                      <th className="py-3 px-3 text-center">Clearance</th>
                      <th className="py-3 px-3 text-center w-28">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-[#1E2533]">
                    {filteredChequeItems.map((item) => {
                      const rec = item.record || [];
                      const isModified = item.status === "MODIFIED";
                      const isSelected = selectedChequeIds.includes(item.sourceRecordId);
                      const compId = rec[0];
                      const compCode = getCompanyCode(compId) || `ID:${compId}`;
                      const amt = Number(rec[8]) || 0;
                      const clr = Number(rec[9]) || 0;
                      const bal = Number(rec[10]) || 0;
                      const clrStatus = String(rec[11] || "").toUpperCase();

                      return (
                        <tr
                          key={item.sourceRecordId}
                          className={cn(
                            "transition-colors",
                            isSelected
                              ? "bg-amber-50/80 dark:bg-amber-950/30"
                              : isModified
                              ? "bg-amber-100/70 dark:bg-amber-950/40 border-l-4 border-l-amber-500 hover:bg-amber-200/50 dark:hover:bg-amber-900/50"
                              : item.status === "NEW"
                              ? "hover:bg-stone-50/80 dark:hover:bg-[#1C2537]"
                              : "opacity-85 hover:bg-stone-50/40"
                          )}
                        >
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectCheque(item.sourceRecordId)}
                              className="h-4 w-4 rounded border-stone-300 dark:border-stone-600 text-[#C88A35] focus:ring-[#C88A35]/30 cursor-pointer accent-[#C88A35]"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-center">{renderStatusBadge(item.status)}</td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100">
                            #{item.sourceRecordId}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                              {compCode}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100">
                            {rec[1] || "—"}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold font-mono text-[11px]">
                            {rec[7] || "PDC"}
                          </td>
                          <td className="py-2.5 px-3 text-center font-medium text-stone-900 dark:text-stone-100">
                            {rec[3] || "—"}
                          </td>
                          <td className="py-2.5 px-3 text-center text-stone-700 dark:text-stone-300">
                            {rec[5] || "—"}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100">
                            {formatAmount(amt)}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono text-emerald-600 dark:text-emerald-400">
                            {formatAmount(clr)}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-rose-600 dark:text-rose-400">
                            {formatAmount(bal)}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <Badge variant={clrStatus === "CLEARED" ? "cleared" : "not_cleared"}>
                              {clrStatus === "CLEARED" ? "Cleared" : "Not Cleared"}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {item.status !== "NO CHANGE" ? (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handleApproveSingle("CHEQUE", item.sourceRecordId)}
                                disabled={actionLoading}
                                className="h-7 px-2.5 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Approve
                              </Button>
                            ) : (
                              <span className="text-[11px] font-semibold text-stone-400">
                                Approved
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: APPROVAL AUDIT HISTORY */}
      {activeTab === "HISTORY" && (
        <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
          {loading ? (
            <Loader label="Loading audit history..." />
          ) : filteredHistory.length === 0 ? (
            <EmptyState
              title="No approval history records"
              description="Actions taken by managers will appear in this audit log."
              icon={History}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-center border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-stone-50/75 dark:bg-[#191F2B] text-stone-600 dark:text-stone-300 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-3">Audit ID</th>
                    <th className="py-3 px-3">Module</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-3">Source ID</th>
                    <th className="py-3 px-3">Manager ID</th>
                    <th className="py-3 px-3">Approved By</th>
                    <th className="py-3 px-3">Approved At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-[#1E2533]">
                  {filteredHistory.map((log) => (
                    <tr key={log.id} className="hover:bg-stone-50/80 dark:hover:bg-[#1C2537] transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-stone-900 dark:text-stone-100">
                        #{log.id}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200">
                          {log.module === "TT" ? <Send className="h-3 w-3 text-emerald-500" /> : <CreditCard className="h-3 w-3 text-[#C88A35]" />}
                          <span>{log.module}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3">{renderStatusBadge(log.action)}</td>
                      <td className="py-2.5 px-3 font-mono text-stone-700 dark:text-stone-300">
                        #{log.sourceId}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-stone-700 dark:text-stone-300">
                        {log.managerId ? `#${log.managerId}` : "—"}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-stone-900 dark:text-stone-100">
                        {log.approvedBy || "—"}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-stone-600 dark:text-stone-400">
                        {log.approvedAt ? formatDateTime(log.approvedAt) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
