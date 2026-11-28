import { axiosInstance } from "../../../shared/api/axiosInstance";

/**
 * Normalizes manager IC settlement response into a flat array of records.
 * Supports:
 * - Direct array: [ ... ]
 * - Pageable wrapper: { content: [ ... ] }
 * - Direct records wrapper: { records: [ ... ] }
 * - Grouped companies response: { companies: [ { companyNameId, records: [ ... ] } ], grandTotalAmountPayable: ... }
 */
export function extractManagerIcRecords(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.content)) return data.content;
  if (Array.isArray(data.records)) return data.records;
  if (Array.isArray(data.companies)) {
    const list = [];
    data.companies.forEach((comp) => {
      const cId = comp.companyNameId || comp.companyId || comp.id;
      if (Array.isArray(comp.records)) {
        comp.records.forEach((rec) => {
          list.push({
            ...rec,
            companyNameId: rec.companyNameId != null ? rec.companyNameId : cId,
          });
        });
      }
    });
    return list;
  }
  return [];
}

/**
 * Manager IC Settlement API Client
 * Base URL: /api/manager-ic-settlements
 */
export const managerIcApi = {
  /**
   * 1. Get All Manager IC Settlements
   * GET /api/manager-ic-settlements
   */
  async getAll(params = { page: 0, size: 200, sort: "id,desc" }) {
    const res = await axiosInstance.get("/api/manager-ic-settlements", { params });
    return extractManagerIcRecords(res.data);
  },

  /**
   * 2. Get Manager IC Settlement By ID
   * GET /api/manager-ic-settlements/{id}
   */
  async getById(id) {
    const res = await axiosInstance.get(`/api/manager-ic-settlements/${id}`);
    return res.data;
  },

  /**
   * 3. Get Manager IC Settlements by Company ID
   * GET /api/manager-ic-settlements/company/{companyId}
   */
  async getByCompany(companyId, params = { page: 0, size: 200, sort: "id,desc" }) {
    try {
      const res = await axiosInstance.get(`/api/manager-ic-settlements/company/${companyId}`, { params });
      const records = extractManagerIcRecords(res.data);
      if (records.length > 0) return records;
      const all = await this.getAll(params);
      return all.filter(
        (item) =>
          String(item.companyNameId || item.companyId || item.company?.id) === String(companyId)
      );
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405 || err.response?.status === 400) {
        const all = await this.getAll(params);
        return all.filter(
          (item) =>
            String(item.companyNameId || item.companyId || item.company?.id) === String(companyId)
        );
      }
      throw err;
    }
  },

  /**
   * 4. Create / Approve Manager IC Settlement
   * POST /api/manager-ic-settlements/create (fallback: /api/manager-ic-settlements)
   */
  async create(payload) {
    try {
      const res = await axiosInstance.post("/api/manager-ic-settlements/create", payload);
      return res.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405 || err.response?.status === 403) {
        try {
          const fallbackRes = await axiosInstance.post("/api/manager-ic-settlements", payload);
          return fallbackRes.data;
        } catch (fallbackErr) {
          throw err;
        }
      }
      throw err;
    }
  },

  /**
   * 5. Update Manager IC Settlement
   * PUT /api/manager-ic-settlements/{id}
   */
  async update(id, payload) {
    const res = await axiosInstance.put(`/api/manager-ic-settlements/${id}`, payload);
    return res.data;
  },

  /**
   * 6. Delete Manager IC Settlement
   * DELETE /api/manager-ic-settlements/{id}
   */
  async delete(id) {
    const res = await axiosInstance.delete(`/api/manager-ic-settlements/${id}`);
    return res.data;
  },
};
