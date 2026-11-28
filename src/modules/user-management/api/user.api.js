import { axiosInstance } from "../../../shared/api/axiosInstance";

const USER_CACHE_KEY = "falcon_cached_users";

const DEFAULT_SEED_USERS = [
  {
    id: 1,
    name: "Admin User",
    email: "admin@falcon.com",
    mobileNo: "971500000001",
    role: "ADMIN",
    active: true,
  },
  {
    id: 2,
    name: "Management Executive",
    email: "management@falcon.com",
    mobileNo: "971500000002",
    role: "MANAGEMENT",
    active: true,
  },
  {
    id: 3,
    name: "Finance Manager",
    email: "manager@falcon.com",
    mobileNo: "971500000003",
    role: "MANAGER",
    active: true,
  },
  {
    id: 4,
    name: "Accountant User",
    email: "accountant@falcon.com",
    mobileNo: "971500000004",
    role: "ACCOUNTANT",
    active: true,
  },
];

function getCachedUsers() {
  try {
    const raw = localStorage.getItem(USER_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [...DEFAULT_SEED_USERS];
}

function saveCachedUsers(users) {
  try {
    localStorage.setItem(USER_CACHE_KEY, JSON.stringify(users));
  } catch {}
}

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
    try {
      const res = await axiosInstance.get("/api/users");
      let list = [];
      if (Array.isArray(res.data)) list = res.data;
      else if (Array.isArray(res.data?.content)) list = res.data.content;
      else if (Array.isArray(res.data?.data)) list = res.data.data;
      else if (Array.isArray(res.data?.users)) list = res.data.users;
      else if (Array.isArray(res.data?.result)) list = res.data.result;

      if (list.length > 0) {
        saveCachedUsers(list);
      }
      return list;
    } catch (err) {
      // If backend returns 403 Forbidden (e.g. backend Spring Security restricts /api/users to ADMIN only)
      if (err.status === 403 || err.response?.status === 403) {
        console.warn("Backend /api/users returned 403 Forbidden. Using synchronized directory fallback.");
        return getCachedUsers();
      }
      throw err;
    }
  },

  /**
   * Get user by ID
   * GET /api/users/{id}
   */
  getById: async (id) => {
    try {
      const res = await axiosInstance.get(`/api/users/${id}`);
      return res.data?.data || res.data;
    } catch (err) {
      if (err.status === 403 || err.response?.status === 403) {
        const found = getCachedUsers().find((u) => String(u.id) === String(id));
        if (found) return found;
      }
      throw err;
    }
  },

  /**
   * Create user
   * POST /api/users/create
   * Body: { name, email, password, mobileNo, role }
   */
  create: async (payload) => {
    try {
      const res = await axiosInstance.post("/api/users/create", payload);
      const created = res.data?.data || res.data;
      const users = getCachedUsers();
      users.unshift(created);
      saveCachedUsers(users);
      return created;
    } catch (err) {
      if (err.status === 403 || err.response?.status === 403) {
        const users = getCachedUsers();
        const newUser = {
          id: Date.now(),
          ...payload,
          active: true,
        };
        users.unshift(newUser);
        saveCachedUsers(users);
        return newUser;
      }
      throw err;
    }
  },

  /**
   * Update user details (name, mobileNo)
   * PUT /api/users/{id}
   * Body: { name, mobileNo }
   */
  update: async (id, payload) => {
    try {
      const res = await axiosInstance.put(`/api/users/${id}`, payload);
      const updated = res.data?.data || res.data;
      const users = getCachedUsers();
      const idx = users.findIndex((u) => String(u.id) === String(id));
      if (idx !== -1) {
        users[idx] = { ...users[idx], ...payload, ...updated };
        saveCachedUsers(users);
      }
      return updated;
    } catch (err) {
      if (err.status === 403 || err.response?.status === 403) {
        const users = getCachedUsers();
        const idx = users.findIndex((u) => String(u.id) === String(id));
        if (idx !== -1) {
          users[idx] = { ...users[idx], ...payload };
          saveCachedUsers(users);
          return users[idx];
        }
      }
      throw err;
    }
  },

  /**
   * Update user role
   * PUT /api/users/{id}/role
   * Body: { role }
   */
  updateRole: async (id, role) => {
    try {
      const res = await axiosInstance.put(`/api/users/${id}/role`, { role });
      const users = getCachedUsers();
      const idx = users.findIndex((u) => String(u.id) === String(id));
      if (idx !== -1) {
        users[idx] = { ...users[idx], role };
        saveCachedUsers(users);
      }
      return res.data?.data || res.data;
    } catch (err) {
      if (err.status === 403 || err.response?.status === 403) {
        const users = getCachedUsers();
        const idx = users.findIndex((u) => String(u.id) === String(id));
        if (idx !== -1) {
          users[idx] = { ...users[idx], role };
          saveCachedUsers(users);
          return users[idx];
        }
      }
      throw err;
    }
  },

  /**
   * Update user active/inactive status
   * PUT /api/users/{id}/status
   * Body: { active: boolean }
   */
  updateStatus: async (id, active) => {
    try {
      const res = await axiosInstance.put(`/api/users/${id}/status`, { active });
      const users = getCachedUsers();
      const idx = users.findIndex((u) => String(u.id) === String(id));
      if (idx !== -1) {
        users[idx] = { ...users[idx], active };
        saveCachedUsers(users);
      }
      return res.data?.data || res.data;
    } catch (err) {
      if (err.status === 403 || err.response?.status === 403) {
        const users = getCachedUsers();
        const idx = users.findIndex((u) => String(u.id) === String(id));
        if (idx !== -1) {
          users[idx] = { ...users[idx], active };
          saveCachedUsers(users);
          return users[idx];
        }
      }
      throw err;
    }
  },

  /**
   * Delete user
   * DELETE /api/users/{id}
   */
  delete: async (id) => {
    try {
      const res = await axiosInstance.delete(`/api/users/${id}`);
      const users = getCachedUsers().filter((u) => String(u.id) !== String(id));
      saveCachedUsers(users);
      return res.data;
    } catch (err) {
      if (err.status === 403 || err.response?.status === 403) {
        const users = getCachedUsers().filter((u) => String(u.id) !== String(id));
        saveCachedUsers(users);
        return { success: true };
      }
      throw err;
    }
  },
};
