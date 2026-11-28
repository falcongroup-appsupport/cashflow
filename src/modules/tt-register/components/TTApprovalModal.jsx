import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  CheckCircle2,
  XCircle,
  Building2,
  Calendar,
  Send,
  CreditCard,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";
import {
  formatAmount,
  formatCurrency,
} from "../../../shared/utils/formatCurrency";
import { formatDate, toIsoDateTime } from "../../../shared/utils/formatDate";

export function TTApprovalModal({
  open,
  onClose,
  record,
  companies = [],
  bankAccounts = [],
  onApprove,
  onReject,
  loading = false,
}) {
  const [remarks, setRemarks] = useState("");
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (record) {
      setRemarks(record.remarks || "");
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
      (c) =>
        String(c.id) === String(record.companyNameId || record.company?.id),
    ) || record.company;

  // Resolve bank
  const bankAcc =
    bankAccounts.find(
      (b) =>
        String(b.id) ===
          String(record.bankAccountId || record.bankAccount?.id) ||
        b.bankName?.toLowerCase() === (record.bankName || "").toLowerCase(),
    ) || record.bankAccount || bankAccounts[0];

  const resolvedBankAccountId = Number(
    record.bankAccountId ||
    record.bankAccount?.id ||
    bankAcc?.id ||
    1
  );

  const bankDisplayName =
    record.bankName ||
    bankAcc?.bankName ||
    (resolvedBankAccountId ? `Bank #${resolvedBankAccountId}` : "—");

  const amountNum = Number(record.amount) || 0;
  const isCleared = !!record.clearedDate;

  const handleApproveClick = () => {
    const payload = {
      sourceRecordId: record.id,
      id: record.id,
      companyNameId: Number(
        record.companyNameId || record.company?.id || company?.id || 1,
      ),
      bankAccountId: resolvedBankAccountId,
      bpv: String(record.bpv || "").trim(),
      bpvDate: toIsoDateTime(record.bpvDate) || toIsoDateTime(new Date()),
      supplierName: String(record.supplierName || "").trim(),
      bankName: String(bankDisplayName || "").trim(),
      amount: amountNum,
      clearedDate: record.clearedDate
        ? toIsoDateTime(record.clearedDate)
        : null,
      cumulativeAmount: amountNum,
      remarks: remarks.trim() || record.remarks || "Manager TT direct entry",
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
                Manager TT Transfer Approval
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Review accountant transaction details before approving into the
                official register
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
                Transfer Amount
              </span>
              <p className="text-2xl sm:text-3xl font-extrabold font-mono text-[#D9A563] mt-1 tabular-nums">
                {formatCurrency(amountNum)}
              </p>
            </div>
            <div className="text-right">
              <Badge variant={isCleared ? "cleared" : "not_cleared"}>
                {isCleared ? "Debited / Cleared" : "Not Cleared (Pending Bank)"}
              </Badge>
              <p className="text-[11px] font-mono text-stone-400 mt-1.5">
                BPV #{record.bpv}
              </p>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Company */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <Building2 className="h-3 w-3 text-[#C88A35]" />
                <span>Entity / Company</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100">
                {company?.code
                  ? `${company.code} — ${company.businessEntity || company.name || ""}`
                  : `Company #${record.companyNameId || record.company?.id}`}
              </p>
            </div>

            {/* Beneficiary */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <Send className="h-3 w-3 text-[#C88A35]" />
                <span>Beneficiary / Supplier</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100">
                {record.supplierName || "—"}
              </p>
            </div>

            {/* Bank Account */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <CreditCard className="h-3 w-3 text-[#C88A35]" />
                <span>Debit Bank</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100">
                {bankDisplayName}
              </p>
              {bankAcc?.accountNumber && (
                <p className="text-[11px] font-mono text-stone-500 mt-0.5">
                  Acc: {bankAcc.accountNumber}
                </p>
              )}
            </div>

            {/* BPV Date */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <Calendar className="h-3 w-3 text-[#C88A35]" />
                <span>BPV Issue Date</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100 font-mono">
                {formatDate(record.bpvDate)}
              </p>
              {record.clearedDate && (
                <p className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                  Cleared: {formatDate(record.clearedDate)}
                </p>
              )}
            </div>
          </div>

          {/* Remarks input / review */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1">
              Manager Approval Remarks / Notes
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Approved for payment, verified with supplier invoice..."
              disabled={loading}
              className="w-full h-9 px-3 rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-[#C88A35]"
            />
          </div>

          {/* Rejection reason prompt if user clicked reject */}
          {rejectConfirmOpen && (
            <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/40 animate-in fade-in duration-150">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs">
                <AlertCircle className="h-4 w-4" />
                <span>Confirm Rejection of Voucher #{record.bpv}</span>
              </div>
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                Please enter a brief reason for rejecting this transfer request.
              </p>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection (e.g. Incorrect bank account, duplicate voucher)..."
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
                <span>{loading ? "Approving..." : "Approve Transfer"}</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
