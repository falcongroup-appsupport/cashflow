/**
 * Column definitions and configurations for the Daily Cash Report
 */

export const OUTFLOW_COLUMNS = [
  { key: "cdcIssued", label: "CDC ISSUED", minWidth: "min-w-[120px]", editable: false, isSubtotal: false },
  { key: "siAutoDebit", label: "SI /AUTO DEBIT", minWidth: "min-w-[125px]", editable: true, isSubtotal: false },
  { key: "ttTransfer", label: "TT TRANSFER", minWidth: "min-w-[120px]", editable: false, isSubtotal: false },
  { key: "totalCdcSiTt", label: "TOTAL OF CDC,SI &TT", minWidth: "min-w-[145px]", editable: false, isSubtotal: true },
  { key: "pdcIssued", label: "PDC ISSUED", minWidth: "min-w-[120px]", editable: false, isSubtotal: false },
  { key: "icPayment", label: "IC PAYMENT", minWidth: "min-w-[120px]", editable: false, isSubtotal: false },
  { key: "totalOutflow", label: "TOTAL OUTFLOW", minWidth: "min-w-[135px]", editable: false, isTotal: true },
];

export const INFLOW_COLUMNS = [
  { key: "cdcReceived", label: "CDC RECEIVED", minWidth: "min-w-[120px]", editable: true, isSubtotal: false },
  { key: "pdcReceived", label: "PDC RECEIVED", minWidth: "min-w-[120px]", editable: true, isSubtotal: false },
  { key: "collection", label: "COLLECTION", minWidth: "min-w-[120px]", editable: true, isSubtotal: false },
  { key: "icReceipt", label: "IC RECEIPT", minWidth: "min-w-[120px]", editable: false, isSubtotal: false },
  { key: "totalInflow", label: "TOTAL", minWidth: "min-w-[130px]", editable: false, isTotal: true },
];

export const RECONCILIATION_COLUMNS = [
  { key: "glAmount", label: "BALANCE AS PER GL", minWidth: "min-w-[150px]" },
  { key: "asPerBankAmount", label: "BALANCE AS PER BANK", minWidth: "min-w-[155px]" },
  { key: "difference", label: "DIFFERENCE", minWidth: "min-w-[130px]", isDiff: true },
];

export const POSITION_COLUMNS = [
  { key: "bankPositionBeforeSettlement", label: "BANK POSITION BEFORE PDC & IC SETTLEMENT", minWidth: "min-w-[170px]", bold: true },
  { key: "bankPositionAfterSettlement", label: "BANK POSITION AFTER PDC & IC SETTLEMENT", minWidth: "min-w-[170px]", bold: true, borderRight: "border-r-2 border-stone-300" },
  { key: "projectedPayments", label: "PROJECTED PAYMENTS", minWidth: "min-w-[150px]", editable: true },
  { key: "projectedSalaryPayments", label: "PROJECTED SALARY PAYMENTS", minWidth: "min-w-[175px]" },
  { key: "projectedReceipts", label: "PROJECTED RECEIPTS", minWidth: "min-w-[150px]", editable: true },
  { key: "totalProjectedBankPosition", label: "TOTAL PROJECTED BANK POSITION", minWidth: "min-w-[185px]", highlight: true, bold: true },
];

export const EDITABLE_FIELD_KEYS = [
  "siAutoDebit",
  "cdcReceived",
  "pdcReceived",
  "collection",
  "projectedPayments",
  "projectedReceipts",
];

export const EXCEL_EXPORT_HEADERS = [
  "CODE",
  "BUSINESS ENTITY",
  "BANK",
  "BALANCE AS PER GL",
  "BALANCE AS PER BANK",
  "DIFFERENCE",
  "CDC ISSUED",
  "SI / AUTO DEBIT",
  "TT TRANSFER",
  "TOTAL OF CDC, SI & TT",
  "PDC ISSUED",
  "IC PAYMENT",
  "TOTAL OUTFLOW",
  "CDC RECEIVED",
  "PDC RECEIVED",
  "COLLECTION",
  "IC RECEIPT",
  "TOTAL INFLOW",
  "BANK POSITION BEFORE PDC & IC SETTLEMENT",
  "BANK POSITION AFTER PDC & IC SETTLEMENT",
  "PROJECTED PAYMENTS",
  "PROJECTED SALARY PAYMENTS",
  "PROJECTED RECEIPTS",
  "TOTAL PROJECTED BANK POSITION",
];

export const ALL_NUMERIC_FIELD_KEYS = [
  "glAmount",
  "asPerBankAmount",
  "difference",
  "cdcIssued",
  "siAutoDebit",
  "ttTransfer",
  "totalCdcSiTt",
  "pdcIssued",
  "icPayment",
  "totalOutflow",
  "cdcReceived",
  "pdcReceived",
  "collection",
  "icReceipt",
  "totalInflow",
  "bankPositionBeforeSettlement",
  "bankPositionAfterSettlement",
  "projectedPayments",
  "projectedSalaryPayments",
  "projectedReceipts",
  "totalProjectedBankPosition",
];
