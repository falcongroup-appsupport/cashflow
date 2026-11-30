import { TrendingDown, TrendingUp } from "lucide-react";
import {
  RECONCILIATION_COLUMNS,
  OUTFLOW_COLUMNS,
  INFLOW_COLUMNS,
  POSITION_COLUMNS,
} from "../constants/dailyCashReport.constants";

export function DailyCashReportTableHeader({ showActionColumn = true }) {
  return (
    <thead>
      <tr className="bg-stone-100 text-stone-800 border-b border-stone-200 text-[11px] font-bold">
        {/* Sticky 1: CODE */}
        <th
          rowSpan={2}
          className="py-2.5 px-3 sticky left-0 z-30 bg-[#FAF9F5] border-r border-stone-200 text-center w-24 min-w-[96px] max-w-[96px] shadow-[1px_0_0_0_#E6E4DD]"
        >
          CODE
        </th>

        {/* Sticky 2: BUSINESS ENTITY */}
        <th
          rowSpan={2}
          className="py-2.5 px-3 sticky left-24 z-30 bg-[#FAF9F5] border-r border-stone-200 text-left w-56 min-w-[224px] max-w-[224px] shadow-[1px_0_0_0_#E6E4DD]"
        >
          BUSINESS ENTITY
        </th>

        {/* Sticky 3: BANK (left-80 is exactly 320px = 96px + 224px) */}
        <th
          rowSpan={2}
          className="py-2.5 px-3 sticky left-80 z-30 bg-[#FAF9F5] border-r-2 border-stone-300 text-left w-52 min-w-[208px] max-w-[208px] shadow-[3px_0_6px_-2px_rgba(0,0,0,0.15)]"
        >
          BANK
        </th>

        {/* Reconciliation Columns */}
        {RECONCILIATION_COLUMNS.map((col) => (
          <th
            key={col.key}
            rowSpan={2}
            className={`py-2.5 px-4 ${col.isDiff ? "border-r-2 border-stone-300" : "border-r border-stone-200"} text-center ${col.minWidth} bg-[#FAF9F5]`}
          >
            {col.label}
          </th>
        ))}

        {/* TOTAL OUTFLOW Header */}
        <th
          colSpan={OUTFLOW_COLUMNS.length}
          className="py-2 px-4 border-r-2 border-rose-300 text-center font-bold tracking-wide text-rose-900 bg-rose-100/90"
        >
          <div className="flex items-center justify-center gap-1.5">
            <TrendingDown className="h-3.5 w-3.5 text-rose-700" />
            <span>TOTAL OUTFLOW</span>
          </div>
        </th>

        {/* TOTAL INFLOW Header */}
        <th
          colSpan={INFLOW_COLUMNS.length}
          className="py-2 px-4 border-r-2 border-emerald-300 text-center font-bold tracking-wide text-emerald-900 bg-emerald-100/90"
        >
          <div className="flex items-center justify-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-700" />
            <span>TOTAL INFLOW</span>
          </div>
        </th>

        {/* Position Columns */}
        {POSITION_COLUMNS.map((col) => (
          <th
            key={col.key}
            rowSpan={2}
            className={`py-2.5 px-4 ${col.borderRight || "border-r border-stone-200"} text-center ${col.minWidth} ${
              col.highlight ? "bg-amber-50/90 text-amber-950 font-bold" : "bg-[#FAF9F5]"
            }`}
          >
            {col.label}
          </th>
        ))}

        {/* ACTION Header (hidden for Management role) */}
        {showActionColumn && (
          <th rowSpan={2} className="py-2.5 px-3 text-center min-w-[100px] bg-[#FAF9F5]">
            ACTION
          </th>
        )}
      </tr>

      {/* Sub-header row for Outflow and Inflow grouped items */}
      <tr className="bg-stone-50 text-stone-700 border-b border-stone-200 text-[10.5px] font-semibold">
        {/* Outflow Subheaders */}
        {OUTFLOW_COLUMNS.map((col, idx) => {
          const isLast = idx === OUTFLOW_COLUMNS.length - 1;
          const bg = col.isTotal
            ? "bg-rose-200/60 text-rose-950 font-extrabold"
            : col.isSubtotal
            ? "bg-rose-100/70 text-rose-950 font-bold"
            : "bg-rose-50/70 text-rose-950";
          return (
            <th
              key={col.key}
              className={`py-2 px-3 text-center ${isLast ? "border-r-2 border-rose-300" : "border-r border-rose-200"} ${col.minWidth} ${bg}`}
            >
              {col.label}
            </th>
          );
        })}

        {/* Inflow Subheaders */}
        {INFLOW_COLUMNS.map((col, idx) => {
          const isLast = idx === INFLOW_COLUMNS.length - 1;
          const bg = col.isTotal
            ? "bg-emerald-200/60 text-emerald-950 font-extrabold"
            : "bg-emerald-50/70 text-emerald-950";
          return (
            <th
              key={col.key}
              className={`py-2 px-3 text-center ${isLast ? "border-r-2 border-emerald-300" : "border-r border-emerald-200"} ${col.minWidth} ${bg}`}
            >
              {col.label}
            </th>
          );
        })}
      </tr>
    </thead>
  );
}
