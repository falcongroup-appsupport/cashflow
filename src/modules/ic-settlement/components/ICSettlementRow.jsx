import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { formatAmount } from "../../../shared/utils/formatCurrency";
import { formatDate } from "../../../shared/utils/formatDate";
import { Badge } from "../../../shared/components/ui/Badge";
import { cn } from "../../../shared/utils/cn";

export function ICSettlementRow({
  item,
  isManagerMode,
  readOnly = false,
  compCode,
  bankDisplayName,
  bankAccNum,
  onOpenView,
  onOpenEdit,
  onConfirmDelete,
}) {
  const clearedVal = item.cleartedDate || item.clearedDate;
  const isCleared = !!clearedVal;
  const amt = Number(item.amount) || 0;
  const payable = Number(item.amountPayable) || 0;
  const receivable = Number(item.amountReceivable) || 0;

  return (
    <tr
      key={item.id}
      onClick={() => !isManagerMode && onOpenView?.(item)}
      className={cn(
        "transition-colors duration-150 group",
        !isManagerMode && "cursor-pointer",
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
              title="Settlement not cleared"
            />
          )}
          <span>{item.bpv || "—"}</span>
        </div>
      </td>
      <td className="py-2.5 px-3">
        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
          {compCode}
        </span>
      </td>
      <td className="py-2.5 px-3 text-stone-700 dark:text-stone-300 font-mono text-[11px]">
        {formatDate(item.bpvDate)}
      </td>

      {isManagerMode ? (
        <>
          <td className="py-2.5 px-3 font-medium text-stone-900 dark:text-stone-100">
            {item.interCompanyName || "—"}
          </td>
          <td className="py-2.5 px-3 text-stone-700 dark:text-stone-300">
            {bankDisplayName}
          </td>
          <td className="py-2.5 px-3 text-center font-bold font-mono text-rose-600 dark:text-rose-400 tabular-nums">
            {payable > 0 ? formatAmount(payable) : "—"}
          </td>
          <td className="py-2.5 px-3 text-center font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
            {receivable > 0 ? formatAmount(receivable) : "—"}
          </td>
        </>
      ) : (
        <>
          <td className="py-2.5 px-3 text-stone-700 dark:text-stone-300">
            <div className="flex flex-col">
              <span className="font-medium text-stone-900 dark:text-stone-100">
                {bankDisplayName}
              </span>
              {item.bankAccountId && (
                <span className="text-[10px] font-mono text-stone-400 dark:text-stone-400">
                  {bankAccNum ? `${bankAccNum} • ` : ""}ID: {item.bankAccountId}
                </span>
              )}
            </div>
          </td>
          <td className="py-2.5 px-3 text-stone-900 dark:text-stone-100 font-medium">
            {item.month}
          </td>
          <td className="py-2.5 px-3 text-center font-bold text-stone-900 dark:text-stone-100 tabular-nums">
            {formatAmount(amt)}
          </td>
        </>
      )}

      <td className="py-2.5 px-3 text-stone-700 dark:text-stone-400 font-mono text-[11px]">
        {formatDate(clearedVal)}
      </td>
      <td className="py-2.5 px-3 text-center">
        <Badge variant={isCleared ? "cleared" : "not_cleared"}>
          {isCleared ? "Cleared" : "Not Cleared"}
        </Badge>
      </td>

      {isManagerMode && (
        <td
          className="py-2.5 px-3 text-stone-700 dark:text-stone-400 max-w-[160px] truncate"
          title={item.remarks}
        >
          {item.remarks || "—"}
        </td>
      )}

      <td className="py-2.5 px-3 text-stone-700 dark:text-stone-400 font-mono text-[11px] whitespace-nowrap">
        {item.createdAt ? formatDate(item.createdAt) : "—"}
      </td>

      {!isManagerMode && (
        <td className="py-2.5 px-3 text-center">
          {readOnly ? (
            <span className="text-[10px] text-stone-400 font-mono italic">View</span>
          ) : (
            <div className="flex items-center justify-end gap-1.5">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenEdit?.(item);
                }}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-900 dark:text-white bg-stone-100 dark:bg-stone-800 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black border border-stone-300 dark:border-stone-600 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                title="Edit IC settlement"
              >
                <Pencil className="h-4 w-4 stroke-[2]" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onConfirmDelete?.(item);
                }}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white border border-rose-200 dark:border-rose-900/60 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                title="Delete IC settlement"
              >
                <Trash2 className="h-4 w-4 stroke-[2]" />
              </button>
            </div>
          )}
        </td>
      )}
    </tr>
  );
}
