import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  CheckCircle2,
  XCircle,
  Building2,
  Calendar,
  CreditCard,
  Car,
  AlertCircle,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";
import { formatCurrency } from "../../../shared/utils/formatCurrency";
import { formatDate, toIsoDateTime } from "../../../shared/utils/formatDate";

export function SIApprovalModal({
  open,
  onClose,
  record,
  companies = [],
  bankAccounts = [],
  onApprove,
  onReject,
  loading = false,
}) {
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (record) {
      setRejectConfirmOpen(false);
      setRejectReason("");
    }
  }, [record]);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  // Handle ESC key to close
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onClose?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, loading]);

  if (!open || !record) return null;

  // Resolve company
  const company =
    companies.find(
      (c) => String(c.id) === String(record.companyNameId || record.companyId || record.company?.id)
    ) || record.company;

  const bankDisplayName =
    record.emiFromBank ||
    record.bankName ||
    (record.bankAccountId ? `Bank #${record.bankAccountId}` : "—");

  const amountNum = Number(record.amount) || 0;
  const emiAmountNum = Number(record.emiMonthlyAmount || record.monthlyEmi || record.emiAmount) || 0;

  const handleApproveClick = () => {
    const validBankId = Number(
      record.emiFromBankAccountId ||
      record.bankAccountId ||
      record.loanFromBankAccountId ||
      (bankAccounts && bankAccounts[0]?.id) ||
      1
    );

    const payload = {
      companyNameId: Number(record.companyNameId || record.companyId || record.company?.id || company?.id || 1),
      dateOfLoan: record.dateOfLoan ? toIsoDateTime(record.dateOfLoan) : new Date().toISOString(),
      vehicleLoans: String(record.vehicleLoans || record.vehicleLoan || record.loanName || "").trim(),
      emiDate: String(record.emiDate || record.emiDay || "15").trim(),
      tenureMonth: Number(record.tenureMonth || record.tenure || 36),
      emiMonthlyAmount: emiAmountNum,
      loanEndDate: record.loanEndDate ? String(record.loanEndDate).split("T")[0] : "2028-12-15",
      emiFromBank: String(bankDisplayName || "").trim(),
      emiFromBankAccountId: validBankId,
      loanFromBankAccountId: validBankId,
      loanFromBank: String(record.loanFromBank || "").trim() || String(bankDisplayName || "").trim(),
      amount: amountNum,
    };

    onApprove(payload);
  };

  const handleRejectClick = () => {
    if (!rejectConfirmOpen) {
      setRejectConfirmOpen(true);
      return;
    }
    onReject({
      ...record,
      rejectReason: rejectReason.trim() || "Rejected by Manager",
    });
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 overflow-y-auto"
    >
      {/* Full-screen Backdrop */}
      <div
        className="fixed inset-0 w-full h-full bg-black/60 backdrop-blur-xs transition-opacity duration-200"
        onClick={loading ? undefined : onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-xl bg-white dark:bg-[#141923] rounded-2xl shadow-2xl border border-[#E6E4DD] dark:border-[#262E3F] overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200 my-auto">
        {/* Header */}
        <div className="px-6 py-4.5 bg-[#FAF9F5] dark:bg-[#19202E] border-b border-[#E6E4DD] dark:border-[#262E3F] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#C88A35]/15 text-[#C88A35] flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 tracking-tight">
                Manager SI Auto Debit Approval
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Review standing instruction and vehicle loan schedule before approving
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Amount Card Highlight */}
          <div className="bg-gradient-to-br from-stone-900 to-stone-800 dark:from-[#0F131D] dark:to-[#182030] text-white p-5 rounded-xl border border-stone-700/60 shadow-inner flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Total Loan Amount
              </span>
              <p className="text-2xl sm:text-3xl font-extrabold font-mono text-[#D9A563] mt-1 tabular-nums">
                {formatCurrency(amountNum)}
              </p>
              <div className="flex items-center gap-2 mt-1 text-xs text-stone-300 font-mono">
                <span>Monthly EMI: <strong className="text-emerald-400">{formatCurrency(emiAmountNum)}</strong></span>
                <span className="text-stone-500">|</span>
                <span>Due on {record.emiDate || record.emiDay || "15"}th monthly</span>
              </div>
            </div>
            <div className="text-right">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#C88A35]/20 text-[#D9A563] text-xs font-bold border border-[#C88A35]/30">
                <Clock className="h-3.5 w-3.5" />
                <span>{record.tenureMonth || 36} Months</span>
              </div>
              <p className="text-[11px] font-mono text-stone-400 mt-1.5 truncate max-w-[160px]">
                {record.vehicleLoans || record.vehicleLoan || "Loan"}
              </p>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Entity */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <Building2 className="h-3 w-3 text-[#C88A35]" />
                <span>Entity / Company</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100">
                {company?.code
                  ? `${company.code} — ${company.businessEntity || company.name || ""}`
                  : `Company #${record.companyNameId || record.companyId || record.company?.id}`}
              </p>
            </div>

            {/* Vehicle / Loan */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <Car className="h-3 w-3 text-[#C88A35]" />
                <span>Vehicle / Loan Description</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100">
                {record.vehicleLoans || record.vehicleLoan || "—"}
              </p>
            </div>

            {/* Debit Bank */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <CreditCard className="h-3 w-3 text-[#C88A35]" />
                <span>Debit Bank</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100">
                {bankDisplayName}
              </p>
            </div>

            {/* Loan Tenure Dates */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <Calendar className="h-3 w-3 text-[#C88A35]" />
                <span>Loan Dates</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100 font-mono">
                Start: {formatDate(record.dateOfLoan)}
              </p>
              <p className="text-[11px] font-mono text-stone-500 mt-0.5">
                End: {formatDate(record.loanEndDate)}
              </p>
            </div>
          </div>

          {/* Rejection reason prompt */}
          {rejectConfirmOpen && (
            <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/40 animate-in fade-in duration-150">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs">
                <AlertCircle className="h-4 w-4" />
                <span>Confirm Rejection of Loan {record.vehicleLoans || record.vehicleLoan}</span>
              </div>
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                Please enter a brief reason for rejecting this standing instruction.
              </p>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection (e.g. Terms unverified, incorrect EMI bank)..."
                autoFocus
                className="w-full h-8.5 px-3 rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-[#141923] text-xs text-stone-900 dark:text-stone-100 mt-2 focus:outline-hidden focus:ring-1 focus:ring-rose-500"
              />
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#FAF9F5] dark:bg-[#19202E] border-t border-[#E6E4DD] dark:border-[#262E3F] flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={onClose}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {/* Reject Button */}
            <Button
              type="button"
              variant="destructive"
              size="md"
              onClick={handleRejectClick}
              disabled={loading}
              className="gap-1.5 flex-1 sm:flex-none border border-rose-300 dark:border-rose-800 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white dark:bg-rose-950/60 dark:text-rose-300"
            >
              <XCircle className="h-4 w-4" />
              <span>{rejectConfirmOpen ? "Confirm Reject" : "Reject"}</span>
            </Button>

            {/* Approve Button */}
            {!rejectConfirmOpen && (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleApproveClick}
                disabled={loading}
                className="gap-1.5 flex-1 sm:flex-none bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-md shadow-emerald-700/20"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{loading ? "Approving..." : "Approve Auto Debit"}</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
