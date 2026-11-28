import React, { Fragment } from "react";
import { Building2, ArrowLeftRight } from "lucide-react";
import { Loader } from "../../../shared/components/feedback/Loader";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { Pagination } from "../../../shared/components/tables/Pagination";
import { ICSettlementRow } from "./ICSettlementRow";
import { formatAmount } from "../../../shared/utils/formatCurrency";

export function ICSettlementTable({
  loading,
  error,
  filteredRecords,
  routeCompanyId,
  isManagerMode,
  readOnly = false,
  groupedSettlementRecords,
  paginatedRecords,
  metrics,
  companyMap,
  getCompanyCode,
  getBankAccountName,
  getBankAccountNumber,
  currentPage,
  pageSize,
  setCurrentPage,
  onRetry,
  onOpenAdd,
  onOpenView,
  onOpenEdit,
  onConfirmDelete,
}) {
  return (
    <div className="bg-white dark:bg-[#141923] rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
      {loading ? (
        <Loader label="Retrieving inter-company settlements..." />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          title={isManagerMode ? "No manager-verified settlements found" : "No inter-company settlements found"}
          description={
            isManagerMode
              ? "There are currently no verified IC settlement records in the Manager database for this selection."
              : "Create an IC settlement entry to record internal group transfers."
          }
          actionLabel={!isManagerMode ? "New Settlement" : undefined}
          onAction={!isManagerMode ? onOpenAdd : undefined}
          icon={ArrowLeftRight}
        />
      ) : (
        <div className="overflow-x-auto relative">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-stone-50/75 dark:bg-[#191F2B] text-stone-700 dark:text-stone-300 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3">BPV #</th>
                <th className="py-3 px-3">Company</th>
                <th className="py-3 px-3">BPV Date</th>
                {isManagerMode ? (
                  <>
                    <th className="py-3 px-3">Intercompany Name</th>
                    <th className="py-3 px-3">Bank Account</th>
                    <th className="py-3 px-3 text-center">Payable</th>
                    <th className="py-3 px-3 text-center">Receivable</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 px-3">Bank Account</th>
                    <th className="py-3 px-3">Month / Cycle</th>
                    <th className="py-3 px-3 text-center">Settlement Amount</th>
                  </>
                )}
                <th className="py-3 px-3">Cleared Date</th>
                <th className="py-3 px-3 text-center">Status</th>
                {isManagerMode && <th className="py-3 px-3">Remarks</th>}
                <th className="py-3 px-3">Created At</th>
                {!isManagerMode && <th className="py-3 px-3 text-center w-20">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-[#1E2533]">
              {routeCompanyId === "all" && groupedSettlementRecords ? (
                groupedSettlementRecords.map((group, groupIdx) => (
                  <Fragment key={group.companyId || groupIdx}>
                    {/* Company Section Header Row */}
                    <tr
                      key={`header-${group.companyId}`}
                      className="bg-amber-100/70 dark:bg-[#251f16] border-t-2 border-b border-amber-300/80 dark:border-amber-800/80 border-l-4 border-l-[#C88A35] shadow-xs"
                    >
                      <td colSpan={isManagerMode ? 11 : 10} className="py-2.5 px-3">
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
                            {group.records.length} {group.records.length === 1 ? "settlement" : "settlements"}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {group.records.map((item) => {
                      const compCode =
                        getCompanyCode(item.companyId || item.companyNameId || item.company?.id) ||
                        companyMap[item.companyNameId || item.companyId || item.company?.id]?.code ||
                        "—";
                      const bankDisplayName =
                        item.bankName ||
                        (item.bankAccountId ? getBankAccountName(item.bankAccountId) : "—");
                      const bankAccNum = item.bankAccountId
                        ? getBankAccountNumber(item.bankAccountId)
                        : "";

                      return (
                        <ICSettlementRow
                          key={item.id}
                          item={item}
                          isManagerMode={isManagerMode}
                          readOnly={readOnly}
                          compCode={compCode}
                          bankDisplayName={bankDisplayName}
                          bankAccNum={bankAccNum}
                          onOpenView={onOpenView}
                          onOpenEdit={onOpenEdit}
                          onConfirmDelete={onConfirmDelete}
                        />
                      );
                    })}

                    {/* Company Subtotal Row */}
                    <tr
                      key={`subtotal-${group.companyId}`}
                      className="bg-stone-100 dark:bg-[#141A24] border-t border-stone-300 dark:border-stone-700 border-b-2 border-stone-400 dark:border-stone-500 font-bold text-xs"
                    >
                      <td colSpan={5} className="py-3 px-3 uppercase tracking-wider text-stone-900 dark:text-stone-100 font-extrabold">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center h-4 w-4 rounded bg-stone-300 dark:bg-stone-700 text-stone-700 dark:text-stone-300 text-[10px] font-black">
                            Σ
                          </span>
                          <span className="font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider text-xs">
                            Subtotal:
                          </span>
                          <span className="font-extrabold text-stone-900 dark:text-stone-100 text-xs">
                            {group.companyName || group.companyCode}
                          </span>
                          <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                            ({group.records.length} {group.records.length === 1 ? "settlement" : "settlements"})
                          </span>
                        </div>
                      </td>
                      {isManagerMode ? (
                        <>
                          <td className="py-3 px-3 text-center font-mono font-extrabold text-rose-700 dark:text-rose-300 tabular-nums text-[13px]">
                            {group.totalPayable > 0 ? formatAmount(group.totalPayable) : "—"}
                          </td>
                          <td className="py-3 px-3 text-center font-mono font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums text-[13px]">
                            {group.totalReceivable > 0 ? formatAmount(group.totalReceivable) : "—"}
                          </td>
                        </>
                      ) : (
                        <td className="py-3 px-3 text-center font-mono font-extrabold text-stone-950 dark:text-white tabular-nums text-[13px]">
                          {formatAmount(group.totalSettlement)}
                        </td>
                      )}
                      <td className="py-3 px-3"></td>
                      <td className="py-3 px-3 text-center text-[11px] font-bold text-stone-700 dark:text-stone-200">
                        {group.totalSettlement > 0
                          ? `${((group.clearedSettlement / group.totalSettlement) * 100).toFixed(0)}% Cleared`
                          : "—"}
                      </td>
                      {isManagerMode && <td className="py-3 px-3"></td>}
                      <td className="py-3 px-3"></td>
                      {!isManagerMode && <td className="py-3 px-3"></td>}
                    </tr>

                    {/* Blank Row After Subtotal */}
                    <tr
                      key={`blank-${group.companyId}`}
                      className="h-8 border-none select-none pointer-events-none"
                      aria-hidden="true"
                    >
                      <td colSpan={isManagerMode ? 11 : 10} className="py-3 border-none bg-transparent">
                        &nbsp;
                      </td>
                    </tr>
                  </Fragment>
                ))
              ) : (
                paginatedRecords.map((item) => {
                  const compCode =
                    getCompanyCode(item.companyId || item.companyNameId || item.company?.id) ||
                    companyMap[item.companyNameId || item.companyId || item.company?.id]?.code ||
                    "—";
                  const bankDisplayName =
                    item.bankName ||
                    (item.bankAccountId ? getBankAccountName(item.bankAccountId) : "—");
                  const bankAccNum = item.bankAccountId
                    ? getBankAccountNumber(item.bankAccountId)
                    : "";

                  return (
                    <ICSettlementRow
                      key={item.id}
                      item={item}
                      isManagerMode={isManagerMode}
                      readOnly={readOnly}
                      compCode={compCode}
                      bankDisplayName={bankDisplayName}
                      bankAccNum={bankAccNum}
                      onOpenView={onOpenView}
                      onOpenEdit={onOpenEdit}
                      onConfirmDelete={onConfirmDelete}
                    />
                  );
                })
              )}
            </tbody>
            <tfoot className="border-t-2 border-stone-400 dark:border-stone-600 bg-stone-100 dark:bg-[#161D2A] font-bold text-xs">
              <tr>
                <td className="py-3 px-3 uppercase tracking-wider text-stone-900 dark:text-stone-100 font-extrabold" colSpan={5}>
                  {routeCompanyId === "all" ? "GRAND TOTAL" : "TOTAL"} ({filteredRecords.length} Records)
                </td>
                {isManagerMode ? (
                  <>
                    <td className="py-3 px-3 text-center font-mono font-extrabold tabular-nums text-rose-600 dark:text-rose-400 text-sm">
                      {formatAmount(metrics.totalPayable)}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 text-sm">
                      {formatAmount(metrics.totalReceivable)}
                    </td>
                  </>
                ) : (
                  <td className="py-3 px-3 text-center font-mono font-extrabold tabular-nums text-stone-900 dark:text-stone-100 text-sm">
                    {formatAmount(metrics.totalSettlement)}
                  </td>
                )}
                <td className="py-3 px-3"></td>
                <td className="py-3 px-3 text-center text-[11px] font-bold text-stone-800 dark:text-stone-200">
                  {metrics.ratio.toFixed(1)}% Settled
                </td>
                {isManagerMode && <td className="py-3 px-3"></td>}
                <td className="py-3 px-3"></td>
                {!isManagerMode && <td className="py-3 px-3"></td>}
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* Pagination */}
      {routeCompanyId !== "all" && (
        <Pagination
          currentPage={currentPage}
          totalPages={Math.ceil(filteredRecords.length / pageSize)}
          totalElements={filteredRecords.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  );
}
