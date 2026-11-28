import React from "react";
import { Clock, Search, FileCheck2 } from "lucide-react";
import { formatDate } from "../../../shared/utils/formatDate";
import { formatAmount } from "../../../shared/utils/formatCurrency";

/**
 * Section for Manager Mode displaying unapproved TT vouchers from Accountant API.
 */
export default function UnapprovedTTSection({
  unapprovedRecords = [],
  filteredUnapprovedRecords = [],
  unapprovedSearch = "",
  setUnapprovedSearch,
  bankMap = {},
  getCompanyInfo,
  onApproveRecord,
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
                Unapproved TT Registers (Pending Manager Approval)
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-white shadow-xs">
                {unapprovedRecords.length} Pending
              </span>
            </div>
            <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
              Retrieved from the Accountant API. Click any voucher row to
              review details and approve into the official Manager Database.
            </p>
          </div>
        </div>

        {/* Unapproved Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
          <input
            type="text"
            placeholder="Search unapproved BPV, supplier..."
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
            All Accountant Vouchers are Approved!
          </p>
          <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
            There are no pending unapproved wire transfers awaiting manager
            sign-off for this entity.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-amber-300/60 dark:border-amber-900/60 bg-white dark:bg-[#141923] shadow-xs">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-amber-200 dark:border-amber-900/60 bg-amber-100/50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">BPV #</th>
                <th className="py-2.5 px-3">Company Name</th>
                <th className="py-2.5 px-3">BPV Date</th>
                <th className="py-2.5 px-3">Beneficiary / Supplier</th>
                <th className="py-2.5 px-3">Bank Account</th>
                <th className="py-2.5 px-3 text-center">Amount</th>
                <th className="py-2.5 px-3">Cleared Date</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3">Remarks</th>
                <th className="py-2.5 px-3 text-center w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-amber-100 dark:divide-amber-950/40">
              {filteredUnapprovedRecords.map((item) => {
                const amt = Number(item.amount) || 0;
                const bankDisplay =
                  item.bankName ||
                  (item.bankAccountId
                    ? bankMap[item.bankAccountId]?.bankName
                    : null) ||
                  "—";
                const itemComp = getCompanyInfo(item);

                return (
                  <tr
                    key={item.id || item.bpv}
                    onClick={() => onApproveRecord(item)}
                    className="bg-amber-50/40 dark:bg-amber-950/15 hover:bg-amber-100/80 dark:hover:bg-amber-950/35 transition-colors cursor-pointer group"
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-stone-900 dark:text-stone-100">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                        <span>{item.bpv}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-col">
                        <span className="font-semibold text-stone-900 dark:text-stone-100">
                          {itemComp.fullCompanyName ||
                            itemComp.companyName ||
                            itemComp.companyCode}
                        </span>
                        {itemComp.companyCode &&
                          itemComp.companyCode !==
                            (itemComp.fullCompanyName ||
                              itemComp.companyName) && (
                            <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
                              {itemComp.companyCode}
                            </span>
                          )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-stone-600 dark:text-stone-300">
                      {formatDate(item.bpvDate)}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-stone-900 dark:text-stone-100">
                      {item.supplierName}
                    </td>
                    <td className="py-2.5 px-3 text-stone-700 dark:text-stone-300">
                      {bankDisplay}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                      {formatAmount(amt)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-stone-500 dark:text-stone-400">
                      {formatDate(item.clearedDate)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        <Clock className="h-3 w-3" />
                        <span>Pending Review</span>
                      </span>
                    </td>
                    <td
                      className="py-2.5 px-3 text-[11px] text-stone-500 dark:text-stone-400 truncate max-w-xs"
                      title={item.remarks}
                    >
                      {item.remarks || "—"}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onApproveRecord(item);
                        }}
                        className="px-2.5 py-1 rounded-md text-[11px] font-bold text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 shadow-2xs hover:scale-105 active:scale-95 transition-all cursor-pointer inline-flex items-center gap-1"
                        title="Click to Review and Approve"
                      >
                        Approve
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
