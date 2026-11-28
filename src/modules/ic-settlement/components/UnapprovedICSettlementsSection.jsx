import React from "react";
import { Search, AlertCircle, FileCheck2, ShieldCheck } from "lucide-react";
import { formatAmount } from "../../../shared/utils/formatCurrency";
import { formatDate } from "../../../shared/utils/formatDate";
import { Badge } from "../../../shared/components/ui/Badge";
import { Button } from "../../../shared/components/ui/Button";

export function UnapprovedICSettlementsSection({
  unapprovedRecords,
  filteredUnapprovedRecords,
  unapprovedSearch,
  setUnapprovedSearch,
  unapprovedTotalAmount,
  companyMap,
  getBankAccountName,
  onApproveRecord,
}) {
  return (
    <div className="bg-amber-50/30 dark:bg-amber-950/10 rounded-2xl border-2 border-amber-300/80 dark:border-amber-700/60 p-4 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
            <AlertCircle className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <span>Unapproved IC Settlements (Accountant Submissions)</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200">
                {unapprovedRecords.length} Pending
              </span>
            </h2>
            <p className="text-[11px] text-stone-600 dark:text-stone-400">
              Transactions added by accountants that are not yet recorded in the Manager Database. Total:{" "}
              <strong className="text-stone-900 dark:text-stone-100 font-mono">
                {formatAmount(unapprovedTotalAmount)}
              </strong>
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
          <input
            type="text"
            placeholder="Search unapproved..."
            value={unapprovedSearch}
            onChange={(e) => setUnapprovedSearch(e.target.value)}
            className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-white dark:bg-[#141923] text-xs text-stone-800 dark:text-stone-200 placeholder:text-stone-400"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-[#141923] rounded-xl border border-amber-200 dark:border-amber-800/60 overflow-hidden shadow-2xs">
        {filteredUnapprovedRecords.length === 0 ? (
          <div className="py-6 px-4 text-center">
            <FileCheck2 className="h-8 w-8 text-emerald-500 mx-auto mb-1.5 opacity-80" />
            <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
              All IC Settlements are Synchronized
            </p>
            <p className="text-[11px] text-stone-400">
              No unapproved accountant records pending for this company.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-amber-200 dark:border-amber-800/60 bg-amber-100/70 dark:bg-amber-950/70 text-amber-950 dark:text-amber-100 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2 px-3">BPV #</th>
                  <th className="py-2 px-3">Intercompany</th>
                  <th className="py-2 px-3">BPV Date</th>
                  <th className="py-2 px-3">Bank Account</th>
                  <th className="py-2 px-3">Month</th>
                  <th className="py-2 px-3 text-center">Amount</th>
                  <th className="py-2 px-3">Cleared Date</th>
                  <th className="py-2 px-3 text-center">Status</th>
                  <th className="py-2 px-3 text-center w-36">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100 dark:divide-amber-950/50">
                {filteredUnapprovedRecords.map((item) => {
                  const comp = companyMap[item.companyNameId || item.companyId || item.company?.id];
                  const compCode = comp?.code || comp?.name || "—";
                  const isClr = !!item.clearedDate;
                  const amt = Number(item.amount) || 0;
                  const bankDisplayName =
                    item.bankName ||
                    (item.bankAccountId ? getBankAccountName(item.bankAccountId) : "—");

                  return (
                    <tr
                      key={item.id}
                      onClick={() => onApproveRecord(item)}
                      className="hover:bg-amber-50/70 dark:hover:bg-amber-950/30 transition-colors cursor-pointer group"
                    >
                      <td className="py-2 px-3 font-mono font-bold text-stone-900 dark:text-stone-100">
                        {item.bpv || "—"}
                      </td>
                      <td className="py-2 px-3">
                        <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                          {compCode}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-stone-700 dark:text-stone-300 font-mono text-[11px]">
                        {formatDate(item.bpvDate)}
                      </td>
                      <td className="py-2 px-3 text-stone-700 dark:text-stone-300">
                        {bankDisplayName}
                      </td>
                      <td className="py-2 px-3 text-stone-900 dark:text-stone-100 font-medium">
                        {item.month || "—"}
                      </td>
                      <td className="py-2 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100">
                        {formatAmount(amt)}
                      </td>
                      <td className="py-2 px-3 text-stone-700 dark:text-stone-400 font-mono text-[11px]">
                        {formatDate(item.clearedDate)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Badge variant={isClr ? "cleared" : "not_cleared"}>
                          {isClr ? "Cleared" : "Not Cleared"}
                        </Badge>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApproveRecord(item);
                          }}
                          className="h-7 px-2.5 text-[11px] gap-1 bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-xs cursor-pointer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </Button>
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
  );
}
