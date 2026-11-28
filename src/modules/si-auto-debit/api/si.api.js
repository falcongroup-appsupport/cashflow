import { axiosInstance } from "../../../shared/api/axiosInstance";

export const siApi = {
  async getAll() {
    const res = await axiosInstance.get("/api/si-auto-debit");
    return Array.isArray(res.data) ? res.data : res.data?.content || [];
  },

  async getByCompany(companyId) {
    try {
      const res = await axiosInstance.get(`/api/si-auto-debit/company/${companyId}`);
      return Array.isArray(res.data) ? res.data : res.data?.content || [];
    } catch (err) {
      if (err.response?.status === 403 || err.response?.status === 404 || err.status === 403 || err.status === 404) {
        try {
          const all = await this.getAll();
          return all.filter(
            (item) => String(item.companyNameId || item.companyId || item.company?.id) === String(companyId)
          );
        } catch {
          throw err;
        }
      }
      throw err;
    }
  },

  async getById(id) {
    const res = await axiosInstance.get(`/api/si-auto-debit/${id}`);
    return res.data;
  },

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
    const res = await axiosInstance.post("/api/si-auto-debit/create", finalPayload);
    return res.data;
  },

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
    const res = await axiosInstance.put(`/api/si-auto-debit/${id}`, finalPayload);
    return res.data;
  },

  async delete(id) {
    const res = await axiosInstance.delete(`/api/si-auto-debit/${id}`);
    return res.data;
  },
};
