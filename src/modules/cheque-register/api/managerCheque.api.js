import { axiosInstance } from "../../../shared/api/axiosInstance";

/**
 * Manager Cheque Register API Client
 * Base URL: /api/manager-cheque-register
 */
export const managerChequeApi = {
  /**
   * 1. Create Manager Cheque (Approval into Manager DB)
   * POST /api/manager-cheque-register/create (fallback: /api/manager-cheque-register)
   */
  async create(payload) {
    const { balance, ...rest } = payload;
    try {
      const res = await axiosInstance.post("/api/manager-cheque-register/create", rest);
      return res.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallbackRes = await axiosInstance.post("/api/manager-cheque-register", rest);
        return fallbackRes.data;
      }
      throw err;
    }
  },

  /**
   * 2. Get All Manager Cheques
   * GET /api/manager-cheque-register?page=0&size=20&sort=id,desc
   */
  async getAll(params = { page: 0, size: 200, sort: "id,desc" }) {
    const res = await axiosInstance.get("/api/manager-cheque-register", { params });
    return res.data;
  },

  /**
   * 3. Get All Companies Manager Cheque Summary
   * GET /api/manager-cheque-register/summary
   */
  async getSummary() {
    const res = await axiosInstance.get("/api/manager-cheque-register/summary");
    return res.data;
  },

  /**
   * 4. Get Manager Cheque By ID
   * GET /api/manager-cheque-register/{id}
   */
  async getById(id) {
    const res = await axiosInstance.get(`/api/manager-cheque-register/${id}`);
    return res.data;
  },

  /**
   * 5. Get Manager Cheques By Company ID
   * GET /api/manager-cheque-register/company/{companyId}?page=0&size=20&sort=id,desc
   */
  async getByCompany(companyId, params = { page: 0, size: 200, sort: "id,desc" }) {
    try {
      const res = await axiosInstance.get(`/api/manager-cheque-register/company/${companyId}`, { params });
      return res.data;
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404 || err.status === 403 || err.status === 404) {
        try {
          const all = await this.getAll(params);
          const list = Array.isArray(all) ? all : all?.content || [];
          return list.filter((c) => String(c.companyId || c.companyNameId || c.company?.id) === String(companyId));
        } catch {
          throw err;
        }
      }
      throw err;
    }
  },

  /**
   * 6. Update Manager Cheque
   * PUT /api/manager-cheque-register/{id}
   */
  async update(id, payload) {
    const res = await axiosInstance.put(`/api/manager-cheque-register/${id}`, payload);
    return res.data;
  },

  /**
   * 7. Delete Manager Cheque
   * DELETE /api/manager-cheque-register/{id}
   */
  async delete(id) {
    const res = await axiosInstance.delete(`/api/manager-cheque-register/${id}`);
    return res.data;
  },
};
