import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Eye, EyeOff, User, Mail, Phone, Shield, Lock } from "lucide-react";
import { Button } from "../../../shared/components/ui/Button";

const AVAILABLE_ROLES = [
  { value: "ACCOUNTANT", label: "Accountant" },
  { value: "MANAGER", label: "Manager" },
  { value: "ADMIN", label: "Admin" },
  { value: "MANAGEMENT", label: "Management" },
];

export function UserModal({
  open,
  onClose,
  onSubmit,
  user,
  loading,
}) {
  const isEditing = !!user;

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    mobileNo: "",
    role: "ACCOUNTANT",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      if (user) {
        setFormData({
          name: user.name || "",
          email: user.email || "",
          password: "",
          mobileNo: user.mobileNo || "",
          role: String(user.role || "ACCOUNTANT").replace(/^ROLE_/i, "").toUpperCase(),
        });
      } else {
        setFormData({
          name: "",
          email: "",
          password: "",
          mobileNo: "",
          role: "ACCOUNTANT",
        });
      }
      setErrors({});
      setShowPassword(false);
    }
  }, [open, user]);

  if (!open) return null;

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Full Name is required";
    if (!isEditing) {
      if (!formData.email.trim()) newErrors.email = "Email is required";
      else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Invalid email format";
      if (!formData.password) newErrors.password = "Password is required";
      else if (formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    }
    if (!formData.mobileNo.trim()) newErrors.mobileNo = "Mobile number is required";
    if (!formData.role) newErrors.role = "Role is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(formData);
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Full-screen Dark Backdrop covering entire display */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-xl bg-white dark:bg-[#141923] rounded-2xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-stone-200 dark:border-stone-800 bg-[#FAF9F5] dark:bg-[#191F2B]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#C88A35]/15 text-[#C88A35] flex items-center justify-center shrink-0 border border-[#C88A35]/30">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900 dark:text-white">
                {isEditing ? "Edit User Account" : "Create New User"}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                {isEditing
                  ? "Update contact details and system role authorization"
                  : "Register a new user with system access credentials"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. John Doe"
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A202C] text-xs text-stone-900 dark:text-white placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35] focus:ring-1 focus:ring-[#C88A35] transition-colors"
                />
              </div>
              {errors.name && <p className="text-[11px] text-rose-500 mt-1 font-medium">{errors.name}</p>}
            </div>

            {/* Email (Readonly if editing) */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={formData.email}
                  disabled={isEditing}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="e.g. user@falcon.com"
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A202C] text-xs text-stone-900 dark:text-white placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35] focus:ring-1 focus:ring-[#C88A35] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                />
              </div>
              {errors.email && <p className="text-[11px] text-rose-500 mt-1 font-medium">{errors.email}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Mobile No */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.mobileNo}
                  onChange={(e) => setFormData((prev) => ({ ...prev, mobileNo: e.target.value }))}
                  placeholder="e.g. 971500000001"
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A202C] text-xs text-stone-900 dark:text-white placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35] focus:ring-1 focus:ring-[#C88A35] transition-colors"
                />
              </div>
              {errors.mobileNo && <p className="text-[11px] text-rose-500 mt-1 font-medium">{errors.mobileNo}</p>}
            </div>

            {/* System Role */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                System Role <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={formData.role}
                  onChange={(e) => setFormData((prev) => ({ ...prev, role: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A202C] text-xs text-stone-900 dark:text-white focus:outline-hidden focus:border-[#C88A35] focus:ring-1 focus:ring-[#C88A35] transition-colors cursor-pointer"
                >
                  {AVAILABLE_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label} ({r.value})
                    </option>
                  ))}
                </select>
              </div>
              {errors.role && <p className="text-[11px] text-rose-500 mt-1 font-medium">{errors.role}</p>}
            </div>
          </div>

          {/* Password (Only on Create) */}
          {!isEditing && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                Initial Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  placeholder="Minimum 6 characters"
                  className="w-full h-10 pl-3 pr-10 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A202C] text-xs text-stone-900 dark:text-white placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35] focus:ring-1 focus:ring-[#C88A35] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-300 p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-[11px] text-rose-500 mt-1 font-medium">{errors.password}</p>}
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-800">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={onClose}
              disabled={loading}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading}
              className="bg-[#1E1C1A] dark:bg-[#C88A35] text-white dark:text-stone-950 font-bold text-xs shadow-md"
            >
              {loading ? "Saving..." : isEditing ? "Save Changes" : "Create User"}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
