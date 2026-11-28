import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Building2,
  Calendar,
  CreditCard,
  ArrowLeftRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";
import { toIsoDateTime } from "../../../shared/utils/formatDate";

export function ManagerICModal({
  open,
  onClose,
  onSubmit,
  onSave,
  companies = [],
  bankAccounts = [],
  defaultCompanyId = "",
  preselectedCompanyId = "",
  loading = false,
  saving = false,
}) {
  const effectiveDefaultComp = defaultCompanyId || preselectedCompanyId || "";
  const [companyNameId, setCompanyNameId] = useState("");
  const [bankAccountId, setBankAccountId] = useState("");
  const [bankName, setBankName] = useState("");
  const [bpv, setBpv] = useState("");
  const [bpvDate, setBpvDate] = useState("");
  const [interCompanyName, setInterCompanyName] = useState("");
  const [month, setMonth] = useState("");
  const [amountPayable, setAmountPayable] = useState("");
  const [amountReceivable, setAmountReceivable] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isCleared, setIsCleared] = useState(false);
  const [clearedDate, setClearedDate] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setCompanyNameId(effectiveDefaultComp ? String(effectiveDefaultComp) : "");
      setBankAccountId("");
      setBankName("");
      setBpv("");
      setBpvDate(new Date().toISOString().split("T")[0]);
      setInterCompanyName("");
      const now = new Date();
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      setMonth(`${monthNames[now.getMonth()]} ${now.getFullYear()}`);
      setAmountPayable("");
      setAmountReceivable("");
      setRemarks("Manager Manual Entry");
      setIsCleared(false);
      setClearedDate("");
      setErrors({});
    }
  }, [open, effectiveDefaultComp]);

  const safeBankAccounts = Array.isArray(bankAccounts)
    ? bankAccounts
    : Array.isArray(bankAccounts?.content)
    ? bankAccounts.content
    : [];

  const safeCompanies = Array.isArray(companies)
    ? companies
    : Array.isArray(companies?.content)
    ? companies.content
    : [];

  const availableBanks = safeBankAccounts.filter(
    (b) => String(b.companyId || b.company?.id) === String(companyNameId)
  );

  const handleBankChange = (selectedBankId) => {
    setBankAccountId(selectedBankId);
    const selected = safeBankAccounts.find((b) => String(b.id) === String(selectedBankId));
    setBankName(selected ? selected.bankName : "");
  };

  const validate = () => {
    const errs = {};
    if (!companyNameId) errs.companyNameId = "Company selection is required";
    if (!bankAccountId && !bankName) errs.bankAccountId = "Bank account is required";
    if (!bpv.trim()) errs.bpv = "BPV reference number is required";
    if (!bpvDate) errs.bpvDate = "BPV Date is required";

    const pay = parseFloat(amountPayable) || 0;
    const rec = parseFloat(amountReceivable) || 0;
    if (pay <= 0 && rec <= 0) {
      errs.amount = "Please specify either Amount Payable or Amount Receivable";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const pay = parseFloat(amountPayable) || 0;
    const rec = parseFloat(amountReceivable) || 0;

    const payload = {
      companyNameId: Number(companyNameId),
      companyId: Number(companyNameId),
      bankAccountId: bankAccountId ? Number(bankAccountId) : undefined,
      bankNameId: bankAccountId ? Number(bankAccountId) : undefined,
      bankName: bankName.trim(),
      bpv: bpv.trim(),
      bpvDate: toIsoDateTime(bpvDate),
      interCompanyName: interCompanyName.trim() || "Intercompany",
      month: month.trim(),
      amountPayable: pay,
      amountReceivable: rec,
      amount: pay || rec,
      remarks: remarks.trim() || "Manager IC settlement manual entry",
      cleartedDate: isCleared && clearedDate ? toIsoDateTime(clearedDate) : null,
      clearedDate: isCleared && clearedDate ? toIsoDateTime(clearedDate) : null,
    };

    const submitFn = onSave || onSubmit;
    if (submitFn) {
      submitFn(payload);
    }
  };

  const isBusy = loading || saving;

  if (!open) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        className="fixed inset-0 w-full h-full bg-black/60 backdrop-blur-xs transition-opacity duration-200"
        onClick={isBusy ? undefined : onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-xl bg-white dark:bg-[#141923] rounded-2xl shadow-2xl border border-[#E6E4DD] dark:border-[#262E3F] overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200 my-auto">
        <div className="px-6 py-4.5 bg-[#FAF9F5] dark:bg-[#19202E] border-b border-[#E6E4DD] dark:border-[#262E3F] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#C88A35]/15 text-[#C88A35] flex items-center justify-center shrink-0">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 tracking-tight">
                Manager Manual IC Settlement
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Direct manual entry into the Manager IC Settlement database.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isBusy}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Company */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1">
              Originating Company Entity <span className="text-rose-500">*</span>
            </label>
            <select
              value={companyNameId}
              onChange={(e) => {
                setCompanyNameId(e.target.value);
                setBankAccountId("");
                setBankName("");
              }}
              className="w-full h-9 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#19202E] text-xs font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
            >
              <option value="">Select Company...</option>
              {safeCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.businessEntity || c.name}
                </option>
              ))}
            </select>
            {errors.companyNameId && (
              <p className="text-[11px] text-rose-500 mt-1">{errors.companyNameId}</p>
            )}
          </div>

          {/* Bank */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1">
              Settlement Bank Account <span className="text-rose-500">*</span>
            </label>
            <select
              value={bankAccountId}
              onChange={(e) => handleBankChange(e.target.value)}
              disabled={!companyNameId || availableBanks.length === 0}
              className="w-full h-9 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#19202E] text-xs font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35] disabled:bg-stone-100 disabled:cursor-not-allowed"
            >
              <option value="">
                {!companyNameId ? "Select company first" : availableBanks.length === 0 ? "No banks for company" : "Choose Bank..."}
              </option>
              {availableBanks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bankName} ({b.accountNumber})
                </option>
              ))}
            </select>
            {errors.bankAccountId && (
              <p className="text-[11px] text-rose-500 mt-1">{errors.bankAccountId}</p>
            )}
          </div>

          {/* BPV and Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1">
                BPV Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={bpv}
                onChange={(e) => setBpv(e.target.value)}
                placeholder="e.g. BPV-1001"
                className="w-full h-9 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#19202E] text-xs font-mono uppercase font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
              />
              {errors.bpv && <p className="text-[11px] text-rose-500 mt-1">{errors.bpv}</p>}
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1">
                BPV Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={bpvDate}
                onChange={(e) => setBpvDate(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#19202E] text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
              />
              {errors.bpvDate && <p className="text-[11px] text-rose-500 mt-1">{errors.bpvDate}</p>}
            </div>
          </div>

          {/* Intercompany and Month */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1">
                Intercompany Counterparty
              </label>
              <input
                type="text"
                value={interCompanyName}
                onChange={(e) => setInterCompanyName(e.target.value)}
                placeholder="e.g. Falcon Oil LLC"
                className="w-full h-9 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#19202E] text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1">
                Settlement Month
              </label>
              <input
                type="text"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="e.g. November 2026"
                className="w-full h-9 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#19202E] text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
              />
            </div>
          </div>

          {/* Payable vs Receivable Amounts */}
          <div className="p-3.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#19202E]/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                <ArrowLeftRight className="h-4 w-4 text-[#C88A35]" />
                <span>Settlement Breakdown</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-1 flex items-center gap-1">
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>Amount Payable</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={amountPayable}
                  onChange={(e) => setAmountPayable(e.target.value)}
                  placeholder="0.00"
                  className="w-full h-9 px-3 rounded-lg border border-rose-300 dark:border-rose-900/60 bg-white dark:bg-[#141923] text-xs font-mono font-bold text-rose-700 dark:text-rose-300 focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1 flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Amount Receivable</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={amountReceivable}
                  onChange={(e) => setAmountReceivable(e.target.value)}
                  placeholder="0.00"
                  className="w-full h-9 px-3 rounded-lg border border-emerald-300 dark:border-emerald-900/60 bg-white dark:bg-[#141923] text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
            {errors.amount && (
              <p className="text-[11px] text-rose-500">{errors.amount}</p>
            )}
          </div>

          {/* Cleared Toggle & Date */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isCleared}
                onChange={(e) => setIsCleared(e.target.checked)}
                className="rounded border-stone-300 text-[#C88A35] focus:ring-[#C88A35]"
              />
              <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                Mark as Cleared at Bank
              </span>
            </label>

            {isCleared && (
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1">
                  Cleared Date
                </label>
                <input
                  type="date"
                  value={clearedDate}
                  onChange={(e) => setClearedDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#19202E] text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
                />
              </div>
            )}
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-700 dark:text-stone-300 mb-1">
              Remarks
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Monthly IC Settlement balance"
              className="w-full h-9 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#19202E] text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-[#C88A35]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button type="button" variant="secondary" size="md" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading}
              className="bg-[#C88A35] hover:bg-[#B37929] text-white font-bold"
            >
              {loading ? "Saving..." : "Save Manager Record"}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
