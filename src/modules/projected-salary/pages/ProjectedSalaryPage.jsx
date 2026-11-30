import { useState, useEffect, useMemo, useCallback } from "react";
import {
  DollarSign,
  Plus,
  Search,
  Filter,
  RefreshCw,
  Building2,
  Calendar,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { projectedSalaryApi } from "../api/projectedSalary.api";
import { ProjectedSalaryModal } from "../components/ProjectedSalaryModal";
import { useAuth } from "../../auth/hooks/useAuth";
import { useMasterData } from "../../../shared/context/MasterDataContext";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { Loader } from "../../../shared/components/feedback/Loader";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { Button } from "../../../shared/components/ui/Button";
import { formatCurrency, formatAmount } from "../../../shared/utils/formatCurrency";
import { cn } from "../../../shared/utils/cn";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function ProjectedSalaryPage() {
  const { role, isAdmin } = useAuth();
  const roleUpper = String(role || "").toUpperCase();
  const isReadOnly = isAdmin || roleUpper === "ADMIN";

  const { companies } = useMasterData();
  const { success, error: toastError } = useToast();

  // Current date evaluation
  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth(); // 0 to 11
  const defaultHalf = currentMonthIdx < 6 ? 1 : 2;

  // Half-year view selection
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedHalf, setSelectedHalf] = useState(defaultHalf); // 1 = H1 (Jan-Jun), 2 = H2 (Jul-Dec)

  // Data & loading states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [salaries, setSalaries] = useState([]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("all");

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete Confirmation State
  const [deletingId, setDeletingId] = useState(null);

  // Compute the 6 active columns based on selected half & year
  const activeMonthColumns = useMemo(() => {
    const startMonth = selectedHalf === 1 ? 0 : 6;
    const cols = [];
    for (let i = 0; i < 6; i++) {
      const monthIdx = startMonth + i;
      const monthNumberStr = String(monthIdx + 1).padStart(2, "0");
      const key = `${selectedYear}-${monthNumberStr}`;
      cols.push({
        key,
        monthIndex: monthIdx,
        monthName: MONTH_NAMES[monthIdx],
        shortName: MONTH_SHORT_NAMES[monthIdx],
        headerLabel: `${MONTH_NAMES[monthIdx]} ${selectedYear}`,
      });
    }
    return cols;
  }, [selectedYear, selectedHalf]);

  // Fetch all projected salaries
  const fetchSalaries = useCallback(
    async (isSilent = false) => {
      try {
        if (!isSilent) setLoading(true);
        else setRefreshing(true);
        setError(null);

        const data = await projectedSalaryApi.getAll();
        setSalaries(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load projected salaries:", err);
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load projected salary data"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchSalaries();
  }, [fetchSalaries]);

  // Resolve Company information for each record
  const resolvedRows = useMemo(() => {
    return salaries.map((rec) => {
      const cid = rec.companyNameId || rec.companyId || rec.company?.id;
      const matchedComp =
        companies.find((c) => String(c.id) === String(cid)) ||
        rec.company ||
        null;

      const code = matchedComp?.code || (cid ? `CMP-${cid}` : "—");
      const companyName =
        matchedComp?.businessEntity ||
        matchedComp?.name ||
        rec.companyName ||
        (cid ? `Company #${cid}` : "Unknown Entity");

      // Build month lookup map: "YYYY-MM" -> amount
      const monthMap = {};
      if (Array.isArray(rec.months)) {
        rec.months.forEach((m) => {
          if (m?.month) {
            monthMap[m.month] = Number(m.salaryAmount) || 0;
          }
        });
      }

      return {
        ...rec,
        companyId: cid,
        code,
        companyName,
        monthMap,
      };
    });
  }, [salaries, companies]);

  // Filter rows based on search & company selection
  const filteredRows = useMemo(() => {
    return resolvedRows.filter((row) => {
      if (
        selectedCompanyId !== "all" &&
        String(row.companyId) !== String(selectedCompanyId)
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const code = String(row.code || "").toLowerCase();
        const name = String(row.companyName || "").toLowerCase();
        return code.includes(q) || name.includes(q);
      }
      return true;
    });
  }, [resolvedRows, selectedCompanyId, searchQuery]);

  // Grand totals across active month columns
  const columnGrandTotals = useMemo(() => {
    const totals = {};
    activeMonthColumns.forEach((col) => {
      totals[col.key] = 0;
    });

    filteredRows.forEach((row) => {
      activeMonthColumns.forEach((col) => {
        const val = row.monthMap[col.key];
        if (val != null) {
          totals[col.key] += val;
        }
      });
    });

    return totals;
  }, [filteredRows, activeMonthColumns]);

  // Handlers for Add/Edit
  const handleOpenAdd = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (record) => {
    setEditingRecord(record);
    setModalOpen(true);
  };

  const handleSaveModal = async (payload) => {
    try {
      setIsSaving(true);
      if (editingRecord?.id) {
        await projectedSalaryApi.update(editingRecord.id, payload);
        success("Projected salary updated successfully");
      } else {
        await projectedSalaryApi.create(payload);
        success("Projected salary created successfully");
      }
      setModalOpen(false);
      setEditingRecord(null);
      await fetchSalaries(true);
    } catch (err) {
      console.error("Save projected salary error:", err);
      toastError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to save projected salary"
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Handler
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this projected salary record?")) {
      return;
    }
    try {
      setDeletingId(id);
      await projectedSalaryApi.delete(id);
      success("Projected salary record deleted successfully");
      await fetchSalaries(true);
    } catch (err) {
      console.error("Delete projected salary error:", err);
      toastError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to delete projected salary"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Banner / Header */}
      <div className="bg-white dark:bg-[#151821] rounded-2xl shadow-xs border border-stone-200 dark:border-stone-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-[#C88A35]">
            <DollarSign className="h-6 w-6 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-stone-900 dark:text-stone-100 tracking-tight">
              Projected Salary Directory
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Forecast and manage 6-month projected monthly salaries per business entity
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Half-Year Selector Buttons */}
          <div className="inline-flex rounded-xl p-1 bg-stone-100 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
            <button
              onClick={() => setSelectedHalf(1)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                selectedHalf === 1
                  ? "bg-white dark:bg-[#151821] text-[#C88A35] shadow-xs"
                  : "text-stone-600 dark:text-stone-400 hover:text-stone-900"
              )}
            >
              H1: Jan – Jun
            </button>
            <button
              onClick={() => setSelectedHalf(2)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                selectedHalf === 2
                  ? "bg-white dark:bg-[#151821] text-[#C88A35] shadow-xs"
                  : "text-stone-600 dark:text-stone-400 hover:text-stone-900"
              )}
            >
              H2: Jul – Dec
            </button>
          </div>

          {/* Year Navigator */}
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800 rounded-xl px-2 py-1">
            <button
              onClick={() => setSelectedYear((y) => y - 1)}
              className="p-1 rounded text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
              title="Previous Year"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs font-extrabold text-stone-800 dark:text-stone-200 px-1">
              {selectedYear}
            </span>
            <button
              onClick={() => setSelectedYear((y) => y + 1)}
              className="p-1 rounded text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
              title="Next Year"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchSalaries(true)}
            disabled={loading || refreshing}
            className="gap-1.5 text-xs font-semibold cursor-pointer border-stone-200 dark:border-stone-700"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            <span>Refresh</span>
          </Button>

          {!isReadOnly && (
            <Button
              size="sm"
              onClick={handleOpenAdd}
              className="gap-1.5 text-xs font-bold bg-gradient-to-r from-[#C88A35] to-[#B37929] hover:from-[#B37929] hover:to-[#9E6820] text-white shadow-md cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Add Projected Salary</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white dark:bg-[#151821] rounded-2xl shadow-xs border border-stone-200 dark:border-stone-800 p-3 sm:px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Search Box */}
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              placeholder="Search company code, name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-stone-50 dark:bg-[#19202E] border border-stone-200 dark:border-stone-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C88A35] text-stone-900 dark:text-stone-100"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-2 text-stone-400 hover:text-stone-600 text-xs"
              >
                ×
              </button>
            )}
          </div>

          {/* Company Filter Dropdown */}
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-stone-400" />
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="text-xs bg-stone-50 dark:bg-[#19202E] border border-stone-200 dark:border-stone-800 rounded-lg px-2.5 py-1.5 text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
            >
              <option value="all">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `${c.code} - ` : ""}
                  {c.businessEntity || c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400 font-medium">
          <span>
            Showing <strong className="text-stone-800 dark:text-stone-200">{filteredRows.length}</strong>{" "}
            projected salary records
          </span>
        </div>
      </div>

      {/* Main Table Area */}
      {loading ? (
        <div className="p-16 flex justify-center bg-white dark:bg-[#151821] rounded-2xl border border-stone-200 dark:border-stone-800">
          <Loader text="Loading projected salary directory..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchSalaries(false)} />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          title="No projected salary records"
          message={`No projected salary data found for ${selectedYear} (${selectedHalf === 1 ? "Jan-Jun" : "Jul-Dec"}). Click "Add Projected Salary" to create one.`}
        />
      ) : (
        <div className="bg-white dark:bg-[#151821] rounded-2xl shadow-xs border border-stone-200 dark:border-stone-800 overflow-hidden">
          <div className="overflow-x-auto relative">
            <table className="min-w-max w-full text-left border-collapse text-xs whitespace-nowrap">
              {/* Header */}
              <thead>
                <tr className="bg-[#FAF9F5] dark:bg-[#19202E] text-stone-800 dark:text-stone-200 border-b border-stone-200 dark:border-stone-800 text-[11px] font-bold">
                  {/* Sticky 1: CODE */}
                  <th className="py-3 px-3.5 sticky left-0 z-30 bg-[#FAF9F5] dark:bg-[#19202E] border-r border-stone-200 dark:border-stone-800 text-center w-24 min-w-[96px] shadow-[1px_0_0_0_#E6E4DD]">
                    CODE
                  </th>

                  {/* Sticky 2: COMPANY NAME */}
                  <th className="py-3 px-4 sticky left-24 z-30 bg-[#FAF9F5] dark:bg-[#19202E] border-r-2 border-stone-300 dark:border-stone-700 text-left w-64 min-w-[256px] shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)]">
                    COMPANY / ENTITY
                  </th>

                  {/* 6 Concurring Month Columns */}
                  {activeMonthColumns.map((col, idx) => {
                    const isLast = idx === activeMonthColumns.length - 1;
                    return (
                      <th
                        key={col.key}
                        className={cn(
                          "py-3 px-4 text-center min-w-[130px]",
                          isLast
                            ? "border-r-2 border-stone-300 dark:border-stone-700"
                            : "border-r border-stone-200 dark:border-stone-800"
                        )}
                      >
                        <div className="flex flex-col items-center">
                          <span className="uppercase text-[10px] tracking-wider text-[#C88A35] font-extrabold">
                            {col.shortName}
                          </span>
                          <span className="text-stone-700 dark:text-stone-300 text-xs font-mono font-bold">
                            {selectedYear}
                          </span>
                        </div>
                      </th>
                    );
                  })}

                  {/* Actions Column (hidden for Admin) */}
                  {!isReadOnly && (
                    <th className="py-3 px-3.5 text-center min-w-[90px] bg-[#FAF9F5] dark:bg-[#19202E]">
                      ACTIONS
                    </th>
                  )}
                </tr>
              </thead>

              {/* Table Body */}
              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                {filteredRows.map((row, idx) => {
                  const rowBg =
                    idx % 2 === 0
                      ? "bg-white dark:bg-[#151821]"
                      : "bg-[#FBFBFA] dark:bg-[#181D28]";

                  return (
                    <tr
                      key={row.id || idx}
                      className={cn(
                        "transition-colors hover:bg-amber-50/40 dark:hover:bg-amber-950/20 group",
                        rowBg
                      )}
                    >
                      {/* Sticky 1: Code */}
                      <td className="py-3 px-3.5 sticky left-0 z-20 bg-inherit border-r border-stone-200 dark:border-stone-800 text-center font-mono font-bold text-stone-900 dark:text-stone-100 shadow-[1px_0_0_0_#E6E4DD]">
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs">
                          {row.code}
                        </span>
                      </td>

                      {/* Sticky 2: Company Name */}
                      <td
                        className="py-3 px-4 sticky left-24 z-20 bg-inherit border-r-2 border-stone-300 dark:border-stone-700 text-left font-semibold text-stone-800 dark:text-stone-200 truncate max-w-[256px] shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)]"
                        title={row.companyName}
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <Building2 className="h-3.5 w-3.5 text-[#C88A35] shrink-0" />
                          <span className="truncate">{row.companyName}</span>
                        </div>
                      </td>

                      {/* 6 Monthly Figures */}
                      {activeMonthColumns.map((col, cIdx) => {
                        const val = row.monthMap[col.key];
                        const isLast = cIdx === activeMonthColumns.length - 1;
                        return (
                          <td
                            key={col.key}
                            className={cn(
                              "py-3 px-4 text-right font-mono tabular-nums text-xs",
                              isLast
                                ? "border-r-2 border-stone-300 dark:border-stone-700"
                                : "border-r border-stone-200 dark:border-stone-800"
                            )}
                          >
                            {val != null ? (
                              <span className="font-bold text-stone-900 dark:text-stone-100">
                                {formatAmount(val)}
                              </span>
                            ) : (
                              <span className="text-stone-400 font-medium">—</span>
                            )}
                          </td>
                        );
                      })}

                      {/* Actions Column (hidden for Admin) */}
                      {!isReadOnly && (
                        <td className="py-2.5 px-3.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleOpenEdit(row)}
                              title="Edit Projected Salary"
                              className="p-1.5 rounded-lg text-stone-500 hover:text-[#C88A35] hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(row.id)}
                              disabled={deletingId === row.id}
                              title="Delete Record"
                              className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>

              {/* Grand Total Footer */}
              <tfoot>
                <tr className="bg-[#FAF9F5] dark:bg-[#19202E] border-t-2 border-stone-400 dark:border-stone-600 font-bold text-stone-900 dark:text-stone-100 text-xs">
                  {/* Sticky 1: TOTAL */}
                  <td className="py-3.5 px-3.5 sticky left-0 z-20 bg-[#FAF9F5] dark:bg-[#19202E] border-r border-stone-200 dark:border-stone-800 text-center font-extrabold shadow-[1px_0_0_0_#E6E4DD]">
                    TOTAL
                  </td>

                  {/* Sticky 2: Description */}
                  <td className="py-3.5 px-4 sticky left-24 z-20 bg-[#FAF9F5] dark:bg-[#19202E] border-r-2 border-stone-300 dark:border-stone-700 font-extrabold uppercase text-[11px] text-stone-600 dark:text-stone-400 shadow-[3px_0_6px_-2px_rgba(0,0,0,0.12)]">
                    Consolidated ({filteredRows.length} Entities)
                  </td>

                  {/* Column Totals */}
                  {activeMonthColumns.map((col, cIdx) => {
                    const totalVal = columnGrandTotals[col.key] || 0;
                    const isLast = cIdx === activeMonthColumns.length - 1;
                    return (
                      <td
                        key={col.key}
                        className={cn(
                          "py-3.5 px-4 text-right font-mono font-extrabold text-stone-900 dark:text-stone-100 tabular-nums",
                          isLast
                            ? "border-r-2 border-stone-300 dark:border-stone-700"
                            : "border-r border-stone-200 dark:border-stone-800"
                        )}
                      >
                        {totalVal > 0 ? (
                          formatAmount(totalVal)
                        ) : (
                          <span className="text-stone-400">0.00</span>
                        )}
                      </td>
                    );
                  })}

                  {/* Blank Actions footer cell (hidden for Admin) */}
                  {!isReadOnly && (
                    <td className="py-3.5 px-3.5 text-center"></td>
                  )}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <ProjectedSalaryModal
        isOpen={modalOpen}
        onClose={() => {
          if (!isSaving) {
            setModalOpen(false);
            setEditingRecord(null);
          }
        }}
        onSubmit={handleSaveModal}
        initialData={editingRecord}
        companies={companies}
        isSaving={isSaving}
      />
    </div>
  );
}
