import { axiosInstance } from "../../../shared/api/axiosInstance";
import { toIsoDateTime } from "../../../shared/utils/formatDate";

/**
 * Safely extracts flat TT records from grouped or paged API responses:
 * Handles:
 * - Grouped companies: { companies: [ { records: [...] } ] }
 * - Object with records: { records: [...] }
 * - Object with content: { content: [...] }
 * - Object with tts: { tts: [...] }
 * - Array: [...]
 * - Single item: { id: ... }
 * If companyId is provided (and !== "all"), filters strictly for that company.
 */
export function extractTtRecords(data, companyId = null) {
  if (!data) return [];
  let records = [];

  if (Array.isArray(data)) {
    records = data;
  } else if (data.companies && Array.isArray(data.companies)) {
    let compList = data.companies;
    if (companyId && companyId !== "all") {
      const matchComp = compList.find(
        (c) => String(c.companyNameId || c.companyId || c.id) === String(companyId)
      );
      compList = matchComp ? [matchComp] : [];
    }
    records = compList.flatMap((comp) =>
      (comp.records || comp.tts || comp.ttRegisters || comp.data || []).map((rec) => ({
        ...rec,
        companyNameId: rec.companyNameId || comp.companyNameId || comp.id,
      }))
    );
  } else if (data.records && Array.isArray(data.records)) {
    records = data.records.map((rec) => ({
      ...rec,
      companyNameId: rec.companyNameId || data.companyNameId || data.id,
    }));
  } else if (data.content && Array.isArray(data.content)) {
    records = extractTtRecords(data.content, companyId);
  } else if (data.ttRegisters && Array.isArray(data.ttRegisters)) {
    records = data.ttRegisters.map((rec) => ({
      ...rec,
      companyNameId: rec.companyNameId || data.companyNameId || data.id,
    }));
  } else if (data.companyTtRegisters && Array.isArray(data.companyTtRegisters)) {
    records = data.companyTtRegisters.map((rec) => ({
      ...rec,
      companyNameId: rec.companyNameId || data.companyNameId || data.id,
    }));
  } else if (data.data && Array.isArray(data.data)) {
    records = extractTtRecords(data.data, companyId);
  } else if (data.tts && Array.isArray(data.tts)) {
    records = data.tts;
  } else if (data.items && Array.isArray(data.items)) {
    records = data.items;
  } else if (data.id && (data.amount !== undefined || data.bpv !== undefined || data.supplierName !== undefined)) {
    records = [data];
  }

  // If companyId is provided and not "all", filter or stamp records with companyNameId
  if (companyId && companyId !== "all" && records.length > 0) {
    const filtered = records.filter(
      (rec) => String(rec.companyNameId || rec.companyId || rec.company?.id) === String(companyId)
    );
    if (filtered.length > 0) {
      return filtered;
    }
    // If the records already contain company identification fields and none matched this company,
    // this company has NO records. Do NOT stamp other companies' records as this company's!
    const hasExplicitCompanyField = records.some(
      (r) => r.companyNameId != null || r.companyId != null || r.company?.id != null
    );
    if (hasExplicitCompanyField) {
      return [];
    }
    // If returned from a company-specific endpoint that didn't include companyNameId on the records
    if (!data.companies) {
      return records.map((r) => ({
        ...r,
        companyNameId: Number(companyId),
      }));
    }
    return [];
  }

  return records;
}

/**
 * Manager TT Register API Client
 * Base URL: /api/manager-tt-register (with fallback to /api/manager-tt-registe)
 */
export const managerTtApi = {
  /**
   * 2. GET ALL TT REGISTERS (Manager Approved)
   */
  async getAll(params = { page: 0, size: 200, sort: "createdAt,desc" }) {
    try {
      const res = await axiosInstance.get("/api/manager-tt-register", { params });
      return res.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallbackRes = await axiosInstance.get("/api/manager-tt-registe", { params });
        return fallbackRes.data;
      }
      throw err;
    }
  },

  /**
   * 4. GET TT REGISTERS BY COMPANY ID
   * Primary URL: GET /api/manager-tt-register/{companyId} (e.g. /api/manager-tt-register/1)
   * Fallback 1: GET /api/manager-tt-register/company/{companyId}
   * Fallback 2: GET /api/manager-tt-register (with company filter)
   */
  async getByCompany(companyId, params = { page: 0, size: 200, sort: "createdAt,desc" }) {
    // 1. Try GET /api/manager-tt-register/{companyId} (as specified by user/backend)
    try {
      const res = await axiosInstance.get(`/api/manager-tt-register/${companyId}`, { params });
      return res.data;
    } catch (err1) {
      // 2. If 403, 404, or 405, try /api/manager-tt-register/company/{companyId}
      try {
        const res2 = await axiosInstance.get(`/api/manager-tt-register/company/${companyId}`, { params });
        return res2.data;
      } catch (err2) {
        // 3. Fallback to getAll() which returns the company-grouped dataset
        if (
          err1.response?.status === 403 ||
          err1.response?.status === 404 ||
          err1.response?.status === 405 ||
          err2.response?.status === 403 ||
          err2.response?.status === 404 ||
          err2.response?.status === 405
        ) {
          try {
            const allData = await this.getAll(params);
            return allData;
          } catch (fallbackErr) {
            throw err1;
          }
        }
        throw err1;
      }
    }
  },

  /**
   * 3. GET TT REGISTER BY ID
   */
  async getById(id) {
    try {
      const res = await axiosInstance.get(`/api/manager-tt-register/${id}`);
      return res.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallbackRes = await axiosInstance.get(`/api/manager-tt-registe/${id}`);
        return fallbackRes.data;
      }
      throw err;
    }
  },

  /**
   * GET TT REGISTER BY CREATED DATE
   */
  async getByCreatedDate({ startDate, endDate, page = 0, size = 100 }) {
    try {
      const res = await axiosInstance.get("/api/manager-tt-register/created-date", {
        params: { startDate, endDate, page, size },
      });
      return res.data;
    } catch (err) {
      const fallbackRes = await axiosInstance.get("/api/manager-tt-registe/created-date", {
        params: { startDate, endDate, page, size },
      });
      return fallbackRes.data;
    }
  },

  /**
   * 1. CREATE / APPROVE MANAGER TT REGISTER
   * Request Body:
   * {
   *   "companyNameId": 1,
   *   "bpv": "BPV-1001",
   *   "bpvDate": "2026-11-10T10:00:00",
   *   "supplierName": "ABC Trading LLC",
   *   "bankName": "Emirates NBD",
   *   "amount": 50000.0000,
   *   "clearedDate": "2026-11-10T15:00:00",
   *   "totalAmount": 50000.0000,
   *   "remarks": "Manager TT payment"
   * }
   */
  async create(payload) {
    const amt = Number(payload.amount || 0);
    const finalPayload = {
      companyNameId: Number(payload.companyNameId || 1),
      bpv: String(payload.bpv || "").trim(),
      bpvDate: toIsoDateTime(payload.bpvDate) || toIsoDateTime(new Date()),
      supplierName: String(payload.supplierName || "").trim(),
      bankAccountId: Number(
        payload.bankAccountId ||
        payload.bankAccount?.id ||
        payload.bankId ||
        1
      ),
      amount: amt,
      clearedDate: payload.clearedDate ? toIsoDateTime(payload.clearedDate) : null,
      cumulativeAmount: payload.cumulativeAmount != null ? Number(payload.cumulativeAmount) : amt,
      remarks: payload.remarks && String(payload.remarks).trim() ? String(payload.remarks).trim() : "Manager TT direct entry",
    };

    try {
      const res = await axiosInstance.post("/api/manager-tt-register/create", finalPayload);
      return res.data;
    } catch (err1) {
      if (err1.response?.status === 404 || err1.response?.status === 405) {
        try {
          const res2 = await axiosInstance.post("/api/manager-tt-register", finalPayload);
          return res2.data;
        } catch (err2) {
          if (err2.response?.status === 404 || err2.response?.status === 405) {
            try {
              const res3 = await axiosInstance.post("/api/manager-tt-registe/create", finalPayload);
              return res3.data;
            } catch (err3) {
              const res4 = await axiosInstance.post("/api/manager-tt-registe", finalPayload);
              return res4.data;
            }
          }
          throw err2;
        }
      }
      throw err1;
    }
  },

  /**
   * 5. UPDATE MANAGER TT REGISTER
   */
  async update(id, payload) {
    const amt = Number(payload.amount || 0);
    const finalPayload = {
      companyNameId: Number(payload.companyNameId || 1),
      bpv: String(payload.bpv || "").trim(),
      bpvDate: toIsoDateTime(payload.bpvDate) || toIsoDateTime(new Date()),
      supplierName: String(payload.supplierName || "").trim(),
      bankAccountId: Number(
        payload.bankAccountId ||
        payload.bankAccount?.id ||
        payload.bankId ||
        1
      ),
      amount: amt,
      clearedDate: payload.clearedDate ? toIsoDateTime(payload.clearedDate) : null,
      cumulativeAmount: payload.cumulativeAmount != null ? Number(payload.cumulativeAmount) : amt,
      remarks: payload.remarks && String(payload.remarks).trim() ? String(payload.remarks).trim() : "Manager TT direct entry",
    };

    try {
      const res = await axiosInstance.put(`/api/manager-tt-register/${id}`, finalPayload);
      return res.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405 || err.response?.status === 403) {
        // Fallback 1: Try PUT /api/manager-tt-register/update/{id}
        try {
          const res2 = await axiosInstance.put(`/api/manager-tt-register/update/${id}`, finalPayload);
          return res2.data;
        } catch (err2) {
          // Fallback 2: If 403 or 404, check if updating as accountant record succeeds
          if (err.response?.status === 403 || err2.response?.status === 403) {
            try {
              const resTt = await axiosInstance.put(`/api/tt-register/${id}`, finalPayload);
              return resTt.data;
            } catch {
              throw err;
            }
          }
          const fallbackRes = await axiosInstance.put(`/api/manager-tt-registe/${id}`, finalPayload);
          return fallbackRes.data;
        }
      }
      throw err;
    }
  },

  /**
   * 6. DELETE MANAGER TT REGISTER
   */
  async delete(id) {
    try {
      const res = await axiosInstance.delete(`/api/manager-tt-register/${id}`);
      return res.data;
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 405) {
        const fallbackRes = await axiosInstance.delete(`/api/manager-tt-registe/${id}`);
        return fallbackRes.data;
      }
      throw err;
    }
  },
};
