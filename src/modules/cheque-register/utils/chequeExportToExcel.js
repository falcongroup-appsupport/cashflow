import {
  exportGroupedConsolidatedTableToExcel,
  exportSingleTableToExcel,
  exportComprehensiveCompanyRegister,
} from "../../../shared/utils/exportToExcel";
import { formatCurrency } from "../../../shared/utils/formatCurrency";
import { formatDate } from "../../../shared/utils/formatDate";
import { chequeApi } from "../api/cheque.api";
import { managerChequeApi } from "../api/managerCheque.api";

/**
 * Exports Cheque Register data to Excel.
 * Supports:
 *  1. Manager Consolidated Grouped Excel table (with entity banners, subtotals, PDC/CDC summary)
 *  2. Single Entity / Flat Table Export
 */
export async function exportChequeData({
  isManagerMode,
  routeCompanyId,
  currentCompany,
  groupedCheques,
  filteredCheques,
  metrics,
  companies,
  bankAccounts,
  getCompanyName,
  getCompanyCode,
  getBankAccountName,
  success,
  toastError,
}) {
  try {
    // 1. Manager Consolidated Grouped View
    if (isManagerMode && routeCompanyId === "all" && groupedCheques && groupedCheques.length > 0) {
      const headers = [
        "ENTITY",
        "Chq No.",
        "Chq Date",
        "Name",
        "Issued Date",
        "Bank",
        "PDC/CDC",
        "Amount",
        "Cleared",
        "Balance",
        "Status",
        "Cleared date",
        "Remarks",
      ];

      const groups = groupedCheques.map((g) => ({
        companyId: g.companyId,
        companyCode: g.companyCode,
        companyName: g.companyName,
        records: g.records || [],
        cdcPdcText: `CDC: ${formatCurrency(g.cdcTotal || 0)}\nPDC: ${formatCurrency(g.pdcTotal || 0)}`,
        subtotalValues: [
          `Subtotal: ${g.companyName || g.companyCode}`,
          "",
          "",
          "",
          "",
          "",
          `CDC: ${formatCurrency(g.cdcTotal || 0)}\nPDC: ${formatCurrency(g.pdcTotal || 0)}`,
          g.totalAmt,
          g.totalCleared,
          g.totalBalance,
          "",
          "",
          "",
        ],
      }));

      const grandTotals = {
        cdcPdcText: `CDC: ${formatCurrency(metrics.totalCdc || 0)}\nPDC: ${formatCurrency(metrics.totalPdc || 0)}`,
        values: [
          `GRAND TOTAL (${metrics.totalRecords || filteredCheques.length} Records)`,
          "",
          "",
          "",
          "",
          "",
          `CDC: ${formatCurrency(metrics.totalCdc || 0)}\nPDC: ${formatCurrency(metrics.totalPdc || 0)}`,
          metrics.totalAmt,
          metrics.totalCleared,
          metrics.totalBalance,
          "",
          "",
          "",
        ],
      };

      await exportGroupedConsolidatedTableToExcel({
        filename: `Manager_Cheque_Register_Consolidated.xlsx`,
        sheetName: "Consolidated Cheques",
        title: `Falcon Group - Manager Consolidated Cheque Register`,
        headers,
        groups,
        amountColIndices: [7, 8, 9],
        statusColIndex: 10,
        cdcPdcColIndex: 6,
        mapRecordToRow: (chq, group) => {
          const amt = Number(chq.amount) || 0;
          const clr = Number(chq.cleared) || 0;
          const bal = chq.balance != null ? Number(chq.balance) : Math.max(0, amt - clr);
          const isCleared =
            String(chq.status || "").toUpperCase().includes("CLEARED") &&
            !String(chq.status || "").toUpperCase().includes("NOT");
          const bankDisplay =
            chq.bankName || (chq.bankAccountId ? getBankAccountName(chq.bankAccountId) : "—");
          const entityDisplay =
            group?.companyName ||
            chq.companyName ||
            getCompanyName(chq.companyId) ||
            chq.businessEntity ||
            chq.companyCode ||
            getCompanyCode(chq.companyId) ||
            "—";

          return [
            entityDisplay,
            chq.chequeNumber || chq.chqNo || "",
            formatDate(chq.chequeDate || chq.dueDate),
            chq.name || chq.payee || "",
            formatDate(chq.issuedAt || chq.issueDate || chq.date),
            bankDisplay,
            chq.chequeType || "CDC",
            amt,
            clr,
            bal,
            isCleared ? "CLEARED" : "NOT CLEARED",
            chq.clearedAt || chq.clearedDate ? formatDate(chq.clearedAt || chq.clearedDate) : "",
            chq.remarks || "",
          ];
        },
        grandTotals,
      });

      if (success) success("Manager consolidated cheques exported to Excel successfully");
      return;
    }

    // 2. Single Entity / Filtered Cheques View
    const filename = currentCompany
      ? `${isManagerMode ? "Manager_" : ""}Cheque_Register_${currentCompany.code || currentCompany.name}`
      : `${isManagerMode ? "Manager_" : ""}Cheque_Register_Consolidated`;

    const headers = [
      "Type",
      "Cheque #",
      ...(routeCompanyId === "all" ? ["Company"] : []),
      "Payee / Name",
      "Bank Account",
      "Issued Date",
      "Cheque Date",
      "Amount",
      "Cleared",
      "Balance",
      "Cleared At",
      "Status",
      "Remarks",
      "Created At",
    ];

    const rows = filteredCheques.map((chq) => {
      const amt = Number(chq.amount) || 0;
      const clr = Number(chq.cleared) || 0;
      const bal = chq.balance != null ? Number(chq.balance) : amt - clr;
      const isCleared =
        String(chq.status || "").toUpperCase().includes("CLEARED") &&
        !String(chq.status || "").toUpperCase().includes("NOT");
      const bankDisplay =
        chq.bankName || (chq.bankAccountId ? getBankAccountName(chq.bankAccountId) : "—");

      return [
        chq.chequeType || "CDC",
        chq.chequeNumber || chq.chqNo || "",
        ...(routeCompanyId === "all" ? [getCompanyCode(chq.companyId) || chq.companyId] : []),
        chq.name || chq.payee || "",
        bankDisplay,
        formatDate(chq.issuedAt || chq.issueDate || chq.date),
        formatDate(chq.chequeDate || chq.dueDate),
        amt,
        clr,
        bal,
        chq.clearedAt ? formatDate(chq.clearedAt) : "",
        isCleared ? "CLEARED" : "NOT CLEARED",
        chq.remarks || "",
        chq.createdAt ? formatDate(chq.createdAt) : "",
      ];
    });

    const totals = [
      "TOTAL",
      "",
      ...(routeCompanyId === "all" ? [""] : []),
      "",
      "",
      "",
      "",
      metrics.totalAmt,
      metrics.totalCleared,
      metrics.totalBalance,
      "",
      "",
      "",
      "",
    ];

    await exportSingleTableToExcel({
      filename: `${filename}.xlsx`,
      sheetName: currentCompany?.code || "Cheques",
      title: `${currentCompany?.businessEntity || currentCompany?.name || "Falcon Cheques"} - ${
        isManagerMode ? "Manager Approved" : "Accountant"
      } Cheque Register`,
      headers,
      rows,
      totals,
      amountColIndices: routeCompanyId === "all" ? [7, 8, 9] : [6, 7, 8],
      statusColIndex: routeCompanyId === "all" ? 11 : 10,
    });

    if (success) success("Cheques exported to Excel successfully");
  } catch (err) {
    console.error("Export error:", err);
    if (toastError) toastError("Failed to export cheques to Excel");
  }
}

/**
 * Exports comprehensive company directory workbook containing all sheets per company.
 */
export async function exportChequeCompanyDirectory({
  isManagerMode,
  companies,
  bankAccounts,
  getBankAccountName,
  success,
  toastError,
}) {
  try {
    const fetchApi = isManagerMode ? managerChequeApi : chequeApi;
    let allRecords = [];

    try {
      const fetched = await fetchApi.getAll({ page: 0, size: 2000, sort: "id,desc" });
      allRecords = fetched && fetched.content ? fetched.content : Array.isArray(fetched) ? fetched : [];
    } catch (fetchErr) {
      console.warn("Global getAll failed, querying per company:", fetchErr);
    }

    if ((!allRecords || allRecords.length === 0) && companies.length > 0) {
      const results = await Promise.allSettled(
        companies.map((c) => fetchApi.getByCompany(c.id, { page: 0, size: 1000 }))
      );
      const aggregated = [];
      results.forEach((res) => {
        if (res.status === "fulfilled" && res.value) {
          const list = res.value.content || (Array.isArray(res.value) ? res.value : []);
          aggregated.push(...list);
        }
      });
      allRecords = aggregated;
    }

    const filename = isManagerMode
      ? "Falcon_Manager_Verified_Cheque_Register_Complete.xlsx"
      : "Falcon_Cheque_Register_Complete.xlsx";

    await exportComprehensiveCompanyRegister({
      filename,
      companies,
      bankAccounts,
      records: Array.isArray(allRecords) ? allRecords : [],
      companyField: "companyId",
      moduleTitle: isManagerMode ? "Verified Cheque Register" : "Cheque Register",
      headers: [
        "Chq No.",
        "Chq Date",
        "Name",
        "Issued Date",
        "Bank",
        "PDC/CDC",
        "Amount",
        "Cleared",
        "Balance",
        "Status",
        "Cleared date",
        "Remarks",
      ],
      amountColIndices: [6, 7, 8],
      statusColIndex: 9,
      mapRecordToRow: (chq) => {
        const amt = Number(chq.amount) || 0;
        const clr = Number(chq.cleared) || 0;
        const bal = chq.balance != null ? Number(chq.balance) : amt - clr;
        const isClr =
          String(chq.status || "").toUpperCase().includes("CLEARED") &&
          !String(chq.status || "").toUpperCase().includes("NOT");
        const bankDisplay =
          chq.bankName || (chq.bankAccountId ? getBankAccountName(chq.bankAccountId) : "");
        return [
          chq.chequeNumber || chq.chqNo || "",
          formatDate(chq.chequeDate || chq.dueDate),
          chq.name || chq.payee || "",
          chq.issuedAt || chq.issueDate ? formatDate(chq.issuedAt || chq.issueDate) : "",
          bankDisplay,
          chq.chequeType || "CDC",
          amt,
          clr,
          bal,
          isClr ? "CLEARED" : "NOT CLEARED",
          chq.clearedAt ? formatDate(chq.clearedAt) : "",
          chq.remarks || "",
        ];
      },
      computeTotals: (compRecords) => {
        const tAmt = compRecords.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
        const tClr = compRecords.reduce((acc, c) => acc + (Number(c.cleared) || 0), 0);
        const tBal = compRecords.reduce(
          (acc, c) =>
            acc + (c.balance != null ? Number(c.balance) : (Number(c.amount) || 0) - (Number(c.cleared) || 0)),
          0
        );
        return ["TOTAL", "", "", "", "", "", tAmt, tClr, tBal, "", "", ""];
      },
    });

    if (success) success("Complete cheque register workbook exported successfully");
  } catch (err) {
    console.error("Export complete register error:", err);
    if (toastError) toastError("Failed to export complete company register");
  }
}
