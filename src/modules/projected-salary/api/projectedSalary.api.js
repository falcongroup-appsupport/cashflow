import { axiosInstance } from "../../../shared/api/axiosInstance";

/**
 * Projected Salary Management API
 * Base URL: http://localhost:8086/api/projected-salaries
 * Authentication: Bearer JWT token required
 */
export const projectedSalaryApi = {
  /**
   * Get all projected salaries
   * GET /api/projected-salaries
   */
  async getAll() {
    const res = await axiosInstance.get("/api/projected-salaries");
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.content)) return res.data.content;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  },

  /**
   * Get projected salary by ID
   * GET /api/projected-salaries/{id}
   */
  async getById(id) {
    const res = await axiosInstance.get(`/api/projected-salaries/${id}`);
    return res.data?.data || res.data;
  },

  /**
   * Get projected salaries by company
   * GET /api/projected-salaries/company/{companyNameId}
   */
  async getByCompany(companyNameId) {
    const res = await axiosInstance.get(`/api/projected-salaries/company/${companyNameId}`);
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.content)) return res.data.content;
    if (Array.isArray(res.data?.data)) return res.data.data;
    return [];
  },

  /**
   * Create projected salary
   * POST /api/projected-salaries/create
   * @param {{ companyNameId: number, months: Array<{ month: string, salaryAmount: number }> }} payload
   */
  async create(payload) {
    const res = await axiosInstance.post("/api/projected-salaries/create", payload);
    return res.data?.data || res.data;
  },

  /**
   * Update projected salary
   * PUT /api/projected-salaries/{id}
   * @param {number|string} id
   * @param {{ companyNameId: number, months: Array<{ month: string, salaryAmount: number }> }} payload
   */
  async update(id, payload) {
    const res = await axiosInstance.put(`/api/projected-salaries/${id}`, payload);
    return res.data?.data || res.data;
  },

  /**
   * Delete projected salary
   * DELETE /api/projected-salaries/{id}
   * @param {number|string} id
   */
  async delete(id) {
    const res = await axiosInstance.delete(`/api/projected-salaries/${id}`);
    return res.data;
  },
};
