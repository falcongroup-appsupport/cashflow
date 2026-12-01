import { axiosInstance } from "../../../shared/api/axiosInstance";

/**
 * User Management APIs
 * Falcon Cash Flow Management System
 */
export const userApi = {
  /**
   * Get all users
   * GET /api/users
   */
  getAll: async () => {
    const res = await axiosInstance.get("/api/users");
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data?.content)) return res.data.content;
    if (Array.isArray(res.data?.data)) return res.data.data;
    if (Array.isArray(res.data?.users)) return res.data.users;
    if (Array.isArray(res.data?.result)) return res.data.result;
    return null;
  },

  /**
   * Get user by ID
   * GET /api/users/{id}
   */
  getById: async (id) => {
    const res = await axiosInstance.get(`/api/users/${id}`);
    return res.data?.data ?? res.data;
  },

  /**
   * Create user
   * POST /api/users/create
   * Body: { name, email, password, mobileNo, role }
   */
  create: async (payload) => {
    const res = await axiosInstance.post("/api/users/create", payload);
    return res.data?.data ?? res.data;
  },

  /**
   * Update user details (name, mobileNo)
   * PUT /api/users/{id}
   * Body: { name, mobileNo }
   */
  update: async (id, payload) => {
    const res = await axiosInstance.put(`/api/users/${id}`, payload);
    return res.data?.data ?? res.data;
  },

  /**
   * Update user role
   * PUT /api/users/{id}/role
   * Body: { role }
   */
  updateRole: async (id, role) => {
    const res = await axiosInstance.put(`/api/users/${id}/role`, { role });
    return res.data?.data ?? res.data;
  },

  /**
   * Update user active/inactive status
   * PUT /api/users/{id}/status
   * Body: { active: boolean }
   */
  updateStatus: async (id, active) => {
    const res = await axiosInstance.put(`/api/users/${id}/status`, { active });
    return res.data?.data ?? res.data;
  },

  /**
   * Delete user
   * DELETE /api/users/{id}
   */
  delete: async (id) => {
    const res = await axiosInstance.delete(`/api/users/${id}`);
    return res.data;
  },
};
