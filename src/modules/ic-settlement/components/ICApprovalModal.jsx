import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  CheckCircle2,
  XCircle,
  Building2,
  Calendar,
  CreditCard,
  AlertCircle,
  ShieldCheck,
  ArrowLeftRight,
  TrendingDown,
  TrendingUp,
  Lock,
} from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";
import { formatCurrency } from "../../../shared/utils/formatCurrency";
import { formatDate, toIsoDateTime } from "../../../shared/utils/formatDate";
import { useMasterData } from "../../../shared/context/MasterDataContext";
import { cn } from "../../../shared/utils/cn";

export function ICApprovalModal({
  open,
  onClose,
  record,
  companies = [],
  bankAccounts = [],
  onApprove,
  onReject,
  loading = false,
}) {
  const { companies: masterCompanies, bankAccounts: masterBanks } = useMasterData();
  const [selfFetchedBanks, setSelfFetchedBanks] = useState([]);

  const allCompanies = companies && companies.length > 0 ? companies : masterCompanies || [];
  const allBankAccounts =
    bankAccounts && bankAccounts.length > 0
      ? bankAccounts
      : (masterBanks && masterBanks.length > 0)
      ? masterBanks
      : selfFetchedBanks;

  useEffect(() => {
    if (open && allBankAccounts.length === 0) {
      masterApi
        .getBankAccounts({ page: 0, size: 250 })
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.content || [];
          if (list.length > 0) setSelfFetchedBanks(list);
        })
        .catch((e) => console.warn("ICApprovalModal: Failed to fetch bank accounts:", e));
    }
  }, [open, allBankAccounts.length]);

  const [interCompanyName, setInterCompanyName] = useState("");
  const [bankAccountId, setBankAccountId] = useState(null);
  const [amountPayable, setAmountPayable] = useState(0);
  const [amountReceivable, setAmountReceivable] = useState(0);
  const [isCleared, setIsCleared] = useState(false);
  const [clearedDateVal, setClearedDateVal] = useState("");
  const [bpvDateVal, setBpvDateVal] = useState("");
  const [bankDisplayName, setBankDisplayName] = useState("");
  const [remarks, setRemarks] = useState("");
  const [rejectConfirmOpen, setRejectConfirmOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // Amount destination mode: "PAYABLE" or "RECEIVABLE" or "CUSTOM"
  const [settlementType, setSettlementType] = useState("PAYABLE"); // "PAYABLE" | "RECEIVABLE" | "CUSTOM"

  // Originating company ID
  const originatingCompId = String(
    record?.companyNameId || record?.companyId || record?.company?.id || ""
  );

  // Synchronize state whenever record changes
  useEffect(() => {
    if (record) {
      const rawAmt = Number(record.amount) || Number(record.amountPayable) || Number(record.amountReceivable) || 0;
      
      // If already recorded with payable or receivable
      if (Number(record.amountReceivable) > 0 && (!record.amountPayable || Number(record.amountPayable) === 0)) {
        setSettlementType("RECEIVABLE");
        setAmountPayable(0);
        setAmountReceivable(Number(record.amountReceivable) || rawAmt);
      } else if (Number(record.amountPayable) > 0 && Number(record.amountReceivable) > 0) {
        setSettlementType("CUSTOM");
        setAmountPayable(Number(record.amountPayable));
        setAmountReceivable(Number(record.amountReceivable));
      } else {
        // Default: assign the single accountant amount to Payable
        setSettlementType("PAYABLE");
        setAmountPayable(rawAmt);
        setAmountReceivable(0);
      }

      // Check if cleared
      const clrDate = record.cleartedDate || record.clearedDate;
      setIsCleared(!!clrDate);
      if (clrDate) {
        try {
          const d = new Date(clrDate);
          setClearedDateVal(d.toISOString().slice(0, 16));
        } catch {
          setClearedDateVal("");
        }
      } else {
        setClearedDateVal("");
      }

      if (record.bpvDate) {
        try {
          const d = new Date(record.bpvDate);
          setBpvDateVal(d.toISOString().slice(0, 10));
        } catch {
          setBpvDateVal("");
        }
      } else {
        setBpvDateVal("");
      }

      // Inter-company name
      const detectedInterComp =
        record.interCompanyName ||
        record.interCompany ||
        record.inter_company_name ||
        record.counterParty ||
        record.counterparty ||
        "";
      setInterCompanyName(detectedInterComp || "");

      // Resolve bank
      const bankAcc =
        allBankAccounts.find(
          (b) =>
            String(b.id) ===
              String(
                record.bankAccountId ||
                  record.bankAccount?.id ||
                  record.bankNameId ||
                  record.bankId
              ) ||
            (record.bankName &&
              b.bankName &&
              b.bankName.toLowerCase().trim() ===
                record.bankName.toLowerCase().trim())
        ) || record.bankAccount;

      const resolvedBankId =
        record.bankAccountId ||
        record.bankAccount?.id ||
        record.bankNameId ||
        record.bankId ||
        bankAcc?.id;
      setBankAccountId(resolvedBankId ? Number(resolvedBankId) : null);

      const bankName =
        record.bankName ||
        bankAcc?.bankName ||
        (record.bankAccountId ? `Bank #${record.bankAccountId}` : "—");
      setBankDisplayName(bankName);

      setRemarks(record.remarks || "Inter-company settlement");
      setRejectConfirmOpen(false);
      setRejectReason("");
    }
  }, [record, allBankAccounts]);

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

  // Resolve originating company entity
  const company =
    allCompanies.find((c) => String(c.id) === originatingCompId) || record.company;

  const handleApproveClick = () => {
    const payNum = Number(amountPayable) || Number(record.amount) || 0;
    const recNum = Number(amountReceivable) || 0;

    const fallbackBankAcc =
      allBankAccounts.find(
        (b) =>
          String(b.id) ===
            String(
              bankAccountId ||
                record.bankAccountId ||
                record.bankAccount?.id ||
                record.bankNameId ||
                record.bankId
            ) ||
          (bankDisplayName &&
            b.bankName &&
            b.bankName.toLowerCase().trim() ===
              bankDisplayName.toLowerCase().trim()) ||
          (record.bankName &&
            b.bankName &&
            b.bankName.toLowerCase().trim() ===
              record.bankName.toLowerCase().trim())
      ) || record.bankAccount;

    const finalBankAccountId = Number(
      bankAccountId ||
        record.bankAccountId ||
        record.bankAccount?.id ||
        record.bankNameId ||
        record.bankId ||
        fallbackBankAcc?.id ||
        1
    );

    const payload = {
      sourceRecordId: record.id,
      id: record.id,
      companyNameId: Number(
        record.companyNameId || record.companyId || record.company?.id || company?.id || 1
      ),
      companyId: Number(
        record.companyNameId || record.companyId || record.company?.id || company?.id || 1
      ),
      bankAccountId: finalBankAccountId,
      bankNameId: finalBankAccountId,
      bpv: String(record.bpv || "").trim(),
      bpvDate: toIsoDateTime(bpvDateVal || record.bpvDate) || toIsoDateTime(new Date()),
      interCompanyName: String(
        interCompanyName ||
          record.interCompanyName ||
          (company?.code ? `${company.code} - Intercompany` : "Falcon Group")
      ).trim(),
      bankName: String(
        bankDisplayName || record.bankName || fallbackBankAcc?.bankName || ""
      ).trim(),
      amountPayable: payNum,
      amountReceivable: recNum,
      cleartedDate: isCleared ? toIsoDateTime(clearedDateVal) || toIsoDateTime(new Date()) : null,
      clearedDate: isCleared ? toIsoDateTime(clearedDateVal) || toIsoDateTime(new Date()) : null,
      remarks: remarks.trim() || record.remarks || "Inter-company settlement",
    };

    onApprove(payload);
  };

  const handleRejectClick = () => {
    if (!rejectConfirmOpen) {
      setRejectConfirmOpen(true);
      return;
    }
    onReject?.({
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
                Review & Approve IC Settlement
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Inspect accountant submission details before approving into the official Manager Database.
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
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Summary Card */}
          <div className="bg-gradient-to-br from-stone-900 to-stone-800 dark:from-[#0F131D] dark:to-[#182030] text-white p-4.5 rounded-xl border border-stone-700/60 shadow-inner flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Settlement Transfer Amount
              </span>
              <p className="text-2xl sm:text-3xl font-extrabold font-mono text-[#D9A563] mt-0.5 tabular-nums">
                {formatCurrency(Number(record.amount) || 0)}
              </p>
              <div className="flex items-center gap-2 mt-1 text-[11px] text-stone-300">
                <span className="font-mono font-semibold">BPV #{record.bpv || "—"}</span>
                {record.month && <span>• Month: {record.month}</span>}
              </div>
            </div>
            <div className="text-right">
              <Badge variant={isCleared ? "cleared" : "not_cleared"}>
                {isCleared ? "Cleared at Bank" : "Uncleared"}
              </Badge>
              <p className="text-[11px] font-mono text-stone-400 mt-1.5">
                {formatDate(record.bpvDate)}
              </p>
            </div>
          </div>

          {/* Read-Only Originating Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Originating Company */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <Building2 className="h-3 w-3 text-[#C88A35]" />
                <span>Originating Entity</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100">
                {company?.code
                  ? `${company.code} — ${company.businessEntity || company.name || ""}`
                  : `Company #${record.companyNameId || record.companyId || "—"}`}
              </p>
            </div>

            {/* Debit Bank Account */}
            <div className="p-3 rounded-lg bg-stone-50 dark:bg-[#19202E] border border-stone-200/70 dark:border-stone-800">
              <div className="flex items-center gap-1.5 text-stone-400 text-[10px] font-semibold uppercase tracking-wider">
                <CreditCard className="h-3 w-3 text-[#C88A35]" />
                <span>Settlement Bank</span>
              </div>
              <p className="mt-1 text-xs font-bold text-stone-900 dark:text-stone-100">
                {bankDisplayName}
              </p>
            </div>
          </div>

          {/* Inter-Company / Counterparty (View Only / Disabled) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-[#C88A35]" />
                <span>Inter-Company Name</span>
                <span className="text-[10px] text-stone-400 font-normal lowercase flex items-center gap-1">
                  <Lock className="h-2.5 w-2.5" />
                  (read-only)
                </span>
              </label>
            </div>

            {/* Disabled read-only field (preserves value and structure for future editing) */}
            <input
              type="text"
              disabled
              readOnly
              value={interCompanyName || "—"}
              placeholder="No Intercompany Name specified in submission"
              className="w-full h-9 px-3 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-800/50 text-xs font-medium text-stone-700 dark:text-stone-300 cursor-not-allowed select-none"
            />
          </div>

          {/* Amount Breakdown: Assign to Payable vs Receivable */}
          <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50/50 dark:bg-amber-950/20 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                <ArrowLeftRight className="h-4 w-4 text-[#C88A35]" />
                <span>Assign Amount (Payable vs Receivable)</span>
              </span>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                Total: {formatCurrency(Number(record.amount) || Number(amountPayable) || Number(amountReceivable) || 0)}
              </span>
            </div>

            {/* Quick Choice Buttons: Payable vs Receivable */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const raw = Number(record.amount) || Number(amountPayable) || Number(amountReceivable) || 0;
                  setSettlementType("PAYABLE");
                  setAmountPayable(raw);
                  setAmountReceivable(0);
                }}
                className={cn(
                  "py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  settlementType === "PAYABLE"
                    ? "bg-rose-600 text-white border-rose-700 shadow-sm ring-2 ring-rose-400"
                    : "bg-white dark:bg-stone-800 text-rose-700 dark:text-rose-400 border-rose-200 hover:bg-rose-50"
                )}
              >
                <TrendingDown className="h-3.5 w-3.5" />
                <span>Put into Amount Payable</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const raw = Number(record.amount) || Number(amountPayable) || Number(amountReceivable) || 0;
                  setSettlementType("RECEIVABLE");
                  setAmountPayable(0);
                  setAmountReceivable(raw);
                }}
                className={cn(
                  "py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  settlementType === "RECEIVABLE"
                    ? "bg-emerald-600 text-white border-emerald-700 shadow-sm ring-2 ring-emerald-400"
                    : "bg-white dark:bg-stone-800 text-emerald-700 dark:text-emerald-400 border-emerald-200 hover:bg-emerald-50"
                )}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Put into Amount Receivable</span>
              </button>
            </div>

            {/* Editable Amount Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-1 flex items-center gap-1">
                  <TrendingDown className="h-3.5 w-3.5" />
                  <span>Amount Payable</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={amountPayable}
                  onChange={(e) => {
                    setAmountPayable(e.target.value);
                    setSettlementType("CUSTOM");
                  }}
                  disabled={loading}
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
                  onChange={(e) => {
                    setAmountReceivable(e.target.value);
                    setSettlementType("CUSTOM");
                  }}
                  disabled={loading}
                  placeholder="0.00"
                  className="w-full h-9 px-3 rounded-lg border border-emerald-300 dark:border-emerald-900/60 bg-white dark:bg-[#141923] text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Dates & Status (View Only / Disabled) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1 flex items-center gap-1">
                <Calendar className="h-3 w-3 text-[#C88A35]" />
                <span>BPV Issue Date</span>
              </label>
              <input
                type="date"
                disabled
                readOnly
                value={bpvDateVal}
                className="w-full h-8.5 px-2.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-800/50 text-xs font-mono text-stone-700 dark:text-stone-300 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1">
                Cleared Status
              </label>
              <div className="h-8.5 flex items-center px-3 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-stone-800/50 text-xs font-medium text-stone-700 dark:text-stone-300">
                {isCleared ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Cleared {clearedDateVal ? `(${clearedDateVal})` : ""}</span>
                  </span>
                ) : (
                  <span className="text-stone-400 italic">Not cleared (pending bank debit)</span>
                )}
              </div>
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1">
              Manager Approval Remarks / Notes
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Approved inter-company transfer..."
              disabled={loading}
              className="w-full h-9 px-3 rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] text-xs text-stone-900 dark:text-stone-100 focus:outline-hidden focus:border-[#C88A35]"
            />
          </div>

          {/* Rejection Prompt */}
          {rejectConfirmOpen && (
            <div className="p-4 rounded-xl border border-rose-300 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/40 animate-in fade-in duration-150">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs">
                <AlertCircle className="h-4 w-4" />
                <span>Confirm Rejection of IC Settlement #{record.bpv}</span>
              </div>
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                Please enter a brief reason for rejecting this inter-company settlement.
              </p>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection (e.g. Duplicate voucher, amount dispute)..."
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
              className="gap-1.5 flex-1 sm:flex-none border border-rose-300 dark:border-rose-800 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white dark:bg-rose-950/60 dark:text-rose-300 cursor-pointer"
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
                className="gap-1.5 flex-1 sm:flex-none bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow-md shadow-emerald-700/20 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{loading ? "Approving..." : "Approve Settlement"}</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
