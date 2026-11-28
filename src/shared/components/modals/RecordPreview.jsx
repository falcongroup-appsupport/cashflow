import { useMemo } from "react";
import {
  Building2,
  Landmark,
  CreditCard,
  Calendar,
  User,
  FileText,
  Clock,
  ShieldCheck,
  FileCheck2,
  Tag,
  Hash,
  Scale,
  Car,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Eye,
} from "lucide-react";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { formatCurrency, formatAmount } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";
import { cn } from "../../utils/cn";

/**
 * Universal Record Preview Card
 * Replaces disabled/grayed-out form modals with a clean, high-contrast,
 * voucher-style preview for Cheque, TT, SI Auto-Debit, IC Settlement, and GL Balance.
 */
export function RecordPreview({
  type = "cheque",
  record,
  companies = [],
  bankAccounts = [],
  onEdit,
}) {
  if (!record) return null;

  // Resolve Company
  const resolvedCompany = useMemo(() => {
    const cid =
      record.companyId ||
      record.companyNameId ||
      record.company?.id;
    if (cid) {
      return (
        companies.find((c) => String(c.id) === String(cid)) ||
        record.company ||
        null
      );
    }
    return record.company || null;
  }, [record, companies]);

  const companyDisplay = resolvedCompany
    ? resolvedCompany.code
      ? `${resolvedCompany.code} — ${resolvedCompany.businessEntity || resolvedCompany.name || ""}`
      : resolvedCompany.businessEntity || resolvedCompany.name || `Company #${resolvedCompany.id}`
    : record.companyName || "—";

  // Resolve Bank Account
  const resolvedBank = useMemo(() => {
    const bid =
      record.bankAccountId ||
      record.bankAccount?.id ||
      record.bankId;
    if (bid) {
      return (
        bankAccounts.find((b) => String(b.id) === String(bid)) ||
        record.bankAccount ||
        null
      );
    }
    return record.bankAccount || null;
  }, [record, bankAccounts]);

  const bankDisplay =
    record.bankName ||
    (resolvedBank
      ? `${resolvedBank.bankName}${resolvedBank.accountNumber ? ` (${resolvedBank.accountNumber})` : ""}`
      : "—");

  // Render per type
  switch (type) {
    case "cheque":
      return (
        <ChequePreview
          record={record}
          companyDisplay={companyDisplay}
          bankDisplay={bankDisplay}
          onEdit={onEdit}
        />
      );
    case "tt":
      return (
        <TTPreview
          record={record}
          companyDisplay={companyDisplay}
          bankDisplay={bankDisplay}
          onEdit={onEdit}
        />
      );
    case "si":
      return (
        <SIPreview
          record={record}
          companyDisplay={companyDisplay}
          bankAccounts={bankAccounts}
          onEdit={onEdit}
        />
      );
    case "ic":
      return (
        <ICPreview
          record={record}
          companyDisplay={companyDisplay}
          bankDisplay={bankDisplay}
          onEdit={onEdit}
        />
      );
    case "gl":
      return (
        <GLPreview
          record={record}
          companyDisplay={companyDisplay}
          bankDisplay={bankDisplay}
          onEdit={onEdit}
        />
      );
    default:
      return null;
  }
}

// =========================================================================
// 1. CHEQUE RECORD PREVIEW
// =========================================================================
function ChequePreview({ record, companyDisplay, bankDisplay, onEdit }) {
  const amountNum = Number(record.amount) || 0;
  const clearedNum = Number(record.cleared) || 0;
  const balanceNum =
    record.balance != null
      ? Number(record.balance)
      : Math.max(0, amountNum - clearedNum);
  const isCleared =
    !!record.clearedAt ||
    String(record.status || "").toUpperCase() === "CLEARED";

  const rawType = String(record.chequeType || record.type || "").toUpperCase();
  const isPdc = rawType.includes("PDC") || rawType.includes("POST");
  const isCdc = rawType.includes("CDC") || rawType.includes("CURRENT");

  return (
    <div className="space-y-4">
      {/* Amount Card */}
      <div className="bg-stone-50 dark:bg-[#19202E] p-4.5 sm:p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Cheque Voucher Amount
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
              {formatCurrency(amountNum)}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-2 text-xs font-mono">
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                Cleared: {formatCurrency(clearedNum)}
              </span>
              <span className="text-stone-300 dark:text-stone-700">|</span>
              <span
                className={
                  balanceNum > 0
                    ? "text-rose-700 dark:text-rose-400 font-bold"
                    : "text-emerald-700 dark:text-emerald-400 font-medium"
                }
              >
                Balance: {formatCurrency(balanceNum)}
              </span>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0">
            <div className="flex items-center gap-2">
              <Badge variant={isCleared ? "cleared" : "not_cleared"}>
                {isCleared ? "Cleared" : "Not Cleared"}
              </Badge>
              {isPdc && <Badge variant="pdc">PDC</Badge>}
              {isCdc && <Badge variant="cdc">CDC</Badge>}
            </div>
            <p className="text-xs font-mono text-stone-600 dark:text-stone-400 font-medium mt-1">
              Cheque #{record.chequeNumber || record.chqNo || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Structured Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Company / Entity */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Building2 className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Company / Entity</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {companyDisplay}
          </p>
        </div>

        {/* Payee / Beneficiary */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <User className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Payee / Beneficiary</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {record.name || record.payee || "—"}
          </p>
        </div>

        {/* Bank Account */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Landmark className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Bank Account</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {bankDisplay}
          </p>
        </div>

        {/* Cheque Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Cheque Date (Maturity)</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.chequeDate)}
          </p>
        </div>

        {/* Issue Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Clock className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Issue Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.issueDate || record.issuedAt)}
          </p>
        </div>

        {/* Cleared Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <FileCheck2 className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Cleared Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.clearedAt || record.clearedDate)}
          </p>
        </div>
      </div>

      {/* Remarks Section */}
      {record.remarks && (
        <div className="p-3.5 rounded-xl bg-stone-50/80 dark:bg-[#19202E]/80 border border-stone-200/70 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <FileText className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Remarks & Notes</span>
          </div>
          <p className="mt-1 text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-medium">
            {record.remarks}
          </p>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 2. TELEGRAPHIC TRANSFER (TT) PREVIEW
// =========================================================================
function TTPreview({ record, companyDisplay, bankDisplay, onEdit }) {
  const amountNum = Number(record.amount) || 0;
  const cumulativeNum =
    record.cumulativeAmount != null
      ? Number(record.cumulativeAmount)
      : record.totalAmount != null
      ? Number(record.totalAmount)
      : amountNum;
  const isCleared =
    !!record.clearedDate ||
    String(record.status || "").toUpperCase() === "CLEARED";

  return (
    <div className="space-y-4">
      {/* Amount Card */}
      <div className="bg-stone-50 dark:bg-[#19202E] p-4.5 sm:p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              TT Transfer Amount
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
              {formatCurrency(amountNum)}
            </p>
            <div className="flex items-center gap-2 mt-2 text-xs font-mono text-stone-600 dark:text-stone-400">
              <span>Cumulative Amount:</span>
              <span className="text-stone-900 dark:text-stone-100 font-bold">
                {formatCurrency(cumulativeNum)}
              </span>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0">
            <Badge variant={isCleared ? "cleared" : "not_cleared"}>
              {isCleared ? "Cleared" : "Not Cleared"}
            </Badge>
            <p className="text-xs font-mono text-stone-600 dark:text-stone-400 font-bold mt-1">
              BPV: {record.bpv || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Structured Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Company / Entity */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Building2 className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Company / Entity</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {companyDisplay}
          </p>
        </div>

        {/* Supplier / Beneficiary */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <User className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Supplier / Beneficiary</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {record.supplierName || record.name || "—"}
          </p>
        </div>

        {/* Bank Account */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Landmark className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Bank Account</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {bankDisplay}
          </p>
        </div>

        {/* BPV Reference */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Hash className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>BPV Voucher Reference</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100 uppercase">
            {record.bpv || "—"}
          </p>
        </div>

        {/* BPV Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>BPV Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.bpvDate)}
          </p>
        </div>

        {/* Cleared Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <FileCheck2 className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Cleared Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.clearedDate)}
          </p>
        </div>
      </div>

      {/* Remarks Section */}
      {record.remarks && (
        <div className="p-3.5 rounded-xl bg-stone-50/80 dark:bg-[#19202E]/80 border border-stone-200/70 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <FileText className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Remarks & Transfer Reference</span>
          </div>
          <p className="mt-1 text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-medium">
            {record.remarks}
          </p>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 3. STANDING INSTRUCTION (SI) / LOAN PREVIEW
// =========================================================================
function SIPreview({ record, companyDisplay, bankAccounts = [], onEdit }) {
  const principleAmount =
    Number(record.principleLoanAmount || record.amount) || 0;
  const emiAmount = Number(record.emiMonthlyAmount || record.emiAmount) || 0;
  const subTotalAmount =
    Number(record.subTotal || record.totalAmount) ||
    emiAmount * (Number(record.tenureMonth) || 1);

  // Signatory name arrives as signatoryName
  const signatoryName = record?.signatoryName ? String(record.signatoryName).trim() : "";

  // Resolve loan bank & emi bank
  const loanBankId =
    record.loanFromBankAccountId || record.loanBankAccountId;
  const emiBankId =
    record.emiFromBankAccountId || record.emiBankAccountId;

  const loanBank = bankAccounts.find(
    (b) => String(b.id) === String(loanBankId)
  );
  const emiBank = bankAccounts.find(
    (b) => String(b.id) === String(emiBankId)
  );

  const loanBankDisplay =
    record.loanFromBank ||
    (loanBank
      ? `${loanBank.bankName}${loanBank.accountNumber ? ` (${loanBank.accountNumber})` : ""}`
      : loanBankId
      ? `Bank #${loanBankId}`
      : "—");

  const emiBankDisplay =
    record.emiFromBank ||
    (emiBank
      ? `${emiBank.bankName}${emiBank.accountNumber ? ` (${emiBank.accountNumber})` : ""}`
      : emiBankId
      ? `Bank #${emiBankId}`
      : "—");

  return (
    <div className="space-y-4">
      {/* Amount Card */}
      <div className="bg-stone-50 dark:bg-[#19202E] p-4.5 sm:p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Principal Loan Amount
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
              {formatCurrency(principleAmount)}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-2 text-xs font-mono">
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                Monthly EMI: {formatCurrency(emiAmount)}
              </span>
              <span className="text-stone-300 dark:text-stone-700">|</span>
              <span className="text-stone-600 dark:text-stone-400">
                Total Commitment: {formatCurrency(subTotalAmount)}
              </span>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0">
            <Badge variant="active">Active Loan</Badge>
            <p className="text-xs font-mono text-stone-600 dark:text-stone-400 font-bold mt-1">
              Tenure: {record.tenureMonth || "—"} Months
            </p>
          </div>
        </div>
      </div>

      {/* Structured Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Company / Entity */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Building2 className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Company / Entity</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {companyDisplay}
          </p>
        </div>

        {/* Vehicle Description */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Car className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Loan Description / Vehicle</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {record.vehicleLoans || record.vehicleLoan || "—"}
          </p>
        </div>

        {/* Authorized Signatory */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <User className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Authorized Signatory</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {signatoryName || "—"}
          </p>
        </div>

        {/* EMI Deduction Day */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Monthly EMI Debit Day</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {record.emiDate
              ? `Day ${record.emiDate} of each month`
              : "—"}
          </p>
        </div>

        {/* Loan Financing Bank */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Landmark className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Loan Financing Bank</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {loanBankDisplay}
          </p>
        </div>

        {/* EMI Debit Account */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <CreditCard className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>EMI Debit Bank Account</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {emiBankDisplay}
          </p>
        </div>

        {/* Loan Start Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Clock className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Loan Start Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.dateOfLoan || record.loanStartDate)}
          </p>
        </div>

        {/* Loan End Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Loan Maturity End Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.loanEndDate)}
          </p>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. INTER-COMPANY (IC) SETTLEMENT PREVIEW
// =========================================================================
function ICPreview({ record, companyDisplay, bankDisplay, onEdit }) {
  const amountNum = Number(record.amount) || 0;
  const isCleared =
    !!record.clearedDate ||
    String(record.status || "").toUpperCase() === "CLEARED";

  return (
    <div className="space-y-4">
      {/* Amount Card */}
      <div className="bg-stone-50 dark:bg-[#19202E] p-4.5 sm:p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Settlement Amount
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
              {formatCurrency(amountNum)}
            </p>
            <div className="flex items-center gap-2 mt-2 text-xs font-mono text-stone-600 dark:text-stone-400">
              <span>Settlement Period:</span>
              <span className="text-stone-900 dark:text-stone-100 font-bold font-sans">
                {record.month || "—"}
              </span>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0">
            <Badge variant={isCleared ? "cleared" : "not_cleared"}>
              {isCleared ? "Cleared" : "Not Cleared"}
            </Badge>
            <p className="text-xs font-mono text-stone-600 dark:text-stone-400 font-bold mt-1">
              BPV: {record.bpv || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Structured Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Company / Entity */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Building2 className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Company / Entity</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {companyDisplay}
          </p>
        </div>

        {/* Bank Account */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Landmark className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Bank Account</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {bankDisplay}
          </p>
        </div>

        {/* Settlement Month */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Settlement Month</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {record.month || "—"}
          </p>
        </div>

        {/* BPV Reference */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Hash className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>BPV Voucher Reference</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100 uppercase">
            {record.bpv || "—"}
          </p>
        </div>

        {/* BPV Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Clock className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>BPV Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.bpvDate)}
          </p>
        </div>

        {/* Cleared Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <FileCheck2 className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Cleared Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.clearedDate)}
          </p>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 5. GENERAL LEDGER (GL) & BANK BALANCE PREVIEW
// =========================================================================
function GLPreview({ record, companyDisplay, bankDisplay, onEdit }) {
  const glAmount = Number(record.glAmount != null ? record.glAmount : record.glBalance) || 0;
  const bankAmount = Number(record.asPerBankAmount != null ? record.asPerBankAmount : record.bankBalance) || 0;
  const variance = glAmount - bankAmount;
  const hasVariance = Math.abs(variance) > 0.009;

  return (
    <div className="space-y-4">
      {/* Amount Card */}
      <div className="bg-stone-50 dark:bg-[#19202E] p-4.5 sm:p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              GL Book Balance
            </span>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
              {formatCurrency(glAmount)}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 mt-2 text-xs font-mono">
              <span className="text-stone-600 dark:text-stone-400">
                Bank Statement: {formatCurrency(bankAmount)}
              </span>
              <span className="text-stone-300 dark:text-stone-700">|</span>
              <span
                className={
                  hasVariance
                    ? "text-rose-700 dark:text-rose-400 font-bold"
                    : "text-emerald-700 dark:text-emerald-400 font-semibold"
                }
              >
                Variance: {formatCurrency(variance)}
              </span>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0">
            <Badge variant={hasVariance ? "unbalanced" : "reconciled"}>
              {hasVariance ? "Variance" : "Reconciled"}
            </Badge>
          </div>
        </div>
      </div>

      {/* Structured Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Company / Entity */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Building2 className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Company / Entity</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {companyDisplay}
          </p>
        </div>

        {/* Bank Account */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Landmark className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Bank Account</span>
          </div>
          <p className="mt-1 text-sm font-bold text-stone-900 dark:text-stone-100">
            {bankDisplay}
          </p>
        </div>

        {/* GL Amount */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Scale className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>General Ledger Balance</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatCurrency(glAmount)}
          </p>
        </div>

        {/* Bank Statement Amount */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <CreditCard className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>As Per Bank Statement</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatCurrency(bankAmount)}
          </p>
        </div>

        {/* Reconciliation Date */}
        <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800 sm:col-span-2">
          <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#C88A35]" />
            <span>Statement Reconciliation Date</span>
          </div>
          <p className="mt-1 text-sm font-bold font-mono text-stone-900 dark:text-stone-100">
            {formatDate(record.date || record.balanceDate)}
          </p>
        </div>
      </div>
    </div>
  );
}
