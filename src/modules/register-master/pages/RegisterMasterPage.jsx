import { useState, useEffect, useCallback, useMemo } from "react";
import { Plus, Search, Building2, Landmark, Pencil, Trash2, ChevronRight } from "lucide-react";
import { masterApi } from "../api/master.api";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";
import { Loader } from "../../../shared/components/feedback/Loader";
import { EmptyState } from "../../../shared/components/feedback/EmptyState";
import { ErrorState } from "../../../shared/components/feedback/ErrorState";
import { ConfirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { useToast } from "../../../shared/components/feedback/toast/ToastProvider";
import { CompanyModal } from "../components/CompanyModal";
import { BankAccountModal } from "../components/BankAccountModal";
import { useAuth } from "../../auth/hooks/useAuth";

export function RegisterMasterPage() {
  const { role, isAdmin, isManagement } = useAuth();
  const roleUpper = String(role || "").toUpperCase();
  const isReadOnlyView = isAdmin || roleUpper === "ADMIN" || isManagement || roleUpper === "MANAGEMENT";

  const [activeTab, setActiveTab] = useState("companies"); // 'companies' | 'banks'
  const [companies, setCompanies] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter state
  const [search, setSearch] = useState("");
  const [selectedCompanyFilter, setSelectedCompanyFilter] = useState("ALL");

  // Modal states
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [savingCompany, setSavingCompany] = useState(false);

  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBankAccount, setEditingBankAccount] = useState(null);
  const [savingBank, setSavingBank] = useState(false);
  const [preselectedCompanyId, setPreselectedCompanyId] = useState(null);

  // Delete dialog states
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    type: null, // 'company' | 'bank'
    id: null,
    title: "",
    name: "",
    loading: false,
  });

  const { success, error: toastError } = useToast();

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [comps, banksRes] = await Promise.all([
        masterApi.getCompanies(),
        masterApi.getBankAccounts({ page: 0, size: 200 }),
      ]);
      setCompanies(Array.isArray(comps) ? comps : []);
      const accounts = Array.isArray(banksRes) ? banksRes : banksRes?.content || [];
      setBankAccounts(accounts);
    } catch (err) {
      const msg = err.message || "Failed to load master records from backend.";
      setError(msg);
      toastError(msg);
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Company CRUD Handlers
  const handleOpenAddCompany = () => {
    setEditingCompany(null);
    setCompanyModalOpen(true);
  };

  const handleOpenEditCompany = (company) => {
    setEditingCompany(company);
    setCompanyModalOpen(true);
  };

  const handleSaveCompany = async (payload) => {
    setSavingCompany(true);
    try {
      if (editingCompany) {
        await masterApi.updateCompany(editingCompany.id, payload);
        success("Company updated successfully");
      } else {
        await masterApi.createCompany(payload);
        success("Company registered successfully");
      }
      setCompanyModalOpen(false);
      loadAllData();
    } catch (err) {
      toastError(err.message || "Failed to save company");
    } finally {
      setSavingCompany(false);
    }
  };

  const handleConfirmDeleteCompany = (company) => {
    setDeleteDialog({
      open: true,
      type: "company",
      id: company.id,
      title: "Delete Company Entity",
      name: `${company.code} (${company.businessEntity})`,
      loading: false,
    });
  };

  // Bank Account CRUD Handlers
  const handleOpenAddBank = (companyId = null) => {
    setEditingBankAccount(null);
    setPreselectedCompanyId(companyId);
    setBankModalOpen(true);
  };

  const handleOpenEditBank = (bank) => {
    setEditingBankAccount(bank);
    setPreselectedCompanyId(bank.companyId || bank.company?.id);
    setBankModalOpen(true);
  };

  const handleSaveBankAccount = async (payload) => {
    setSavingBank(true);
    try {
      if (editingBankAccount) {
        await masterApi.updateBankAccount(editingBankAccount.id, payload);
        success("Bank account updated successfully");
      } else {
        await masterApi.createBankAccount(payload);
        success("Bank account registered successfully");
      }
      setBankModalOpen(false);
      loadAllData();
    } catch (err) {
      toastError(err.message || "Failed to save bank account");
    } finally {
      setSavingBank(false);
    }
  };

  const handleConfirmDeleteBank = (bank) => {
    setDeleteDialog({
      open: true,
      type: "bank",
      id: bank.id,
      title: "Delete Bank Account",
      name: `${bank.bankName} - ${bank.accountNumber}`,
      loading: false,
    });
  };

  const handleExecuteDelete = async () => {
    setDeleteDialog((prev) => ({ ...prev, loading: true }));
    try {
      if (deleteDialog.type === "company") {
        await masterApi.deleteCompany(deleteDialog.id);
        success("Company removed successfully");
      } else {
        await masterApi.deleteBankAccount(deleteDialog.id);
        success("Bank account removed successfully");
      }
      setDeleteDialog({ open: false, type: null, id: null, title: "", name: "", loading: false });
      loadAllData();
    } catch (err) {
      toastError(err.message || "Failed to delete record");
      setDeleteDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  // Filtered Companies
  const filteredCompanies = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.code?.toLowerCase().includes(q) ||
        c.businessEntity?.toLowerCase().includes(q)
    );
  }, [companies, search]);

  // Filtered Bank Accounts
  const filteredBankAccounts = useMemo(() => {
    return bankAccounts.filter((b) => {
      const compId = String(b.companyId || b.company?.id || "");
      if (selectedCompanyFilter !== "ALL" && compId !== selectedCompanyFilter) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      return (
        b.bankName?.toLowerCase().includes(q) ||
        b.accountNumber?.toLowerCase().includes(q) ||
        b.company?.code?.toLowerCase().includes(q)
      );
    });
  }, [bankAccounts, selectedCompanyFilter, search]);

  // Map companyId to company for quick lookup
  const companyMap = useMemo(() => {
    const map = {};
    companies.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [companies]);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100 tracking-tight">Register Master</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Manage company corporate entities and their authorized operating bank accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isReadOnlyView && (
            activeTab === "companies" ? (
              <Button variant="primary" size="md" onClick={handleOpenAddCompany} className="gap-1.5 bg-[#1E1C1A]">
                <Plus className="h-4 w-4" />
                <span className="text-sm">Add Company</span>
              </Button>
            ) : (
              <Button variant="primary" size="md" onClick={() => handleOpenAddBank()} className="gap-1.5 bg-[#1E1C1A]">
                <Plus className="h-4 w-4" />
                <span className="text-sm">Add Bank Account</span>
              </Button>
            )
          )}
        </div>
      </div>

      {/* Tabs & Search Filter Bar */}
      <div className="bg-white dark:bg-[#141923] rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs p-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Tab Selector */}
          <div className="flex items-center gap-1.5 p-1 bg-stone-100 dark:bg-stone-800 rounded-lg w-fit">
            <button
              onClick={() => {
                setActiveTab("companies");
                setSearch("");
              }}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "companies"
                  ? "bg-white dark:bg-[#141923] text-stone-900 dark:text-stone-100 shadow-xs"
                  : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
              }`}
            >
              <Building2 className="h-4 w-4 text-[#C88A35]" />
              <span>Companies ({companies.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveTab("banks");
                setSearch("");
              }}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                activeTab === "banks"
                  ? "bg-white dark:bg-[#141923] text-stone-900 dark:text-stone-100 shadow-xs"
                  : "text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
              }`}
            >
              <Landmark className="h-4 w-4 text-[#C88A35]" />
              <span>Bank Accounts ({bankAccounts.length})</span>
            </button>
          </div>

          {/* Search & Company Filter */}
          <div className="flex flex-1 sm:max-w-md items-center gap-2.5">
            {activeTab === "banks" && (
              <select
                value={selectedCompanyFilter}
                onChange={(e) => setSelectedCompanyFilter(e.target.value)}
                className="h-9 rounded-md border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] px-2.5 text-sm text-stone-700 dark:text-stone-200 font-medium focus:outline-hidden focus:border-[#C88A35]"
              >
                <option value="ALL">All Companies</option>
                {companies.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.code}
                  </option>
                ))}
              </select>
            )}

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <input
                type="text"
                placeholder={
                  activeTab === "companies"
                    ? "Search company code or entity name..."
                    : "Search bank or account number..."
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 pl-9 pr-3 rounded-md border border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] text-sm text-stone-800 dark:text-stone-200 placeholder-stone-400 focus:outline-hidden focus:border-[#C88A35]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-white rounded-lg border border-[#E6E4DD] shadow-2xs">
          <Loader label="Loading registered master directory..." />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadAllData} />
      ) : activeTab === "companies" ? (
        /* Companies Table */
        <div className="bg-white dark:bg-[#141923] rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
          {filteredCompanies.length === 0 ? (
            <EmptyState
              title="No company entities found"
              description="Register your first corporate entity to begin configuring accounts and treasury registers."
              actionLabel="Add Company"
              onAction={handleOpenAddCompany}
              icon={Building2}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-[#FAF9F5] dark:bg-[#191F2B] text-stone-600 dark:text-stone-300 font-bold uppercase tracking-wider text-xs">
                    <th className="py-3.5 px-4 w-12 text-center">#</th>
                    <th className="py-3.5 px-4 w-36">Code</th>
                    <th className="py-3.5 px-4">Business Entity Name</th>
                    <th className="py-3.5 px-4 w-52 text-center">Accounts</th>
                    <th className="py-3.5 px-4 w-52 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E4DD] dark:divide-[#1E2533]">
                  {filteredCompanies.map((c, index) => {
                    const accCount = bankAccounts.filter(
                      (b) => String(b.companyId || b.company?.id) === String(c.id)
                    ).length;

                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-[#EEF2F6] dark:hover:bg-[#1C2537] transition-colors duration-150 group"
                      >
                        <td className="py-3.5 px-4 text-center text-stone-400 dark:text-stone-500 font-mono text-sm">
                          {index + 1}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-stone-900 dark:text-stone-100 font-mono tracking-tight text-sm">
                          <span className="px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-200 dark:border-stone-700 text-sm font-semibold">
                            {c.code}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {c.businessEntity}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span
                            onClick={() => {
                              setSelectedCompanyFilter(String(c.id));
                              setActiveTab("banks");
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-stone-100 hover:bg-stone-900 hover:text-white dark:bg-stone-800 dark:hover:bg-white dark:hover:text-stone-900 text-stone-700 dark:text-stone-300 cursor-pointer border border-stone-200 dark:border-stone-700 transition-colors"
                            title="View registered bank accounts"
                          >
                            <Landmark className="h-3.5 w-3.5" />
                            <span>{accCount} accounts</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isReadOnlyView ? (
                            <span className="text-[10px] text-stone-400 font-mono italic">View</span>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleOpenAddBank(c.id)}
                                className="px-2.5 py-1 text-sm font-medium text-[#C88A35] hover:bg-[#FAF5EE] dark:hover:bg-amber-950/30 rounded transition-colors"
                                title="Add bank account for this company"
                              >
                                + Add Bank
                              </button>
                              <button
                                onClick={() => handleOpenEditCompany(c)}
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-900 dark:text-white bg-stone-100 dark:bg-stone-800 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black border border-stone-300 dark:border-stone-600 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                title="Edit company"
                              >
                                <Pencil className="h-4 w-4 stroke-[2]" />
                              </button>
                              <button
                                onClick={() => handleConfirmDeleteCompany(c)}
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white border border-rose-200 dark:border-rose-900/60 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                title="Delete company"
                              >
                                <Trash2 className="h-4 w-4 stroke-[2]" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Bank Accounts Table */
        <div className="bg-white dark:bg-[#141923] rounded-lg border border-[#E6E4DD] dark:border-[#262E3F] shadow-2xs overflow-hidden">
          {filteredBankAccounts.length === 0 ? (
            <EmptyState
              title="No bank accounts found"
              description="Link your company's operating bank accounts to begin recording cheque and transfer transactions."
              actionLabel="Add Bank Account"
              onAction={() => handleOpenAddBank()}
              icon={Landmark}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E6E4DD] dark:border-[#262E3F] bg-[#FAF9F5] dark:bg-[#191F2B] text-stone-600 dark:text-stone-300 font-bold uppercase tracking-wider text-xs">
                    <th className="py-3.5 px-4 w-12 text-center">#</th>
                    <th className="py-3.5 px-4 w-40">Company</th>
                    <th className="py-3.5 px-4">Bank Name / Department</th>
                    <th className="py-3.5 px-4 w-48 font-mono">Account Number</th>
                    <th className="py-3.5 px-4 w-28 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E4DD] dark:divide-[#1E2533]">
                  {filteredBankAccounts.map((b, index) => {
                    const comp = companyMap[b.companyId || b.company?.id] || b.company;

                    return (
                      <tr
                        key={b.id}
                        className="hover:bg-[#EEF2F6] dark:hover:bg-[#1C2537] transition-colors duration-150 group"
                      >
                        <td className="py-3.5 px-4 text-center text-stone-400 dark:text-stone-500 font-mono text-sm">
                          {index + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-stone-900 dark:text-stone-100 font-mono text-sm px-2.5 py-1 rounded bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                            {comp?.code || "—"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-sm text-stone-900 dark:text-stone-100">
                          {b.bankName}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-stone-900 dark:text-stone-100 font-semibold tracking-wider text-sm">
                          {b.accountNumber}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isReadOnlyView ? (
                            <span className="text-[10px] text-stone-400 font-mono italic">View</span>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEditBank(b)}
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-900 dark:text-white bg-stone-100 dark:bg-stone-800 hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black border border-stone-300 dark:border-stone-600 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                title="Edit bank account"
                              >
                                <Pencil className="h-4 w-4 stroke-[2]" />
                              </button>
                              <button
                                onClick={() => handleConfirmDeleteBank(b)}
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white border border-rose-200 dark:border-rose-900/60 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                title="Delete bank account"
                              >
                                <Trash2 className="h-4 w-4 stroke-[2]" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Company Modal */}
      <CompanyModal
        open={companyModalOpen}
        onClose={() => setCompanyModalOpen(false)}
        onSubmit={handleSaveCompany}
        company={editingCompany}
        loading={savingCompany}
      />

      {/* Bank Account Modal */}
      <BankAccountModal
        open={bankModalOpen}
        onClose={() => setBankModalOpen(false)}
        onSubmit={handleSaveBankAccount}
        bankAccount={editingBankAccount}
        companies={companies}
        preselectedCompanyId={preselectedCompanyId}
        loading={savingBank}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog((prev) => ({ ...prev, open: false }))}
        onConfirm={handleExecuteDelete}
        title={deleteDialog.title}
        description={`Are you sure you want to permanently delete "${deleteDialog.name}"? This action cannot be undone.`}
        loading={deleteDialog.loading}
      />
    </div>
  );
}
