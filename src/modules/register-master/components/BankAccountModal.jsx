import { useState, useEffect } from "react";
import { Modal } from "../../../shared/components/ui/Modal";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/forms/Input";
import { Select } from "../../../shared/components/forms/Select";

export function BankAccountModal({
  open,
  onClose,
  onSubmit,
  bankAccount,
  companies = [],
  preselectedCompanyId,
  loading,
}) {
  const [companyId, setCompanyId] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (bankAccount) {
      setCompanyId(String(bankAccount.companyId || bankAccount.company?.id || ""));
      setBankName(bankAccount.bankName || "");
      setAccountNumber(bankAccount.accountNumber || "");
    } else {
      setCompanyId(preselectedCompanyId ? String(preselectedCompanyId) : "");
      setBankName("");
      setAccountNumber("");
    }
    setErrors({});
  }, [bankAccount, preselectedCompanyId, open]);

  const validate = () => {
    const errs = {};
    if (!companyId) errs.companyId = "Parent company is required";
    if (!bankName.trim()) errs.bankName = "Bank Name is required (e.g. Abu Dhabi Commercial Bank)";
    if (!accountNumber.trim()) errs.accountNumber = "Account Number is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      companyId: Number(companyId),
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
    });
  };

  const companyOptions = companies.map((c) => ({
    value: String(c.id),
    label: `${c.code} — ${c.businessEntity}`,
  }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={bankAccount ? "Edit Bank Account" : "Register Bank Account"}
      subtitle="Link an operating bank account or sub-department account to a company"
      footer={
        <>
          <Button variant="secondary" size="md" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" size="md" loading={loading} onClick={handleSubmit}>
            {bankAccount ? "Save Changes" : "Register Account"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Select
            label="Assigned Company"
            id="companyId"
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            options={companyOptions}
            error={errors.companyId}
            placeholder="Choose Company Entity..."
            required
          />
        </div>

        <div>
          <Input
            label="Bank Name / Department Description"
            id="bankName"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            error={errors.bankName}
            placeholder="e.g. Abu Dhabi Commercial Bank (ADCB) - ADMIN"
            required
          />
        </div>

        <div>
          <Input
            label="Account Number"
            id="accountNumber"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            error={errors.accountNumber}
            placeholder="e.g. 11511640920001"
            required
            className="font-mono"
          />
        </div>
      </form>
    </Modal>
  );
}
