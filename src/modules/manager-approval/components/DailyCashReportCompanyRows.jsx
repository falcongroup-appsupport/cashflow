import { Building2, Edit2, Check, X } from "lucide-react";
import { formatAmount } from "../../../shared/utils/formatCurrency";
import { cn } from "../../../shared/utils/cn";
import {
  RECONCILIATION_COLUMNS,
  OUTFLOW_COLUMNS,
  INFLOW_COLUMNS,
  POSITION_COLUMNS,
} from "../constants/dailyCashReport.constants";

function isNegative(val) {
  if (val === null || val === undefined || val === "") return false;
  const num = Number(val);
  return !isNaN(num) && num < 0;
}

function getNegativeClass(val, extraClasses = "") {
  if (isNegative(val)) {
    return cn(extraClasses, "bg-rose-100/90 text-rose-700 font-bold border-rose-300");
  }
  return extraClasses;
}

function renderAmountOrDash(val) {
  if (val === null || val === undefined || val === "" || isNaN(Number(val))) {
    return <span className="text-stone-400 font-medium">-</span>;
  }
  return formatAmount(val);
}

export function DailyCashReportCompanyRows({
  group,
  editingRow,
  readOnly = false,
  showActionColumn = true,
  onStartEdit,
  onCancelEdit,
  onFieldChange,
  onSaveEdit,
}) {
  const rowCount = group.rows.length;

  return (
    <>
      {group.rows.map((row, idx) => {
        const isEditing = editingRow?.bankAccountId === row.bankAccountId;
        const rowBg = idx % 2 === 0 ? "bg-white" : "bg-[#F8F9FA]";

        return (
          <tr
            key={row.bankAccountId || idx}
            className={cn(
              "transition-colors hover:bg-amber-50/40 group",
              rowBg,
              isEditing && "bg-amber-50/70 ring-1 ring-amber-400"
            )}
          >
            {/* Sticky 1: CODE */}
            {idx === 0 && (
              <td
                rowSpan={rowCount}
                className="py-2.5 px-3 sticky left-0 z-20 bg-[#F4F3EF] border-r border-stone-200 text-center font-mono font-bold text-stone-900 align-middle w-24 min-w-[96px] max-w-[96px] shadow-[1px_0_0_0_#E6E4DD]"
              >
                <div className="flex flex-col items-center gap-1">
                  <span className="px-2 py-0.5 rounded bg-white border border-stone-200 text-xs shadow-2xs">
                    {group.code}
                  </span>
                </div>
              </td>
            )}

            {/* Sticky 2: BUSINESS ENTITY */}
            {idx === 0 && (
              <td
                rowSpan={rowCount}
                className="py-2.5 px-3 sticky left-24 z-20 bg-[#F4F3EF] border-r border-stone-200 text-left font-semibold text-stone-800 align-middle w-56 min-w-[224px] max-w-[224px] truncate shadow-[1px_0_0_0_#E6E4DD]"
                title={group.companyName}
              >
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <Building2 className="h-3.5 w-3.5 text-stone-400 shrink-0" />
                  <span className="truncate">{group.companyName}</span>
                </div>
              </td>
            )}

            {/* Sticky 3: BANK (left-80 = 320px) */}
            <td
              className={cn(
                "py-2.5 px-3 sticky left-80 z-20 border-r-2 border-stone-300 text-left font-medium text-stone-800 w-52 min-w-[208px] max-w-[208px] shadow-[3px_0_6px_-2px_rgba(0,0,0,0.15)]",
                idx % 2 === 0 ? "bg-white group-hover:bg-[#FFFBF5]" : "bg-[#F8F9FA] group-hover:bg-[#FFFBF5]",
                isEditing && "bg-amber-50/90"
              )}
            >
              <div>
                <span className="font-semibold text-stone-900 block truncate">
                  {row.bank || "—"}
                </span>
                {row.accountNumber && (
                  <span className="font-mono text-[10px] text-stone-500 block truncate">
                    {row.accountNumber}
                  </span>
                )}
              </div>
            </td>

            {/* Reconciliation Columns */}
            {RECONCILIATION_COLUMNS.map((col) => {
              const val = row[col.key];
              const border = col.isDiff ? "border-r-2 border-stone-300 font-bold" : "border-r border-stone-200 text-stone-800";
              const numVal = val != null ? Number(val) : null;
              const hasDiffVariance = col.isDiff && numVal != null && Math.abs(numVal) > 0.009;

              return (
                <td
                  key={col.key}
                  className={getNegativeClass(val, `py-2.5 px-4 ${border} text-right font-mono tabular-nums`)}
                >
                  {col.isDiff ? (
                    numVal == null ? (
                      <span className="text-stone-400 font-medium">-</span>
                    ) : hasDiffVariance ? (
                      <span className={cn(isNegative(val) ? "text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded border border-rose-300 font-extrabold" : "text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200")}>
                        {formatAmount(val)}
                      </span>
                    ) : (
                      <span className="text-emerald-600">0.00</span>
                    )
                  ) : (
                    renderAmountOrDash(val)
                  )}
                </td>
              );
            })}

            {/* Outflow Columns */}
            {OUTFLOW_COLUMNS.map((col, cIdx) => {
              const val = row[col.key];
              const isLast = cIdx === OUTFLOW_COLUMNS.length - 1;
              const border = isLast ? "border-r-2 border-rose-300" : "border-r border-rose-200";
              const bg = col.isTotal
                ? "bg-rose-100/50 text-rose-900 font-bold"
                : col.isSubtotal
                ? "bg-rose-100/30 text-rose-950 font-semibold"
                : "bg-rose-50/20 text-stone-700";

              return (
                <td
                  key={col.key}
                  onClick={() => !readOnly && col.editable && !isEditing && typeof row.bankAccountId === "number" && onStartEdit(row)}
                  title={!readOnly && col.editable && !isEditing ? "Click to edit" : undefined}
                  className={cn(
                    getNegativeClass(val, `py-2 px-3 ${border} text-right font-mono tabular-nums ${bg}`),
                    !readOnly && col.editable && !isEditing && "cursor-pointer hover:bg-amber-100/50 transition-colors"
                  )}
                >
                  {col.editable && isEditing ? (
                    <input
                      type="number"
                      step="any"
                      value={editingRow.currentValues[col.key] ?? ""}
                      onChange={(e) => onFieldChange(col.key, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") onSaveEdit();
                        if (e.key === "Escape") onCancelEdit();
                      }}
                      className="w-20 text-right font-mono text-xs px-1.5 py-0.5 border border-amber-400 rounded bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs"
                      autoFocus={cIdx === 1}
                    />
                  ) : (
                    <span>{renderAmountOrDash(val)}</span>
                  )}
                </td>
              );
            })}

            {/* Inflow Columns */}
            {INFLOW_COLUMNS.map((col, cIdx) => {
              const val = row[col.key];
              const isLast = cIdx === INFLOW_COLUMNS.length - 1;
              const border = isLast ? "border-r-2 border-emerald-300" : "border-r border-emerald-200";
              const bg = col.isTotal
                ? "bg-emerald-100/50 text-emerald-900 font-bold"
                : "bg-emerald-50/20 text-stone-700";

              return (
                <td
                  key={col.key}
                  onClick={() => !readOnly && col.editable && !isEditing && typeof row.bankAccountId === "number" && onStartEdit(row)}
                  title={!readOnly && col.editable && !isEditing ? "Click to edit" : undefined}
                  className={cn(
                    getNegativeClass(val, `py-2 px-3 ${border} text-right font-mono tabular-nums ${bg}`),
                    !readOnly && col.editable && !isEditing && "cursor-pointer hover:bg-amber-100/50 transition-colors"
                  )}
                >
                  {col.editable && isEditing ? (
                    <input
                      type="number"
                      step="any"
                      value={editingRow.currentValues[col.key] ?? ""}
                      onChange={(e) => onFieldChange(col.key, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") onSaveEdit();
                        if (e.key === "Escape") onCancelEdit();
                      }}
                      className="w-20 text-right font-mono text-xs px-1.5 py-0.5 border border-amber-400 rounded bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs"
                    />
                  ) : (
                    <span>{renderAmountOrDash(val)}</span>
                  )}
                </td>
              );
            })}

            {/* Position Columns */}
            {POSITION_COLUMNS.map((col) => {
              const val = row[col.key];
              const border = col.borderRight || "border-r border-stone-200";
              const bg = col.highlight ? "bg-amber-50/70 text-amber-950 font-bold" : col.bold ? "font-semibold text-stone-900" : "text-stone-700";

              return (
                <td
                  key={col.key}
                  onClick={() => !readOnly && col.editable && !isEditing && typeof row.bankAccountId === "number" && onStartEdit(row)}
                  title={!readOnly && col.editable && !isEditing ? "Click to edit" : undefined}
                  className={cn(
                    getNegativeClass(val, `py-2.5 px-4 ${border} text-right font-mono tabular-nums ${bg}`),
                    !readOnly && col.editable && !isEditing && "cursor-pointer hover:bg-amber-100/50 transition-colors"
                  )}
                >
                  {col.editable && isEditing ? (
                    <input
                      type="number"
                      step="any"
                      value={editingRow.currentValues[col.key] ?? ""}
                      onChange={(e) => onFieldChange(col.key, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") onSaveEdit();
                        if (e.key === "Escape") onCancelEdit();
                      }}
                      className="w-24 text-right font-mono text-xs px-1.5 py-0.5 border border-amber-400 rounded bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs"
                    />
                  ) : (
                    <span>{renderAmountOrDash(val)}</span>
                  )}
                </td>
              );
            })}

            {/* Action Column (hidden for Management role) */}
            {showActionColumn && (
              <td className="py-2 px-3 text-center">
                {readOnly ? (
                  <span className="text-[10px] text-stone-400 font-mono italic">View Only</span>
                ) : isEditing ? (
                  <div className="flex items-center justify-center gap-1">
                    <button
                      onClick={onSaveEdit}
                      disabled={editingRow.isSaving}
                      title="Save Changes"
                      className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={onCancelEdit}
                      disabled={editingRow.isSaving}
                      title="Cancel"
                      className="p-1 rounded bg-stone-200 text-stone-700 hover:bg-stone-300 transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => onStartEdit(row)}
                    title="Edit Editable Figures"
                    className="p-1 rounded text-stone-500 hover:text-[#C88A35] hover:bg-stone-100 transition-colors cursor-pointer inline-flex items-center justify-center"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </td>
            )}
          </tr>
        );
      })}
    </>
  );
}
