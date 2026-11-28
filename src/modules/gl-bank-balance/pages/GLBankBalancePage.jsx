import { useState, useEffect, useCallback, useMemo } from "react";
import { Plus, Search, RefreshCw, Scale, AlertTriangle, CheckCircle2, Pencil, Trash2, Download } from "lucide-react";
import { glApi } from "../api/gl.api";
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
import { GLModal } from "../components/GLModal";
import { formatAmount, formatCurrency } from "../../../shared/utils/formatCurrency";
import { exportSingleTableToExcel } from "../../../shared/utils/exportToExcel";
import { cn } from "../../../shared/utils/cn";
import { useAuth } from "../../auth/hooks/useAuth";

export function GLBankBalancePage() {
  const { role, isManager, isAdmin, isManagement } = useAuth();
  const roleUpper = String(role || "").toUpperCase();
  const isReadOnlyView = isAdmin || roleUpper === "ADMIN" || isManagement || roleUpper === "MANAGEMENT";

  const [records, setRecords] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [selectedCompany, setSelectedCompany] = useState("ALL");
  const [varianceOnly, setVarianceOnly] = useState(false);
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
      let data;
      if (selectedCompany !== "ALL") {
        data = await glApi.getByCompany(selectedCompany);
      } else {
        data = await glApi.getAll();
      }
      const items = Array.isArray(data)
        ? data
        : Array.isArray(data?.records)
        ? data.records
        : Array.isArray(data?.content)
        ? data.content
        : [];
      setRecords(items);
    } catch (err) {
      const msg = err.message || "Failed to load GL balances from backend.";
      setError(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedCompany, toastError]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // Company map & Bank Account map
  const companyMap = useMemo(() => {
    const map = {};
    companies.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [companies]);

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
      const gl = Number(item.glAmount) || 0;
      const bank = Number(item.asPerBankAmount) || 0;
      const diff = gl - bank;

      if (varianceOnly && Math.abs(diff) < 0.001) {
        return false;
      }

      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      const glCode = String(item.glCode || "").toLowerCase();
      const desc = String(item.description || "").toLowerCase();
      const bObj = bankMap[item.bankNameId || item.bankAccountId || item.bankAccount?.id];
      const bankName = String(bObj?.bankName || item.bankAccount?.bankName || "").toLowerCase();
      return glCode.includes(q) || desc.includes(q) || bankName.includes(q);
    });
  }, [records, varianceOnly, search, bankMap]);

  const paginatedRecords = useMemo(() => {
    const start = currentPage * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // Metrics
  const metrics = useMemo(() => {
    let totalGL = 0;
    let totalBank = 0;
    let varianceCount = 0;

    filteredRecords.forEach((r) => {
      const gl = Number(r.glAmount) || 0;
      const bank = Number(r.asPerBankAmount) || 0;
      totalGL += gl;
      totalBank += bank;
      if (Math.abs(gl - bank) > 0.009) {
        varianceCount++;
      }
    });

    const netVariance = totalGL - totalBank;
    return { totalGL, totalBank, netVariance, varianceCount };
  }, [filteredRecords]);

  // Handlers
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
        await glApi.update(editingRecord.id, payload);
        success("GL & Bank balance updated successfully");
      } else {
        await glApi.create(payload);
        success("GL & Bank balance saved successfully");
      }
      setModalOpen(false);
      loadRecords();
    } catch (err) {
      toastError(err.message || "Failed to save balance record");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = (rec) => {
    setDeleteDialog({
      open: true,
      id: rec.id,
      title: "Delete GL Balance Record",
      name: `${rec.glCode} - ${rec.description || "Reconciliation"}`,
      loading: false,
    });
  };

  const handleExecuteDelete = async () => {
    setDeleteDialog((prev) => ({ ...prev, loading: true }));
    try {
      await glApi.delete(deleteDialog.id);
      success("Balance record removed");
      setDeleteDialog({ open: false, id: null, title: "", name: "", loading: false });
      loadRecords();
    } catch (err) {
      toastError(err.message || "Failed to delete balance record");
      setDeleteDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleExportData = async () => {
    try {
      const selectedCompObj = selectedCompany !== "ALL" ? companyMap[selectedCompany] : null;
      const filename = selectedCompObj
        ? `GL_Bank_Balance_${selectedCompObj.code}`
        : "GL_Bank_Balance_Consolidated";

      const headers = [
        "CODE",
        "BUSINESS ENTITY",
        "BANK",
        "AC NUMBER",
        "GL CODE",
        "DESCRIPTION",
        "GL AMOUNT",
        "AS PER BANK",
        "DIFFERENCE",
      ];

      const rows = filteredRecords.map((item) => {
        const comp = companyMap[item.companyNameId || item.company?.id] || item.company;
        const bankAcc = bankMap[item.bankNameId || item.bankAccountId || item.bankAccount?.id] || item.bankAccount;
        const gl = Number(item.glAmount) || 0;
        const bank = Number(item.asPerBankAmount) || 0;
        const diff = item.differenceAmount != null ? Number(item.differenceAmount) : (gl - bank);

        return [
          comp?.code || (item.companyNameId ? `ID:${item.companyNameId}` : "—"),
          comp?.businessEntity || comp?.name || "—",
          bankAcc?.bankName || item.bankName || "—",
          bankAcc?.accountNumber || item.accountNumber || "—",
          item.glCode || "—",
          item.description || "—",
          gl,
          bank,
          diff,
        ];
      });

      const totals = [
        "TOTAL",
        "",
        "",
        "",
        "",
        "",
        metrics.totalGL,
        metrics.totalBank,
        metrics.netVariance,
      ];

      await exportSingleTableToExcel({
        filename: `${filename}.xlsx`,
        sheetName: "GL_Bank_Balance",
        title: `${selectedCompObj?.businessEntity || selectedCompObj?.name || "Falcon Group"} - GL & Bank Balance Reconciliation`,
        headers,
        rows,
        totals,
        amountColIndices: [6, 7, 8],
      });

      success("GL and Bank Balance exported to Excel successfully");
    } catch (err) {
      console.error("Export error:", err);
      toastError("Failed to export GL and Bank Balance to Excel");
    }
  };

  return (
    <div className="space-y-4.5">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-stone-900 tracking-tight">GL & Bank Balance Reconciliation</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Compare General Ledger book balances against official bank statements to isolate reconciliation variances.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
            title="Export GL balance records to Excel / CSV"
          >
            <Download className="h-4 w-4 text-[#C88A35]" />
            <span>Export Excel</span>
          </Button>
          {!isReadOnlyView && (
            <Button variant="primary" size="md" onClick={handleOpenAdd} className="gap-1.5 bg-[#1E1C1A]">
              <Plus className="h-4 w-4" />
              <span>Record Balance</span>
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards commented out as totals are now shown at the bottom of the table
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard
          title="Total Ledger Balance (GL)"
          value={formatCurrency(metrics.totalGL)}
          subtitle="Book value across all accounts"
          icon={Scale}
          color="gold"
        />
        <KpiCard
          title="Bank Statement Balance"
          value={formatCurrency(metrics.totalBank)}
          subtitle="Confirmed bank balances"
          icon={CheckCircle2}
          color="green"
        />
        <KpiCard
          title="Net Variance (GL − Bank)"
          value={formatCurrency(metrics.netVariance)}
          valueColor={metrics.netVariance === 0 ? "text-[#059669] dark:text-emerald-400" : "text-[#DC2626] dark:text-rose-400"}
          subtitle={
            metrics.varianceCount > 0
              ? `${metrics.varianceCount} account(s) require attention`
              : "All accounts fully reconciled"
          }
          icon={AlertTriangle}
          color={metrics.varianceCount > 0 ? "red" : "green"}
        />
      </div>
      */}

      {/* Filter Bar */}
      <div className="bg-white rounded-lg border border-[#E6E4DD] shadow-2xs p-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="w-full sm:w-56">
              <select
                value={selectedCompany}
                onChange={(e) => {
                  setSelectedCompany(e.target.value);
                  setCurrentPage(0);
                }}
                className="w-full h-8.5 rounded-md border border-[#E6E4DD] bg-white px-2.5 text-xs text-stone-800 font-medium focus:outline-hidden focus:border-[#C88A35]"
              >
                <option value="ALL">All Companies</option>
                {companies.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.code} — {c.businessEntity}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-stone-700 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={varianceOnly}
                onChange={(e) => setVarianceOnly(e.target.checked)}
                className="rounded border-[#E6E4DD] text-[#DC2626] focus:ring-[#DC2626] h-4 w-4"
              />
              <span>Show Unbalanced Variances Only ({metrics.varianceCount})</span>
            </label>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              placeholder="Search GL code, bank, description..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full h-8.5 pl-8 pr-2.5 rounded-md border border-[#E6E4DD] bg-white text-xs text-stone-800 placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35]"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-[#E6E4DD] shadow-2xs overflow-hidden">
        {loading ? (
          <Loader label="Retrieving GL & bank balances..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadRecords} />
        ) : filteredRecords.length === 0 ? (
          <EmptyState
            title="No balance reconciliation records"
            description="Record your bank statement and general ledger balances to verify treasury figures."
            actionLabel="Record Balance"
            onAction={handleOpenAdd}
            icon={Scale}
          />
        ) : (
          <div className="overflow-x-auto relative">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#FAF9F5] dark:bg-[#191F2B] border-b border-[#E6E4DD] dark:border-[#262E3F] text-stone-700 dark:text-stone-300 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2.5 px-3 sticky left-0 z-20 bg-[#FAF9F5] dark:bg-[#191F2B] w-28 text-stone-800 dark:text-stone-200">GL Code</th>
                  <th className="py-2.5 px-3 w-32 text-stone-800 dark:text-stone-200">Company</th>
                  <th className="py-2.5 px-3 min-w-[180px] text-stone-800 dark:text-stone-200">Bank Account</th>
                  <th className="py-2.5 px-3 min-w-[200px] text-stone-800 dark:text-stone-200">Description</th>
                  <th className="py-2.5 px-3 w-32 text-center text-stone-800 dark:text-stone-200">Balance per GL</th>
                  <th className="py-2.5 px-3 w-32 text-center text-stone-800 dark:text-stone-200">Balance per Bank</th>
                  <th className="py-2.5 px-3 w-32 text-center font-bold text-stone-800 dark:text-stone-200">Difference</th>
                  <th className="py-2.5 px-3 w-28 text-center text-stone-800 dark:text-stone-200">Status</th>
                  <th className="py-2.5 px-3 w-20 text-center text-stone-800 dark:text-stone-200">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E4DD] dark:divide-[#262E3F]">
                {paginatedRecords.map((item) => {
                  const comp = companyMap[item.companyNameId || item.company?.id] || item.company;
                  const bankAcc = bankMap[item.bankNameId || item.bankAccountId || item.bankAccount?.id] || item.bankAccount;
                  const gl = Number(item.glAmount) || 0;
                  const bank = Number(item.asPerBankAmount) || 0;
                  const diff = item.differenceAmount != null ? Number(item.differenceAmount) : (gl - bank);
                  const hasVariance = Math.abs(diff) > 0.009;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleOpenView(item)}
                      className={cn(
                        "transition-colors duration-150 group cursor-pointer",
                        hasVariance
                          ? "bg-rose-50/70 dark:bg-rose-950/25 hover:bg-rose-100/70 dark:hover:bg-rose-950/35 border-l-3 border-l-rose-500"
                          : "hover:bg-[#EEF2F6] dark:hover:bg-[#1C2537]"
                      )}
                    >
                      <td
                        className={cn(
                          "py-2.5 px-3 font-mono font-bold text-stone-900 dark:text-stone-100 sticky left-0 z-10 border-r border-stone-100 dark:border-[#262E3F]",
                          hasVariance
                            ? "bg-rose-50/90 dark:bg-rose-950/40 group-hover:bg-rose-100/80 dark:group-hover:bg-rose-950/50"
                            : "bg-white dark:bg-[#141923] group-hover:bg-[#EEF2F6] dark:group-hover:bg-[#1C2537]"
                        )}
                      >
                        <div className="flex items-center gap-1.5">
                          {hasVariance && (
                            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse shrink-0" title="Reconciliation variance detected" />
                          )}
                          <span>{item.glCode}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
                          {comp?.code || "—"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-stone-800 dark:text-stone-200">
                        {bankAcc?.bankName || item.bankName || "—"}
                        {bankAcc?.accountNumber && (
                          <span className="block text-[11px] font-mono text-stone-500 dark:text-stone-400">
                            {bankAcc.accountNumber}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-stone-800 dark:text-stone-200">
                        {item.description || "—"}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                        {formatAmount(gl)}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                        {formatAmount(bank)}
                      </td>
                      {/* Difference column with strict visual attention for mismatches */}
                      <td className="py-2.5 px-3 text-center font-mono font-bold tabular-nums">
                        {hasVariance ? (
                          <span className="text-[#DC2626] bg-rose-100/80 px-2 py-0.5 rounded border border-rose-200">
                            {formatAmount(diff)}
                          </span>
                        ) : (
                          <span className="text-[#059669]">0.00</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {hasVariance ? (
                          <Badge variant="unbalanced">Variance</Badge>
                        ) : (
                          <Badge variant="reconciled">Reconciled</Badge>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {isReadOnlyView ? (
                          <span className="text-[10px] text-stone-400 font-mono italic">View</span>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5 opacity-80 group-hover:opacity-100">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEdit(item);
                              }}
                              className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-900 dark:text-white bg-stone-100 dark:bg-stone-800 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black border border-stone-300 dark:border-stone-600 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                              title="Edit balance record"
                            >
                              <Pencil className="h-4 w-4 stroke-[2]" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleConfirmDelete(item);
                              }}
                              className="h-8 w-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white border border-rose-200 dark:border-rose-900/60 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                              title="Delete balance record"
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
                  <td className="py-2.5 px-3 sticky left-0 z-10 bg-[#FAF9F5] dark:bg-[#1A2234] border-r border-stone-200 dark:border-stone-700 uppercase tracking-wider text-stone-700 dark:text-stone-300">
                    TOTAL ({filteredRecords.length})
                  </td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3"></td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-stone-900 dark:text-stone-100">
                    {formatAmount(metrics.totalGL)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums text-stone-900 dark:text-stone-100">
                    {formatAmount(metrics.totalBank)}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                    <span className={Math.abs(metrics.netVariance) > 0.009 ? "text-rose-600 font-bold" : "text-emerald-600"}>
                      {formatAmount(metrics.netVariance)}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {metrics.varianceCount > 0 ? (
                      <span className="text-[11px] text-rose-600 font-semibold">{metrics.varianceCount} Mismatches</span>
                    ) : (
                      <span className="text-[11px] text-emerald-600 font-semibold">Balanced</span>
                    )}
                  </td>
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

      {/* GL Modal */}
      <GLModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        glRecord={editingRecord}
        companies={companies}
        bankAccounts={bankAccounts}
        loading={saving}
        readOnly={modalReadOnly}
      />

      {/* Delete Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog((prev) => ({ ...prev, open: false }))}
        onConfirm={handleExecuteDelete}
        title={deleteDialog.title}
        description={`Are you sure you want to delete balance record ${deleteDialog.name}?`}
        loading={deleteDialog.loading}
      />
    </div>
  );
}
