import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { masterApi } from "../../modules/register-master/api/master.api";
import { useAuth } from "../../modules/auth/hooks/useAuth";

const MasterDataContext = createContext(null);

export function MasterDataProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [companies, setCompanies] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [comps, banksRes] = await Promise.all([
        masterApi.getCompanies(),
        masterApi.getBankAccounts({ page: 0, size: 250 }),
      ]);
      setCompanies(Array.isArray(comps) ? comps : comps?.content || []);
      setBankAccounts(Array.isArray(banksRes) ? banksRes : banksRes?.content || []);
    } catch (err) {
      console.warn("MasterDataContext: Error fetching master lists:", err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    } else {
      setCompanies([]);
      setBankAccounts([]);
    }
  }, [isAuthenticated, loadData]);

  // Lookup maps
  const companyMap = useMemo(() => {
    const map = {};
    companies.forEach((c) => {
      map[String(c.id)] = c;
    });
    return map;
  }, [companies]);

  const bankAccountMap = useMemo(() => {
    const map = {};
    bankAccounts.forEach((b) => {
      map[String(b.id)] = b;
    });
    return map;
  }, [bankAccounts]);

  const getCompany = useCallback((companyId) => {
    if (companyId == null) return null;
    return companyMap[String(companyId)] || null;
  }, [companyMap]);

  const getCompanyName = useCallback((companyId) => {
    const c = getCompany(companyId);
    if (!c) return `Company #${companyId}`;
    return c.name || c.businessEntity || c.code || `Company #${companyId}`;
  }, [getCompany]);

  const getCompanyCode = useCallback((companyId) => {
    const c = getCompany(companyId);
    if (!c) return String(companyId || "");
    return c.code || String(companyId || "");
  }, [getCompany]);

  const getBankAccount = useCallback((bankId) => {
    if (bankId == null) return null;
    return bankAccountMap[String(bankId)] || null;
  }, [bankAccountMap]);

  const getBankAccountName = useCallback((bankId) => {
    const b = getBankAccount(bankId);
    if (!b) return `Account #${bankId}`;
    return b.bankName || `Account #${bankId}`;
  }, [getBankAccount]);

  const getBankAccountNumber = useCallback((bankId) => {
    const b = getBankAccount(bankId);
    return b?.accountNumber || "";
  }, [getBankAccount]);

  const value = useMemo(() => ({
    companies,
    bankAccounts,
    companyMap,
    bankAccountMap,
    loading,
    refresh: loadData,
    getCompany,
    getCompanyName,
    getCompanyCode,
    getBankAccount,
    getBankAccountName,
    getBankAccountNumber,
  }), [
    companies,
    bankAccounts,
    companyMap,
    bankAccountMap,
    loading,
    loadData,
    getCompany,
    getCompanyName,
    getCompanyCode,
    getBankAccount,
    getBankAccountName,
    getBankAccountNumber,
  ]);

  return (
    <MasterDataContext.Provider value={value}>
      {children}
    </MasterDataContext.Provider>
  );
}

export function useMasterData() {
  const ctx = useContext(MasterDataContext);
  if (!ctx) {
    throw new Error("useMasterData must be used within MasterDataProvider");
  }
  return ctx;
}
