import { axiosInstance } from "../../../shared/api/axiosInstance";

export const masterApi = {
  // Companies
  async getCompanies() {
    const res = await axiosInstance.get("/api/companies");
    // Handle either direct array or { content: [...] }
    return Array.isArray(res.data) ? res.data : res.data.content || [];
  },

  async getCompanyById(id) {
    const res = await axiosInstance.get(`/api/companies/${id}`);
    return res.data;
  },

  async createCompany(payload) {
    const res = await axiosInstance.post("/api/companies/create", payload);
    return res.data;
  },

  async updateCompany(id, payload) {
    const res = await axiosInstance.put(`/api/companies/${id}`, payload);
    return res.data;
  },

  async deleteCompany(id) {
    const res = await axiosInstance.delete(`/api/companies/${id}`);
    return res.data;
  },

  // Bank Accounts
  async getBankAccounts(params = { page: 0, size: 100 }) {
    const res = await axiosInstance.get("/api/bank-accounts", { params });
    return Array.isArray(res.data) ? res.data : res.data?.content || [];
  },

  async getBankAccountsByCompany(companyId, params = { page: 0, size: 100 }) {
    const res = await axiosInstance.get(`/api/bank-accounts/company/${companyId}`, { params });
    return Array.isArray(res.data) ? res.data : res.data?.content || [];
  },

  async getBankAccountById(id) {
    const res = await axiosInstance.get(`/api/bank-accounts/${id}`);
    return res.data;
  },


  async createBankAccount(payload) {
    const res = await axiosInstance.post("/api/bank-accounts/create", payload);
    return res.data;
  },

  async updateBankAccount(id, payload) {
    const res = await axiosInstance.put(`/api/bank-accounts/${id}`, payload);
    return res.data;
  },

  async deleteBankAccount(id) {
    const res = await axiosInstance.delete(`/api/bank-accounts/${id}`);
    return res.data;
  },
};
