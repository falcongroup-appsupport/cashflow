import { axiosInstance } from "../../../shared/api/axiosInstance";
import { toIsoDateTime } from "../../../shared/utils/formatDate";

export const ttApi = {
  async getAll(params = { page: 0, size: 100, sort: "createdAt,desc" }) {
    const res = await axiosInstance.get("/api/tt-register", { params });
    return res.data;
  },

  async getByCompany(companyId, params = { page: 0, size: 100, sort: "createdAt,desc" }) {
    // 1. Primary: GET /api/tt-register/company/{companyId}
    try {
      const res = await axiosInstance.get(`/api/tt-register/company/${companyId}`, { params });
      return res.data;
    } catch (err1) {
      // 2. Fallback: GET /api/tt-register (all, filter in frontend)
      try {
        const allData = await this.getAll(params);
        return allData;
      } catch (err2) {
        // 3. Fallback: GET /api/tt-register/{companyId}
        const res3 = await axiosInstance.get(`/api/tt-register/${companyId}`, { params });
        return res3.data;
      }
    }
  },

  async getById(id) {
    const res = await axiosInstance.get(`/api/tt-register/${id}`);
    return res.data;
  },

  async create(payload) {
    const amt = Number(payload.amount || 0);
    const finalPayload = {
      companyNameId: Number(payload.companyNameId || 1),
      bpv: String(payload.bpv || "").trim(),
      bpvDate: toIsoDateTime(payload.bpvDate) || toIsoDateTime(new Date()),
      supplierName: String(payload.supplierName || "").trim(),
      bankAccountId: Number(
        payload.bankAccountId ||
        payload.bankAccount?.id ||
        payload.bankId ||
        1
      ),
      amount: amt,
      clearedDate: payload.clearedDate ? toIsoDateTime(payload.clearedDate) : null,
      cumulativeAmount: payload.cumulativeAmount != null ? Number(payload.cumulativeAmount) : amt,
      remarks: payload.remarks && String(payload.remarks).trim() ? String(payload.remarks).trim() : "Supplier payment",
    };
    const res = await axiosInstance.post("/api/tt-register/create", finalPayload);
    return res.data;
  },

  async update(id, payload) {
    const amt = Number(payload.amount || 0);
    const finalPayload = {
      companyNameId: Number(payload.companyNameId || 1),
      bpv: String(payload.bpv || "").trim(),
      bpvDate: toIsoDateTime(payload.bpvDate) || toIsoDateTime(new Date()),
      supplierName: String(payload.supplierName || "").trim(),
      bankAccountId: Number(
        payload.bankAccountId ||
        payload.bankAccount?.id ||
        payload.bankId ||
        1
      ),
      amount: amt,
      clearedDate: payload.clearedDate ? toIsoDateTime(payload.clearedDate) : null,
      cumulativeAmount: payload.cumulativeAmount != null ? Number(payload.cumulativeAmount) : amt,
      remarks: payload.remarks && String(payload.remarks).trim() ? String(payload.remarks).trim() : "Supplier payment",
    };
    try {
      const res = await axiosInstance.put(`/api/tt-register/${id}`, finalPayload);
      return res.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const resFallback = await axiosInstance.put(`/api/tt-register/update/${id}`, finalPayload);
        return resFallback.data;
      }
      throw err;
    }
  },

  async delete(id) {
    const res = await axiosInstance.delete(`/api/tt-register/${id}`);
    return res.data;
  },
};
