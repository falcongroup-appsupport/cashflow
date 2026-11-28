import { useState, useEffect } from "react";
import { Modal } from "../../../shared/components/ui/Modal";
import { Button } from "../../../shared/components/ui/Button";
import { Input } from "../../../shared/components/forms/Input";

export function CompanyModal({ open, onClose, onSubmit, company, loading }) {
  const [code, setCode] = useState("");
  const [businessEntity, setBusinessEntity] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (company) {
      setCode(company.code || "");
      setBusinessEntity(company.businessEntity || "");
    } else {
      setCode("");
      setBusinessEntity("");
    }
    setErrors({});
  }, [company, open]);

  const validate = () => {
    const errs = {};
    if (!code.trim()) errs.code = "Company Code is required (e.g. FSEC-DXB)";
    if (!businessEntity.trim()) errs.businessEntity = "Business Entity Name is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      code: code.trim().toUpperCase(),
      businessEntity: businessEntity.trim(),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={company ? "Edit Company Entity" : "Register New Company"}
      subtitle="Define company entity code and official registered trade name"
      footer={
        <>
          <Button variant="secondary" size="md" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" size="md" loading={loading} onClick={handleSubmit}>
            {company ? "Save Changes" : "Register Company"}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Input
            label="Company Code"
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            error={errors.code}
            placeholder="e.g. FSEC-DXB"
            required
            autoFocus
          />
          <p className="mt-1 text-[11px] text-stone-400">Short unique identifier for the business entity.</p>
        </div>

        <div>
          <Input
            label="Business Entity Full Name"
            id="businessEntity"
            value={businessEntity}
            onChange={(e) => setBusinessEntity(e.target.value)}
            error={errors.businessEntity}
            placeholder="e.g. FALCON SURVEY ENGINEERING CONSULTANTS LLC"
            required
          />
        </div>
      </form>
    </Modal>
  );
}
