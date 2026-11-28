import {
  exportSingleTableToExcel,
  exportComprehensiveCompanyRegister,
  exportGroupedConsolidatedTableToExcel,
} from "../../../shared/utils/exportToExcel";
import { formatDate } from "../../../shared/utils/formatDate";

/**
 * Exports complete multi-company register workbook for IC Settlements.
 */
export async function exportICCompanyDirectory({
  isManagerMode,
  companies,
  bankAccounts,
  getCompanyCode,
  getBankAccountName,
  fetchClient,
  success,
  toastError,
}) {
  try {
    let allRecords = [];
    try {
      const fetched = await fetchClient.getAll({ page: 0, size: 2000, sort: "id,desc" });
      allRecords = Array.isArray(fetched) ? fetched : fetched?.content || [];
    } catch (err) {
      console.warn("Global fetch failed, querying per company:", err);
    }

    if (allRecords.length === 0 && companies.length > 0) {
      const results = await Promise.allSettled(
        companies.map((c) => fetchClient.getByCompany(c.id, { page: 0, size: 1000 }))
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

    if (isManagerMode) {
      await exportComprehensiveCompanyRegister({
        filename: "Falcon_Manager_Verified_IC_Settlement_Complete.xlsx",
        moduleTitle: "Verified IC Settlement Register",
        companies,
        bankAccounts,
        records: allRecords,
        companyField: "companyNameId",
        headers: [
          "BPV #",
          "Company",
          "BPV Date",
          "Counterparty (Inter-Company)",
          "Bank Account",
          "Payable Amount",
          "Receivable Amount",
          "Cleared Date",
          "Status",
          "Remarks",
          "Created At",
        ],
        amountColIndices: [5, 6],
        statusColIndex: 8,
        mapRecordToRow: (item) => {
          const compCode =
            getCompanyCode(item.companyId || item.companyNameId || item.company?.id) || "—";
          const clearedVal = item.cleartedDate || item.clearedDate;
          const isClr = !!clearedVal;
          const payable = Number(item.amountPayable) || 0;
          const receivable = Number(item.amountReceivable) || 0;
          const bankDisplayName =
            item.bankName ||
            (item.bankAccountId ? getBankAccountName(item.bankAccountId) : "—");

          return [
            item.bpv || "",
            compCode,
            formatDate(item.bpvDate),
            item.interCompanyName || "—",
            bankDisplayName,
            payable,
            receivable,
            formatDate(clearedVal),
            isClr ? "CLEARED" : "NOT CLEARED",
            item.remarks || "",
            item.createdAt ? formatDate(item.createdAt) : "",
          ];
        },
        computeTotals: (txs) => {
          const totalPay = txs.reduce((acc, t) => acc + (Number(t.amountPayable) || 0), 0);
          const totalRec = txs.reduce((acc, t) => acc + (Number(t.amountReceivable) || 0), 0);
          return ["TOTAL", "", "", "", "", totalPay, totalRec, "", "", "", ""];
        },
      });
    } else {
      await exportComprehensiveCompanyRegister({
        filename: "Falcon_IC_Settlement_Complete.xlsx",
        moduleTitle: "IC Settlement Register",
        companies,
        bankAccounts,
        records: allRecords,
        companyField: "companyNameId",
        headers: [
          "BPV #",
          "Company",
          "BPV Date",
          "Bank Account",
          "Month",
          "Settlement Amount",
          "Cleared Date",
          "Status",
          "Created At",
        ],
        amountColIndices: [5],
        statusColIndex: 7,
        mapRecordToRow: (item) => {
          const compCode =
            getCompanyCode(item.companyId || item.companyNameId || item.company?.id) || "—";
          const isCleared = !!item.clearedDate;
          const amt = Number(item.amount) || 0;
          const bankDisplayName =
            item.bankName ||
            (item.bankAccountId ? getBankAccountName(item.bankAccountId) : "—");

          return [
            item.bpv || "",
            compCode,
            formatDate(item.bpvDate),
            bankDisplayName,
            item.month || "",
            amt,
            formatDate(item.clearedDate),
            isCleared ? "CLEARED" : "NOT CLEARED",
            item.createdAt ? formatDate(item.createdAt) : "",
          ];
        },
        computeTotals: (txs) => {
          const total = txs.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
          return ["TOTAL", "", "", "", "", total, "", "", ""];
        },
      });
    }

    success?.("Complete IC Settlement workbook exported successfully");
  } catch (err) {
    console.error("IC export error:", err);
    toastError?.(err.message || "Failed to export IC settlements");
  }
}

/**
 * Exports currently viewed / filtered IC settlement records to Excel.
 */
export async function exportICSettlementData({
  isManagerMode,
  currentCompany,
  routeCompanyId,
  groupedSettlementRecords,
  filteredRecords,
  metrics,
  getCompanyName,
  getCompanyCode,
  getBankAccountName,
  success,
  toastError,
  onExportCompanyDirectory,
}) {
  if (!isManagerMode && routeCompanyId === "all") {
    return onExportCompanyDirectory?.();
  }

  try {
    const filename = currentCompany
      ? `${isManagerMode ? "Manager_IC_Settlement" : "IC_Settlement"}_${currentCompany.code}`
      : `${isManagerMode ? "Manager_IC_Settlement" : "IC_Settlement"}_Consolidated`;

    if (isManagerMode) {
      if (routeCompanyId === "all" && groupedSettlementRecords && groupedSettlementRecords.length > 0) {
        const headers = [
          "ENTITY",
          "BPV#",
          "BPV Date",
          "Intercompany Name",
          "Bank",
          "Amount Payable",
          "Amount Receivable",
          "Cleared Date",
          "Remarks",
        ];

        const mappedGroups = groupedSettlementRecords.map((group) => {
          const subtotalValues = [
            `Subtotal: ${group.companyName || group.companyCode} (${group.records?.length || 0} settlements)`,
            "",
            "",
            "",
            "",
            group.totalPayable > 0 ? group.totalPayable : 0,
            group.totalReceivable > 0 ? group.totalReceivable : 0,
            group.totalSettlement > 0 ? `${((group.clearedSettlement / group.totalSettlement) * 100).toFixed(0)}% Cleared` : "—",
            "",
          ];

          return {
            companyName: group.companyName,
            companyCode: group.companyCode,
            records: group.records,
            subtotalValues,
          };
        });

        const grandTotals = [
          `GRAND TOTAL (${filteredRecords.length} Records)`,
          "",
          "",
          "",
          "",
          metrics.totalPayable,
          metrics.totalReceivable,
          `${metrics.ratio.toFixed(1)}% Settled`,
          "",
        ];

        await exportGroupedConsolidatedTableToExcel({
          filename: `${filename}.xlsx`,
          sheetName: "Consolidated_IC",
          title: "Falcon Inter-Company Settlement - Consolidated Register",
          headers,
          groups: mappedGroups,
          isRowUncleared: (item) => !(item.cleartedDate || item.clearedDate),
          mapRecordToRow: (item, group) => {
            const entityDisplay =
              group?.companyName ||
              getCompanyName?.(item.companyId) ||
              getCompanyCode?.(item.companyId || item.companyNameId || item.company?.id) ||
              "—";
            const clearedVal = item.cleartedDate || item.clearedDate;
            const payable = Number(item.amountPayable) || 0;
            const receivable = Number(item.amountReceivable) || 0;
            const bankDisplayName =
              item.bankName ||
              (item.bankAccountId ? getBankAccountName?.(item.bankAccountId) : "—");

            return [
              entityDisplay,
              item.bpv || "",
              formatDate(item.bpvDate),
              item.interCompanyName || "—",
              bankDisplayName,
              payable > 0 ? payable : 0,
              receivable > 0 ? receivable : 0,
              formatDate(clearedVal),
              item.remarks || "",
            ];
          },
          grandTotals,
          amountColIndices: [5, 6],
        });

        success?.("Manager consolidated IC settlements exported to Excel successfully");
        return;
      }

      const headers = [
        "BPV #",
        "Company",
        "BPV Date",
        "Counterparty (Inter-Company)",
        "Bank Account",
        "Payable Amount",
        "Receivable Amount",
        "Cleared Date",
        "Status",
        "Remarks",
        "Created At",
      ];

      const rows = filteredRecords.map((item) => {
        const compCode =
          getCompanyCode?.(item.companyId || item.companyNameId || item.company?.id) || "—";
        const clearedVal = item.cleartedDate || item.clearedDate;
        const isClr = !!clearedVal;
        const payable = Number(item.amountPayable) || 0;
        const receivable = Number(item.amountReceivable) || 0;
        const bankDisplayName =
          item.bankName ||
          (item.bankAccountId ? getBankAccountName?.(item.bankAccountId) : "—");

        return [
          item.bpv || "",
          compCode,
          formatDate(item.bpvDate),
          item.interCompanyName || "—",
          bankDisplayName,
          payable,
          receivable,
          formatDate(clearedVal),
          isClr ? "CLEARED" : "NOT CLEARED",
          item.remarks || "",
          item.createdAt ? formatDate(item.createdAt) : "",
        ];
      });

      const totals = [
        "TOTAL",
        "",
        "",
        "",
        "",
        metrics.totalPayable,
        metrics.totalReceivable,
        "",
        `${metrics.ratio.toFixed(1)}% Settled`,
        "",
        "",
      ];

      await exportSingleTableToExcel({
        filename: `${filename}.xlsx`,
        sheetName: currentCompany?.code || "IC_Settlement",
        title: `${currentCompany?.businessEntity || currentCompany?.name || "Falcon IC Settlement"} - Verified Records`,
        headers,
        rows,
        totals,
        amountColIndices: [5, 6],
        statusColIndex: 8,
      });
    } else {
      const headers = [
        "BPV #",
        "Company",
        "BPV Date",
        "Bank Account",
        "Month",
        "Settlement Amount",
        "Cleared Date",
        "Status",
        "Created At",
      ];

      const rows = filteredRecords.map((item) => {
        const compCode =
          getCompanyCode?.(item.companyId || item.companyNameId || item.company?.id) || "—";
        const isCleared = !!item.clearedDate;
        const amt = Number(item.amount) || 0;
        const bankDisplayName =
          item.bankName ||
          (item.bankAccountId ? getBankAccountName?.(item.bankAccountId) : "—");

        return [
          item.bpv || "",
          compCode,
          formatDate(item.bpvDate),
          bankDisplayName,
          item.month || "",
          amt,
          formatDate(item.clearedDate),
          isCleared ? "CLEARED" : "NOT CLEARED",
          item.createdAt ? formatDate(item.createdAt) : "",
        ];
      });

      const totals = [
        "TOTAL",
        "",
        "",
        "",
        "",
        metrics.totalSettlement,
        "",
        `${metrics.ratio.toFixed(1)}% Settled`,
        "",
      ];

      await exportSingleTableToExcel({
        filename: `${filename}.xlsx`,
        sheetName: currentCompany?.code || "IC_Settlement",
        title: `${currentCompany?.businessEntity || currentCompany?.name || "Falcon IC Settlement"} - Settlement Records`,
        headers,
        rows,
        totals,
        amountColIndices: [5],
        statusColIndex: 7,
      });
    }

    success?.("IC Settlements exported to Excel successfully");
  } catch (err) {
    console.error("Export IC data error:", err);
    toastError?.("Failed to export IC settlements to Excel");
  }
}
