import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Plus,
  Trash2,
  Building2,
  Calendar,
  DollarSign,
  AlertCircle,
  Save,
} from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";
import { formatCurrency } from "../../../shared/utils/formatCurrency";
import { cn } from "../../../shared/utils/cn";

/**
 * Returns the current year-month string: "YYYY-MM"
 */
function getCurrentMonthString() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}`;
}

/**
 * Given "YYYY-MM", returns the next consecutive "YYYY-MM"
 */
function getNextMonthString(yearMonthStr) {
  if (!yearMonthStr || !yearMonthStr.includes("-")) {
    return getCurrentMonthString();
  }
  const [yearStr, monthStr] = yearMonthStr.split("-");
  let y = parseInt(yearStr, 10);
  let m = parseInt(monthStr, 10);
  if (isNaN(y) || isNaN(m)) return getCurrentMonthString();

  m += 1;
  if (m > 12) {
    m = 1;
    y += 1;
  }
  return `${y}-${String(m).padStart(2, "0")}`;
}

export function ProjectedSalaryModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  companies = [],
  isSaving = false,
}) {
  const isEdit = !!initialData?.id;

  const [companyNameId, setCompanyNameId] = useState("");
  const [months, setMonths] = useState([
    { month: getCurrentMonthString(), salaryAmount: "" },
  ]);
  const [formError, setFormError] = useState(null);

  // Initialize or reset form state when modal opens
  useEffect(() => {
    if (!isOpen) return;

    setFormError(null);
    if (initialData) {
      const cid =
        initialData.companyNameId ||
        initialData.companyId ||
        initialData.company?.id ||
        "";
      setCompanyNameId(cid ? String(cid) : "");

      if (Array.isArray(initialData.months) && initialData.months.length > 0) {
        setMonths(
          initialData.months.map((m) => ({
            month: m.month || getCurrentMonthString(),
            salaryAmount: m.salaryAmount != null ? String(m.salaryAmount) : "",
          }))
        );
      } else {
        setMonths([{ month: getCurrentMonthString(), salaryAmount: "" }]);
      }
    } else {
      setCompanyNameId("");
      setMonths([{ month: getCurrentMonthString(), salaryAmount: "" }]);
    }
  }, [isOpen, initialData]);

  // Handle adding a new month row
  const handleAddMonth = () => {
    setMonths((prev) => {
      const lastMonth = prev.length > 0 ? prev[prev.length - 1].month : getCurrentMonthString();
      const nextMonth = getNextMonthString(lastMonth);
      return [...prev, { month: nextMonth, salaryAmount: "" }];
    });
  };

  // Handle removing a month row
  const handleRemoveMonth = (index) => {
    if (months.length <= 1) return;
    setMonths((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Handle updating a month row
  const handleMonthChange = (index, field, value) => {
    setMonths((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  // Compute live grand total
  const totalAmount = useMemo(() => {
    return months.reduce((acc, m) => {
      const num = parseFloat(m.salaryAmount);
      return acc + (!isNaN(num) && num > 0 ? num : 0);
    }, 0);
  }, [months]);

  // Form submission validation
  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    if (!companyNameId) {
      setFormError("Please select a company");
      return;
    }

    if (months.length === 0) {
      setFormError("Please add at least one month");
      return;
    }

    // Check for duplicate months
    const monthSet = new Set();
    for (const m of months) {
      if (!m.month) {
        setFormError("Each row must have a valid month selected");
        return;
      }
      if (monthSet.has(m.month)) {
        setFormError(`Duplicate month detected: ${m.month}. Each month should only appear once.`);
        return;
      }
      monthSet.add(m.month);

      const val = parseFloat(m.salaryAmount);
      if (isNaN(val) || val < 0) {
        setFormError(`Please enter a valid salary amount for ${m.month}`);
        return;
      }
    }

    const payload = {
      companyNameId: Number(companyNameId),
      months: months.map((m) => ({
        month: m.month,
        salaryAmount: Number(parseFloat(m.salaryAmount).toFixed(4)),
      })),
    };

    onSubmit(payload);
  };

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Full-screen Dark Backdrop covering entire viewport */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-200"
        onClick={() => {
          if (!isSaving) onClose();
        }}
        aria-hidden="true"
      />

      {/* Modal Dialog Box (Centered) */}
      <div className="relative w-full max-w-xl bg-white dark:bg-[#151821] rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 flex flex-col overflow-hidden z-10 my-auto max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between bg-stone-50/70 dark:bg-[#1A1F2C]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-[#C88A35]">
              <DollarSign className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                {isEdit ? "Edit Projected Salary" : "Add Projected Salary"}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Set projected monthly salary commitments for company cash flow
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-400 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Company Selector */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider mb-2">
              <Building2 className="h-3.5 w-3.5 text-[#C88A35]" />
              <span>Select Company</span>
              <span className="text-rose-500">*</span>
            </label>
            <select
              value={companyNameId}
              onChange={(e) => setCompanyNameId(e.target.value)}
              disabled={isSaving}
              className="w-full text-xs bg-stone-50 dark:bg-[#19202E] border border-stone-200 dark:border-stone-800 rounded-xl px-3.5 py-2.5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#C88A35]/30 font-medium"
            >
              <option value="">-- Choose Company --</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `${c.code} — ` : ""}
                  {c.businessEntity || c.name || `Company #${c.id}`}
                </option>
              ))}
            </select>
          </div>

          {/* Months & Amounts Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                <Calendar className="h-3.5 w-3.5 text-[#C88A35]" />
                <span>Month & Projected Salary Amount</span>
                <span className="text-rose-500">*</span>
              </label>

              <button
                type="button"
                onClick={handleAddMonth}
                disabled={isSaving}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#C88A35] hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Month</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {months.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800"
                >
                  <span className="text-xs font-mono font-bold text-stone-400 w-5 text-center shrink-0">
                    {idx + 1}.
                  </span>

                  {/* Month-Year Picker */}
                  <div className="flex-1 min-w-[130px]">
                    <input
                      type="month"
                      value={item.month}
                      onChange={(e) => handleMonthChange(idx, "month", e.target.value)}
                      disabled={isSaving}
                      className="w-full text-xs font-mono font-bold bg-white dark:bg-[#151821] border border-stone-200 dark:border-stone-700 rounded-lg px-2.5 py-1.5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
                    />
                  </div>

                  {/* Salary Amount */}
                  <div className="flex-1 relative min-w-[150px]">
                    <span className="absolute left-2.5 top-1.5 text-xs text-stone-400 font-mono">
                      AED
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      placeholder="0.00"
                      value={item.salaryAmount}
                      onChange={(e) => handleMonthChange(idx, "salaryAmount", e.target.value)}
                      disabled={isSaving}
                      className="w-full text-xs font-mono font-bold text-right bg-white dark:bg-[#151821] border border-stone-200 dark:border-stone-700 rounded-lg pl-10 pr-2.5 py-1.5 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
                    />
                  </div>

                  {/* Delete Button */}
                  <button
                    type="button"
                    onClick={() => handleRemoveMonth(idx)}
                    disabled={isSaving || months.length <= 1}
                    title="Remove Month"
                    className={cn(
                      "p-1.5 rounded-lg transition-colors shrink-0",
                      months.length > 1
                        ? "text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 cursor-pointer"
                        : "text-stone-300 dark:text-stone-700 cursor-not-allowed opacity-40"
                    )}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Total Indicator Box */}
            <div className="mt-4 p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                  Total Projected Salary ({months.length} {months.length === 1 ? "month" : "months"})
                </span>
                <p className="text-lg font-mono font-extrabold text-amber-950 dark:text-amber-200 mt-0.5">
                  {formatCurrency(totalAmount)}
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddMonth}
                disabled={isSaving}
                className="gap-1 text-xs border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300 hover:bg-amber-100/60 dark:hover:bg-amber-900/40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Another Month</span>
              </Button>
            </div>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-3 bg-stone-50/50 dark:bg-[#1A1F2C]">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSaving}
            className="text-xs font-semibold cursor-pointer"
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSaving}
            className="text-xs font-bold gap-1.5 bg-gradient-to-r from-[#C88A35] to-[#B37929] hover:from-[#B37929] hover:to-[#9E6820] text-white shadow-md cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{isSaving ? "Saving..." : isEdit ? "Update Salary" : "Save Salary"}</span>
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
