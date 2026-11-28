import { axiosInstance } from "../../../shared/api/axiosInstance";

/**
 * Manager SI Auto Debit API Client
 * Base URL: /api/manager-si-auto-debit
 */
export const managerSiApi = {
  /**
   * 1. Create Manager SI Auto Debit (Approval)
   * POST /api/manager-si-auto-debit/create
   */
  async create(payload) {
    const finalPayload = {
      vehicleLoans: String(payload.vehicleLoans || "").trim(),
      companyNameId: Number(payload.companyNameId),
      dateOfLoan: payload.dateOfLoan,
      principleLoanAmount: Number(payload.principleLoanAmount != null ? payload.principleLoanAmount : (payload.amount || 0)),
      loanFromBankAccountId: Number(payload.loanFromBankAccountId),
      emiDate: String(payload.emiDate || "01").padStart(2, "0"),
      tenureMonth: Number(payload.tenureMonth || 0),
      emiMonthlyAmount: Number(payload.emiMonthlyAmount || 0),
      loanEndDate: payload.loanEndDate
        ? (payload.loanEndDate.includes("T") ? payload.loanEndDate : `${payload.loanEndDate}T00:00:00`)
        : null,
      emiFromBankAccountId: Number(payload.emiFromBankAccountId),
      signatoryName: String(payload.signatoryName || "").trim(),
      subTotal: Number(payload.subTotal || 0),
    };
    try {
      const res = await axiosInstance.post("/api/manager-si-auto-debit/create", finalPayload);
      return res.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallbackRes = await axiosInstance.post("/api/manager-si-auto-debit", finalPayload);
        return fallbackRes.data;
      }
      throw err;
    }
  },

  /**
   * 2. Get All Manager SI Auto Debit Records
   * GET /api/manager-si-auto-debit
   */
  async getAll(params = { page: 0, size: 200, sort: "id,desc" }) {
    const res = await axiosInstance.get("/api/manager-si-auto-debit", { params });
    return res.data;
  },

  /**
   * 3. Get Manager SI Auto Debit by ID
   * GET /api/manager-si-auto-debit/{id}
   */
  async getById(id) {
    const res = await axiosInstance.get(`/api/manager-si-auto-debit/${id}`);
    return res.data;
  },

  /**
   * 4. Get Manager SI Auto Debit by Company
   * GET /api/manager-si-auto-debit/company/{companyNameId}
   */
  async getByCompany(companyNameId, params = { page: 0, size: 200, sort: "id,desc" }) {
    const res = await axiosInstance.get(`/api/manager-si-auto-debit/company/${companyNameId}`, { params });
    return res.data;
  },

  /**
   * 5. Get Company-Wise and Grand Total Summary
   * GET /api/manager-si-auto-debit/summary
   */
  async getSummary() {
    const res = await axiosInstance.get("/api/manager-si-auto-debit/summary");
    return res.data;
  },

  /**
   * 6. Update Manager SI Auto Debit
   * PUT /api/manager-si-auto-debit/{id}
   */
  async update(id, payload) {
    const finalPayload = {
      vehicleLoans: String(payload.vehicleLoans || "").trim(),
      companyNameId: Number(payload.companyNameId),
      dateOfLoan: payload.dateOfLoan,
      principleLoanAmount: Number(payload.principleLoanAmount != null ? payload.principleLoanAmount : (payload.amount || 0)),
      loanFromBankAccountId: Number(payload.loanFromBankAccountId),
      emiDate: String(payload.emiDate || "01").padStart(2, "0"),
      tenureMonth: Number(payload.tenureMonth || 0),
      emiMonthlyAmount: Number(payload.emiMonthlyAmount || 0),
      loanEndDate: payload.loanEndDate
        ? (payload.loanEndDate.includes("T") ? payload.loanEndDate : `${payload.loanEndDate}T00:00:00`)
        : null,
      emiFromBankAccountId: Number(payload.emiFromBankAccountId),
      signatoryName: String(payload.signatoryName || "").trim(),
      subTotal: Number(payload.subTotal || 0),
    };
    const res = await axiosInstance.put(`/api/manager-si-auto-debit/${id}`, finalPayload);
    return res.data;
  },

  /**
   * 7. Delete Manager SI Auto Debit
   * DELETE /api/manager-si-auto-debit/{id}
   */
  async delete(id) {
    const res = await axiosInstance.delete(`/api/manager-si-auto-debit/${id}`);
    return res.data;
  },
};
