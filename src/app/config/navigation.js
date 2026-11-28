import {
  CreditCard,
  ArrowLeftRight,
  CalendarClock,
  Send,
  Scale,
  Building,
} from "lucide-react";

export const ACCOUNTANT_NAV_ITEMS = [
  {
    to: "/cheques",
    label: "Cheque Register",
    icon: CreditCard,
    description: "Post-dated and current-dated cheques tracking",
  },
  {
    to: "/ic-settlement",
    label: "IC Settlement",
    icon: ArrowLeftRight,
    description: "Inter-company settlements and transfers",
  },
  {
    to: "/si-auto-debit",
    label: "SI Auto Debit",
    icon: CalendarClock,
    description: "Standing instructions and vehicle loans",
  },
  {
    to: "/tt-register",
    label: "TT Register",
    icon: Send,
    description: "Telegraphic transfers and BPV tracking",
  },
  {
    to: "/gl-bank-balance",
    label: "GL & Bank Balance",
    icon: Scale,
    description: "General ledger vs bank reconciliation",
  },
  {
    to: "/register-master",
    label: "Register Master",
    icon: Building,
    description: "Companies and bank accounts master directory",
  },
];
