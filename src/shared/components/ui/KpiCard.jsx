import { isValidElement } from "react";
import { cn } from "../../utils/cn";

function renderIcon(IconComp, className) {
  if (!IconComp) return null;
  if (isValidElement(IconComp)) return IconComp;
  return <IconComp className={className} />;
}

/**
 * Color preset configurations for KpiCard
 */
const COLOR_PRESETS = {
  gold: {
    borderAccent: "border-t-[#C88A35]",
    title: "text-stone-500 dark:text-stone-400",
    value: "text-stone-900 dark:text-stone-100",
    iconBg: "bg-amber-500/10 dark:bg-amber-400/10",
    iconText: "text-[#C88A35] dark:text-[#E4BA7C]",
  },
  green: {
    borderAccent: "border-t-emerald-500",
    title: "text-emerald-700 dark:text-emerald-400",
    value: "text-[#059669] dark:text-emerald-400",
    iconBg: "bg-emerald-500/10 dark:bg-emerald-400/10",
    iconText: "text-[#059669] dark:text-emerald-400",
  },
  emerald: {
    borderAccent: "border-t-emerald-500",
    title: "text-emerald-700 dark:text-emerald-400",
    value: "text-[#059669] dark:text-emerald-400",
    iconBg: "bg-emerald-500/10 dark:bg-emerald-400/10",
    iconText: "text-[#059669] dark:text-emerald-400",
  },
  amber: {
    borderAccent: "border-t-amber-500",
    title: "text-amber-700 dark:text-amber-400",
    value: "text-[#D97706] dark:text-amber-400",
    iconBg: "bg-amber-500/10 dark:bg-amber-400/10",
    iconText: "text-[#D97706] dark:text-amber-400",
  },
  red: {
    borderAccent: "border-t-rose-500",
    title: "text-rose-700 dark:text-rose-400",
    value: "text-[#DC2626] dark:text-rose-400",
    iconBg: "bg-rose-500/10 dark:bg-rose-400/10",
    iconText: "text-[#DC2626] dark:text-rose-400",
  },
  rose: {
    borderAccent: "border-t-rose-500",
    title: "text-rose-700 dark:text-rose-400",
    value: "text-[#DC2626] dark:text-rose-400",
    iconBg: "bg-rose-500/10 dark:bg-rose-400/10",
    iconText: "text-[#DC2626] dark:text-rose-400",
  },
  blue: {
    borderAccent: "border-t-blue-500",
    title: "text-stone-500 dark:text-stone-400",
    value: "text-stone-900 dark:text-stone-100",
    iconBg: "bg-blue-500/10 dark:bg-blue-400/10",
    iconText: "text-blue-600 dark:text-blue-400",
  },
  stone: {
    borderAccent: "border-t-stone-400 dark:border-t-stone-600",
    title: "text-stone-500 dark:text-stone-400",
    value: "text-stone-900 dark:text-stone-100",
    iconBg: "bg-stone-500/10 dark:bg-stone-400/10",
    iconText: "text-stone-600 dark:text-stone-300",
  },
};

const BADGE_COLORS = {
  green: "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/60",
  emerald: "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/60",
  amber: "text-amber-800 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800",
  red: "text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800",
  blue: "text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800",
  gold: "text-[#C88A35] bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800",
  stone: "text-stone-600 dark:text-stone-400 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700",
};

/**
 * Reusable Data-Rich KPI Metric Card with Border Accents, Tinted Badges, and Hover Elevation
 */
export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "gold", // Preset: "gold" | "green" | "emerald" | "amber" | "red" | "rose" | "blue" | "stone"

  // Custom Color Overrides
  borderAccentColor, // e.g. "border-t-[#C88A35]" or "border-t-emerald-500"
  bgColor, // e.g. "bg-white dark:bg-[#141923]" or custom background
  titleColor, // e.g. "text-stone-500 dark:text-stone-400"
  valueColor, // e.g. "text-[#059669] dark:text-emerald-400"
  iconBgColor, // e.g. "bg-amber-500/10"
  iconColor, // e.g. "text-[#C88A35]"

  // Badge properties
  badge,
  badgeText,
  badgeColor = "green",
  badgeIcon: BadgeIcon,

  // Optional Sleek Progress Bar (for ratios / percentages)
  progress, // number 0 - 100
  progressGradient = "from-[#C88A35] to-emerald-500",

  // Custom Extra Elements
  children,
  className,
  onClick,
}) {
  const preset = COLOR_PRESETS[color] || COLOR_PRESETS.gold;

  const appliedBorderAccent = borderAccentColor || preset.borderAccent;
  const appliedTitleColor = titleColor || preset.title;
  const appliedValueColor = valueColor || preset.value;
  const appliedIconBg = iconBgColor || preset.iconBg;
  const appliedIconColor = iconColor || preset.iconText;
  const appliedBg = bgColor || "bg-white dark:bg-[#141923]";

  return (
    <div
      onClick={onClick}
      className={cn(
        "p-4 rounded-xl border border-[#E6E4DD] dark:border-[#262E3F] border-t-2 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between",
        appliedBorderAccent,
        appliedBg,
        onClick && "cursor-pointer",
        className
      )}
    >
      <div>
        {/* Header: Title & Tinted Icon Badge */}
        <div className="flex items-center justify-between mb-2">
          <span className={cn("text-[11px] font-bold uppercase tracking-wider", appliedTitleColor)}>
            {title}
          </span>
          {Icon && (
            <div className={cn("p-2 rounded-lg transition-colors", appliedIconBg, appliedIconColor)}>
              {renderIcon(Icon, "h-4 w-4")}
            </div>
          )}
        </div>

        {/* Main Value */}
        <div className="flex items-baseline justify-between">
          <p className={cn("text-xl font-bold tabular-nums tracking-tight", appliedValueColor)}>
            {value}
          </p>
        </div>
      </div>

      {/* Progress Bar (if provided) */}
      {typeof progress === "number" && (
        <div className="w-full bg-stone-100 dark:bg-stone-800 rounded-full h-2 mt-2.5 overflow-hidden">
          <div
            className={cn("bg-gradient-to-r h-2 rounded-full transition-all duration-500", progressGradient)}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}

      {/* Subtitle & Badge Footer */}
      {(subtitle || badgeText || badge || children) && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          {subtitle && (
            <p className="text-[11px] text-stone-400 dark:text-stone-500 truncate">
              {subtitle}
            </p>
          )}

          {badgeText && (
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0",
                BADGE_COLORS[badgeColor] || BADGE_COLORS.green
              )}
            >
              {renderIcon(BadgeIcon, "h-3 w-3")}
              <span>{badgeText}</span>
            </span>
          )}

          {badge}
          {children}
        </div>
      )}
    </div>
  );
}
