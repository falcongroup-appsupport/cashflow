import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "../../../shared/components/ui/Badge";
import { formatDate } from "../../../shared/utils/formatDate";
import { formatAmount } from "../../../shared/utils/formatCurrency";
import { cn } from "../../../shared/utils/cn";

/**
 * Reusable table row for displaying a single TT voucher record.
 */
export default function TTRow({
  item,
  readOnly = false,
  companyNameDisplay,
  companyCodeDisplay,
  bankDisplay,
  onOpenView,
  onOpenEdit,
  onConfirmDelete,
}) {
  const isCleared = !!item.clearedDate;
  const amt = Number(item.amount) || 0;

  return (
    <tr
      onClick={() => onOpenView(item)}
      className={cn(
        "transition-colors duration-150 group cursor-pointer",
        !isCleared
          ? "bg-rose-50/70 dark:bg-rose-950/25 hover:bg-rose-100/70 dark:hover:bg-rose-950/35 border-l-3 border-l-rose-500"
          : "hover:bg-[#EEF2F6] dark:hover:bg-[#1C2537]"
      )}
    >
      <td className="py-2.5 px-3 font-mono font-bold text-stone-900 dark:text-stone-100">
        <div className="flex items-center gap-1.5">
          {!isCleared && (
            <span
              className="h-2 w-2 rounded-full bg-rose-500 animate-pulse shrink-0"
              title="Transfer not cleared"
            />
          )}
          <span>{item.bpv}</span>
        </div>
      </td>

      <td className="py-2.5 px-3">
        <div className="flex flex-col">
          <span className="font-semibold text-stone-900 dark:text-stone-100">
            {companyNameDisplay}
          </span>
          {companyCodeDisplay && companyCodeDisplay !== companyNameDisplay && (
            <span className="text-[10px] font-mono text-stone-500 dark:text-stone-400">
              {companyCodeDisplay}
            </span>
          )}
        </div>
      </td>

      <td className="py-2.5 px-3 text-stone-600 dark:text-stone-300 font-mono text-[11px]">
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

      <td className="py-2.5 px-3 text-stone-500 dark:text-stone-400 font-mono text-[11px]">
        {formatDate(item.clearedDate)}
      </td>

      <td className="py-2.5 px-3 text-center">
        <Badge variant={isCleared ? "cleared" : "not_cleared"}>
          {isCleared ? "Cleared" : "Not Cleared"}
        </Badge>
      </td>

      <td
        className="py-2.5 px-3 text-stone-500 dark:text-stone-400 text-[11px] truncate max-w-xs"
        title={item.remarks}
      >
        {item.remarks || "—"}
      </td>

      <td className="py-2.5 px-3 text-center">
        {readOnly ? (
          <span className="text-[10px] text-stone-400 font-mono italic">View</span>
        ) : (
          <div className="flex items-center justify-end gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenEdit(item);
              }}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-900 dark:text-white bg-stone-100 dark:bg-stone-800 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black border border-stone-300 dark:border-stone-600 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
              title="Edit TT"
            >
              <Pencil className="h-4 w-4 stroke-[2]" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onConfirmDelete(item);
              }}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white border border-rose-200 dark:border-rose-900/60 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
              title="Delete TT"
            >
              <Trash2 className="h-4 w-4 stroke-[2]" />
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}
