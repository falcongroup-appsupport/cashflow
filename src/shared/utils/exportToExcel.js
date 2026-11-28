import ExcelJS from "exceljs";

/**
 * Utilities for exporting data tables and multi-section company registers
 * directly to Microsoft Excel (.xlsx) and CSV format compatible with Excel, Google Sheets, etc.
 */

// Helper to escape CSV text when downloading plain CSV
function escapeCsvCell(val) {
  if (val == null) return "";
  const str = String(val);
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename, csvContent) {
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Triggers browser download of an ExcelJS workbook as a .xlsx file.
 */
export async function downloadWorkbook(workbook, filename = "Export.xlsx") {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Sanitizes worksheet names according to Excel rules:
 * - Max 31 characters
 * - Prohibited characters: \ / ? * [ ] :
 * - Case-insensitive unique name in the workbook
 */
export function sanitizeSheetName(name, existingNames = new Set()) {
  let clean = String(name || "COMPANY")
    .replace(/[\\/?*[\]:]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .substring(0, 31);

  if (!clean) clean = "COMPANY";

  let finalName = clean;
  let counter = 1;
  while (existingNames.has(finalName.toUpperCase())) {
    const suffix = `_${counter}`;
    finalName = `${clean.substring(0, 31 - suffix.length)}${suffix}`;
    counter++;
  }

  existingNames.add(finalName.toUpperCase());
  return finalName;
}

const THIN_BORDER = {
  top: { style: "thin", color: { argb: "FFE2E8F0" } },
  left: { style: "thin", color: { argb: "FFE2E8F0" } },
  bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
  right: { style: "thin", color: { argb: "FFE2E8F0" } },
};

const TOTAL_BORDER = {
  top: { style: "thin", color: { argb: "FF0F172A" } },
  left: { style: "thin", color: { argb: "FFE2E8F0" } },
  bottom: { style: "double", color: { argb: "FF0F172A" } },
  right: { style: "thin", color: { argb: "FFE2E8F0" } },
};

/**
 * Exports a multi-sheet Excel workbook:
 * 1. Sheet "COMPANY":
 *    - Directory table of all companies and their bank accounts
 *    - Column "Link": Clickable internal hyperlink to each company's worksheet
 * 2. Dedicated Worksheet for EVERY Company:
 *    - Row 1: Company Name / Entity Title + "← Back to COMPANY" return link
 *    - Row 2: Table Headers
 *    - Rows 3+: Cheques / transactions for that company (with subtle red tint on NOT CLEARED rows)
 *    - Bottom Row: Accounting TOTAL row with sums
 */
export async function exportComprehensiveCompanyRegister({
  filename = "Cashflow_Register_Complete.xlsx",
  companies = [],
  bankAccounts = [],
  records = [],
  companyField = "companyId",
  moduleTitle = "Cashflow Register",
  sheetTitle = "",
  headers = [],
  transactionHeaders = [],
  mapRecordToRow = null,
  formatTransactionRow = null,
  transactionsByCompany = null,
  computeTotals = null,
  amountColIndices = null,
  statusColIndex = undefined,
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Falcon Cashflow Management";
  workbook.created = new Date();

  const finalHeaders = (headers && headers.length > 0) ? headers : (transactionHeaders || []);
  const finalMapRow = mapRecordToRow || formatTransactionRow || (() => []);

  // Auto-detect amount columns if not explicitly provided
  const finalAmountCols = (amountColIndices && Array.isArray(amountColIndices))
    ? amountColIndices
    : finalHeaders
        .map((h, i) => {
          const lower = String(h).toLowerCase();
          return (lower.includes("amount") || lower.includes("balance") || lower.includes("settlement") || lower === "cleared") ? i : -1;
        })
        .filter((i) => i !== -1);

  // Auto-detect status column if not explicitly provided
  const finalStatusCol = (statusColIndex !== undefined && statusColIndex >= 0)
    ? statusColIndex
    : finalHeaders.findIndex((h) => String(h).toLowerCase().includes("status"));

  const usedSheetNames = new Set(["COMPANY"]);

  // Map each company ID to its sanitized unique worksheet name
  const companySheetMap = new Map();
  companies.forEach((comp) => {
    const candidateName = comp.code || comp.businessEntity || comp.name || `COMP_${comp.id}`;
    const safeSheetName = sanitizeSheetName(candidateName, usedSheetNames);
    companySheetMap.set(String(comp.id), safeSheetName);
  });

  // ==========================================
  // SHEET 1: Master COMPANY Directory
  // ==========================================
  const companySheet = workbook.addWorksheet("COMPANY", {
    views: [{ showGridLines: true }],
  });

  // Directory Headers (Row 2 to match original sample)
  const dirHeaders = ["No", "CODE", "ENTITY", "BANK", "Account Number", "Link"];
  const dirHeaderRow = companySheet.getRow(2);
  dirHeaderRow.values = dirHeaders;
  dirHeaderRow.height = 24;

  dirHeaderRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF1F5F9" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = THIN_BORDER;
  });

  // Set Column widths
  companySheet.getColumn(1).width = 6;   // No
  companySheet.getColumn(2).width = 15;  // CODE
  companySheet.getColumn(3).width = 46;  // ENTITY
  companySheet.getColumn(4).width = 30;  // BANK
  companySheet.getColumn(5).width = 25;  // Account Number
  companySheet.getColumn(6).width = 18;  // Link

  let currentDirRow = 3;

  companies.forEach((comp, idx) => {
    const sheetName = companySheetMap.get(String(comp.id));
    const compBanks = bankAccounts.filter(
      (b) => String(b.companyId || b.company?.id) === String(comp.id)
    );

    const linkValue = {
      text: `'${sheetName}'!A1`,
      hyperlink: `#'${sheetName}'!A1`,
      tooltip: `Click to view ${comp.code || comp.businessEntity} register`,
    };

    if (compBanks.length === 0) {
      const row = companySheet.getRow(currentDirRow++);
      row.values = [
        idx + 1,
        comp.code || "",
        comp.businessEntity || comp.name || "",
        "",
        "",
        linkValue,
      ];
      row.height = 20;
      row.eachCell((cell, colNum) => {
        cell.font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: "middle", horizontal: colNum === 1 ? "center" : "left" };
        if (colNum === 6) {
          cell.font = { name: "Calibri", size: 10, color: { argb: "FF0066CC" }, underline: true };
          cell.alignment = { vertical: "middle", horizontal: "center" };
        }
      });
    } else {
      compBanks.forEach((bank, bIdx) => {
        const row = companySheet.getRow(currentDirRow++);
        row.values = [
          bIdx === 0 ? idx + 1 : "",
          bIdx === 0 ? comp.code || "" : "",
          bIdx === 0 ? comp.businessEntity || comp.name || "" : "",
          bank.bankName || "",
          bank.accountNumber || "",
          bIdx === 0 ? linkValue : "",
        ];
        row.height = 20;
        row.eachCell((cell, colNum) => {
          cell.font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };
          cell.border = THIN_BORDER;
          cell.alignment = { vertical: "middle", horizontal: colNum === 1 ? "center" : "left" };
          if (colNum === 6 && bIdx === 0) {
            cell.font = { name: "Calibri", size: 10, color: { argb: "FF0066CC" }, underline: true };
            cell.alignment = { vertical: "middle", horizontal: "center" };
          }
        });
      });
    }
  });

  // ==========================================
  // SHEET 2..N: Dedicated Company Worksheets
  // ==========================================
  companies.forEach((comp) => {
    const sheetName = companySheetMap.get(String(comp.id));
    const compRecords = transactionsByCompany
      ? transactionsByCompany(comp)
      : records.filter((r) => {
          const recCompId = r[companyField] || r.companyNameId || r.companyId || r.company?.id;
          return String(recCompId) === String(comp.id);
        });

    const ws = workbook.addWorksheet(sheetName, {
      views: [{ showGridLines: true }],
    });

    // Row 1: Company Title & Navigation link back to Directory
    const titleRow = ws.getRow(1);
    titleRow.height = 26;
    titleRow.getCell(1).value = comp.businessEntity || comp.name || comp.code || "Company Register";
    titleRow.getCell(1).font = { name: "Calibri", size: 12, bold: true, color: { argb: "FF0F172A" } };
    titleRow.getCell(1).alignment = { vertical: "middle", horizontal: "left" };

    // Back to Directory link in top-right cell
    const returnColIndex = Math.max(finalHeaders.length, 7);
    const returnCell = titleRow.getCell(returnColIndex);
    returnCell.value = {
      text: "← Back to COMPANY Directory",
      hyperlink: "#'COMPANY'!A1",
      tooltip: "Return to Master Company Directory",
    };
    returnCell.font = { name: "Calibri", size: 10, color: { argb: "FF0066CC" }, underline: true, bold: true };
    returnCell.alignment = { vertical: "middle", horizontal: "right" };

    // Row 2: Headers
    const headerRow = ws.getRow(2);
    headerRow.values = finalHeaders;
    headerRow.height = 24;
    headerRow.eachCell((cell) => {
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF1F5F9" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = THIN_BORDER;
    });

    let rowIdx = 3;

    if (compRecords.length === 0) {
      const emptyRow = ws.getRow(rowIdx++);
      emptyRow.height = 20;
      emptyRow.getCell(1).value = "No records found for this company";
      emptyRow.getCell(1).font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF64748B" } };
      emptyRow.getCell(1).border = THIN_BORDER;
    } else {
      compRecords.forEach((rec) => {
        const rowVals = finalMapRow(rec, comp);
        const dataRow = ws.getRow(rowIdx++);
        dataRow.values = rowVals;
        dataRow.height = 20;

        // Check if NOT CLEARED
        const statusVal = finalStatusCol >= 0 ? String(rowVals[finalStatusCol] || "").toUpperCase() : "";
        const isNotCleared = statusVal.includes("NOT CLEARED") || statusVal.includes("NOTCLEARED");
        const isCleared = statusVal.includes("CLEARED") && !isNotCleared;

        dataRow.eachCell((cell, colNum) => {
          const col0Idx = colNum - 1;
          cell.font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };
          cell.border = THIN_BORDER;
          cell.alignment = { vertical: "middle", horizontal: "left" };

          // Format numbers
          if (finalAmountCols.includes(col0Idx)) {
            const num = Number(cell.value);
            if (!isNaN(num)) {
              cell.value = num;
              cell.numFmt = "#,##0.00";
              cell.alignment = { vertical: "middle", horizontal: "right" };
            }
          }

          // Center dates & codes
          if (col0Idx === 0 || col0Idx === 1 || col0Idx === 2 || col0Idx === 3 || col0Idx === 5 || col0Idx === 6 || col0Idx === 10) {
            cell.alignment = { vertical: "middle", horizontal: "center" };
          }

          // Status cell styling
          if (col0Idx === finalStatusCol) {
            cell.alignment = { vertical: "middle", horizontal: "center" };
            if (isNotCleared) {
              cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFDC2626" } };
            } else if (isCleared) {
              cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF16A34A" } };
            }
          }

          // Apply slight red background tint if NOT CLEARED
          if (isNotCleared) {
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFFFF1F2" }, // Soft rose tint
            };
          }
        });
      });

      // Bottom Totals Row
      if (computeTotals) {
        const totalVals = computeTotals(compRecords);
        if (totalVals && Array.isArray(totalVals)) {
          const totRow = ws.getRow(rowIdx++);
          totRow.values = totalVals;
          totRow.height = 22;

          totRow.eachCell((cell, colNum) => {
            const col0Idx = colNum - 1;
            cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
            cell.fill = {
              type: "pattern",
              pattern: "solid",
              fgColor: { argb: "FFF8FAFC" },
            };
            cell.border = TOTAL_BORDER;

            if (finalAmountCols.includes(col0Idx)) {
              const num = Number(cell.value);
              if (!isNaN(num)) {
                cell.value = num;
                cell.numFmt = "#,##0.00";
                cell.alignment = { vertical: "middle", horizontal: "right" };
              }
            } else if (col0Idx === 0) {
              cell.alignment = { vertical: "middle", horizontal: "left" };
            } else {
              cell.alignment = { vertical: "middle", horizontal: "center" };
            }
          });
        }
      }
    }

    // Auto-fit column widths with sane minimums
    ws.columns.forEach((col, cIdx) => {
      let maxLen = finalHeaders[cIdx] ? String(finalHeaders[cIdx]).length : 10;
      col.eachCell({ includeEmpty: false }, (cell) => {
        const len = cell.value ? String(cell.value.text || cell.value).length : 0;
        if (len > maxLen) maxLen = len;
      });
      col.width = Math.max(maxLen + 3, 11);
    });
  });

  // Export workbook
  const safeFilename = filename.endsWith(".xlsx") ? filename : `${filename.replace(/\.csv$/, "")}.xlsx`;
  await downloadWorkbook(workbook, safeFilename);
}

/**
 * Exports a single data table into a formatted Excel (.xlsx) file.
 */
export async function exportSingleTableToExcel({
  filename = "Export.xlsx",
  sheetName = "Data",
  title = "",
  headers = [],
  rows = [],
  totals = null,
  amountColIndices = null,
  statusColIndex = undefined,
}) {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet(sanitizeSheetName(sheetName), {
    views: [{ showGridLines: true }],
  });

  const finalAmountCols = (amountColIndices && Array.isArray(amountColIndices) && amountColIndices.length > 0)
    ? amountColIndices
    : headers
        .map((h, i) => {
          const lower = String(h).toLowerCase();
          return (lower.includes("amount") || lower.includes("balance") || lower.includes("settlement") || lower === "cleared") ? i : -1;
        })
        .filter((i) => i !== -1);

  const finalStatusCol = (statusColIndex !== undefined && statusColIndex >= 0)
    ? statusColIndex
    : headers.findIndex((h) => String(h).toLowerCase().includes("status"));

  let curRow = 1;

  // Title Banner (optional)
  if (title) {
    const titleRow = ws.getRow(curRow++);
    titleRow.values = [title];
    titleRow.height = 24;
    titleRow.getCell(1).font = { name: "Calibri", size: 12, bold: true, color: { argb: "FF0F172A" } };
    titleRow.getCell(1).alignment = { vertical: "middle", horizontal: "left" };
  }

  // Header Row
  const headerRow = ws.getRow(curRow++);
  headerRow.values = headers;
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF1F5F9" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = THIN_BORDER;
  });

  // Data Rows
  rows.forEach((rowVals) => {
    const dataRow = ws.getRow(curRow++);
    dataRow.values = rowVals;
    dataRow.height = 20;

    const statusVal = finalStatusCol >= 0 ? String(rowVals[finalStatusCol] || "").toUpperCase() : "";
    const isNotCleared = statusVal.includes("NOT CLEARED") || statusVal.includes("NOTCLEARED");
    const isCleared = statusVal.includes("CLEARED") && !isNotCleared;

    dataRow.eachCell((cell, colNum) => {
      const col0Idx = colNum - 1;
      cell.font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: "middle", horizontal: "left" };

      if (finalAmountCols.includes(col0Idx)) {
        const num = Number(cell.value);
        if (!isNaN(num)) {
          cell.value = num;
          cell.numFmt = "#,##0.00";
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      }

      if (col0Idx === finalStatusCol) {
        cell.alignment = { vertical: "middle", horizontal: "center" };
        if (isNotCleared) {
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFDC2626" } };
        } else if (isCleared) {
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF16A34A" } };
        }
      }

      if (isNotCleared) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFFF1F2" },
        };
      }
    });
  });

  // Totals Row
  if (totals && Array.isArray(totals)) {
    const totRow = ws.getRow(curRow++);
    totRow.values = totals;
    totRow.height = 22;

    totRow.eachCell((cell, colNum) => {
      const col0Idx = colNum - 1;
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF8FAFC" },
      };
      cell.border = TOTAL_BORDER;

      if (finalAmountCols.includes(col0Idx)) {
        const num = Number(cell.value);
        if (!isNaN(num)) {
          cell.value = num;
          cell.numFmt = "#,##0.00";
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      } else if (col0Idx === 0) {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      }
    });
  }

  // Auto column widths
  ws.columns.forEach((col, cIdx) => {
    let maxLen = headers[cIdx] ? String(headers[cIdx]).length : 10;
    col.eachCell({ includeEmpty: false }, (cell) => {
      const len = cell.value ? String(cell.value.text || cell.value).length : 0;
      if (len > maxLen) maxLen = len;
    });
    col.width = Math.max(maxLen + 3, 11);
  });

  await downloadWorkbook(workbook, filename);
}

/**
 * Exports a Grouped Consolidated Register to Excel that matches the UI design:
 * - Amber Company Section Header Rows spanning the width
 * - Transaction rows with soft rose tint for un-cleared items
 * - Distinct Subtotal Row per company with CDC & PDC totals (or company subtotals)
 * - Blank row spacing between company groups
 * - Grand Total row at the bottom with double-line border
 */
export async function exportGroupedConsolidatedTableToExcel({
  filename = "Consolidated_Register.xlsx",
  sheetName = "Consolidated",
  title = "Consolidated Register",
  headers = [],
  groups = [], // Array of { companyName, companyCode, records, subtotalValues, cdcPdcText }
  mapRecordToRow = (r) => [],
  grandTotals = null,
  amountColIndices = [],
  statusColIndex = undefined,
  cdcPdcColIndex = undefined, // Column index where CDC/PDC breakdown belongs (e.g. 6 for Cheques)
  isRowUncleared = undefined, // Optional fallback function (rec, rowVals) => boolean
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Falcon Cashflow Management";
  workbook.created = new Date();

  const ws = workbook.addWorksheet(sanitizeSheetName(sheetName), {
    views: [{ showGridLines: true }],
  });

  const totalCols = headers.length;
  let curRow = 1;

  // Title Row
  const titleRow = ws.getRow(curRow++);
  titleRow.getCell(1).value = title;
  titleRow.getCell(1).font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF0F172A" } };
  titleRow.height = 28;

  // Header Row
  const headerRow = ws.getRow(curRow++);
  headerRow.values = headers;
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF1F5F9" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = THIN_BORDER;
  });

  // Iterate over each Company Group
  groups.forEach((group) => {
    // 1. Company Section Header Row (Warm Amber / Gold Theme)
    const compHeaderRow = ws.getRow(curRow++);
    compHeaderRow.height = 24;
    const compTitle = `${group.companyName || group.companyCode || "Company"}${group.companyCode ? ` (${group.companyCode})` : ""} - ${group.records?.length || 0} Records`;
    compHeaderRow.getCell(1).value = compTitle;
    ws.mergeCells(compHeaderRow.number, 1, compHeaderRow.number, totalCols);

    compHeaderRow.getCell(1).font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF78350F" } };
    compHeaderRow.getCell(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFEF3C7" }, // Amber-100 tint
    };
    compHeaderRow.getCell(1).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    compHeaderRow.getCell(1).border = {
      top: { style: "medium", color: { argb: "FFF59E0B" } },
      bottom: { style: "thin", color: { argb: "FFFCD34D" } },
      left: { style: "thick", color: { argb: "FFC88A35" } },
      right: { style: "thin", color: { argb: "FFFCD34D" } },
    };

    // 2. Data Rows
    (group.records || []).forEach((rec) => {
      const rowVals = mapRecordToRow(rec, group);
      const dataRow = ws.getRow(curRow++);
      dataRow.values = rowVals;
      dataRow.height = 20;

      let isNotCleared = false;
      let isCleared = false;
      if (statusColIndex !== undefined && statusColIndex >= 0) {
        const statusVal = String(rowVals[statusColIndex] || "").toUpperCase();
        isNotCleared = statusVal.includes("NOT CLEARED") || statusVal.includes("NOTCLEARED");
        isCleared = statusVal.includes("CLEARED") && !isNotCleared;
      } else if (typeof isRowUncleared === "function") {
        isNotCleared = isRowUncleared(rec, rowVals);
        isCleared = !isNotCleared;
      }

      dataRow.eachCell((cell, colNum) => {
        const col0Idx = colNum - 1;
        cell.font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };
        cell.border = THIN_BORDER;
        cell.alignment = { vertical: "middle", horizontal: "left" };

        if (amountColIndices.includes(col0Idx)) {
          const num = Number(cell.value);
          if (!isNaN(num) && cell.value !== "" && cell.value !== null) {
            cell.value = num;
            cell.numFmt = "#,##0.00";
            cell.alignment = { vertical: "middle", horizontal: "right" };
          } else {
            cell.alignment = { vertical: "middle", horizontal: "right" };
          }
        } else if (col0Idx === statusColIndex) {
          cell.alignment = { vertical: "middle", horizontal: "center" };
          if (isNotCleared) {
            cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFDC2626" } };
          } else if (isCleared) {
            cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF16A34A" } };
          }
        }

        if (isNotCleared) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFFFF1F2" },
          };
        }
      });
    });

    // 3. Company Subtotal Row
    if (group.subtotalValues && Array.isArray(group.subtotalValues)) {
      const subRow = ws.getRow(curRow++);
      subRow.values = group.subtotalValues;
      subRow.height = group.cdcPdcText ? 30 : 22; // Taller if displaying stacked CDC/PDC

      subRow.eachCell((cell, colNum) => {
        const col0Idx = colNum - 1;
        cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF1F5F9" }, // Stone-100 solid subtotal background
        };
        cell.border = {
          top: { style: "thin", color: { argb: "FFCBD5E1" } },
          bottom: { style: "medium", color: { argb: "FF94A3B8" } },
          left: { style: "thin", color: { argb: "FFE2E8F0" } },
          right: { style: "thin", color: { argb: "FFE2E8F0" } },
        };

        if (amountColIndices.includes(col0Idx)) {
          const num = Number(cell.value);
          if (!isNaN(num) && cell.value !== "" && cell.value !== null) {
            cell.value = num;
            cell.numFmt = "#,##0.00";
            cell.alignment = { vertical: "middle", horizontal: "right" };
          } else {
            cell.alignment = { vertical: "middle", horizontal: "right" };
          }
        } else if (col0Idx === cdcPdcColIndex && group.cdcPdcText) {
          cell.value = group.cdcPdcText;
          cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
          cell.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF334155" } };
        } else if (col0Idx === 0) {
          cell.alignment = { vertical: "middle", horizontal: "left" };
        } else {
          cell.alignment = { vertical: "middle", horizontal: "center" };
        }
      });
    }

    // 4. Blank spacer row between company sections
    const spacerRow = ws.getRow(curRow++);
    spacerRow.height = 14;
  });

  // Grand Total Row
  if (grandTotals && (Array.isArray(grandTotals) || (grandTotals.values && Array.isArray(grandTotals.values)))) {
    const totRow = ws.getRow(curRow++);
    const totValues = Array.isArray(grandTotals) ? grandTotals : grandTotals.values;
    totRow.values = totValues;
    totRow.height = grandTotals.cdcPdcText ? 32 : 24;

    totRow.eachCell((cell, colNum) => {
      const col0Idx = colNum - 1;
      cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE2E8F0" },
      };
      cell.border = TOTAL_BORDER;

      if (amountColIndices.includes(col0Idx)) {
        const num = Number(cell.value);
        if (!isNaN(num) && cell.value !== "" && cell.value !== null) {
          cell.value = num;
          cell.numFmt = "#,##0.00";
          cell.alignment = { vertical: "middle", horizontal: "right" };
        } else {
          cell.alignment = { vertical: "middle", horizontal: "right" };
        }
      } else if (col0Idx === cdcPdcColIndex && grandTotals.cdcPdcText) {
        cell.value = grandTotals.cdcPdcText;
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
        cell.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF0F172A" } };
      } else if (col0Idx === 0) {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      }
    });
  }

  // Auto column widths
  ws.columns.forEach((col, cIdx) => {
    let maxLen = headers[cIdx] ? String(headers[cIdx]).length : 10;
    col.eachCell({ includeEmpty: false }, (cell) => {
      const val = cell.value?.text || cell.value;
      if (val) {
        const len = String(val).split("\n")[0].length;
        if (len > maxLen) maxLen = len;
      }
    });
    col.width = Math.max(maxLen + 4, 12);
  });

  await downloadWorkbook(workbook, filename);
}

/**
 * Exports Manager Daily Cash Report with exact 2-tier table headers:
 * - Row 1 has merged headers for non-grouped columns and "TOTAL OUTFLOW" / "TOTAL INFLOW" spanning groups
 * - Row 2 has subheaders under "TOTAL OUTFLOW" and "TOTAL INFLOW"
 * - Grouped companies with vertical merging for CODE and BUSINESS ENTITY
 * - Grand Totals row at the bottom with double-underline accounting formatting
 */
export async function exportDailyCashReportToExcel({
  filename = "Daily_Cash_Report.xlsx",
  sheetName = "Daily Cash Report",
  title = "Falcon Group - Daily Cash Report",
  groupedCompanies = [],
  rows = [],
  grandTotals = {},
  numericFieldKeys = [],
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Falcon Cashflow Management";
  workbook.created = new Date();

  const ws = workbook.addWorksheet(sanitizeSheetName(sheetName), {
    views: [{ showGridLines: true }],
  });

  let curRow = 1;

  // Title Banner
  if (title) {
    const titleRow = ws.getRow(curRow++);
    titleRow.height = 28;
    titleRow.getCell(1).value = title;
    titleRow.getCell(1).font = { name: "Calibri", size: 13, bold: true, color: { argb: "FF0F172A" } };
    titleRow.getCell(1).alignment = { vertical: "middle", horizontal: "left", indent: 1 };
    ws.mergeCells(1, 1, 1, 24);
  }

  // Header Rows: r1 (Row 2), r2 (Row 3)
  const r1 = curRow;
  const r2 = curRow + 1;
  curRow += 2;

  const headerRow1 = ws.getRow(r1);
  const headerRow2 = ws.getRow(r2);
  headerRow1.height = 26;
  headerRow2.height = 28;

  // 1. Column labels
  ws.getCell(r1, 1).value = "CODE";
  ws.mergeCells(r1, 1, r2, 1);

  ws.getCell(r1, 2).value = "BUSINESS ENTITY";
  ws.mergeCells(r1, 2, r2, 2);

  ws.getCell(r1, 3).value = "BANK";
  ws.mergeCells(r1, 3, r2, 3);

  ws.getCell(r1, 4).value = "BALANCE AS PER GL";
  ws.mergeCells(r1, 4, r2, 4);

  ws.getCell(r1, 5).value = "BALANCE AS PER BANK";
  ws.mergeCells(r1, 5, r2, 5);

  ws.getCell(r1, 6).value = "DIFFERENCE";
  ws.mergeCells(r1, 6, r2, 6);

  // 2. TOTAL OUTFLOW grouped heading (Cols 7-13)
  ws.getCell(r1, 7).value = "TOTAL OUTFLOW";
  ws.mergeCells(r1, 7, r1, 13);
  ws.getCell(r2, 7).value = "CDC ISSUED";
  ws.getCell(r2, 8).value = "SI / AUTO DEBIT";
  ws.getCell(r2, 9).value = "TT TRANSFER";
  ws.getCell(r2, 10).value = "TOTAL OF CDC, SI & TT";
  ws.getCell(r2, 11).value = "PDC ISSUED";
  ws.getCell(r2, 12).value = "IC PAYMENT";
  ws.getCell(r2, 13).value = "TOTAL OUTFLOW";

  // 3. TOTAL INFLOW grouped heading (Cols 14-18)
  ws.getCell(r1, 14).value = "TOTAL INFLOW";
  ws.mergeCells(r1, 14, r1, 18);
  ws.getCell(r2, 14).value = "CDC RECEIVED";
  ws.getCell(r2, 15).value = "PDC RECEIVED";
  ws.getCell(r2, 16).value = "COLLECTION";
  ws.getCell(r2, 17).value = "IC RECEIPT";
  ws.getCell(r2, 18).value = "TOTAL INFLOW";

  // 4. Position columns (Cols 19-24)
  ws.getCell(r1, 19).value = "BANK POSITION BEFORE PDC & IC SETTLEMENT";
  ws.mergeCells(r1, 19, r2, 19);

  ws.getCell(r1, 20).value = "BANK POSITION AFTER PDC & IC SETTLEMENT";
  ws.mergeCells(r1, 20, r2, 20);

  ws.getCell(r1, 21).value = "PROJECTED PAYMENTS";
  ws.mergeCells(r1, 21, r2, 21);

  ws.getCell(r1, 22).value = "PROJECTED SALARY PAYMENTS";
  ws.mergeCells(r1, 22, r2, 22);

  ws.getCell(r1, 23).value = "PROJECTED RECEIPTS";
  ws.mergeCells(r1, 23, r2, 23);

  ws.getCell(r1, 24).value = "TOTAL PROJECTED BANK POSITION";
  ws.mergeCells(r1, 24, r2, 24);

  // Apply styles & fills across all 24 columns on both header rows
  for (let c = 1; c <= 24; c++) {
    const c1 = ws.getCell(r1, c);
    const c2 = ws.getCell(r2, c);

    [c1, c2].forEach((cell) => {
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    });

    if (c >= 7 && c <= 13) {
      // Outflow styling (rose theme)
      c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEE2E2" } };
      c1.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF9F1239" } };

      c2.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: c === 13 ? "FFFDA4AF" : c === 10 ? "FFFECDD3" : "FFFFF1F2" },
      };
      c2.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF881337" } };
    } else if (c >= 14 && c <= 18) {
      // Inflow styling (emerald theme)
      c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFD1FAE5" } };
      c1.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF065F46" } };

      c2.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: c === 18 ? "FFA7F3D0" : "FFF0FDF4" },
      };
      c2.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FF065F46" } };
    } else if (c === 24) {
      // Highlight Projected Bank Position (amber theme)
      c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
      c1.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: "FF78350F" } };
      c2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
      c2.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: "FF78350F" } };
    } else {
      // Slate standard headers
      c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
      c1.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: "FF0F172A" } };
      c2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
      c2.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: "FF0F172A" } };
    }
  }

  // Render Data Rows (by grouped company if available, or flat rows)
  if (groupedCompanies && groupedCompanies.length > 0) {
    groupedCompanies.forEach((group) => {
      const startRow = curRow;
      const groupRows = group.rows || [];

      groupRows.forEach((row) => {
        const dataRow = ws.getRow(curRow++);
        dataRow.height = 20;

        // Col 1: CODE
        dataRow.getCell(1).value = row.code || group.code || "";
        dataRow.getCell(1).border = THIN_BORDER;
        dataRow.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
        dataRow.getCell(1).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };

        // Col 2: BUSINESS ENTITY
        dataRow.getCell(2).value = row.businessEntity || row.company || group.companyName || "";
        dataRow.getCell(2).border = THIN_BORDER;
        dataRow.getCell(2).alignment = { vertical: "middle", horizontal: "left" };
        dataRow.getCell(2).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1E293B" } };

        // Col 3: BANK
        dataRow.getCell(3).value = row.bank || "—";
        dataRow.getCell(3).border = THIN_BORDER;
        dataRow.getCell(3).alignment = { vertical: "middle", horizontal: "left" };
        dataRow.getCell(3).font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };

        // Cols 4 to 24: numeric fields
        numericFieldKeys.forEach((k, kIdx) => {
          const colIdx = kIdx + 4;
          const cell = dataRow.getCell(colIdx);
          cell.border = THIN_BORDER;
          const rawVal = row[k];

          if (rawVal === null || rawVal === undefined || rawVal === "" || isNaN(Number(rawVal))) {
            cell.value = "-";
            cell.alignment = { vertical: "middle", horizontal: "center" };
            cell.font = { name: "Calibri", size: 10, color: { argb: "FF94A3B8" } };
          } else {
            const num = Number(rawVal);
            cell.value = num;
            cell.numFmt = '#,##0.00;[Red](#,##0.00);"-"';
            cell.alignment = { vertical: "middle", horizontal: "right" };
            if (num < 0) {
              cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFDC2626" } };
              cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF1F2" } };
            } else {
              cell.font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };
            }
          }
        });
      });

      // Merge CODE and BUSINESS ENTITY vertically if the company has multiple bank accounts
      if (groupRows.length > 1) {
        ws.mergeCells(startRow, 1, curRow - 1, 1);
        ws.mergeCells(startRow, 2, curRow - 1, 2);
      }
    });
  } else if (rows && rows.length > 0) {
    rows.forEach((rowVals) => {
      const dataRow = ws.getRow(curRow++);
      dataRow.height = 20;
      rowVals.forEach((val, cIdx) => {
        const colNum = cIdx + 1;
        const cell = dataRow.getCell(colNum);
        cell.border = THIN_BORDER;
        if (colNum <= 3) {
          cell.value = val;
          cell.alignment = { vertical: "middle", horizontal: colNum === 1 ? "center" : "left" };
          cell.font = { name: "Calibri", size: 10, bold: colNum <= 2, color: { argb: "FF0F172A" } };
        } else {
          if (val === null || val === undefined || val === "" || isNaN(Number(val))) {
            cell.value = "-";
            cell.alignment = { vertical: "middle", horizontal: "center" };
            cell.font = { name: "Calibri", size: 10, color: { argb: "FF94A3B8" } };
          } else {
            const num = Number(val);
            cell.value = num;
            cell.numFmt = '#,##0.00;[Red](#,##0.00);"-"';
            cell.alignment = { vertical: "middle", horizontal: "right" };
            if (num < 0) {
              cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFDC2626" } };
              cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFF1F2" } };
            } else {
              cell.font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };
            }
          }
        }
      });
    });
  }

  // Grand Total Row
  if (grandTotals) {
    const totRow = ws.getRow(curRow++);
    totRow.height = 24;

    ws.mergeCells(totRow.number, 1, totRow.number, 3);
    const labelCell = totRow.getCell(1);
    labelCell.value = "GRAND TOTAL";
    labelCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
    labelCell.alignment = { vertical: "middle", horizontal: "center" };
    labelCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };

    for (let c = 1; c <= 3; c++) {
      totRow.getCell(c).border = TOTAL_BORDER;
    }

    numericFieldKeys.forEach((k, kIdx) => {
      const colIdx = kIdx + 4;
      const cell = totRow.getCell(colIdx);
      const val = grandTotals[k] ?? 0;
      const num = Number(val) || 0;
      cell.value = num;
      cell.numFmt = '#,##0.00;[Red](#,##0.00);"-"';
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      cell.border = TOTAL_BORDER;
      cell.alignment = { vertical: "middle", horizontal: "right" };
    });
  }

  // Column Widths
  const colWidths = [
    12, // CODE
    30, // BUSINESS ENTITY
    26, // BANK
    18, // BALANCE AS PER GL
    18, // BALANCE AS PER BANK
    15, // DIFFERENCE
    15, 16, 15, 18, 15, 15, 17, // TOTAL OUTFLOW cols (7-13)
    15, 15, 15, 15, 16, // TOTAL INFLOW cols (14-18)
    20, // BANK POSITION BEFORE PDC & IC SETTLEMENT
    20, // BANK POSITION AFTER PDC & IC SETTLEMENT
    18, // PROJECTED PAYMENTS
    20, // PROJECTED SALARY PAYMENTS
    18, // PROJECTED RECEIPTS
    22, // TOTAL PROJECTED BANK POSITION
  ];

  colWidths.forEach((w, idx) => {
    ws.getColumn(idx + 1).width = w;
  });

  await downloadWorkbook(workbook, filename);
}

/**
 * Backwards compatible flat CSV export.
 */
export function exportTableToCsv({ filename, headers = [], rows = [], totals = null }) {
  const lines = [];
  lines.push(headers.map(escapeCsvCell).join(","));
  rows.forEach((row) => {
    lines.push(row.map(escapeCsvCell).join(","));
  });
  if (totals && Array.isArray(totals)) {
    lines.push(totals.map(escapeCsvCell).join(","));
  }
  const csvContent = lines.join("\r\n");
  downloadCsv(filename, csvContent);
}
