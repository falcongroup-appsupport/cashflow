import {
  exportSingleTableToExcel,
  exportComprehensiveCompanyRegister,
  exportGroupedConsolidatedTableToExcel,
} from "../../../shared/utils/exportToExcel";
import { formatCurrency, formatAmount } from "../../../shared/utils/formatCurrency";
import { formatDate } from "../../../shared/utils/formatDate";
import { ttApi } from "../api/tt.api";
import { managerTtApi, extractTtRecords } from "../api/managerTt.api";

/**
 * Exports TT Register data to Excel.
 * Supports:
 *  1. Manager Consolidated Grouped Excel table (with AED/USD amounts, settlement ratio, entity banners, subtotals)
 *  2. Single Entity / Flat Table Export
 */
export async function exportTTData({
  isManagerMode,
  routeCompanyId,
  currentCompany,
  groupedMainRecords,
  filteredMainRecords,
  mainMetrics,
  bankMap,
  success,
  toastError,
}) {
  try {
    // 1. Manager Consolidated Grouped View
    if (isManagerMode && routeCompanyId === "all" && groupedMainRecords && groupedMainRecords.length > 0) {
      const headers = [
        "ENTITY",
        "BPV#",
        "BPV Date",
        "Supplier Name",
        "Bank",
        "Amount AED A/C",
        "Amount USD A/C",
        "Cleared Date",
        "Remarks",
      ];

      const groups = groupedMainRecords.map((g) => {
        let groupAedTotal = 0;
        let groupUsdTotal = 0;
        (g.records || []).forEach((r) => {
          const isUsd =
            (r.currency && String(r.currency).toUpperCase() === "USD") ||
            String(r.bankName || "").toUpperCase().includes("USD") ||
            String(r.remarks || "").toUpperCase().includes("USD A/C") ||
            String(r.remarks || "").toUpperCase().includes("USD");
          const a = Number(r.amount) || 0;
          if (isUsd) groupUsdTotal += a;
          else groupAedTotal += a;
        });

        return {
          companyId: g.companyId,
          companyCode: g.companyCode,
          companyName: g.fullCompanyName || g.companyName || g.companyCode,
          records: g.records || [],
          subtotalValues: [
            `Subtotal: ${g.fullCompanyName || g.companyName || g.companyCode} (${g.records?.length || 0} records)`,
            "",
            "",
            "",
            "",
            groupAedTotal,
            groupUsdTotal > 0 ? groupUsdTotal : 0,
            g.totalAmount > 0 ? `${((g.clearedAmount / g.totalAmount) * 100).toFixed(0)}% Cleared` : "—",
            "",
          ],
        };
      });

      let grandTotalAed = 0;
      let grandTotalUsd = 0;
      filteredMainRecords.forEach((r) => {
        const isUsd =
          (r.currency && String(r.currency).toUpperCase() === "USD") ||
          String(r.bankName || "").toUpperCase().includes("USD") ||
          String(r.remarks || "").toUpperCase().includes("USD A/C") ||
          String(r.remarks || "").toUpperCase().includes("USD");
        const a = Number(r.amount) || 0;
        if (isUsd) grandTotalUsd += a;
        else grandTotalAed += a;
      });

      const grandTotals = [
        `GRAND TOTAL (${filteredMainRecords.length} Records)`,
        "",
        "",
        "",
        "",
        grandTotalAed,
        grandTotalUsd > 0 ? grandTotalUsd : 0,
        `${mainMetrics.ratio.toFixed(1)}% Settled`,
        "",
      ];

      await exportGroupedConsolidatedTableToExcel({
        filename: `Manager_TT_Register_Consolidated.xlsx`,
        sheetName: "Consolidated TT",
        title: `Falcon Group - Manager Consolidated TT Register`,
        headers,
        groups,
        amountColIndices: [5, 6],
        isRowUncleared: (item) => !item.clearedDate,
        mapRecordToRow: (item, group) => {
          const isUsd =
            (item.currency && String(item.currency).toUpperCase() === "USD") ||
            String(item.bankName || "").toUpperCase().includes("USD") ||
            String(item.remarks || "").toUpperCase().includes("USD A/C") ||
            String(item.remarks || "").toUpperCase().includes("USD");
          const amt = Number(item.amount) || 0;
          const amtAed = !isUsd ? amt : (Number(item.amountAed) || 0);
          const amtUsd = isUsd ? amt : (Number(item.amountUsd) || 0);
          const bankDisplay =
            item.bankName ||
            (item.bankAccountId ? bankMap[item.bankAccountId]?.bankName : null) ||
            "—";
          const compName = group?.companyName || item.companyNameId || "—";

          return [
            compName,
            item.bpv || "",
            formatDate(item.bpvDate),
            item.supplierName || "",
            bankDisplay,
            amtAed > 0 ? amtAed : "",
            amtUsd > 0 ? amtUsd : "",
            item.clearedDate ? formatDate(item.clearedDate) : "",
            item.remarks || "",
          ];
        },
        grandTotals,
      });

      if (success) success("Manager consolidated TT register exported to Excel successfully");
      return;
    }

    // 2. Single Entity / Flat Table Export
    const filename = currentCompany
      ? `${isManagerMode ? "Manager_" : ""}TT_Register_${currentCompany.code || currentCompany.name}`
      : `${isManagerMode ? "Manager_" : ""}TT_Register_Consolidated`;

    const headers = [
      "BPV #",
      ...(routeCompanyId === "all" ? ["Company"] : []),
      "BPV Date",
      "Beneficiary / Supplier",
      "Bank Account",
      "Amount",
      "Cleared Date",
      "Status",
      "Remarks",
    ];

    const rows = filteredMainRecords.map((item) => {
      const isCleared = !!item.clearedDate;
      const amt = Number(item.amount) || 0;
      const bankDisplay =
        item.bankName ||
        (item.bankAccountId ? bankMap[item.bankAccountId]?.bankName : null) ||
        "—";

      return [
        item.bpv || "",
        ...(routeCompanyId === "all" ? [item.companyNameId || ""] : []),
        formatDate(item.bpvDate),
        item.supplierName || "",
        bankDisplay,
        amt,
        formatDate(item.clearedDate),
        isCleared ? "CLEARED" : "NOT CLEARED",
        item.remarks || "",
      ];
    });

    const totals = [
      "TOTAL",
      ...(routeCompanyId === "all" ? [""] : []),
      "",
      "",
      "",
      mainMetrics.totalAmount,
      "",
      `${mainMetrics.ratio.toFixed(1)}% Settled`,
      "",
    ];

    await exportSingleTableToExcel({
      filename: `${filename}.xlsx`,
      sheetName: currentCompany?.code || "TT_Register",
      title: `${currentCompany?.name || "Falcon Group"} - ${
        isManagerMode ? "Manager Approved" : "Accountant"
      } TT Register`,
      headers,
      rows,
      totals,
      amountColIndices: routeCompanyId === "all" ? [5] : [4],
      statusColIndex: routeCompanyId === "all" ? 7 : 6,
    });

    if (success) success("TT register exported to Excel successfully");
  } catch (err) {
    console.error("Export error:", err);
    if (toastError) toastError("Failed to export TT register to Excel");
  }
}

/**
 * Exports comprehensive company directory workbook containing all sheets per company.
 */
export async function exportTTCompanyDirectory({
  isManagerMode,
  companies,
  bankAccounts,
  bankMap,
  success,
  toastError,
}) {
  try {
    const fetchApi = isManagerMode ? managerTtApi : ttApi;
    let records = [];

    try {
      const allData = await fetchApi.getAll({ page: 0, size: 2000 });
      records = extractTtRecords(allData);
    } catch (err) {
      console.warn("Global TT getAll failed, querying per company:", err);
    }

    if (records.length === 0 && companies.length > 0) {
      const results = await Promise.allSettled(
        companies.map((c) => fetchApi.getByCompany(c.id, { page: 0, size: 1000 }))
      );
      const aggregated = [];
      results.forEach((res) => {
        if (res.status === "fulfilled" && res.value) {
          const list = extractTtRecords(res.value);
          aggregated.push(...list);
        }
      });
      records = aggregated;
    }

    const filename = isManagerMode
      ? "Falcon_Manager_Verified_TT_Register_Complete.xlsx"
      : "Falcon_TT_Register_Complete.xlsx";

    await exportComprehensiveCompanyRegister({
      filename,
      moduleTitle: isManagerMode ? "Verified TT Register" : "TT Register",
      companies,
      bankAccounts,
      records,
      companyField: "companyNameId",
      headers: [
        "BPV #",
        "BPV Date",
        "Beneficiary / Supplier",
        "Bank",
        "Amount",
        "Cleared Date",
        "Status",
        "Remarks",
      ],
      amountColIndices: [4],
      statusColIndex: 6,
      mapRecordToRow: (item) => {
        const isCleared = !!item.clearedDate;
        const amt = Number(item.amount) || 0;
        const bankDisplay =
          item.bankName ||
          (item.bankAccountId ? bankMap[item.bankAccountId]?.bankName : null) ||
          "—";
        return [
          item.bpv || "",
          formatDate(item.bpvDate),
          item.supplierName || "",
          bankDisplay,
          amt,
          formatDate(item.clearedDate),
          isCleared ? "CLEARED" : "NOT CLEARED",
          item.remarks || "",
        ];
      },
      computeTotals: (txs) => {
        const total = txs.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
        return ["TOTAL", "", "", "", total, "", "", ""];
      },
    });

    if (success) success("Complete TT Register workbook exported successfully");
  } catch (err) {
    console.error("TT export error:", err);
    if (toastError) toastError(err.message || "Failed to export TT register");
  }
}
