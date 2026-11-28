import { useState, useEffect, useMemo } from "react";
import { Pencil, Eye } from "lucide-react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../forms/Input";
import { Select } from "../forms/Select";
import { CurrencyInput } from "../forms/CurrencyInput";
import { DateInput } from "../forms/DateInput";
import { toIsoDateTime, toInputDate } from "../../utils/formatDate";
import { formatAmount } from "../../utils/formatCurrency";
import { cn } from "../../utils/cn";
import { RecordPreview } from "./RecordPreview";
import { useAuth } from "../../../modules/auth/hooks/useAuth";

/**
 * Calculates tenure in months between two date strings (YYYY-MM-DD or ISO)
 */
function calculateTenureMonths(startStr, endStr) {
  if (!startStr || !endStr) return null;
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) return null;

  let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  const dayDiff = end.getDate() - start.getDate();
  if (dayDiff >= 15) {
    months += 1;
  } else if (dayDiff <= -15 && months > 0) {
    months -= 1;
  }
  return months > 0 ? months : 1;
}

/**
 * Calculates end date (YYYY-MM-DD) from start date + tenure months
 */
function calculateEndDate(startStr, months) {
  if (!startStr || !months || isNaN(months) || Number(months) <= 0) return "";
  const start = new Date(startStr);
  if (isNaN(start.getTime())) return "";

  const end = new Date(start);
  end.setMonth(end.getMonth() + parseInt(months, 10));
  return end.toISOString().split("T")[0];
}

// ==========================================
// 1. CHEQUE FORM
// ==========================================
function ChequeForm({
  record,
  defaultCompanyId,
  companies,
  bankAccounts,
  isReadOnly,
  setIsReadOnly,
  onSubmit,
}) {
  const [companyId, setCompanyId] = useState("");
  const [bankAccountId, setBankAccountId] = useState("");
  const [bankName, setBankName] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [name, setName] = useState("");
  const [issuedAt, setIssuedAt] = useState("");
  const [chequeType, setChequeType] = useState("PDC");
  const [amount, setAmount] = useState("");
  const [cleared, setCleared] = useState("0");
  const [balance, setBalance] = useState("0");
  const [status, setStatus] = useState("NOTCLEARED");
  const [clearedAt, setClearedAt] = useState("");
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (record) {
      const cId = String(record.companyId || record.company?.id || "");
      const bName = record.bankName || record.bank || "";
      let bId = record.bankAccountId ? String(record.bankAccountId) : "";
      if (!bId && bName) {
        const found = bankAccounts.find(
          (b) => b.bankName === bName && (!cId || String(b.companyId || b.company?.id) === cId)
        );
        if (found) bId = String(found.id);
      }

      const amtVal = parseFloat(record.amount) || 0;
      const clrVal = parseFloat(record.cleared) || 0;
      const balVal = record.balance != null ? parseFloat(record.balance) : amtVal - clrVal;

      setCompanyId(cId);
      setBankAccountId(bId);
      setBankName(bName);
      setChequeNumber(record.chequeNumber || record.chqNo || "");
      setChequeDate(record.chequeDate || record.chqDate || "");
      setName(record.name || record.payee || "");
      setIssuedAt(record.issuedAt || record.issuedDate || "");
      setChequeType(record.chequeType || record.type || "PDC");
      setAmount(record.amount != null ? String(record.amount) : "");
      setCleared(record.cleared != null ? String(record.cleared) : "0");
      setBalance(isNaN(balVal) ? "0.00" : balVal.toFixed(2));

      const rawStatus = String(record.status || "").toUpperCase();
      const isClr = rawStatus === "CLEARED" || balVal === 0;
      setStatus(isClr ? "CLEARED" : "NOTCLEARED");
      setClearedAt(isClr && (record.clearedAt || record.clearedDate) ? toInputDate(record.clearedAt || record.clearedDate) : "");
      setRemarks(record.remarks || "");
    } else {
      const today = new Date().toISOString().split("T")[0];
      setCompanyId(defaultCompanyId ? String(defaultCompanyId) : "");
      setBankAccountId("");
      setBankName("");
      setChequeNumber("");
      setChequeDate(today);
      setName("");
      setIssuedAt(today);
      setChequeType("PDC");
      setAmount("");
      setCleared("0");
      setBalance("0.00");
      setStatus("NOTCLEARED");
      setClearedAt("");
      setRemarks("");
    }
    setErrors({});
  }, [record, bankAccounts, defaultCompanyId]);

  const availableBanks = bankAccounts.filter(
    (b) => String(b.companyId || b.company?.id) === String(companyId)
  );

  const bankOptions = availableBanks.map((b) => ({
    value: String(b.id),
    label: `${b.bankName} (${b.accountNumber})`,
  }));

  const handleBankChange = (selectedBankId) => {
    setBankAccountId(selectedBankId);
    const selected = bankAccounts.find((b) => String(b.id) === String(selectedBankId));
    setBankName(selected ? selected.bankName : "");
  };

  const handleAmountChange = (newAmount) => {
    setAmount(newAmount);
    const amt = parseFloat(newAmount);
    const clr = parseFloat(cleared) || 0;
    if (!isNaN(amt)) {
      const bal = amt - clr;
      setBalance(bal.toFixed(2));
      setStatus(bal !== 0 ? "NOTCLEARED" : "CLEARED");
    } else {
      setBalance("");
    }
  };

  const handleClearedChange = (newCleared) => {
    setCleared(newCleared);
    const amt = parseFloat(amount) || 0;
    const clr = parseFloat(newCleared);
    const validClr = isNaN(clr) ? 0 : clr;
    const bal = amt - validClr;
    setBalance(bal.toFixed(2));
    setStatus(bal !== 0 ? "NOTCLEARED" : "CLEARED");
  };

  const parsedBalance = parseFloat(balance);
  const isNegativeBalance = !isNaN(parsedBalance) && parsedBalance < 0;

  const validate = () => {
    const errs = {};
    if (!companyId) errs.companyId = "Company selection is required";
    if (!bankAccountId) errs.bankAccountId = "Bank account is required";
    if (!chequeNumber.trim()) errs.chequeNumber = "Cheque Number is required";
    if (!chequeType) errs.chequeType = "Cheque Type is required";
    if (!name.trim()) errs.name = "Payee / Supplier Name is required";
    if (!chequeDate) errs.chequeDate = "Cheque Date is required";
    if (!issuedAt) errs.issuedAt = "Issued Date is required";
    if (amount === "" || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      errs.amount = "A valid positive cheque amount is required";
    }
    if (cleared === "" || isNaN(parseFloat(cleared))) {
      errs.cleared = "Cleared amount is required (enter 0 if un-cleared)";
    }
    if (balance === "" || isNaN(parseFloat(balance))) {
      errs.balance = "Balance amount is required";
    }
    if (!status) errs.status = "Clearing Status is required";
    if (status === "CLEARED" && !clearedAt) {
      errs.clearedAt = "Cleared Date is required when status is Cleared";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const parsedAmount = parseFloat(amount);
    const parsedCleared = parseFloat(cleared) || 0;
    const isCleared = (status === "CLEARED") || (parsedCleared >= parsedAmount && parsedAmount > 0);
    const targetStatus = isCleared ? "CLEARED" : "NOTCLEARED";

    onSubmit({
      id: record?.id ? Number(record.id) : undefined,
      companyId: Number(companyId),
      bankAccountId: Number(bankAccountId),
      bankName: bankName.trim(),
      chequeNumber: chequeNumber.trim(),
      chequeDate: toIsoDateTime(chequeDate),
      name: name.trim(),
      issuedAt: toIsoDateTime(issuedAt),
      chequeType: chequeType.toUpperCase(),
      amount: parsedAmount,
      cleared: isCleared ? (parsedCleared || parsedAmount) : parsedCleared,
      status: targetStatus,
      clearedAt: isCleared && clearedAt ? toIsoDateTime(clearedAt) : null,
      remarks: remarks.trim() || undefined,
    });
  };

  return (
    <form id="global-modal-form" onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Select
            label="Company"
            id="companyId"
            value={companyId}
            onChange={(e) => {
              setCompanyId(e.target.value);
              setBankAccountId("");
              setBankName("");
            }}
            options={companies.map((c) => ({
              value: String(c.id),
              label: `${c.code} — ${c.businessEntity}`,
            }))}
            error={errors.companyId}
            placeholder="Select Company..."
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-2">
          <Select
            label="Bank Account"
            id="bankAccountId"
            value={bankAccountId}
            onChange={(e) => handleBankChange(e.target.value)}
            options={bankOptions}
            error={errors.bankAccountId}
            placeholder={
              !companyId
                ? "First choose a company above..."
                : bankOptions.length === 0
                ? "No bank registered for company"
                : "Select Bank..."
            }
            disabled={isReadOnly || !companyId || bankOptions.length === 0}
            disabledPlaceholder="Select company first"
            required
          />
        </div>

        <div className="md:col-span-2">
          <Input
            label="Payee / Supplier Name"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            placeholder="e.g. HILTI EMIRATES LLC"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <Input
            label="Cheque Number"
            id="chequeNumber"
            value={chequeNumber}
            onChange={(e) => setChequeNumber(e.target.value)}
            error={errors.chequeNumber}
            placeholder="e.g. 1196"
            disabled={isReadOnly}
            required
            className="font-mono font-medium"
          />
        </div>

        <div className="md:col-span-1">
          <Select
            label="Cheque Type"
            id="chequeType"
            value={chequeType}
            onChange={(e) => setChequeType(e.target.value)}
            options={[
              { value: "PDC", label: "PDC (Post-Dated)" },
              { value: "CDC", label: "CDC (Current-Dated)" },
            ]}
            error={errors.chequeType}
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <DateInput
            label="Issued Date"
            id="issuedAt"
            value={issuedAt}
            onChange={setIssuedAt}
            error={errors.issuedAt}
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <DateInput
            label="Cheque Date (Maturity)"
            id="chequeDate"
            value={chequeDate}
            onChange={setChequeDate}
            error={errors.chequeDate}
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Cheque Amount"
            id="amount"
            value={amount}
            onChange={(e) => handleAmountChange(e.target.value)}
            error={errors.amount}
            placeholder="0.00"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Cleared Amount"
            id="cleared"
            value={cleared}
            onChange={(e) => handleClearedChange(e.target.value)}
            error={errors.cleared}
            placeholder="0.00"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Balance Amount"
            id="balance"
            value={balance}
            onChange={(e) => {
              setBalance(e.target.value);
              const b = parseFloat(e.target.value);
              if (!isNaN(b)) setStatus(b !== 0 ? "NOT CLEARED" : "CLEARED");
            }}
            error={errors.balance}
            placeholder="0.00"
            disabled={isReadOnly}
            required
            className={cn(
              !isNaN(parseFloat(balance)) && parseFloat(balance) > 0 && "!text-red-600 dark:!text-red-400 !font-bold",
              !isNaN(parseFloat(balance)) && parseFloat(balance) === 0 && "!text-emerald-600 dark:!text-emerald-400 !font-bold",
              isNegativeBalance && "!border-red-500 !bg-red-50/80 !text-red-700 !ring-red-500"
            )}
          />
          {isNegativeBalance && (
            <p className="mt-1 text-[11px] font-semibold text-red-600 leading-tight">
              Negative balance: cleared exceeds amount
            </p>
          )}
        </div>

        <div className="md:col-span-1">
          <Select
            label="Clearing Status"
            id="status"
            value={status === "CLEARED" ? "CLEARED" : "NOTCLEARED"}
            onChange={(e) => {
              const newStat = e.target.value;
              setStatus(newStat);
              if (newStat === "CLEARED") {
                const amt = parseFloat(amount) || 0;
                setCleared(String(amt));
                setBalance("0.00");
                if (!clearedAt) setClearedAt(new Date().toISOString().split("T")[0]);
              } else {
                setCleared("0");
                const amt = parseFloat(amount) || 0;
                setBalance(amt > 0 ? amt.toFixed(2) : "0.00");
                setClearedAt("");
              }
            }}
            options={[
              { value: "NOTCLEARED", label: "Not Cleared" },
              { value: "CLEARED", label: "Cleared" },
            ]}
            error={errors.status}
            disabled={isReadOnly}
            required
            className={cn(
              status !== "CLEARED" ? "!text-red-600 dark:!text-red-400 !font-bold" : "!text-emerald-600 dark:!text-emerald-400 !font-bold"
            )}
          />
          <p className="mt-1 text-[11px] font-semibold">
            Status:{" "}
            <span className={status !== "CLEARED" ? "text-red-600 dark:text-red-400 font-bold" : "text-emerald-600 dark:text-emerald-400 font-bold"}>
              {status !== "CLEARED" ? "● Not Cleared" : "● Cleared"}
            </span>
          </p>
        </div>

        <div className="md:col-span-1">
          <DateInput
            label="Cleared Date"
            id="clearedAt"
            value={clearedAt}
            onChange={setClearedAt}
            error={errors.clearedAt}
            disabled={isReadOnly}
            required={status === "CLEARED"}
          />
        </div>

        <div className="md:col-span-2">
          <Input
            label="Remarks / Notes (Optional)"
            id="remarks"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Delivered to supplier, invoice reference..."
            disabled={isReadOnly}
          />
        </div>
      </div>
    </form>
  );
}

// ==========================================
// 2. GL & BANK BALANCE FORM
// ==========================================
function GLForm({
  record,
  defaultCompanyId,
  companies,
  bankAccounts,
  isReadOnly,
  setIsReadOnly,
  onSubmit,
}) {
  const [companyNameId, setCompanyNameId] = useState("");
  const [bankNameId, setBankNameId] = useState("");
  const [glCode, setGlCode] = useState("");
  const [description, setDescription] = useState("");
  const [glAmount, setGlAmount] = useState("");
  const [asPerBankAmount, setAsPerBankAmount] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (record) {
      setCompanyNameId(String(record.companyNameId || record.company?.id || ""));
      setBankNameId(String(record.bankNameId || record.bankAccountId || record.bankAccount?.id || ""));
      setGlCode(record.glCode || "");
      setDescription(record.description || "");
      setGlAmount(record.glAmount != null ? String(record.glAmount) : "");
      setAsPerBankAmount(record.asPerBankAmount != null ? String(record.asPerBankAmount) : "");
    } else {
      setCompanyNameId(defaultCompanyId ? String(defaultCompanyId) : "");
      setBankNameId("");
      setGlCode("");
      setDescription("Bank reconciliation");
      setGlAmount("");
      setAsPerBankAmount("");
    }
    setErrors({});
  }, [record, defaultCompanyId]);

  const availableBanks = bankAccounts.filter(
    (b) => String(b.companyId || b.company?.id) === String(companyNameId)
  );

  const bankOptions = availableBanks.map((b) => ({
    value: String(b.id),
    label: `${b.bankName} (${b.accountNumber})`,
  }));

  const diff = (parseFloat(glAmount) || 0) - (parseFloat(asPerBankAmount) || 0);

  const validate = () => {
    const errs = {};
    if (!companyNameId) errs.companyNameId = "Company selection is required";
    if (!bankNameId) errs.bankNameId = "Bank account is required";
    if (!glCode.trim()) errs.glCode = "General Ledger (GL) Code is required";
    if (glAmount === "" || isNaN(parseFloat(glAmount))) errs.glAmount = "Valid GL balance is required";
    if (asPerBankAmount === "" || isNaN(parseFloat(asPerBankAmount))) errs.asPerBankAmount = "Valid Bank balance is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const parsedGl = parseFloat(glAmount);
    const parsedBank = parseFloat(asPerBankAmount);

    onSubmit({
      companyNameId: Number(companyNameId),
      bankNameId: Number(bankNameId),
      glCode: glCode.trim(),
      description: description.trim() || undefined,
      glAmount: parsedGl,
      asPerBankAmount: parsedBank,
      total: parsedGl - parsedBank,
    });
  };

  return (
    <form id="global-modal-form" onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Select
            label="Company"
            id="companyNameId"
            value={companyNameId}
            onChange={(e) => {
              setCompanyNameId(e.target.value);
              setBankNameId("");
            }}
            options={companies.map((c) => ({
              value: String(c.id),
              label: `${c.code} — ${c.businessEntity}`,
            }))}
            error={errors.companyNameId}
            placeholder="Select Company..."
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-2">
          <Select
            label="Bank Account"
            id="bankNameId"
            value={bankNameId}
            onChange={(e) => setBankNameId(e.target.value)}
            options={bankOptions}
            error={errors.bankNameId}
            placeholder={!companyNameId ? "Select company first" : "Choose Bank..."}
            disabled={isReadOnly || !companyNameId || bankOptions.length === 0}
            disabledPlaceholder="Select company first"
            required
          />
        </div>

        <div className="md:col-span-2">
          <Input
            label="Reconciliation Description"
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Month-end statement reconciliation"
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-2">
          <Input
            label="GL Code / Account Ref"
            id="glCode"
            value={glCode}
            onChange={(e) => setGlCode(e.target.value)}
            error={errors.glCode}
            placeholder="e.g. GL-1001 / 101002"
            disabled={isReadOnly}
            required
            className="font-mono"
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Balance as per GL (General Ledger)"
            id="glAmount"
            value={glAmount}
            onChange={(e) => setGlAmount(e.target.value)}
            error={errors.glAmount}
            placeholder="0.00"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Balance as per Bank Statement"
            id="asPerBankAmount"
            value={asPerBankAmount}
            onChange={(e) => setAsPerBankAmount(e.target.value)}
            error={errors.asPerBankAmount}
            placeholder="0.00"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-2 p-3 rounded-lg bg-stone-50 border border-[#E6E4DD] flex items-center justify-between text-xs">
          <span className="font-medium text-stone-600">Calculated Variance (GL − Bank):</span>
          <span
            className={`font-mono font-bold tabular-nums text-sm ${
              diff === 0 ? "text-[#059669]" : "text-[#DC2626]"
            }`}
          >
            {formatAmount(diff)} AED
          </span>
        </div>
      </div>
    </form>
  );
}

// ==========================================
// 3. TT REGISTER FORM
// ==========================================
function TTForm({
  record,
  defaultCompanyId,
  companies,
  bankAccounts,
  isReadOnly,
  setIsReadOnly,
  onSubmit,
}) {
  const [companyNameId, setCompanyNameId] = useState("");
  const [bankAccountId, setBankAccountId] = useState("");
  const [bankName, setBankName] = useState("");
  const [bpv, setBpv] = useState("");
  const [bpvDate, setBpvDate] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [amount, setAmount] = useState("");
  const [clearedDate, setClearedDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (record) {
      const cId = String(record.companyNameId || record.company?.id || "");
      setCompanyNameId(cId);
      const bName = record.bankName || "";
      let bId = record.bankAccountId ? String(record.bankAccountId) : "";
      if (!bId && bName && bankAccounts && bankAccounts.length > 0) {
        const found = bankAccounts.find(
          (b) => b.bankName?.toLowerCase() === bName.toLowerCase() && (!cId || String(b.companyId || b.company?.id) === cId)
        ) || bankAccounts.find((b) => b.bankName?.toLowerCase() === bName.toLowerCase());
        if (found) bId = String(found.id);
      }
      setBankAccountId(bId || (bName ? bName : ""));
      setBankName(bName);
      setBpv(record.bpv || "");
      setBpvDate(record.bpvDate ? String(record.bpvDate).split("T")[0] : "");
      setSupplierName(record.supplierName || "");
      setAmount(record.amount != null ? String(record.amount) : "");
      setClearedDate(record.clearedDate ? String(record.clearedDate).split("T")[0] : "");
      setRemarks(record.remarks || "");
    } else {
      setCompanyNameId(defaultCompanyId ? String(defaultCompanyId) : "");
      setBankAccountId("");
      setBankName("");
      setBpv("");
      setBpvDate(new Date().toISOString().split("T")[0]);
      setSupplierName("");
      setAmount("");
      setClearedDate("");
      setRemarks("");
    }
    setErrors({});
  }, [record, bankAccounts, defaultCompanyId]);

  const filteredBanks = companyNameId
    ? bankAccounts.filter((b) => String(b.companyId || b.company?.id) === String(companyNameId))
    : bankAccounts;

  const availableBanks = filteredBanks.length > 0 ? filteredBanks : bankAccounts;

  const bankOptions = useMemo(() => {
    const opts = availableBanks.map((b) => ({
      value: String(b.id),
      label: b.accountNumber ? `${b.bankName} (${b.accountNumber})` : b.bankName,
    }));
    if (bankAccountId && !opts.some((o) => String(o.value) === String(bankAccountId))) {
      opts.unshift({
        value: String(bankAccountId),
        label: bankName || String(bankAccountId),
      });
    }
    return opts;
  }, [availableBanks, bankAccountId, bankName]);

  const handleBankChange = (selectedBankId) => {
    setBankAccountId(selectedBankId);
    const selected = bankAccounts.find((b) => String(b.id) === String(selectedBankId));
    setBankName(selected ? selected.bankName : selectedBankId);
  };

  const validate = () => {
    const errs = {};
    if (!companyNameId) errs.companyNameId = "Company selection is required";
    if (!bankAccountId && !bankName.trim()) errs.bankAccountId = "Bank account is required";
    if (!bpv.trim()) errs.bpv = "BPV reference number is required";
    if (!bpvDate) errs.bpvDate = "BPV Date is required";
    if (!supplierName.trim()) errs.supplierName = "Supplier name is required";
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      errs.amount = "A valid positive TT amount is required";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const parsedAmt = parseFloat(amount) || 0;
    const selectedBank = bankAccounts.find(
      (b) => String(b.id) === String(bankAccountId) || b.bankName?.toLowerCase() === bankName?.toLowerCase()
    );
    const resolvedBankId = selectedBank ? Number(selectedBank.id) : (!isNaN(Number(bankAccountId)) ? Number(bankAccountId) : 1);
    const resolvedBankName = (bankName || selectedBank?.bankName || bankAccountId || "").trim();

    onSubmit({
      companyNameId: Number(companyNameId),
      bpv: bpv.trim(),
      bpvDate: toIsoDateTime(bpvDate) || toIsoDateTime(new Date()),
      supplierName: supplierName.trim(),
      bankAccountId: resolvedBankId,
      amount: parsedAmt,
      clearedDate: clearedDate ? toIsoDateTime(clearedDate) : null,
      cumulativeAmount: parsedAmt,
      remarks: remarks && remarks.trim() ? remarks.trim() : "Manager TT direct entry",
    });
  };

  return (
    <form id="global-modal-form" onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Select
            label="Company"
            id="companyNameId"
            value={companyNameId}
            onChange={(e) => {
              setCompanyNameId(e.target.value);
              setBankAccountId("");
              setBankName("");
            }}
            options={companies.map((c) => ({
              value: String(c.id),
              label: `${c.code} — ${c.businessEntity}`,
            }))}
            error={errors.companyNameId}
            placeholder="Select Company..."
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-2">
          <Select
            label="Bank Account"
            id="bankAccountId"
            value={bankAccountId}
            onChange={(e) => handleBankChange(e.target.value)}
            options={bankOptions}
            error={errors.bankAccountId}
            placeholder={!companyNameId ? "Select company first" : "Select Bank Account..."}
            disabled={isReadOnly || !companyNameId || bankOptions.length === 0}
            disabledPlaceholder="Select company first"
            required
          />
        </div>

        <div className="md:col-span-2">
          <Input
            label="Supplier / Beneficiary Name"
            id="supplierName"
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            error={errors.supplierName}
            placeholder="e.g. MAS AUTOMOTIVE"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <Input
            label="BPV Number"
            id="bpv"
            value={bpv}
            onChange={(e) => setBpv(e.target.value)}
            error={errors.bpv}
            placeholder="e.g. BPV/00006"
            disabled={isReadOnly}
            required
            className="font-mono uppercase font-medium"
          />
        </div>

        <div className="md:col-span-1">
          <DateInput
            label="BPV Date"
            id="bpvDate"
            value={bpvDate}
            onChange={setBpvDate}
            error={errors.bpvDate}
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Amount"
            id="amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
            placeholder="0.00"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <DateInput
            label="Cleared Date (if settled)"
            id="clearedDate"
            value={clearedDate}
            onChange={setClearedDate}
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-2">
          <Input
            label="Remarks / Reference (Optional)"
            id="remarks"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. USD transfer rate, invoice #..."
            disabled={isReadOnly}
          />
        </div>
      </div>
    </form>
  );
}

// ==========================================
// 4. SI AUTO DEBIT & VEHICLE LOANS FORM
// ==========================================
function matchBankAccount(bankAccounts, name, companyId) {
  if (!name || !bankAccounts || bankAccounts.length === 0) return null;
  const target = String(name).trim().toLowerCase();
  const cId = companyId ? String(companyId) : "";

  // 1. Exact match with same companyId
  if (cId) {
    const exactCompany = bankAccounts.find(
      (b) =>
        String(b.companyId || b.company?.id) === cId &&
        String(b.bankName || "").trim().toLowerCase() === target
    );
    if (exactCompany) return exactCompany;
  }

  // 2. Exact match across any company
  const exact = bankAccounts.find(
    (b) => String(b.bankName || "").trim().toLowerCase() === target
  );
  if (exact) return exact;

  // 3. Acronyms & common aliases (ENBD <-> Emirates NBD, DIB <-> Dubai Islamic Bank, ADCB <-> Abu Dhabi Commercial Bank)
  const isEnbd = target.includes("enbd") || target.includes("emirates");
  const isDib = target.includes("dib") || target.includes("islamic");
  const isAdcb = target.includes("adcb") || target.includes("abu dhabi");

  const acronymMatch = bankAccounts.find((b) => {
    const bName = String(b.bankName || "").toLowerCase();
    if (isEnbd && (bName.includes("emirates") || bName.includes("enbd"))) return true;
    if (isDib && (bName.includes("islamic") || bName.includes("dib"))) return true;
    if (isAdcb && (bName.includes("adcb") || bName.includes("abu dhabi"))) return true;
    return false;
  });
  if (acronymMatch) return acronymMatch;

  // 4. Substring contains
  const partial = bankAccounts.find((b) => {
    const bName = String(b.bankName || "").toLowerCase();
    return bName.includes(target) || target.includes(bName);
  });
  if (partial) return partial;

  return null;
}

function SIForm({
  record,
  defaultCompanyId,
  companies = [],
  bankAccounts = [],
  isReadOnly,
  setIsReadOnly,
  onSubmit,
}) {
  const [vehicleLoans, setVehicleLoans] = useState("");
  const [companyNameId, setCompanyNameId] = useState("");
  const [emiBankAccountId, setEmiBankAccountId] = useState("");
  const [emiFromBank, setEmiFromBank] = useState("");
  const [loanBankAccountId, setLoanBankAccountId] = useState("");
  const [loanFromBank, setLoanFromBank] = useState("");
  const [dateOfLoan, setDateOfLoan] = useState("");
  const [principleLoanAmount, setPrincipleLoanAmount] = useState("");
  const [emiDate, setEmiDate] = useState("");
  const [tenureMonth, setTenureMonth] = useState("");
  const [emiMonthlyAmount, setEmiMonthlyAmount] = useState("");
  const [loanEndDate, setLoanEndDate] = useState("");
  const [signatoryName, setSignatoryName] = useState("");
  const [subTotal, setSubTotal] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (record) {
      const cId = String(record.companyNameId || record.companyId || record.company?.id || "");
      setVehicleLoans(
        record.vehicleLoans ||
        record.vehicleLoan ||
        record.vehicle ||
        record.loanName ||
        ""
      );
      setCompanyNameId(cId);

      // Debit Bank Resolution
      const emiName = (record.emiFromBank || record.bankName || "Emirates NBD").trim();
      let emiId = String(
        record.emiBankAccountId ||
        record.bankAccountId ||
        record.emiFromBankAccountId ||
        ""
      );
      const foundEmi = matchBankAccount(bankAccounts, emiName, cId);
      if (foundEmi) {
        emiId = String(foundEmi.id);
        setEmiFromBank(foundEmi.bankName);
      } else {
        if (!emiId) emiId = emiName;
        setEmiFromBank(emiName);
      }
      setEmiBankAccountId(emiId);

      // Loan Bank Resolution
      const loanName = (record.loanFromBank || record.loanBank || emiName || "Emirates NBD").trim();
      let loanId = String(
        record.loanBankAccountId ||
        record.loanFromBankAccountId ||
        ""
      );
      const foundLoan = matchBankAccount(bankAccounts, loanName, cId);
      if (foundLoan) {
        loanId = String(foundLoan.id);
        setLoanFromBank(foundLoan.bankName);
      } else {
        if (!loanId) loanId = loanName;
        setLoanFromBank(loanName);
      }
      setLoanBankAccountId(loanId);

      // Clean dates for native HTML date input (YYYY-MM-DD)
      const parseDateForInput = (val) => {
        if (!val) return "";
        const str = String(val).trim();
        if (str.includes("T")) return str.split("T")[0];
        if (str.includes(" ")) return str.split(" ")[0];
        return str;
      };

      const dLoan = parseDateForInput(record.dateOfLoan || record.date);
      const dEnd = parseDateForInput(record.loanEndDate);
      setDateOfLoan(dLoan);
      setLoanEndDate(dEnd);

      // Amount: backend uses `amount`, fallback to `principleLoanAmount`
      const amtVal =
        record.amount != null
          ? String(record.amount)
          : record.principleLoanAmount != null
          ? String(record.principleLoanAmount)
          : "";
      setPrincipleLoanAmount(amtVal);

      setEmiDate(record.emiDate ? String(record.emiDate) : "");

      let tenure = record.tenureMonth != null ? String(record.tenureMonth) : "";
      if (!tenure && dLoan && dEnd) {
        const computed = calculateTenureMonths(dLoan, dEnd);
        if (computed) tenure = String(computed);
      }
      setTenureMonth(tenure || "");

      const emiVal =
        record.emiMonthlyAmount != null
          ? String(record.emiMonthlyAmount)
          : record.monthlyInstallment != null
          ? String(record.monthlyInstallment)
          : record.emiAmount != null
          ? String(record.emiAmount)
          : "";
      setEmiMonthlyAmount(emiVal);

      // Signatory Name Resolution: record -> company -> default empty
      const compObj = (companies || []).find((c) => String(c.id) === cId);
      const signatoryFromRecord =
        record.signatoryName ||
        record.signatory ||
        record.authorizedSignatory ||
        record.signatory_name ||
        record.authorizedPerson ||
        "";
      const signatoryFromCompany =
        compObj?.signatory ||
        compObj?.authorizedSignatory ||
        compObj?.signatoryName ||
        "";
      const resolvedSignatory =
        signatoryFromRecord ||
        signatoryFromCompany ||
        "";
      setSignatoryName(resolvedSignatory);

      setSubTotal(
        record.subTotal != null
          ? String(record.subTotal)
          : amtVal || ""
      );
    } else {
      setVehicleLoans("");
      setCompanyNameId("");
      setEmiBankAccountId("");
      setEmiFromBank("");
      setLoanBankAccountId("");
      setLoanFromBank("");
      setDateOfLoan("");
      setLoanEndDate("");
      setPrincipleLoanAmount("");
      setEmiDate("");
      setTenureMonth("");
      setEmiMonthlyAmount("");
      setSignatoryName("");
      setSubTotal("");
    }
    setErrors({});
  }, [record, bankAccounts, companies, defaultCompanyId]);

  // Build debit bank options safely
  const filteredCompanyBanks = companyNameId
    ? bankAccounts.filter((b) => String(b.companyId || b.company?.id) === String(companyNameId))
    : bankAccounts;

  const availableEmiBanks =
    filteredCompanyBanks.length > 0 ? filteredCompanyBanks : bankAccounts;

  const emiBankOptions = useMemo(() => {
    const list = [...availableEmiBanks];
    const opts = list.map((b) => ({
      value: String(b.id),
      label: b.accountNumber ? `${b.bankName} (${b.accountNumber})` : b.bankName,
    }));
    if (emiBankAccountId && !opts.some((o) => String(o.value) === String(emiBankAccountId))) {
      opts.unshift({
        value: String(emiBankAccountId),
        label: emiFromBank || String(emiBankAccountId),
      });
    }
    return opts;
  }, [availableEmiBanks, emiBankAccountId, emiFromBank]);

  const allLoanBankOptions = useMemo(() => {
    const list = [...bankAccounts];
    const opts = list.map((b) => ({
      value: String(b.id),
      label: b.accountNumber ? `${b.bankName} (${b.accountNumber})` : b.bankName,
    }));
    if (loanBankAccountId && !opts.some((o) => String(o.value) === String(loanBankAccountId))) {
      opts.unshift({
        value: String(loanBankAccountId),
        label: loanFromBank || String(loanBankAccountId),
      });
    }
    return opts;
  }, [bankAccounts, loanBankAccountId, loanFromBank]);

  const handleEmiBankChange = (selectedBankId) => {
    setEmiBankAccountId(selectedBankId);
    const selected = bankAccounts.find((b) => String(b.id) === String(selectedBankId));
    if (selected) {
      setEmiFromBank(selected.bankName);
      if (!loanBankAccountId || loanBankAccountId === emiBankAccountId) {
        setLoanBankAccountId(selectedBankId);
        setLoanFromBank(selected.bankName);
      }
    } else {
      setEmiFromBank(selectedBankId);
      if (!loanBankAccountId || loanBankAccountId === emiBankAccountId) {
        setLoanBankAccountId(selectedBankId);
        setLoanFromBank(selectedBankId);
      }
    }
  };

  const handleLoanBankChange = (selectedBankId) => {
    setLoanBankAccountId(selectedBankId);
    const selected = bankAccounts.find((b) => String(b.id) === String(selectedBankId));
    if (selected) {
      setLoanFromBank(selected.bankName);
    } else {
      setLoanFromBank(selectedBankId);
    }
  };

  const handleDateOfLoanChange = (newDate) => {
    setDateOfLoan(newDate);
    if (newDate && loanEndDate) {
      const computedTenure = calculateTenureMonths(newDate, loanEndDate);
      if (computedTenure) setTenureMonth(String(computedTenure));
    } else if (newDate && tenureMonth) {
      const computedEnd = calculateEndDate(newDate, tenureMonth);
      if (computedEnd) setLoanEndDate(computedEnd);
    }
  };

  const handleLoanEndDateChange = (newEndDate) => {
    setLoanEndDate(newEndDate);
    if (dateOfLoan && newEndDate) {
      const computedTenure = calculateTenureMonths(dateOfLoan, newEndDate);
      if (computedTenure) setTenureMonth(String(computedTenure));
    }
  };

  const handleTenureMonthChange = (newTenure) => {
    setTenureMonth(newTenure);
    const parsed = parseInt(newTenure, 10);
    if (!isNaN(parsed) && parsed > 0 && dateOfLoan) {
      const computedEnd = calculateEndDate(dateOfLoan, parsed);
      if (computedEnd) setLoanEndDate(computedEnd);
    }
  };

  useEffect(() => {
    const tenure = parseInt(tenureMonth, 10);
    const emi = parseFloat(emiMonthlyAmount);
    if (!isNaN(tenure) && !isNaN(emi) && emi > 0 && tenure > 0 && !record) {
      setSubTotal((tenure * emi).toFixed(2));
    }
  }, [tenureMonth, emiMonthlyAmount, record]);

  const validate = () => {
    const errs = {};
    if (!vehicleLoans.trim()) errs.vehicleLoans = "Loan description / vehicle is required";
    if (!companyNameId) errs.companyNameId = "Company selection is required";
    if (!emiBankAccountId && !emiFromBank.trim()) errs.emiBankAccountId = "EMI debit bank is required";
    if (!principleLoanAmount || isNaN(parseFloat(principleLoanAmount))) {
      errs.principleLoanAmount = "Valid principal / contract amount required";
    }
    if (!emiMonthlyAmount || isNaN(parseFloat(emiMonthlyAmount))) {
      errs.emiMonthlyAmount = "Valid monthly EMI amount required";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const parsedAmount = parseFloat(principleLoanAmount) || parseFloat(emiMonthlyAmount) || 0;
    const parsedEmi = parseFloat(emiMonthlyAmount) || 0;
    const parsedTenure = tenureMonth ? parseInt(tenureMonth, 10) : 0;
    
    // Find matching bank objects from bankAccounts
    let emiBankObj =
      bankAccounts.find((b) => String(b.id) === String(emiBankAccountId)) ||
      matchBankAccount(bankAccounts, emiFromBank || emiBankAccountId, companyNameId) ||
      matchBankAccount(bankAccounts, emiFromBank || emiBankAccountId);

    let loanBankObj =
      bankAccounts.find((b) => String(b.id) === String(loanBankAccountId)) ||
      matchBankAccount(bankAccounts, loanFromBank || loanBankAccountId, companyNameId) ||
      matchBankAccount(bankAccounts, loanFromBank || loanBankAccountId);

    // Guaranteed numeric bank account IDs so backend validation never rejects
    let validEmiBankId = null;
    if (emiBankObj?.id) {
      validEmiBankId = Number(emiBankObj.id);
    } else if (!isNaN(Number(emiBankAccountId)) && Number(emiBankAccountId) > 0) {
      validEmiBankId = Number(emiBankAccountId);
    } else if (record?.emiFromBankAccountId) {
      validEmiBankId = Number(record.emiFromBankAccountId);
    } else if (record?.bankAccountId) {
      validEmiBankId = Number(record.bankAccountId);
    } else if (bankAccounts.length > 0) {
      validEmiBankId = Number(bankAccounts[0].id);
    } else {
      validEmiBankId = 1;
    }

    let validLoanBankId = null;
    if (loanBankObj?.id) {
      validLoanBankId = Number(loanBankObj.id);
    } else if (!isNaN(Number(loanBankAccountId)) && Number(loanBankAccountId) > 0) {
      validLoanBankId = Number(loanBankAccountId);
    } else if (record?.loanFromBankAccountId) {
      validLoanBankId = Number(record.loanFromBankAccountId);
    } else {
      validLoanBankId = validEmiBankId;
    }

    const resolvedEmiBankName = (emiFromBank || emiBankObj?.bankName || emiBankAccountId || "Emirates NBD").trim();
    const resolvedLoanBankName = (loanFromBank || loanBankObj?.bankName || loanBankAccountId || resolvedEmiBankName).trim();

    const resolvedLoanEndDate = loanEndDate
      ? (loanEndDate.includes("T") ? loanEndDate : `${loanEndDate}T00:00:00`)
      : null;

    onSubmit({
      vehicleLoans: vehicleLoans.trim(),
      companyNameId: Number(companyNameId),
      dateOfLoan: dateOfLoan ? toIsoDateTime(dateOfLoan) : null,
      principleLoanAmount: parsedAmount,
      loanFromBankAccountId: validLoanBankId,
      emiDate: String(emiDate || "01").padStart(2, "0"),
      tenureMonth: parsedTenure || 0,
      emiMonthlyAmount: parsedEmi,
      loanEndDate: resolvedLoanEndDate,
      emiFromBankAccountId: validEmiBankId,
      signatoryName: signatoryName ? signatoryName.trim() : "",
      subTotal: subTotal ? parseFloat(subTotal) : (parsedEmi * parsedTenure),
    });
  };

  return (
    <form id="global-modal-form" onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Input
            label="Loan Description / Vehicle"
            id="vehicleLoans"
            value={vehicleLoans}
            onChange={(e) => setVehicleLoans(e.target.value)}
            error={errors.vehicleLoans}
            placeholder="e.g. TOYOTA LAND CRUISER"
            disabled={isReadOnly}
            required
            autoFocus={!isReadOnly}
          />
        </div>

        <div className="md:col-span-2">
          <Select
            label="Company"
            id="companyNameId"
            value={companyNameId}
            onChange={(e) => {
              setCompanyNameId(e.target.value);
              setEmiBankAccountId("");
              setEmiFromBank("");
              setLoanBankAccountId("");
              setLoanFromBank("");
            }}
            options={companies.map((c) => ({
              value: String(c.id),
              label: `${c.code} — ${c.businessEntity || c.name}`,
            }))}
            error={errors.companyNameId}
            placeholder="Select Company..."
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-2">
          <Select
            label="Debit Bank Account (EMI From)"
            id="emiBankAccountId"
            value={emiBankAccountId}
            onChange={(e) => handleEmiBankChange(e.target.value)}
            options={emiBankOptions}
            error={errors.emiBankAccountId}
            placeholder={!companyNameId ? "Select company first" : "Choose Bank..."}
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <Select
            label="Loan Bank"
            id="loanBankAccountId"
            value={loanBankAccountId}
            onChange={(e) => handleLoanBankChange(e.target.value)}
            options={allLoanBankOptions}
            error={errors.loanBankAccountId}
            placeholder="Choose Loan Bank..."
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-1">
          <Input
            label="Signatory Name"
            id="signatoryName"
            value={signatoryName}
            onChange={(e) => setSignatoryName(e.target.value)}
            placeholder="e.g. NAUSHAD HANEEFA"
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-1">
          <DateInput
            label="Date of Loan (Start)"
            id="dateOfLoan"
            value={dateOfLoan}
            onChange={handleDateOfLoanChange}
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-1">
          <DateInput
            label="Loan End Date"
            id="loanEndDate"
            value={loanEndDate}
            onChange={handleLoanEndDateChange}
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Principal / Contract Amount"
            id="principleLoanAmount"
            value={principleLoanAmount}
            onChange={(e) => setPrincipleLoanAmount(e.target.value)}
            error={errors.principleLoanAmount}
            placeholder="0.00"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Monthly EMI Amount"
            id="emiMonthlyAmount"
            value={emiMonthlyAmount}
            onChange={(e) => setEmiMonthlyAmount(e.target.value)}
            error={errors.emiMonthlyAmount}
            placeholder="0.00"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <Input
            label="EMI Day of Month"
            id="emiDate"
            value={emiDate}
            onChange={(e) => setEmiDate(e.target.value)}
            placeholder="e.g. 15"
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-1">
          <Input
            label="Tenure (Months)"
            id="tenureMonth"
            type="number"
            value={tenureMonth}
            onChange={(e) => handleTenureMonthChange(e.target.value)}
            placeholder="e.g. 36"
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-2">
          <CurrencyInput
            label="Total Subtotal Amount"
            id="subTotal"
            value={subTotal}
            onChange={(e) => setSubTotal(e.target.value)}
            placeholder="0.00"
            disabled={isReadOnly}
          />
        </div>
      </div>
    </form>
  );
}

// ==========================================
// 5. IC SETTLEMENT FORM
// ==========================================
function ICForm({
  record,
  defaultCompanyId,
  companies,
  bankAccounts,
  isReadOnly,
  setIsReadOnly,
  onSubmit,
}) {
  const [companyNameId, setCompanyNameId] = useState("");
  const [bankAccountId, setBankAccountId] = useState("");
  const [bankName, setBankName] = useState("");
  const [bpv, setBpv] = useState("");
  const [bpvDate, setBpvDate] = useState("");
  const [month, setMonth] = useState("");
  const [amount, setAmount] = useState("");
  const [remarks, setRemarks] = useState("");
  const [clearedDate, setClearedDate] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (record) {
      const cId = String(record.companyNameId || record.companyId || record.company?.id || "");
      setCompanyNameId(cId);
      const bName = record.bankName || "";
      let bId = record.bankAccountId ? String(record.bankAccountId) : "";
      if (!bId && bName) {
        const found = bankAccounts.find(
          (b) => b.bankName === bName && (!cId || String(b.companyId || b.company?.id) === cId)
        );
        if (found) bId = String(found.id);
      }
      setBankAccountId(bId);
      setBankName(bName);
      setBpv(record.bpv || "");
      setBpvDate(record.bpvDate || "");
      setMonth(record.month || "");
      setAmount(record.amount != null ? String(record.amount) : (record.amountPayable != null ? String(record.amountPayable) : ""));
      setRemarks(record.remarks || "");
      setClearedDate(record.cleartedDate || record.clearedDate || "");
    } else {
      setCompanyNameId(defaultCompanyId ? String(defaultCompanyId) : "");
      setBankAccountId("");
      setBankName("");
      setBpv("");
      setBpvDate(new Date().toISOString().split("T")[0]);
      const now = new Date();
      const monthNames = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
      ];
      setMonth(`${monthNames[now.getMonth()]} ${now.getFullYear()}`);
      setAmount("");
      setRemarks("");
      setClearedDate("");
    }
    setErrors({});
  }, [record, bankAccounts, defaultCompanyId]);

  const availableBanks = bankAccounts.filter(
    (b) => String(b.companyId || b.company?.id) === String(companyNameId)
  );

  const bankOptions = availableBanks.map((b) => ({
    value: String(b.id),
    label: `${b.bankName} (${b.accountNumber})`,
  }));

  const handleBankChange = (selectedBankId) => {
    setBankAccountId(selectedBankId);
    const selected = bankAccounts.find((b) => String(b.id) === String(selectedBankId));
    setBankName(selected ? selected.bankName : "");
  };

  const validate = () => {
    const errs = {};
    if (!companyNameId) errs.companyNameId = "Company selection is required";
    if (!bankAccountId && !bankName) errs.bankAccountId = "Bank account is required";
    if (!bpv.trim()) errs.bpv = "BPV reference number is required";
    if (!bpvDate) errs.bpvDate = "BPV Date is required";
    
    const parsedAmt = parseFloat(amount);
    if (isNaN(parsedAmt) || parsedAmt <= 0) {
      errs.amount = "Valid settlement amount is required";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const parsedAmt = parseFloat(amount) || 0;

    onSubmit({
      companyNameId: Number(companyNameId),
      companyId: Number(companyNameId),
      bankAccountId: bankAccountId ? Number(bankAccountId) : undefined,
      bankNameId: bankAccountId ? Number(bankAccountId) : undefined,
      bankName: bankName.trim(),
      bpv: bpv.trim(),
      bpvDate: toIsoDateTime(bpvDate),
      month: month.trim(),
      amount: parsedAmt,
      remarks: remarks.trim() || "Inter-company settlement",
      cleartedDate: clearedDate ? toIsoDateTime(clearedDate) : null,
      clearedDate: clearedDate ? toIsoDateTime(clearedDate) : null,
    });
  };

  return (
    <form id="global-modal-form" onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Select
            label="Company Entity"
            id="companyNameId"
            value={companyNameId}
            onChange={(e) => {
              setCompanyNameId(e.target.value);
              setBankAccountId("");
              setBankName("");
            }}
            options={companies.map((c) => ({
              value: String(c.id),
              label: `${c.code} — ${c.businessEntity}`,
            }))}
            error={errors.companyNameId}
            placeholder="Select Company..."
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-2">
          <Select
            label="Settlement Bank Account"
            id="bankAccountId"
            value={bankAccountId}
            onChange={(e) => handleBankChange(e.target.value)}
            options={bankOptions}
            error={errors.bankAccountId}
            placeholder={!companyNameId ? "Select company first" : "Choose Bank..."}
            disabled={isReadOnly || !companyNameId || bankOptions.length === 0}
            disabledPlaceholder="Select company first"
            required
          />
        </div>

        <div className="md:col-span-1">
          <Input
            label="BPV Number"
            id="bpv"
            value={bpv}
            onChange={(e) => setBpv(e.target.value)}
            error={errors.bpv}
            placeholder="e.g. BPV-1001"
            disabled={isReadOnly}
            required
            className="font-mono uppercase font-medium"
          />
        </div>

        <div className="md:col-span-1">
          <DateInput
            label="BPV Date"
            id="bpvDate"
            value={bpvDate}
            onChange={setBpvDate}
            error={errors.bpvDate}
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-1">
          <Input
            label="Settlement Month / Cycle"
            id="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            error={errors.month}
            placeholder="e.g. November 2026"
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-1">
          <CurrencyInput
            label="Settlement Amount"
            id="amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
            placeholder="0.00"
            disabled={isReadOnly}
            required
          />
        </div>

        <div className="md:col-span-2">
          <Input
            label="Remarks / Description"
            id="remarks"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Intercompany monthly balancing"
            disabled={isReadOnly}
          />
        </div>

        <div className="md:col-span-2">
          <DateInput
            label="Cleared Date (if debited/credited)"
            id="clearedDate"
            value={clearedDate}
            onChange={setClearedDate}
            disabled={isReadOnly}
          />
        </div>
      </div>
    </form>
  );
}

// ==========================================
// CONFIGURATIONS PER TYPE
// ==========================================
const CONFIG_BY_TYPE = {
  cheque: {
    addTitle: "Add Cheque Record",
    editTitle: "Edit Cheque Record",
    viewTitle: "Cheque Voucher Preview",
    subtitle: "Register or update cheque details and verify reconciliation balances",
    viewSubtitle: "Official preview of registered cheque record",
    saveButtonText: (rec) => (rec ? "Save Changes" : "Save Cheque"),
    editButtonText: "Edit Cheque",
  },
  gl: {
    addTitle: "Record GL & Bank Balance",
    editTitle: "Edit GL & Bank Balance",
    viewTitle: "GL & Bank Balance Preview",
    subtitle: "Reconcile General Ledger book balance against actual bank statement balance",
    viewSubtitle: "Official preview of ledger balance and actual bank statement reconciliation",
    saveButtonText: (rec) => (rec ? "Save Changes" : "Save Balance"),
    editButtonText: "Edit Balance",
  },
  tt: {
    addTitle: "New Telegraphic Transfer (TT)",
    editTitle: "Edit Telegraphic Transfer (TT)",
    viewTitle: "Telegraphic Transfer (TT) Preview",
    subtitle: "Record bank payment voucher (BPV) and track supplier clearance",
    viewSubtitle: "Official preview of bank payment voucher (BPV) and supplier clearance",
    saveButtonText: (rec) => (rec ? "Save Changes" : "Record TT"),
    editButtonText: "Edit TT",
  },
  si: {
    addTitle: "New Standing Instruction / Loan",
    editTitle: "Edit SI Auto Debit / Loan",
    viewTitle: "SI Auto-Debit / Loan Preview",
    subtitle: "Configure auto-debit vehicle loans and recurring bank commitments",
    viewSubtitle: "Official preview of vehicle loan and standing instruction schedule",
    saveButtonText: (rec) => (rec ? "Save Changes" : "Create SI Loan"),
    editButtonText: "Edit SI Loan",
  },
  ic: {
    addTitle: "New Inter-Company Settlement",
    editTitle: "Edit IC Settlement",
    viewTitle: "Inter-Company Settlement Preview",
    subtitle: "Record fund transfers and offset settlements between group entities",
    viewSubtitle: "Official preview of inter-company fund transfer and settlement",
    saveButtonText: (rec) => (rec ? "Save Changes" : "Record Settlement"),
    editButtonText: "Edit Settlement",
  },
};

/**
 * Universal Global Modal
 * Serves as the single centralized form modal for all modules:
 * - type="cheque" (default)
 * - type="gl"
 * - type="tt"
 * - type="si"
 * - type="ic"
 */
export function GlobalModal({
  type = "cheque",
  open,
  onClose,
  onSubmit,
  record,
  initialData,
  cheque,
  glRecord,
  ttRecord,
  siRecord,
  icRecord,
  defaultCompanyId = "",
  companies = [],
  bankAccounts = [],
  loading,
  readOnly: initialReadOnly = false,
  disableEdit = false,
}) {
  const { user, role, isAdmin, isManagement } = useAuth();
  const roleUpper = String(role || user?.role || "").toUpperCase();
  const userIsAdmin = isAdmin || roleUpper === "ADMIN";
  const userIsManagement = isManagement || roleUpper === "MANAGEMENT";
  const cannotEdit = disableEdit || userIsAdmin || userIsManagement;

  const [isReadOnly, setIsReadOnly] = useState(cannotEdit ? true : initialReadOnly);

  useEffect(() => {
    setIsReadOnly(cannotEdit ? true : initialReadOnly);
  }, [open, initialReadOnly, cannotEdit]);

  const activeRecord = record || initialData || cheque || glRecord || ttRecord || siRecord || icRecord;
  const config = CONFIG_BY_TYPE[type] || CONFIG_BY_TYPE.cheque;

  const triggerFormSubmit = () => {
    const form = document.getElementById("global-modal-form");
    if (form) {
      form.requestSubmit();
    }
  };

  const modalTitle = isReadOnly
    ? config.viewTitle
    : activeRecord
    ? config.editTitle
    : config.addTitle;

  const modalSubtitle = isReadOnly ? config.viewSubtitle : config.subtitle;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      width="max-w-3xl"
      footer={
        isReadOnly ? (
          <>
            <Button variant="secondary" size="md" onClick={onClose}>
              Close Preview
            </Button>
            {!cannotEdit && (
              <Button
                variant="primary"
                size="md"
                onClick={() => setIsReadOnly(false)}
                className="gap-1.5 bg-[#1E1C1A] dark:bg-[#C88A35] dark:text-stone-950 font-bold"
              >
                <Pencil className="h-4 w-4" />
                <span>{config.editButtonText}</span>
              </Button>
            )}
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                if (initialReadOnly) {
                  setIsReadOnly(true);
                } else {
                  onClose();
                }
              }}
              disabled={loading}
            >
              {initialReadOnly ? "Back to Preview" : "Cancel"}
            </Button>
            <Button variant="primary" size="md" loading={loading} onClick={triggerFormSubmit}>
              {config.saveButtonText(activeRecord)}
            </Button>
          </>
        )
      }
    >
      <div>
        {isReadOnly ? (
          <>
            <div className="mb-4 px-3.5 py-2.5 bg-stone-100/80 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700/80 rounded-xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-lg bg-[#C88A35]/15 text-[#C88A35] shrink-0 font-bold text-xs">
                  <Eye className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-xs text-stone-900 dark:text-stone-100 font-bold">
                    Official Record Preview
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {cannotEdit
                      ? "Voucher summary card. Read-only preview mode."
                      : "Voucher summary card. Click Edit to make changes."}
                  </p>
                </div>
              </div>
              {!cannotEdit && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setIsReadOnly(false)}
                  className="gap-1.5 bg-[#1E1C1A] dark:bg-[#C88A35] dark:text-stone-950 shrink-0 font-bold text-xs"
                >
                  <Pencil className="h-3 w-3" />
                  <span>{config.editButtonText}</span>
                </Button>
              )}
            </div>

            <RecordPreview
              type={type}
              record={activeRecord}
              companies={companies}
              bankAccounts={bankAccounts}
              onEdit={cannotEdit ? undefined : () => setIsReadOnly(false)}
            />
          </>
        ) : (
          <>
            {type === "cheque" && (
              <ChequeForm
                record={activeRecord}
                defaultCompanyId={defaultCompanyId}
                companies={companies}
                bankAccounts={bankAccounts}
                isReadOnly={isReadOnly}
                setIsReadOnly={setIsReadOnly}
                onSubmit={onSubmit}
              />
            )}
            {type === "gl" && (
              <GLForm
                record={activeRecord}
                defaultCompanyId={defaultCompanyId}
                companies={companies}
                bankAccounts={bankAccounts}
                isReadOnly={isReadOnly}
                setIsReadOnly={setIsReadOnly}
                onSubmit={onSubmit}
              />
            )}
            {type === "tt" && (
              <TTForm
                record={activeRecord}
                defaultCompanyId={defaultCompanyId}
                companies={companies}
                bankAccounts={bankAccounts}
                isReadOnly={isReadOnly}
                setIsReadOnly={setIsReadOnly}
                onSubmit={onSubmit}
              />
            )}
            {type === "si" && (
              <SIForm
                record={activeRecord}
                defaultCompanyId={defaultCompanyId}
                companies={companies}
                bankAccounts={bankAccounts}
                isReadOnly={isReadOnly}
                setIsReadOnly={setIsReadOnly}
                onSubmit={onSubmit}
              />
            )}
            {type === "ic" && (
              <ICForm
                record={activeRecord}
                defaultCompanyId={defaultCompanyId}
                companies={companies}
                bankAccounts={bankAccounts}
                isReadOnly={isReadOnly}
                setIsReadOnly={setIsReadOnly}
                onSubmit={onSubmit}
              />
            )}
          </>
        )}

        {/* Read-only edit button banner inside modal body */}
        {/* {isReadOnly && (
          <div className="mt-4 pt-3 border-t border-stone-200 dark:border-stone-700 flex items-center justify-between bg-stone-50/75 dark:bg-stone-800/40 p-3 rounded-lg">
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Viewing in read-only mode. Click below to modify this record.
            </p>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setIsReadOnly(false)}
              className="gap-1.5 bg-[#1E1C1A]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{config.editButtonText}</span>
            </Button>
          </div>
        )} */}
      </div>
    </Modal>
  );
}

// Module aliases for clean backwards-compatibility
export function ChequeModal(props) {
  return <GlobalModal type="cheque" {...props} />;
}

export function GLModal(props) {
  return <GlobalModal type="gl" {...props} />;
}

export function TTModal(props) {
  return <GlobalModal type="tt" {...props} />;
}

export function SIModal(props) {
  return <GlobalModal type="si" {...props} />;
}

export function ICModal(props) {
  return <GlobalModal type="ic" {...props} />;
}
