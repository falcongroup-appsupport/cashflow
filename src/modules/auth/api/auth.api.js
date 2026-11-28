import { axiosInstance } from "../../../shared/api/axiosInstance";

export const authApi = {
  /**
   * POST /api/auth/login
   * Body: { email, password }
   */
  async login({ email, password }) {
    const res = await axiosInstance.post("/api/auth/login", { email, password });
    return res.data;
  },

  /**
   * GET /api/auth/me
   */
  async getMe() {
    const res = await axiosInstance.get("/api/auth/me");
    return res.data;
  },
};
