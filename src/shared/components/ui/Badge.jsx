import { cn } from "../../utils/cn";

const badgeVariants = {
  // Cleared / Success (Green)
  cleared: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60",
  success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60",
  reconciled: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60",
  active: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60",

  // Not Cleared / Uncleared / Danger (Red)
  uncleared: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/60",
  not_cleared: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/60",
  danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/60",
  unbalanced: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/60",
  error: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200/80 dark:border-rose-800/60",

  // PDC (Post-Dated Cheque)
  pdc: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/60",

  // CDC (Current-Dated Cheque)
  cdc: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/60",

  // Warning (Amber)
  warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/80 dark:border-amber-800/60",
  pending: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/80 dark:border-amber-800/60",

  // Neutral / Bronze
  bronze: "bg-[#FAF5EE] dark:bg-[#2C241B] text-[#C88A35] dark:text-[#E4BA7C] border-[#DFC49E]/70 dark:border-[#52412B]",
  neutral: "bg-stone-50 dark:bg-stone-800/60 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700",
};

const dotColors = {
  cleared: "bg-emerald-500",
  success: "bg-emerald-500",
  reconciled: "bg-emerald-500",
  active: "bg-emerald-500",

  uncleared: "bg-rose-500",
  not_cleared: "bg-rose-500",
  danger: "bg-rose-500",
  unbalanced: "bg-rose-500",
  error: "bg-rose-500",

  pdc: "bg-purple-500",
  cdc: "bg-blue-500",

  warning: "bg-amber-500",
  pending: "bg-amber-500",
  bronze: "bg-[#C88A35]",
  neutral: "bg-stone-400",
};

export function Badge({ children, variant = "neutral", className, dot = true, icon: Icon }) {
  const normVariant = String(variant).toLowerCase().replace(/[-\s]/g, "_");
  const vClass = badgeVariants[normVariant] || badgeVariants.neutral;
  const dColor = dotColors[normVariant] || dotColors.neutral;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border tracking-wide transition-colors select-none",
        vClass,
        className
      )}
    >
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full shrink-0", dColor)}
          aria-hidden="true"
        />
      )}
      {Icon && <Icon className="h-3 w-3 shrink-0" />}
      <span>{children}</span>
    </span>
  );
}
