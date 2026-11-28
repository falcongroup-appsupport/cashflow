import { axiosInstance } from "../../../shared/api/axiosInstance";
import { toIsoDateTime } from "../../../shared/utils/formatDate";

export const chequeApi = {
  async getAll(params = { page: 0, size: 300, sort: "id,desc" }) {
    const res = await axiosInstance.get("/api/cheque-register", { params });
    return res.data;
  },

  async getByCompany(companyId, params = { page: 0, size: 300, sort: "id,desc" }) {
    try {
      const res = await axiosInstance.get(`/api/cheque-register/company/${companyId}`, { params });
      return res.data;
    } catch (err) {
      // Fallback: If company-specific endpoint returns 403 Forbidden or 404 Not Found,
      // fetch all cheques via /api/cheque-register and filter by companyId
      try {
        const allData = await this.getAll(params);
        const list = Array.isArray(allData) ? allData : allData?.content || [];
        return list.filter((c) => {
          const cId = String(c.companyId || c.companyNameId || c.company?.id || "");
          return cId === String(companyId);
        });
      } catch (fallbackErr) {
        throw err;
      }
    }
  },

  async getById(id) {
    const res = await axiosInstance.get(`/api/cheque-register/${id}`);
    return res.data;
  },

  async create(payload) {
    const rawStatus = String(payload.status || "").toUpperCase();
    const isCleared = rawStatus === "CLEARED" || (Number(payload.cleared) >= Number(payload.amount) && Number(payload.amount) > 0);
    const validClearedAt = isCleared && payload.clearedAt ? toIsoDateTime(payload.clearedAt) : null;
    
    // Do not send balance to backend
    const { balance, ...rest } = payload;

    const normalizedPayload = {
      ...rest,
      status: isCleared ? "CLEARED" : "NOTCLEARED",
      clearedAt: validClearedAt,
      cleared: isCleared ? Number(payload.cleared || payload.amount || 0) : Number(payload.cleared || 0),
    };
    try {
      const res = await axiosInstance.post("/api/cheque-register/create", normalizedPayload);
      return res.data;
    } catch (err) {
      // Fallback in case endpoint route is /api/cheque-register
      if (err.status === 404 || err.status === 405 || err.response?.status === 404 || err.response?.status === 405) {
        const fallbackRes = await axiosInstance.post("/api/cheque-register", normalizedPayload);
        return fallbackRes.data;
      }
      throw err;
    }
  },

  async update(id, payload) {
    const rawStatus = String(payload.status || "").toUpperCase();
    const isCleared = rawStatus === "CLEARED" || (Number(payload.cleared) >= Number(payload.amount) && Number(payload.amount) > 0);
    const validClearedAt = isCleared && payload.clearedAt ? toIsoDateTime(payload.clearedAt) : null;

    // Do not send balance to backend
    const { balance, ...rest } = payload;

    const normalizedPayload = {
      id: Number(id),
      ...rest,
      status: isCleared ? "CLEARED" : "NOTCLEARED",
      clearedAt: validClearedAt,
      cleared: isCleared ? Number(payload.cleared || payload.amount || 0) : Number(payload.cleared || 0),
    };
    const res = await axiosInstance.put(`/api/cheque-register/${id}`, normalizedPayload);
    return res.data;
  },

  async delete(id) {
    const res = await axiosInstance.delete(`/api/cheque-register/${id}`);
    return res.data;
  },
};
