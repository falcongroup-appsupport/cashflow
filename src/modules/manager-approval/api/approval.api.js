import { axiosInstance } from "../../../shared/api/axiosInstance";

/**
 * Manager Approval Engine API Client
 * Base URL: /api/manager-approval
 */
export const approvalApi = {
  /**
   * 1. GET APPROVAL SUMMARY
   * Returns counts of NEW, MODIFIED, DELETED, NO CHANGE for CHEQUE and TT
   * GET /api/manager-approval/summary
   */
  async getSummary() {
    const res = await axiosInstance.get("/api/manager-approval/summary");
    return res.data;
  },

  /**
   * 2. GET MODULE CHANGES (TT or CHEQUE)
   * GET /api/manager-approval/changes?module={module}
   * @param {"TT" | "CHEQUE"} module
   */
  async getChanges(module = "TT") {
    const res = await axiosInstance.get(`/api/manager-approval/changes?module=${module}`);
    return Array.isArray(res.data) ? res.data : res.data?.content || [];
  },

  /**
   * 3. APPROVE SELECTED RECORDS
   * POST /api/manager-approval/approve
   * @param {"TT" | "CHEQUE"} module
   * @param {number[]} sourceRecordIds - Array of accountant record _ids to approve
   */
  async approve(module, sourceRecordIds) {
    const res = await axiosInstance.post("/api/manager-approval/approve", {
      module,
      sourceRecordIds: Array.isArray(sourceRecordIds) ? sourceRecordIds : [sourceRecordIds],
    });
    return res.data;
  },

  /**
   * 4. APPROVE ALL RECORDS IN A MODULE
   * POST /api/manager-approval/approve-all
   * @param {"TT" | "CHEQUE"} module
   * @param {number[]} sourceRecordIds - Array of all _ids being approved
   */
  async approveAll(module, sourceRecordIds = []) {
    const res = await axiosInstance.post("/api/manager-approval/approve-all", {
      module,
      sourceRecordIds,
    });
    return res.data;
  },

  /**
   * 5. GET APPROVAL AUDIT HISTORY
   * Returns list of approval actions with user, action, timestamp, IDs
   * GET /api/manager-approval/history
   */
  async getHistory() {
    const res = await axiosInstance.get("/api/manager-approval/history");
    return Array.isArray(res.data) ? res.data : res.data?.content || [];
  },
};

export { cashFlowDashboardApi } from "./cashFlowDashboard.api";

