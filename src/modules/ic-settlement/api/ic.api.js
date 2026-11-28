import { axiosInstance } from "../../../shared/api/axiosInstance";

export const icApi = {
  async getAll(params = { page: 0, size: 300, sort: "id,desc" }) {
    try {
      const res = await axiosInstance.get("/api/ic-settlements", { params });
      return Array.isArray(res.data) ? res.data : res.data?.content || [];
    } catch (err) {
      // Fallback without params
      if (err.response?.status === 400 || err.response?.status === 404) {
        const res2 = await axiosInstance.get("/api/ic-settlements");
        return Array.isArray(res2.data) ? res2.data : res2.data?.content || [];
      }
      throw err;
    }
  },

  async getByCompany(companyId, params = { page: 0, size: 300, sort: "id,desc" }) {
    try {
      const res = await axiosInstance.get(`/api/ic-settlements/company/${companyId}`, { params });
      const list = Array.isArray(res.data) ? res.data : res.data?.content || [];
      return list;
    } catch (err) {
      // If company endpoint fails or 404/403, fallback to getAll and filter
      if (err.response?.status === 404 || err.response?.status === 405 || err.response?.status === 400 || err.response?.status === 403 || err.status === 403) {
        const all = await this.getAll();
        return all.filter(
          (item) => String(item.companyNameId || item.companyId || item.company?.id) === String(companyId)
        );
      }
      throw err;
    }
  },

  async getById(id) {
    const res = await axiosInstance.get(`/api/ic-settlements/${id}`);
    return res.data;
  },

  async create(payload) {
    const res = await axiosInstance.post("/api/ic-settlements/create", payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await axiosInstance.put(`/api/ic-settlements/${id}`, payload);
    return res.data;
  },

  async delete(id) {
    const res = await axiosInstance.delete(`/api/ic-settlements/${id}`);
    return res.data;
  },
};
