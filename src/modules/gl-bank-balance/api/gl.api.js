import { axiosInstance } from "../../../shared/api/axiosInstance";

export const glApi = {
  async getAll() {
    const res = await axiosInstance.get("/api/gl-bank-balances");
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.records)) return res.data.records;
    if (Array.isArray(res.data?.content)) return res.data.content;
    return [];
  },

  async getByCompany(companyId) {
    const res = await axiosInstance.get(`/api/gl-bank-balances/company/${companyId}`);
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.records)) return res.data.records;
    if (Array.isArray(res.data?.content)) return res.data.content;
    return [];
  },

  async getById(id) {
    const res = await axiosInstance.get(`/api/gl-bank-balances/${id}`);
    return res.data;
  },

  async create(payload) {
    const res = await axiosInstance.post("/api/gl-bank-balances/create", payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await axiosInstance.put(`/api/gl-bank-balances/${id}`, payload);
    return res.data;
  },

  async delete(id) {
    const res = await axiosInstance.delete(`/api/gl-bank-balances/${id}`);
    return res.data;
  },
};
