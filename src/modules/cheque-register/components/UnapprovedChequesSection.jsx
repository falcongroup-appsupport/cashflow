import React from "react";
import { Clock, Search, FileCheck2, ShieldCheck } from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";
import { formatCurrency } from "../../../shared/utils/formatCurrency";
import { formatDate } from "../../../shared/utils/formatDate";

/**
 * Unapproved Cheques section for Manager Mode.
 * Displays accountant-submitted cheques awaiting review and approval into the Manager Database.
 */
export default function UnapprovedChequesSection({
  unapprovedRecords = [],
  filteredUnapprovedRecords = [],
  unapprovedSearch = "",
  setUnapprovedSearch,
  unapprovedTotalAmount = 0,
  onApproveRecord,
  getCompanyName,
  getCompanyCode,
  getBankAccountName,
}) {
  return (
    <div className="rounded-2xl border-2 border-amber-300/80 dark:border-amber-800/80 bg-gradient-to-b from-amber-50/60 to-white dark:from-amber-950/20 dark:to-[#141923] p-4.5 shadow-sm space-y-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-400/40">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-amber-950 dark:text-amber-200 tracking-tight">
                Unapproved Cheques (Pending Manager Approval)
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-white shadow-xs">
                {unapprovedRecords.length} Pending
              </span>
            </div>
            <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
              Retrieved from the Accountant API. Click any cheque to review details and approve into the official Manager Database.
            </p>
          </div>
        </div>

        {/* Unapproved Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
          <input
            type="text"
            placeholder="Search unapproved cheque #, payee..."
            value={unapprovedSearch}
            onChange={(e) => setUnapprovedSearch(e.target.value)}
            className="w-full h-8.5 pl-8 pr-2.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-[#141923] text-xs text-stone-900 dark:text-stone-100 placeholder-stone-400 focus:outline-hidden focus:border-amber-500"
          />
        </div>
      </div>

      {/* Unapproved Table */}
      {unapprovedRecords.length === 0 ? (
        <div className="py-8 px-4 text-center rounded-xl bg-white/70 dark:bg-[#111622]/70 border border-amber-200/60 dark:border-amber-900/40">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 mb-2">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
            All Accountant Cheques are Approved!
          </p>
          <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
            There are no pending unapproved cheques awaiting manager sign-off for this entity.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-amber-300/60 dark:border-amber-900/60 bg-white dark:bg-[#141923] shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-amber-200 dark:border-amber-900/60 bg-amber-100/50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Chq No.</th>
                <th className="py-2.5 px-3">Chq Date</th>
                <th className="py-2.5 px-3">Company Name</th>
                <th className="py-2.5 px-3">Issued Date</th>
                <th className="py-2.5 px-3">Bank</th>
                <th className="py-2.5 px-3">PDC/CDC</th>
                <th className="py-2.5 px-3 text-center">Amount</th>
                <th className="py-2.5 px-3 text-center">Cleared</th>
                <th className="py-2.5 px-3 text-center">Balance</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3">Cleared date</th>
                <th className="py-2.5 px-3">Remarks</th>
                <th className="py-2.5 px-3 text-center w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100 dark:divide-amber-950/40">
              {filteredUnapprovedRecords.map((item) => {
                const isCleared =
                  !!item.clearedAt ||
                  (String(item.status || "").toUpperCase().includes("CLEARED") &&
                    !String(item.status || "").toUpperCase().includes("NOT"));
                const amt = Number(item.amount) || 0;
                const clr = Number(item.cleared) || 0;
                const bal =
                  item.balance != null ? Number(item.balance) : Math.max(0, amt - clr);
                const bankDisplay =
                  item.bankName ||
                  (item.bankAccountId ? getBankAccountName(item.bankAccountId) : "—");

                return (
                  <tr
                    key={`unapproved-${item.id || item.chequeNumber}`}
                    className="hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-colors"
                  >
                    <td className="py-2 px-3 font-mono font-bold text-stone-900 dark:text-stone-100">
                      <div className="flex flex-col">
                        <span>{item.chequeNumber || item.chqNo}</span>
                        {(item.name || item.payee) && (
                          <span
                            className="text-[10px] font-sans font-normal text-stone-600 dark:text-stone-400 truncate max-w-[130px]"
                            title={item.name || item.payee}
                          >
                            {item.name || item.payee}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-stone-600 dark:text-stone-400">
                      {formatDate(item.chequeDate || item.dueDate)}
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex flex-col">
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {getCompanyName(item.companyId) ||
                            getCompanyCode(item.companyId) ||
                            item.companyId ||
                            "—"}
                        </span>
                        {getCompanyCode(item.companyId) &&
                          getCompanyCode(item.companyId) !== getCompanyName(item.companyId) && (
                            <span className="text-[10px] font-mono text-stone-600 dark:text-stone-400">
                              {getCompanyCode(item.companyId)}
                            </span>
                          )}
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-stone-600 dark:text-stone-400">
                      {formatDate(item.issuedAt || item.issueDate || item.date)}
                    </td>
                    <td className="py-2 px-3 text-stone-600 dark:text-stone-400">
                      {bankDisplay}
                    </td>
                    <td className="py-2 px-3">
                      <span className="font-semibold text-stone-600 dark:text-stone-400">
                        {item.chequeType || "CDC"}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                      {formatCurrency(amt)}
                    </td>
                    <td className="py-2 px-3 text-center font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatCurrency(clr)}
                    </td>
                    <td className="py-2 px-3 text-center font-mono text-rose-600 dark:text-rose-400 tabular-nums">
                      {formatCurrency(bal)}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <Badge variant={isCleared ? "cleared" : "not_cleared"}>
                        {isCleared ? "Cleared" : "Not Cleared"}
                      </Badge>
                    </td>
                    <td className="py-2 px-3 font-mono text-stone-600 dark:text-stone-400 text-[11px]">
                      {item.clearedAt || item.clearedDate
                        ? formatDate(item.clearedAt || item.clearedDate)
                        : "—"}
                    </td>
                    <td
                      className="py-2 px-3 text-stone-600 dark:text-stone-400 max-w-xs truncate"
                      title={item.remarks}
                    >
                      {item.remarks || "—"}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => onApproveRecord(item)}
                        className="h-7 px-2.5 text-[11px] gap-1 bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-xs cursor-pointer"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        <span>Approve</span>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-amber-200 dark:border-amber-900/60 bg-amber-100/40 dark:bg-amber-950/30 text-amber-950 dark:text-amber-100 font-bold text-[11px]">
              <tr>
                <td colSpan={6} className="py-2.5 px-3 uppercase tracking-wider">
                  Pending Subtotal ({filteredUnapprovedRecords.length} cheques)
                </td>
                <td className="py-2.5 px-3 text-center tabular-nums font-mono">
                  {formatCurrency(unapprovedTotalAmount)}
                </td>
                <td colSpan={6} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
