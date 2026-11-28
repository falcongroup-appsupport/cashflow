import React from "react";
import { Send, Building2 } from "lucide-react";
import { Loader } from "../../../shared/components/feedback/Loader";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { Pagination } from "../../../shared/components/tables/Pagination";
import { formatAmount } from "../../../shared/utils/formatCurrency";
import TTRow from "./TTRow";

/**
 * Main table component for TT Register records (grouped view by entity or flat paginated view).
 */
export default function TTTable({
  loading,
  error,
  filteredMainRecords = [],
  paginatedMainRecords = [],
  groupedMainRecords = null,
  routeCompanyId,
  isManagerMode,
  readOnly = false,
  bankMap = {},
  getCompanyInfo,
  mainMetrics,
  currentPage,
  pageSize,
  setCurrentPage,
  loadTTs,
  handleOpenAdd,
  handleOpenView,
  handleOpenEdit,
  handleConfirmDelete,
}) {
  return (
    <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
      {loading ? (
        <Loader label="Synchronizing TT register records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTTs} />
      ) : filteredMainRecords.length === 0 ? (
        <EmptyState
          title={
            isManagerMode
              ? "No approved wire transfers"
              : "No wire transfers recorded"
          }
          description={
            isManagerMode
              ? "Approved wire transfers will appear here once approved from the section above."
              : "Wire transfer and BPV records will appear here once logged."
          }
          actionLabel={isManagerMode ? "Add Manager TT" : "Record TT"}
          onAction={handleOpenAdd}
          icon={Send}
        />
      ) : (
        <div className="overflow-x-auto relative">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-stone-50/75 dark:bg-[#191F2B] text-stone-600 dark:text-stone-300 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">BPV #</th>
                <th className="py-3 px-3">Company Name</th>
                <th className="py-3 px-3">BPV Date</th>
                <th className="py-3 px-3">Beneficiary / Supplier</th>
                <th className="py-3 px-3">Bank Account</th>
                <th className="py-3 px-3 text-center">Amount</th>
                <th className="py-3 px-3">Cleared Date</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3">Remarks</th>
                <th className="py-3 px-3 text-center w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-[#1E2533]">
              {routeCompanyId === "all" && groupedMainRecords ? (
                groupedMainRecords.map((group, groupIdx) => (
                  <React.Fragment key={group.companyId || groupIdx}>
                    {/* Company Section Header Row */}
                    <tr
                      key={`header-${group.companyId}`}
                      className="bg-amber-100/70 dark:bg-[#251f16] border-t-2 border-b border-amber-300/80 dark:border-amber-800/80 border-l-4 border-l-[#C88A35] shadow-xs"
                    >
                      <td colSpan={10} className="py-2.5 px-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="h-6 w-6 rounded-md bg-[#C88A35] text-white flex items-center justify-center shadow-xs shrink-0">
                              <Building2 className="h-3.5 w-3.5" />
                            </div>
                            <span className="font-black text-sm uppercase tracking-wide text-amber-950 dark:text-amber-100">
                              {group.fullCompanyName ||
                                group.companyName ||
                                group.companyCode}
                            </span>
                            {group.companyCode && (
                              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-200/80 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200 border border-amber-300 dark:border-amber-700/60 shadow-2xs">
                                {group.companyCode}
                              </span>
                            )}
                          </div>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white dark:bg-stone-800 border border-amber-300/70 dark:border-amber-700/60 text-[11px] font-bold text-amber-950 dark:text-amber-200 shadow-2xs">
                            {group.records.length}{" "}
                            {group.records.length === 1 ? "record" : "records"}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {/* Group Record Rows */}
                    {group.records.map((item) => {
                      const bankDisplay =
                        item.bankName ||
                        (item.bankAccountId
                          ? bankMap[item.bankAccountId]?.bankName
                          : null) ||
                        "—";
                      const compName =
                        group.fullCompanyName ||
                        group.companyName ||
                        group.companyCode;

                      return (
                        <TTRow
                          key={item.id || item.bpv}
                          item={item}
                          readOnly={readOnly}
                          companyNameDisplay={compName}
                          companyCodeDisplay={group.companyCode}
                          bankDisplay={bankDisplay}
                          onOpenView={handleOpenView}
                          onOpenEdit={handleOpenEdit}
                          onConfirmDelete={handleConfirmDelete}
                        />
                      );
                    })}

                    {/* Company Subtotal Row */}
                    <tr
                      key={`subtotal-${group.companyId}`}
                      className="bg-stone-100 dark:bg-[#141A24] border-t border-stone-300 dark:border-stone-700 border-b-2 border-stone-400 dark:border-stone-500 font-bold text-xs"
                    >
                      <td
                        colSpan={5}
                        className="py-3 px-3 uppercase tracking-wider text-stone-900 dark:text-stone-100 font-extrabold"
                      >
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center h-4 w-4 rounded bg-stone-300 dark:bg-stone-700 text-stone-700 dark:text-stone-300 text-[10px] font-black">
                            Σ
                          </span>
                          <span className="font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider text-xs">
                            Subtotal:
                          </span>
                          <span className="font-extrabold text-stone-900 dark:text-stone-100 text-xs">
                            {group.fullCompanyName ||
                              group.companyName ||
                              group.companyCode}
                          </span>
                          <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                            ({group.records.length}{" "}
                            {group.records.length === 1 ? "record" : "records"})
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-extrabold text-stone-950 dark:text-white tabular-nums text-[13px]">
                        {formatAmount(group.totalAmount)}
                      </td>
                      <td className="py-3 px-3"></td>
                      <td className="py-3 px-3 text-center text-[11px] font-bold text-stone-700 dark:text-stone-200">
                        {group.totalAmount > 0
                          ? `${((group.clearedAmount / group.totalAmount) * 100).toFixed(0)}% Cleared`
                          : "—"}
                      </td>
                      <td className="py-3 px-3"></td>
                      <td className="py-3 px-3"></td>
                    </tr>

                    {/* Blank Row After Subtotal */}
                    <tr
                      key={`blank-${group.companyId}`}
                      className="h-8 border-none select-none pointer-events-none"
                      aria-hidden="true"
                    >
                      <td colSpan={10} className="py-3 border-none bg-transparent">
                        &nbsp;
                      </td>
                    </tr>
                  </React.Fragment>
                ))
              ) : (
                paginatedMainRecords.map((item) => {
                  const bankDisplay =
                    item.bankName ||
                    (item.bankAccountId
                      ? bankMap[item.bankAccountId]?.bankName
                      : null) ||
                    "—";
                  const itemComp = getCompanyInfo(item);

                  return (
                    <TTRow
                      key={item.id || item.bpv}
                      item={item}
                      readOnly={readOnly}
                      companyNameDisplay={
                        itemComp.fullCompanyName ||
                        itemComp.companyName ||
                        itemComp.companyCode
                      }
                      companyCodeDisplay={itemComp.companyCode}
                      bankDisplay={bankDisplay}
                      onOpenView={handleOpenView}
                      onOpenEdit={handleOpenEdit}
                      onConfirmDelete={handleConfirmDelete}
                    />
                  );
                })
              )}
            </tbody>

            <tfoot className="border-t-2 border-stone-400 dark:border-stone-600 bg-stone-100 dark:bg-[#161D2A] font-bold text-xs">
              <tr>
                <td
                  colSpan={5}
                  className="py-3 px-3 uppercase tracking-wider text-stone-900 dark:text-stone-100 font-extrabold"
                >
                  {routeCompanyId === "all" ? "GRAND TOTAL" : "TOTAL"} ({filteredMainRecords.length} Records)
                </td>
                <td className="py-3 px-3 text-center font-mono font-extrabold text-stone-900 dark:text-stone-100 tabular-nums text-sm">
                  {formatAmount(mainMetrics.totalAmount)}
                </td>
                <td className="py-3 px-3"></td>
                <td className="py-3 px-3 text-center text-[11px] font-bold text-stone-800 dark:text-stone-200">
                  {mainMetrics.ratio.toFixed(1)}% Settled
                </td>
                <td className="py-3 px-3"></td>
                <td className="py-3 px-3"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {routeCompanyId !== "all" && (
        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(filteredMainRecords.length / pageSize)}
          totalElements={filteredMainRecords.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  );
}
