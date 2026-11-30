import { useMemo } from "react";
import {
  Building2,
  Landmark,
  CreditCard,
  Calendar,
  User,
  FileText,
  Clock,
  FileCheck2,
  Hash,
  Scale,
  Car,
} from "lucide-react";
import { Badge } from "../ui/Badge";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDate } from "../../utils/formatDate";
import { cn } from "../../utils/cn";

// =========================================================================
// REUSABLE SUB-COMPONENTS
// =========================================================================

/** Reusable Header Voucher Card for Record Previews */
function AmountHeaderCard({ title, amount, subStats, badges, subtitle }) {
  return (
    <div className="bg-stone-50 dark:bg-[#19202E] p-4.5 sm:p-5 rounded-2xl border border-stone-200/80 dark:border-stone-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            {title}
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
            {formatCurrency(amount)}
          </p>
          {subStats && (
            <div className="flex flex-wrap items-center gap-2.5 mt-2 text-xs font-mono">
              {subStats}
            </div>
          )}
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1.5 shrink-0">
          <div className="flex items-center gap-2">{badges}</div>
          {subtitle && (
            <p className="text-xs font-mono text-stone-600 dark:text-stone-400 font-medium mt-1">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** Reusable Single Detail Card */
function DetailCard({ icon: Icon, label, value, mono = false, uppercase = false, colSpan = 1 }) {
  return (
    <div
      className={cn(
        "p-3.5 rounded-xl bg-stone-50 dark:bg-[#19202E] border border-stone-200/80 dark:border-stone-800",
        colSpan === 2 && "sm:col-span-2"
      )}
    >
      <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
        {Icon && <Icon className="h-3.5 w-3.5 text-[#C88A35]" />}
        <span>{label}</span>
      </div>
      <p
        className={cn(
          "mt-1 text-sm font-bold text-stone-900 dark:text-stone-100",
          mono && "font-mono",
          uppercase && "uppercase"
        )}
      >
        {value || "—"}
      </p>
    </div>
  );
}

/** Reusable Grid of Detail Cards */
function DetailsGrid({ items = [] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {items.map((item, idx) => (
        <DetailCard key={item.label || idx} {...item} />
      ))}
    </div>
  );
}

/** Reusable Remarks Box */
function RemarksCard({ remarks, label = "Remarks & Notes" }) {
  if (!remarks) return null;
  return (
    <div className="p-3.5 rounded-xl bg-stone-50/80 dark:bg-[#19202E]/80 border border-stone-200/70 dark:border-stone-800">
      <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400 text-[11px] font-semibold uppercase tracking-wider">
        <FileText className="h-3.5 w-3.5 text-[#C88A35]" />
        <span>{label}</span>
      </div>
      <p className="mt-1 text-xs text-stone-700 dark:text-stone-300 leading-relaxed font-medium">
        {remarks}
      </p>
    </div>
  );
}

// =========================================================================
// UNIVERSAL RECORD PREVIEW CONTAINER
// =========================================================================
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
function ChequePreview({ record, companyDisplay, bankDisplay }) {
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

  const details = [
    { icon: Building2, label: "Company / Entity", value: companyDisplay },
    { icon: User, label: "Payee / Beneficiary", value: record.name || record.payee },
    { icon: Landmark, label: "Bank Account", value: bankDisplay },
    { icon: Calendar, label: "Cheque Date (Maturity)", value: formatDate(record.chequeDate), mono: true },
    { icon: Clock, label: "Issue Date", value: formatDate(record.issueDate || record.issuedAt), mono: true },
    { icon: FileCheck2, label: "Cleared Date", value: formatDate(record.clearedAt || record.clearedDate), mono: true },
  ];

  return (
    <div className="space-y-4">
      <AmountHeaderCard
        title="Cheque Voucher Amount"
        amount={amountNum}
        subStats={
          <>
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
          </>
        }
        badges={
          <>
            <Badge variant={isCleared ? "cleared" : "not_cleared"}>
              {isCleared ? "Cleared" : "Not Cleared"}
            </Badge>
            {isPdc && <Badge variant="pdc">PDC</Badge>}
            {isCdc && <Badge variant="cdc">CDC</Badge>}
          </>
        }
        subtitle={`Cheque #${record.chequeNumber || record.chqNo || "—"}`}
      />
      <DetailsGrid items={details} />
      <RemarksCard remarks={record.remarks} />
    </div>
  );
}

// =========================================================================
// 2. TELEGRAPHIC TRANSFER (TT) PREVIEW
// =========================================================================
function TTPreview({ record, companyDisplay, bankDisplay }) {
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

  const details = [
    { icon: Building2, label: "Company / Entity", value: companyDisplay },
    { icon: User, label: "Supplier / Beneficiary", value: record.supplierName || record.name },
    { icon: Landmark, label: "Bank Account", value: bankDisplay },
    { icon: Hash, label: "BPV Voucher Reference", value: record.bpv, mono: true, uppercase: true },
    { icon: Calendar, label: "BPV Date", value: formatDate(record.bpvDate), mono: true },
    { icon: FileCheck2, label: "Cleared Date", value: formatDate(record.clearedDate), mono: true },
  ];

  return (
    <div className="space-y-4">
      <AmountHeaderCard
        title="TT Transfer Amount"
        amount={amountNum}
        subStats={
          <div className="flex items-center gap-2 text-stone-600 dark:text-stone-400">
            <span>Cumulative Amount:</span>
            <span className="text-stone-900 dark:text-stone-100 font-bold">
              {formatCurrency(cumulativeNum)}
            </span>
          </div>
        }
        badges={
          <Badge variant={isCleared ? "cleared" : "not_cleared"}>
            {isCleared ? "Cleared" : "Not Cleared"}
          </Badge>
        }
        subtitle={`BPV: ${record.bpv || "—"}`}
      />
      <DetailsGrid items={details} />
      <RemarksCard remarks={record.remarks} label="Remarks & Transfer Reference" />
    </div>
  );
}

// =========================================================================
// 3. STANDING INSTRUCTION (SI) / LOAN PREVIEW
// =========================================================================
function SIPreview({ record, companyDisplay, bankAccounts = [] }) {
  const principleAmount =
    Number(record.principleLoanAmount || record.amount) || 0;
  const emiAmount = Number(record.emiMonthlyAmount || record.emiAmount) || 0;
  const subTotalAmount =
    Number(record.subTotal || record.totalAmount) ||
    emiAmount * (Number(record.tenureMonth) || 1);

  const signatoryName = record?.signatoryName ? String(record.signatoryName).trim() : "";

  const loanBankId = record.loanFromBankAccountId || record.loanBankAccountId;
  const emiBankId = record.emiFromBankAccountId || record.emiBankAccountId;

  const loanBank = bankAccounts.find((b) => String(b.id) === String(loanBankId));
  const emiBank = bankAccounts.find((b) => String(b.id) === String(emiBankId));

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

  const details = [
    { icon: Building2, label: "Company / Entity", value: companyDisplay },
    { icon: Car, label: "Loan Description / Vehicle", value: record.vehicleLoans || record.vehicleLoan },
    { icon: User, label: "Authorized Signatory", value: signatoryName },
    {
      icon: Calendar,
      label: "Monthly EMI Debit Day",
      value: record.emiDate ? `Day ${record.emiDate} of each month` : "—",
      mono: true,
    },
    { icon: Landmark, label: "Loan Financing Bank", value: loanBankDisplay },
    { icon: CreditCard, label: "EMI Debit Bank Account", value: emiBankDisplay },
    { icon: Clock, label: "Loan Start Date", value: formatDate(record.dateOfLoan || record.loanStartDate), mono: true },
    { icon: Calendar, label: "Loan Maturity End Date", value: formatDate(record.loanEndDate), mono: true },
  ];

  return (
    <div className="space-y-4">
      <AmountHeaderCard
        title="Principal Loan Amount"
        amount={principleAmount}
        subStats={
          <>
            <span className="text-emerald-700 dark:text-emerald-400 font-bold">
              Monthly EMI: {formatCurrency(emiAmount)}
            </span>
            <span className="text-stone-300 dark:text-stone-700">|</span>
            <span className="text-stone-600 dark:text-stone-400">
              Total Commitment: {formatCurrency(subTotalAmount)}
            </span>
          </>
        }
        badges={<Badge variant="active">Active Loan</Badge>}
        subtitle={`Tenure: ${record.tenureMonth || "—"} Months`}
      />
      <DetailsGrid items={details} />
    </div>
  );
}

// =========================================================================
// 4. INTER-COMPANY (IC) SETTLEMENT PREVIEW
// =========================================================================
function ICPreview({ record, companyDisplay, bankDisplay }) {
  const amountNum = Number(record.amount) || 0;
  const isCleared =
    !!record.clearedDate ||
    String(record.status || "").toUpperCase() === "CLEARED";

  const details = [
    { icon: Building2, label: "Company / Entity", value: companyDisplay },
    { icon: Landmark, label: "Bank Account", value: bankDisplay },
    { icon: Calendar, label: "Settlement Month", value: record.month },
    { icon: Hash, label: "BPV Voucher Reference", value: record.bpv, mono: true, uppercase: true },
    { icon: Clock, label: "BPV Date", value: formatDate(record.bpvDate), mono: true },
    { icon: FileCheck2, label: "Cleared Date", value: formatDate(record.clearedDate), mono: true },
  ];

  return (
    <div className="space-y-4">
      <AmountHeaderCard
        title="Settlement Amount"
        amount={amountNum}
        subStats={
          <div className="flex items-center gap-2 text-stone-600 dark:text-stone-400">
            <span>Settlement Period:</span>
            <span className="text-stone-900 dark:text-stone-100 font-bold font-sans">
              {record.month || "—"}
            </span>
          </div>
        }
        badges={
          <Badge variant={isCleared ? "cleared" : "not_cleared"}>
            {isCleared ? "Cleared" : "Not Cleared"}
          </Badge>
        }
        subtitle={`BPV: ${record.bpv || "—"}`}
      />
      <DetailsGrid items={details} />
    </div>
  );
}

// =========================================================================
// 5. GENERAL LEDGER (GL) & BANK BALANCE PREVIEW
// =========================================================================
function GLPreview({ record, companyDisplay, bankDisplay }) {
  const glAmount = Number(record.glAmount != null ? record.glAmount : record.glBalance) || 0;
  const bankAmount = Number(record.asPerBankAmount != null ? record.asPerBankAmount : record.bankBalance) || 0;
  const variance = glAmount - bankAmount;
  const hasVariance = Math.abs(variance) > 0.009;

  const details = [
    { icon: Building2, label: "Company / Entity", value: companyDisplay },
    { icon: Landmark, label: "Bank Account", value: bankDisplay },
    { icon: Scale, label: "General Ledger Balance", value: formatCurrency(glAmount), mono: true },
    { icon: CreditCard, label: "As Per Bank Statement", value: formatCurrency(bankAmount), mono: true },
    {
      icon: Calendar,
      label: "Statement Reconciliation Date",
      value: formatDate(record.date || record.balanceDate),
      mono: true,
      colSpan: 2,
    },
  ];

  return (
    <div className="space-y-4">
      <AmountHeaderCard
        title="GL Book Balance"
        amount={glAmount}
        subStats={
          <>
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
          </>
        }
        badges={
          <Badge variant={hasVariance ? "unbalanced" : "reconciled"}>
            {hasVariance ? "Variance" : "Reconciled"}
          </Badge>
        }
      />
      <DetailsGrid items={details} />
    </div>
  );
}
