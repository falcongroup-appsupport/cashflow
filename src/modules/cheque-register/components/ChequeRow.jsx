import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "../../../shared/components/ui/Badge";
import { formatCurrency } from "../../../shared/utils/formatCurrency";
import { formatDate } from "../../../shared/utils/formatDate";
import { cn } from "../../../shared/utils/cn";

/**
 * Reusable table row for displaying a single Cheque record.
 * Used in both grouped consolidated view and flat paginated view.
 */
export default function ChequeRow({
  chq,
  readOnly = false,
  onOpenView,
  onOpenEdit,
  onConfirmDelete,
  getCompanyName,
  getCompanyCode,
  getBankAccountName,
}) {
  const amt = Number(chq.amount) || 0;
  const clr = Number(chq.cleared) || 0;
  const bal = chq.balance != null ? Number(chq.balance) : Math.max(0, amt - clr);
  const isCleared =
    String(chq.status || "").toUpperCase().includes("CLEARED") &&
    !String(chq.status || "").toUpperCase().includes("NOT");
  const bankDisplay =
    chq.bankName || (chq.bankAccountId ? getBankAccountName(chq.bankAccountId) : "—");

  return (
    <tr
      onClick={() => onOpenView(chq)}
      className={cn(
        "hover:bg-[#FAF9F5]/70 dark:hover:bg-[#1A202C]/60 transition-colors cursor-pointer group",
        !isCleared && "bg-rose-50/40 dark:bg-rose-950/15"
      )}
    >
      <td className="py-2.5 px-3 font-mono font-bold text-stone-900 dark:text-stone-100">
        <div className="flex flex-col">
          <span>{chq.chequeNumber || chq.chqNo}</span>
          {(chq.name || chq.payee) && (
            <span
              className="text-[10px] font-sans font-normal text-stone-600 dark:text-stone-400 truncate max-w-[130px]"
              title={chq.name || chq.payee}
            >
              {chq.name || chq.payee}
            </span>
          )}
        </div>
      </td>
      <td className="py-2.5 px-3 font-mono text-stone-600 dark:text-stone-400">
        {formatDate(chq.chequeDate || chq.dueDate)}
      </td>
      <td className="py-2.5 px-3">
        <div className="flex flex-col">
          <span className="font-semibold text-stone-900 dark:text-stone-100">
            {getCompanyName(chq.companyId) ||
              getCompanyCode(chq.companyId) ||
              chq.companyId ||
              "—"}
          </span>
          {getCompanyCode(chq.companyId) &&
            getCompanyCode(chq.companyId) !== getCompanyName(chq.companyId) && (
              <span className="text-[10px] font-mono text-stone-600 dark:text-stone-400">
                {getCompanyCode(chq.companyId)}
              </span>
            )}
        </div>
      </td>
      <td className="py-2.5 px-3 font-mono text-stone-600 dark:text-stone-400">
        {formatDate(chq.issuedAt || chq.issueDate || chq.date)}
      </td>
      <td className="py-2.5 px-3 text-stone-600 dark:text-stone-400">
        {bankDisplay}
      </td>
      <td className="py-2.5 px-3">
        <span className="font-semibold text-stone-600 dark:text-stone-400">
          {chq.chequeType || "CDC"}
        </span>
      </td>
      <td className="py-2.5 px-3 text-center font-mono font-bold text-stone-900 dark:text-stone-100 tabular-nums">
        {formatCurrency(amt)}
      </td>
      <td className="py-2.5 px-3 text-center font-mono text-[#059669] dark:text-emerald-400 tabular-nums">
        {formatCurrency(clr)}
      </td>
      <td className="py-2.5 px-3 text-center font-mono text-[#DC2626] dark:text-rose-400 tabular-nums">
        {formatCurrency(bal)}
      </td>
      <td className="py-2.5 px-3 text-center">
        <Badge variant={isCleared ? "cleared" : "not_cleared"}>
          {isCleared ? "Cleared" : "Not Cleared"}
        </Badge>
      </td>
      <td className="py-2.5 px-3 font-mono text-stone-600 dark:text-stone-400 text-[11px]">
        {chq.clearedAt || chq.clearedDate
          ? formatDate(chq.clearedAt || chq.clearedDate)
          : "—"}
      </td>
      <td
        className="py-2.5 px-3 text-stone-600 dark:text-stone-400 max-w-xs truncate"
        title={chq.remarks}
      >
        {chq.remarks || "—"}
      </td>
      <td
        className="py-2.5 px-3 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {readOnly ? (
          <span className="text-[10px] text-stone-400 font-mono italic">View</span>
        ) : (
          <div className="flex items-center justify-end gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onOpenEdit(chq)}
              className="p-1.5 rounded text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              title="Edit cheque"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onConfirmDelete(chq)}
              className="p-1.5 rounded text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
              title="Delete cheque"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}
