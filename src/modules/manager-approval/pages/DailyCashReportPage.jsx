import { useState, useEffect, useMemo, useCallback } from "react";
import {
  FileSpreadsheet,
  RefreshCw,
  Search,
  Filter,
  Calendar,
  Download,
} from "lucide-react";
import { cashFlowDashboardApi } from "../api/cashFlowDashboard.api";
import { masterApi } from "../../register-master/api/master.api";
import { useMasterData } from "../../../shared/context/MasterDataContext";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { Loader } from "../../../shared/components/feedback/Loader";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { Button } from "../../../shared/components/ui/Button";
import { exportDailyCashReportToExcel } from "../../../shared/utils/exportToExcel";
import { cn } from "../../../shared/utils/cn";
import { useAuth } from "../../auth/hooks/useAuth";

// Modular Constants & Components
import {
  EXCEL_EXPORT_HEADERS,
  ALL_NUMERIC_FIELD_KEYS,
  EDITABLE_FIELD_KEYS,
} from "../constants/dailyCashReport.constants";
import { DailyCashReportTableHeader } from "../components/DailyCashReportTableHeader";
import { DailyCashReportCompanyRows } from "../components/DailyCashReportCompanyRows";
import { DailyCashReportTableFooter } from "../components/DailyCashReportTableFooter";
import { SiAutoDebitReminderDrawer } from "../components/SiAutoDebitReminderDrawer";

export function DailyCashReportPage() {
  const { role, isManagement, isAdmin } = useAuth();
  const roleUpper = String(role || "").toUpperCase();
  const isManagementUser = isManagement || roleUpper === "MANAGEMENT";
  const isAdminUser = isAdmin || roleUpper === "ADMIN";
  const isReadOnlyUser = isManagementUser || isAdminUser;

  const { success, error: toastError } = useToast();
  const { companies } = useMasterData();

  // Current year-month default (YYYY-MM)
  const currentMonthStr = useMemo(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    return `${yyyy}-${mm}`;
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Raw API responses
  const [reportData, setReportData] = useState(null);
  const [allCompanies, setAllCompanies] = useState([]);
  const [allBankAccounts, setAllBankAccounts] = useState([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("all");

  // Inline editing state: { bankAccountId, currentValues, isSaving }
  const [editingRow, setEditingRow] = useState(null);

  // Fetch summary data, all companies, and all bank accounts
  const fetchData = useCallback(
    async (isSilent = false) => {
      try {
        if (!isSilent) setLoading(true);
        else setRefreshing(true);
        setError(null);

        const [res, compsRes, banksRes] = await Promise.all([
          cashFlowDashboardApi.getSummary(selectedMonth),
          masterApi.getCompanies().catch((err) => {
            console.warn("Failed to load companies in daily cash report:", err);
            return [];
          }),
          masterApi.getBankAccounts({ page: 0, size: 500 }).catch((err) => {
            console.warn(
              "Failed to load bank accounts in daily cash report:",
              err,
            );
            return [];
          }),
        ]);

        setReportData(res || { rows: [] });
        setAllCompanies(
          Array.isArray(compsRes) ? compsRes : compsRes?.content || [],
        );
        setAllBankAccounts(
          Array.isArray(banksRes) ? banksRes : banksRes?.content || [],
        );
      } catch (err) {
        console.error("Failed to load daily cash report:", err);
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load daily cash report data",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedMonth],
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Companies list for dropdown filter
  const effectiveCompanies = useMemo(() => {
    return allCompanies.length > 0 ? allCompanies : companies;
  }, [allCompanies, companies]);

  // Merged rows: All companies and their associated banks with backend cash flow summary data
  const rawRows = useMemo(() => {
    const summaryRows = Array.isArray(reportData?.rows) ? reportData.rows : [];

    const summaryByBankId = new Map();
    const summaryByAccNum = new Map();
    summaryRows.forEach((r) => {
      if (r.bankAccountId != null)
        summaryByBankId.set(String(r.bankAccountId), r);
      if (r.accountNumber)
        summaryByAccNum.set(String(r.accountNumber).trim(), r);
    });

    const effectiveBankAccounts =
      allBankAccounts.length > 0 ? allBankAccounts : [];
    const combined = [];
    const matchedSummaryBankIds = new Set();

    // Iterate through all master companies to ensure all entities and their banks are listed
    effectiveCompanies.forEach((comp) => {
      const compIdStr = String(comp.id);
      const compBanks = effectiveBankAccounts.filter(
        (b) => String(b.companyId || b.companyNameId) === compIdStr,
      );

      if (compBanks.length > 0) {
        compBanks.forEach((bank) => {
          const bankIdStr = String(bank.id);
          const bankAccStr = String(bank.accountNumber || "").trim();
          const match =
            summaryByBankId.get(bankIdStr) ||
            (bankAccStr ? summaryByAccNum.get(bankAccStr) : null);

          if (match) {
            matchedSummaryBankIds.add(String(match.bankAccountId));
            const rowObj = {
              ...match,
              bankAccountId: bank.id,
              companyId: comp.id,
              code: comp.code || match.code || `CMP-${comp.id}`,
              businessEntity:
                comp.businessEntity ||
                comp.name ||
                match.businessEntity ||
                match.company ||
                `Company #${comp.id}`,
              company:
                comp.businessEntity ||
                comp.name ||
                match.company ||
                `Company #${comp.id}`,
              bank: bank.bankName || match.bank || "—",
              accountNumber: bank.accountNumber || match.accountNumber || "",
            };
            // Ensure non-existent fields are null so "-" is displayed
            ALL_NUMERIC_FIELD_KEYS.forEach((k) => {
              if (
                rowObj[k] === undefined ||
                rowObj[k] === null ||
                rowObj[k] === ""
              ) {
                rowObj[k] = null;
              }
            });
            combined.push(rowObj);
          } else {
            // Bank account configured in master, but has no summary activity this month: show "-"
            const emptyRow = {
              bankAccountId: bank.id,
              companyId: comp.id,
              month: selectedMonth,
              code: comp.code || `CMP-${comp.id}`,
              company:
                comp.businessEntity || comp.name || `Company #${comp.id}`,
              businessEntity:
                comp.businessEntity || comp.name || `Company #${comp.id}`,
              bank: bank.bankName || "—",
              accountNumber: bank.accountNumber || "",
            };
            ALL_NUMERIC_FIELD_KEYS.forEach((k) => {
              emptyRow[k] = null;
            });
            combined.push(emptyRow);
          }
        });
      } else {
        // Company has no banks registered yet in master
        const compSummaryRows = summaryRows.filter(
          (r) =>
            String(r.companyId) === compIdStr &&
            !matchedSummaryBankIds.has(String(r.bankAccountId)),
        );
        if (compSummaryRows.length > 0) {
          compSummaryRows.forEach((r) => {
            matchedSummaryBankIds.add(String(r.bankAccountId));
            combined.push({
              ...r,
              companyId: comp.id,
              code: comp.code || r.code,
              businessEntity:
                comp.businessEntity ||
                comp.name ||
                r.businessEntity ||
                r.company,
            });
          });
        } else {
          // Placeholder company row with no bank
          const placeholderRow = {
            bankAccountId: `comp-${comp.id}-nobank`,
            companyId: comp.id,
            month: selectedMonth,
            code: comp.code || `CMP-${comp.id}`,
            company: comp.businessEntity || comp.name || `Company #${comp.id}`,
            businessEntity:
              comp.businessEntity || comp.name || `Company #${comp.id}`,
            bank: "—",
            accountNumber: "",
          };
          ALL_NUMERIC_FIELD_KEYS.forEach((k) => {
            placeholderRow[k] = null;
          });
          combined.push(placeholderRow);
        }
      }
    });

    // Also include any summary rows that didn't match any master company
    summaryRows.forEach((r) => {
      if (
        r.bankAccountId &&
        !matchedSummaryBankIds.has(String(r.bankAccountId))
      ) {
        combined.push(r);
      }
    });

    return combined;
  }, [
    reportData,
    allCompanies,
    allBankAccounts,
    effectiveCompanies,
    selectedMonth,
  ]);

  // Filtered rows based on search and company filter
  const filteredRows = useMemo(() => {
    return rawRows.filter((row) => {
      if (
        selectedCompanyId !== "all" &&
        String(row.companyId) !== String(selectedCompanyId)
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const code = String(row.code || "").toLowerCase();
        const entity = String(
          row.businessEntity || row.company || "",
        ).toLowerCase();
        const bank = String(row.bank || "").toLowerCase();
        const acc = String(row.accountNumber || "").toLowerCase();
        return (
          code.includes(q) ||
          entity.includes(q) ||
          bank.includes(q) ||
          acc.includes(q)
        );
      }
      return true;
    });
  }, [rawRows, selectedCompanyId, searchQuery]);

  // Group rows company-wise
  const groupedCompanyRows = useMemo(() => {
    const map = new Map();
    filteredRows.forEach((row) => {
      const compId = row.companyId || row.code || "unknown";
      if (!map.has(compId)) {
        map.set(compId, {
          companyId: compId,
          code: row.code || "—",
          companyName: row.businessEntity || row.company || "—",
          rows: [],
        });
      }
      map.get(compId).rows.push(row);
    });
    return Array.from(map.values());
  }, [filteredRows]);

  // Compute Grand Totals across currently filtered rows
  const grandTotals = useMemo(() => {
    // If no filter active and API provided grandTotals, use API's grand totals
    if (selectedCompanyId === "all" && !searchQuery.trim() && reportData) {
      return {
        glAmount: reportData.grandTotalGl ?? 0,
        asPerBankAmount: reportData.grandTotalBank ?? 0,
        difference: reportData.grandTotalDifference ?? 0,
        cdcIssued: reportData.grandTotalCdc ?? 0,
        siAutoDebit: reportData.grandTotalSi ?? 0,
        ttTransfer: reportData.grandTotalTt ?? 0,
        totalCdcSiTt: reportData.grandTotalCdcSiTt ?? 0,
        pdcIssued: reportData.grandTotalPdc ?? 0,
        icPayment: reportData.grandTotalIcPayment ?? 0,
        totalOutflow: reportData.grandTotalOutflow ?? 0,
        cdcReceived: reportData.grandTotalCdcReceived ?? 0,
        pdcReceived: reportData.grandTotalPdcReceived ?? 0,
        collection: reportData.grandTotalCollection ?? 0,
        icReceipt: reportData.grandTotalIcReceipt ?? 0,
        totalInflow: reportData.grandTotalInflow ?? 0,
        bankPositionBeforeSettlement:
          reportData.grandTotalBankPositionBefore ?? 0,
        bankPositionAfterSettlement:
          reportData.grandTotalBankPositionAfter ?? 0,
        projectedPayments: reportData.grandTotalProjectedPayments ?? 0,
        projectedSalaryPayments:
          reportData.grandTotalProjectedSalaryPayments ?? 0,
        projectedReceipts: reportData.grandTotalProjectedReceipts ?? 0,
        totalProjectedBankPosition:
          reportData.grandTotalProjectedBankPosition ?? 0,
      };
    }

    // Dynamic calculation across rows
    const initialTotals = ALL_NUMERIC_FIELD_KEYS.reduce((acc, key) => {
      acc[key] = 0;
      return acc;
    }, {});

    return filteredRows.reduce((acc, r) => {
      ALL_NUMERIC_FIELD_KEYS.forEach((key) => {
        const val = r[key];
        if (
          val !== null &&
          val !== undefined &&
          val !== "" &&
          !isNaN(Number(val))
        ) {
          acc[key] += Number(val);
        }
      });
      return acc;
    }, initialTotals);
  }, [filteredRows, selectedCompanyId, searchQuery, reportData]);

  // Inline editing handlers
  const handleStartEdit = (row) => {
    if (typeof row.bankAccountId !== "number") {
      toastError(
        "This company does not have an active bank account configured",
      );
      return;
    }
    const currentValues = {};
    EDITABLE_FIELD_KEYS.forEach((key) => {
      currentValues[key] = row[key] != null ? row[key] : "";
    });

    setEditingRow({
      bankAccountId: row.bankAccountId,
      currentValues,
      isSaving: false,
    });
  };

  const handleCancelEdit = () => {
    setEditingRow(null);
  };

  const handleFieldChange = (field, val) => {
    setEditingRow((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        currentValues: {
          ...prev.currentValues,
          [field]: val,
        },
      };
    });
  };

  const handleSaveEdit = async () => {
    if (!editingRow || typeof editingRow.bankAccountId !== "number") return;
    try {
      setEditingRow((prev) => ({ ...prev, isSaving: true }));
      const payload = {
        siAutoDebit: Number(editingRow.currentValues.siAutoDebit) || 0,
        cdcReceived: Number(editingRow.currentValues.cdcReceived) || 0,
        collection: Number(editingRow.currentValues.collection) || 0,
        pdcReceived: Number(editingRow.currentValues.pdcReceived) || 0,
        projectedPayments:
          Number(editingRow.currentValues.projectedPayments) || 0,
        projectedReceipts:
          Number(editingRow.currentValues.projectedReceipts) || 0,
      };

      await cashFlowDashboardApi.updateEditableValues(
        editingRow.bankAccountId,
        selectedMonth,
        payload,
      );
      success("Bank cash flow figures updated successfully");
      setEditingRow(null);
      await fetchData(true);
    } catch (err) {
      console.error("Failed to save values:", err);
      toastError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update values",
      );
      setEditingRow((prev) => (prev ? { ...prev, isSaving: false } : null));
    }
  };

  // Export to Excel handler
  const handleExportExcel = async () => {
    try {
      await exportDailyCashReportToExcel({
        filename: `Daily_Cash_Report_${selectedMonth}.xlsx`,
        sheetName: "Daily Cash Report",
        title: `Falcon Group - Daily Cash Report (${selectedMonth})`,
        groupedCompanies: groupedCompanyRows,
        grandTotals,
        numericFieldKeys: ALL_NUMERIC_FIELD_KEYS,
      });

      success("Daily Cash Report exported successfully");
    } catch (err) {
      console.error("Export error:", err);
      toastError("Failed to export Daily Cash Report to Excel");
    }
  };

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="bg-white rounded-xl shadow-xs border border-stone-200 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#FAF9F5] border border-[#E6E4DD] flex items-center justify-center text-[#C88A35] shadow-xs">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-stone-900 tracking-tight">
                Daily Cash Report
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                Manager View
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Consolidated multi-entity bank balances, total outflows, inflows,
              and projected positions
            </p>
          </div>
        </div>

        {/* Controls: Month picker, Refresh, Export */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-stone-50 px-3 py-1.5 rounded-lg border border-stone-200">
            <Calendar className="h-4 w-4 text-stone-500" />
            <span className="text-xs font-medium text-stone-600">Month:</span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="text-xs font-semibold bg-white border border-stone-300 rounded px-2 py-1 text-stone-800 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchData(true)}
            disabled={loading || refreshing}
            className="flex items-center gap-1.5 text-xs text-stone-700 bg-white hover:bg-stone-50"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
            />
            Refresh
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportExcel}
            disabled={loading || filteredRows.length === 0}
            className="gap-1.5 border-[#E6E4DD] dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-[#FAF9F5] dark:bg-[#141923] hover:bg-stone-100/70 dark:hover:bg-stone-800 text-xs font-semibold shadow-2xs cursor-pointer"
            title="Export Daily Cash Report to Excel"
          >
            <Download className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Export Excel</span>
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-xl shadow-xs border border-stone-200 p-3 sm:px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              placeholder="Search code, entity, bank..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#C88A35] text-stone-900"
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

          {/* Company Filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-stone-400" />
            <select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="text-xs bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5 text-stone-800 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
            >
              <option value="all">All Companies</option>
              {effectiveCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.businessEntity || c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-stone-500">
          <span>
            Showing{" "}
            <strong className="text-stone-800">{filteredRows.length}</strong>{" "}
            bank accounts across{" "}
            <strong className="text-stone-800">
              {groupedCompanyRows.length}
            </strong>{" "}
            companies
          </span>
        </div>
      </div>

      {/* SI Auto-Debit Reminder Edge Tab */}
      <SiAutoDebitReminderDrawer />

      {/* Main Content Area */}
      {loading ? (
        <div className="p-16 flex justify-center bg-white rounded-xl border border-stone-200">
          <Loader text="Loading daily cash report..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchData(false)} />
      ) : filteredRows.length === 0 ? (
        <EmptyState
          title="No records found"
          message={`No daily cash flow data available for ${selectedMonth}`}
        />
      ) : (
        /* The Big Table Container with Horizontal Scroll */
        <div className="bg-white rounded-xl shadow-xs border border-stone-200 overflow-hidden">
          <div className="overflow-x-auto relative">
            <table className="min-w-max w-full text-left border-collapse text-xs whitespace-nowrap">
              {/* Header */}
              <DailyCashReportTableHeader showActionColumn={!isReadOnlyUser} />

              {/* Body */}
              <tbody className="divide-y divide-stone-200">
                {groupedCompanyRows.map((group) => (
                  <DailyCashReportCompanyRows
                    key={group.companyId}
                    group={group}
                    editingRow={editingRow}
                    readOnly={isReadOnlyUser}
                    showActionColumn={!isReadOnlyUser}
                    onStartEdit={handleStartEdit}
                    onCancelEdit={handleCancelEdit}
                    onFieldChange={handleFieldChange}
                    onSaveEdit={handleSaveEdit}
                  />
                ))}
              </tbody>

              {/* Footer */}
              <DailyCashReportTableFooter
                grandTotals={grandTotals}
                accountsCount={filteredRows.length}
                showActionColumn={!isReadOnlyUser}
              />
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
