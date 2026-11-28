import React from "react";
import { CreditCard, Building2 } from "lucide-react";
import { Loader } from "../../../shared/components/feedback/Loader";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { Pagination } from "../../../shared/components/tables/Pagination";
import { formatCurrency } from "../../../shared/utils/formatCurrency";
import ChequeRow from "./ChequeRow";

/**
 * ChequeTable Component:
 * Handles rendering the main cheque records table (headers, grouped company view with subtotals,
 * flat paginated view, grand totals footer, and pagination controls).
 */
export default function ChequeTable({
  loading,
  error,
  filteredCheques = [],
  paginatedCheques = [],
  groupedCheques = null,
  routeCompanyId,
  isManagerMode,
  readOnly = false,
  search,
  statusFilter,
  selectedBank,
  metrics,
  currentPage,
  pageSize,
  setCurrentPage,
  loadCheques,
  handleOpenAdd,
  handleOpenView,
  handleOpenEdit,
  handleConfirmDelete,
  getCompanyName,
  getCompanyCode,
  getBankAccountName,
}) {
  return (
    <div className="rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] shadow-xs overflow-hidden">
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader label="Synchronizing cheque register from banking server..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadCheques} />
      ) : filteredCheques.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={isManagerMode ? "No Approved Cheques Found" : "No Cheques Found"}
          description={
            search || statusFilter !== "ALL" || selectedBank !== "ALL"
              ? "No cheque records match your applied filter conditions."
              : isManagerMode
              ? "No manager-approved cheques in the database for this entity yet. Review pending items above."
              : "No cheque vouchers have been recorded for this entity yet."
          }
          actionLabel={isManagerMode ? undefined : "Record New Cheque"}
          onAction={isManagerMode ? undefined : handleOpenAdd}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-[#FAF9F5] dark:bg-[#191F2B] text-stone-700 dark:text-stone-300 font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3">Chq No.</th>
                <th className="py-3 px-3">Chq Date</th>
                <th className="py-3 px-3">Company Name</th>
                <th className="py-3 px-3">Issued Date</th>
                <th className="py-3 px-3">Bank</th>
                <th className="py-3 px-3">PDC/CDC</th>
                <th className="py-3 px-3 text-center">Amount</th>
                <th className="py-3 px-3 text-center">Cleared</th>
                <th className="py-3 px-3 text-center">Balance</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3">Cleared date</th>
                <th className="py-3 px-3">Remarks</th>
                <th className="py-3 px-3 text-center w-20">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E4DD]/60 dark:divide-[#262E3F]/60">
              {routeCompanyId === "all" && groupedCheques ? (
                groupedCheques.map((group, groupIdx) => (
                  <React.Fragment key={group.companyId || groupIdx}>
                    {/* Company Section Header Row */}
                    <tr
                      key={`header-${group.companyId}`}
                      className="bg-amber-100/90 dark:bg-[#251f16] border-t-2 border-b border-amber-300/80 dark:border-amber-800/80 border-l-4 border-l-[#C88A35] shadow-xs"
                    >
                      <td colSpan={13} className="py-2.5 px-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="h-6 w-6 rounded-md bg-[#C88A35] text-white flex items-center justify-center shadow-xs shrink-0">
                              <Building2 className="h-3.5 w-3.5" />
                            </div>
                            <span className="font-black text-sm uppercase tracking-wide text-amber-950 dark:text-amber-100">
                              {group.companyName || group.companyCode}
                            </span>
                            {group.companyCode && (
                              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700/60 shadow-2xs">
                                {group.companyCode}
                              </span>
                            )}
                          </div>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white dark:bg-stone-800 border border-amber-300/70 dark:border-amber-700/60 text-[11px] font-bold text-amber-950 dark:text-amber-200 shadow-2xs">
                            {group.records.length} {group.records.length === 1 ? "cheque" : "cheques"}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {/* Company Cheque Rows */}
                    {group.records.map((chq) => (
                      <ChequeRow
                        key={chq.id || chq.chequeNumber}
                        chq={chq}
                        readOnly={readOnly}
                        onOpenView={handleOpenView}
                        onOpenEdit={handleOpenEdit}
                        onConfirmDelete={handleConfirmDelete}
                        getCompanyName={getCompanyName}
                        getCompanyCode={getCompanyCode}
                        getBankAccountName={getBankAccountName}
                      />
                    ))}

                    {/* Company Subtotal Row */}
                    <tr
                      key={`subtotal-${group.companyId}`}
                      className="bg-stone-100 dark:bg-[#141A24] border-t border-stone-300 dark:border-stone-700 border-b-2 border-stone-400 dark:border-stone-500 font-bold text-xs whitespace-nowrap"
                    >
                      <td
                        colSpan={5}
                        className="py-3 px-3 uppercase tracking-wider text-stone-900 dark:text-stone-100 font-extrabold whitespace-nowrap"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider text-xs">
                            Subtotal:
                          </span>
                          <span className="font-extrabold text-stone-900 dark:text-stone-100 text-xs">
                            {group.companyName || group.companyCode}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-center align-middle whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-stretch text-xs font-mono whitespace-nowrap">
                          <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-2xs whitespace-nowrap">
                            <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 font-sans tracking-wide shrink-0">CDC</span>
                            <span className="font-extrabold text-stone-900 dark:text-white tabular-nums whitespace-nowrap">
                              {formatCurrency(group.cdcTotal || 0)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 shadow-2xs whitespace-nowrap">
                            <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 font-sans tracking-wide shrink-0">PDC</span>
                            <span className="font-extrabold text-stone-900 dark:text-white tabular-nums whitespace-nowrap">
                              {formatCurrency(group.pdcTotal || 0)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-extrabold text-stone-950 dark:text-white tabular-nums text-[13px] whitespace-nowrap">
                        {formatCurrency(group.totalAmt)}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums text-[13px] whitespace-nowrap">
                        {formatCurrency(group.totalCleared)}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-extrabold text-rose-700 dark:text-rose-300 tabular-nums text-[13px] whitespace-nowrap">
                        {formatCurrency(group.totalBalance)}
                      </td>
                      <td colSpan={4} />
                    </tr>

                    {/* Blank Row After Subtotal */}
                    <tr
                      key={`blank-${group.companyId}`}
                      className="h-8 border-none select-none pointer-events-none"
                      aria-hidden="true"
                    >
                      <td colSpan={13} className="py-3 border-none bg-transparent">
                        &nbsp;
                      </td>
                    </tr>
                  </React.Fragment>
                ))
              ) : (
                paginatedCheques.map((chq) => (
                  <ChequeRow
                    key={chq.id || chq.chequeNumber}
                    chq={chq}
                    readOnly={readOnly}
                    onOpenView={handleOpenView}
                    onOpenEdit={handleOpenEdit}
                    onConfirmDelete={handleConfirmDelete}
                    getCompanyName={getCompanyName}
                    getCompanyCode={getCompanyCode}
                    getBankAccountName={getBankAccountName}
                  />
                ))
              )}
            </tbody>
            <tfoot className="border-t-2 border-stone-400 dark:border-stone-600 bg-stone-100 dark:bg-[#161D2A] font-bold text-stone-900 dark:text-stone-100 text-xs whitespace-nowrap">
              <tr>
                <td
                  colSpan={5}
                  className="py-3 px-3 uppercase tracking-wider text-stone-900 dark:text-stone-100 font-extrabold whitespace-nowrap"
                >
                  {routeCompanyId === "all" ? "GRAND TOTAL" : "Total"} ({metrics.totalRecords || filteredCheques.length} Records)
                </td>
                <td className="py-2 px-2 text-center align-middle whitespace-nowrap">
                  <div className="flex flex-col gap-1 items-stretch text-xs font-mono whitespace-nowrap">
                    <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 shadow-2xs whitespace-nowrap">
                      <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 font-sans tracking-wide shrink-0">CDC</span>
                      <span className="font-extrabold text-stone-950 dark:text-white tabular-nums whitespace-nowrap">
                        {formatCurrency(metrics.totalCdc || 0)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 px-2 py-0.5 rounded bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 shadow-2xs whitespace-nowrap">
                      <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 font-sans tracking-wide shrink-0">PDC</span>
                      <span className="font-extrabold text-stone-950 dark:text-white tabular-nums whitespace-nowrap">
                        {formatCurrency(metrics.totalPdc || 0)}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-center font-mono font-extrabold text-stone-900 dark:text-stone-100 tabular-nums text-sm whitespace-nowrap">
                  {formatCurrency(metrics.totalAmt)}
                </td>
                <td className="py-3 px-3 text-center font-mono font-extrabold text-[#059669] dark:text-emerald-400 tabular-nums text-sm whitespace-nowrap">
                  {formatCurrency(metrics.totalCleared)}
                </td>
                <td className="py-3 px-3 text-center font-mono font-extrabold text-[#DC2626] dark:text-rose-400 tabular-nums text-sm whitespace-nowrap">
                  {formatCurrency(metrics.totalBalance)}
                </td>
                <td colSpan={4} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Pagination */}
      {routeCompanyId !== "all" && (
        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(filteredCheques.length / pageSize)}
          totalElements={filteredCheques.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  );
}
