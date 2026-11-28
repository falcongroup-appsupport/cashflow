import { axiosInstance } from "../../../shared/api/axiosInstance";

/**
 * Cash Flow Dashboard API Client
 * Base URL: /api/cash-flow-dashboard
 */
export const cashFlowDashboardApi = {
  /**
   * GET DASHBOARD BY BANK ACCOUNT
   * GET /api/cash-flow-dashboard/{bankAccountId}?month={yyyy-MM}
   * @param {number|string} bankAccountId
   * @param {string} month - Format: YYYY-MM (e.g. "2026-11")
   */
  async getDashboard(bankAccountId, month) {
    const params = month ? { month } : {};
    const res = await axiosInstance.get(`/api/cash-flow-dashboard/${bankAccountId}`, { params });
    return res.data;
  },

  /**
   * UPDATE DASHBOARD EDITABLE VALUES
   * PUT /api/cash-flow-dashboard/{bankAccountId}?month={yyyy-MM}
   * @param {number|string} bankAccountId
   * @param {string} month - Format: YYYY-MM (e.g. "2026-11")
   * @param {Object} editableValues
   * @param {number} [editableValues.siAutoDebit]
   * @param {number} [editableValues.cdcReceived]
   * @param {number} [editableValues.collection]
   * @param {number} [editableValues.pdcReceived]
   * @param {number} [editableValues.projectedPayments]
   * @param {number} [editableValues.projectedReceipts]
   */
  async updateEditableValues(bankAccountId, month, editableValues) {
    const params = month ? { month } : {};
    const res = await axiosInstance.put(`/api/cash-flow-dashboard/${bankAccountId}`, editableValues, { params });
    return res.data;
  },

  /**
   * GET DAILY CASH REPORT SUMMARY
   * GET /api/cash-flow-dashboard/summary?month={yyyy-MM}
   * @param {string} month - Format: YYYY-MM (e.g. "2026-11")
   */
  async getSummary(month) {
    const params = month ? { month } : {};
    const res = await axiosInstance.get(`/api/cash-flow-dashboard/summary`, { params });
    return res.data;
  },
};
