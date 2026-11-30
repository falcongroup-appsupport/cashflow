import { formatAmount } from "../../../shared/utils/formatCurrency";
import { cn } from "../../../shared/utils/cn";
import {
  RECONCILIATION_COLUMNS,
  OUTFLOW_COLUMNS,
  INFLOW_COLUMNS,
  POSITION_COLUMNS,
} from "../constants/dailyCashReport.constants";

function isNegative(val) {
  const num = Number(val);
  return !isNaN(num) && num < 0;
}

function getNegativeClass(val, extraClasses = "") {
  if (isNegative(val)) {
    return cn(extraClasses, "bg-rose-100/90 text-rose-700 font-bold border-rose-300");
  }
  return extraClasses;
}

export function DailyCashReportTableFooter({ grandTotals, accountsCount, showActionColumn = true }) {
  return (
    <tfoot>
      <tr className="bg-[#FAF9F5] border-t-2 border-stone-400 font-bold text-stone-900 text-xs">
        {/* Sticky 1: TOTAL */}
        <td className="py-3 px-3 sticky left-0 z-20 bg-[#FAF9F5] border-r border-stone-200 text-center font-extrabold w-24 min-w-[96px] max-w-[96px] shadow-[1px_0_0_0_#E6E4DD]">
          TOTAL
        </td>

        {/* Sticky 2: Description */}
        <td className="py-3 px-3 sticky left-24 z-20 bg-[#FAF9F5] border-r border-stone-200 font-extrabold uppercase text-[11px] text-stone-600 w-56 min-w-[224px] max-w-[224px] shadow-[1px_0_0_0_#E6E4DD]">
          All Companies Consolidated
        </td>

        {/* Sticky 3: Accounts count */}
        <td className="py-3 px-3 sticky left-80 z-20 bg-[#FAF9F5] border-r-2 border-stone-300 text-stone-600 text-xs w-52 min-w-[208px] max-w-[208px] shadow-[3px_0_6px_-2px_rgba(0,0,0,0.15)]">
          {accountsCount} Accounts
        </td>

        {/* Reconciliation Totals */}
        {RECONCILIATION_COLUMNS.map((col) => {
          const val = grandTotals[col.key] ?? 0;
          const border = col.isDiff ? "border-r-2 border-stone-300" : "border-r border-stone-200";
          return (
            <td
              key={col.key}
              className={getNegativeClass(val, `py-3 px-4 ${border} text-right font-mono font-bold tabular-nums`)}
            >
              {col.isDiff && Math.abs(val) <= 0.009 ? (
                <span className="text-emerald-600">0.00</span>
              ) : (
                formatAmount(val)
              )}
            </td>
          );
        })}

        {/* Outflow Totals */}
        {OUTFLOW_COLUMNS.map((col, idx) => {
          const val = grandTotals[col.key] ?? 0;
          const isLast = idx === OUTFLOW_COLUMNS.length - 1;
          const border = isLast ? "border-r-2 border-rose-300" : "border-r border-rose-200";
          const bg = col.isTotal
            ? "bg-rose-200/70 text-rose-950 font-black"
            : col.isSubtotal
            ? "bg-rose-100/60 text-rose-950 font-bold"
            : "bg-rose-50/50";
          return (
            <td
              key={col.key}
              className={getNegativeClass(val, `py-3 px-3 ${border} text-right font-mono tabular-nums ${bg}`)}
            >
              {formatAmount(val)}
            </td>
          );
        })}

        {/* Inflow Totals */}
        {INFLOW_COLUMNS.map((col, idx) => {
          const val = grandTotals[col.key] ?? 0;
          const isLast = idx === INFLOW_COLUMNS.length - 1;
          const border = isLast ? "border-r-2 border-emerald-300" : "border-r border-emerald-200";
          const bg = col.isTotal ? "bg-emerald-200/70 text-emerald-950 font-black" : "bg-emerald-50/50";
          return (
            <td
              key={col.key}
              className={getNegativeClass(val, `py-3 px-3 ${border} text-right font-mono tabular-nums ${bg}`)}
            >
              {formatAmount(val)}
            </td>
          );
        })}

        {/* Position Totals */}
        {POSITION_COLUMNS.map((col) => {
          const val = grandTotals[col.key] ?? 0;
          const border = col.borderRight || "border-r border-stone-200";
          const bg = col.highlight ? "bg-amber-100/70 text-amber-950 font-black" : "";
          return (
            <td
              key={col.key}
              className={getNegativeClass(val, `py-3 px-4 ${border} text-right font-mono font-bold tabular-nums ${bg}`)}
            >
              {formatAmount(val)}
            </td>
          );
        })}

        {/* Action column blank (hidden for Management role) */}
        {showActionColumn && (
          <td className="py-3 px-3 text-center bg-[#FAF9F5]"></td>
        )}
      </tr>
    </tfoot>
  );
}
