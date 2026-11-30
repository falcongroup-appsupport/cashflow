import { useState, useMemo, useEffect, useCallback, memo, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  X,
  Car,
  CreditCard,
  Volume2,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useNotifications } from "../../../shared/context/NotificationContext";
import { useMasterData } from "../../../shared/context/MasterDataContext";
import { formatCurrency } from "../../../shared/utils/formatCurrency";
import { speakAnnouncement } from "../../../shared/utils/voiceAnnouncement";
import { cn } from "../../../shared/utils/cn";

// Staggered slide-in keyframes style injected once
const CARD_ANIMATION_CSS = `
  @keyframes cardSlideInRight {
    0% {
      opacity: 0;
      transform: translateX(60px);
    }
    100% {
      opacity: 1;
      transform: translateX(0);
    }
  }
`;

/**
 * Individual Reminder Card Component (Shared between Inline Feed & Drawer)
 */
const ReminderCard = memo(function ReminderCard({
  notif,
  index,
  compName,
  isOpen,
  isInline = false,
  onCardClick,
  onSpeak,
}) {
  const isToday = notif.type === "emi_today";
  const isMatured = notif.type === "maturity_today";

  // Card theme config
  const theme = isToday
    ? {
        border:
          "border-rose-300 dark:border-rose-900/60 ring-1 ring-rose-400/20 hover:border-rose-400 hover:ring-rose-400/40",
        bg: "bg-gradient-to-b from-rose-50/70 to-white dark:from-rose-950/20 dark:to-[#191F2B]",
        badge:
          "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
        amountColor: "text-rose-600 dark:text-rose-400",
      }
    : isMatured
      ? {
          border:
            "border-purple-300 dark:border-purple-900/60 hover:border-purple-400",
          bg: "bg-gradient-to-b from-purple-50/70 to-white dark:from-purple-950/20 dark:to-[#191F2B]",
          badge:
            "bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
          amountColor: "text-purple-600 dark:text-purple-400",
        }
      : {
          border:
            "border-amber-200 dark:border-amber-900/60 hover:border-[#C88A35]/60 hover:ring-1 hover:ring-[#C88A35]/30",
          bg: "bg-gradient-to-b from-amber-50/60 to-white dark:from-amber-950/20 dark:to-[#191F2B]",
          badge:
            "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
          amountColor: "text-[#C88A35]",
        };

  const animationStyle = isInline
    ? undefined
    : isOpen
      ? {
          animation: "cardSlideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) both",
          animationDelay: `${200 + index * 75}ms`,
        }
      : undefined;

  return (
    <div
      onClick={onCardClick}
      style={animationStyle}
      className={cn(
        "group/card relative rounded-xl p-3.5 border transition-all duration-200 shadow-2xs space-y-2.5 cursor-pointer hover:-translate-y-0.5 hover:shadow-md",
        theme.bg,
        theme.border,
      )}
      title="Click to open in SI Auto-Debit Register"
    >
      {/* Priority Badge & Entity Header */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border flex items-center gap-1",
            theme.badge,
          )}
        >
          {isToday ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
              CLEARANCE TODAY
            </>
          ) : isMatured ? (
            "✦ LOAN MATURED TODAY"
          ) : (
            `⏱ DUE IN ${notif.daysPending} DAYS`
          )}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
            {compName}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-stone-400 group-hover/card:text-[#C88A35] transition-colors" />
        </div>
      </div>

      {/* Vehicle Agreement Title & Context */}
      <div>
        <div className="flex items-center gap-1.5">
          <Car className="h-4 w-4 text-stone-500 shrink-0" />
          <h4 className="text-xs font-bold text-stone-900 dark:text-white truncate group-hover/card:text-[#C88A35] transition-colors">
            {notif.loanName}
          </h4>
        </div>

        <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
          {isToday ? (
            <span>
              Payment reminder: Auto-debit of{" "}
              <strong className={cn(theme.amountColor, "font-mono")}>
                {formatCurrency(notif.amount)}
              </strong>{" "}
              will deduct from clearing bank today.
            </span>
          ) : isMatured ? (
            <span>
              Final maturity reached! Principal of{" "}
              <strong className={cn(theme.amountColor, "font-mono")}>
                {formatCurrency(notif.amount)}
              </strong>{" "}
              cleared.
            </span>
          ) : (
            <span>
              Upcoming commitment: Installment of{" "}
              <strong className={cn(theme.amountColor, "font-mono")}>
                {formatCurrency(notif.amount)}
              </strong>{" "}
              will deduct in {notif.daysPending} days.
            </span>
          )}
        </p>
      </div>

      {/* Clearing Bank & Amount Box */}
      <div className="p-2 rounded-lg bg-stone-100/70 dark:bg-stone-900/80 border border-stone-200 dark:border-stone-800 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-1.5 truncate">
          <CreditCard className="h-3.5 w-3.5 text-stone-400 shrink-0" />
          <span className="font-semibold text-stone-800 dark:text-stone-200 truncate">
            {notif.bank}
          </span>
        </div>
        <span className="font-mono font-extrabold text-stone-900 dark:text-white shrink-0">
          {formatCurrency(notif.amount)}
        </span>
      </div>

      {/* Card Actions: Announcement speaker */}
      <div className="flex items-center justify-between pt-1 text-xs">
        <span className="text-[10px] text-stone-400 group-hover/card:text-stone-600 dark:group-hover/card:text-stone-300 font-medium transition-colors">
          Click card to view details →
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSpeak(
              `Reminder: Standing instruction payment for ${notif.loanName} is due ${
                isToday ? "today" : `in ${notif.daysPending} days`
              }.`,
            );
          }}
          className="flex items-center gap-1 px-2 py-1 rounded-md text-stone-500 hover:text-[#C88A35] hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer text-[11px]"
          title="Speak this reminder aloud"
        >
          <Volume2 className="h-3.5 w-3.5" />
          <span>Announce</span>
        </button>
      </div>
    </div>
  );
});

/**
 * Main SI Auto-Debit Reminder Drawer & Trigger
 */
export function SiAutoDebitReminderDrawer() {
  const navigate = useNavigate();
  const scrollContainerRef = useRef(null);

  const { loans = [], siNotifications = [] } = useNotifications();
  const { getCompanyName, getCompanyCode } = useMasterData();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true); // Inline cards visibility under tab
  const [filter, setFilter] = useState("active"); // "active" | "today" | "soon"

  // Smooth horizontal scroll handler
  const scrollHorizontally = (offset) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  // Quick lookup map for loans O(1)
  const loansMap = useMemo(() => {
    const map = new Map();
    loans.forEach((loan) => {
      map.set(String(loan.id), loan);
    });
    return map;
  }, [loans]);

  // Keyboard escape listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Scroll lock with restoration
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const handleSpeak = useCallback((text) => {
    speakAnnouncement(text);
  }, []);

  const handleCardClick = useCallback(() => {
    setIsOpen(false);
    navigate("/si-auto-debit");
  }, [navigate]);

  // Partition notifications
  const dueToday = useMemo(
    () => siNotifications.filter((n) => n.type === "emi_today"),
    [siNotifications],
  );
  const dueSoon = useMemo(
    () => siNotifications.filter((n) => n.type === "emi_soon"),
    [siNotifications],
  );

  // Sorted list for inline cards under the reminder tab (due today first, then soon)
  const sortedInlineNotifications = useMemo(() => {
    return [...siNotifications].sort((a, b) => {
      if (a.type === "emi_today" && b.type !== "emi_today") return -1;
      if (b.type === "emi_today" && a.type !== "emi_today") return 1;
      if (a.type === "maturity_today" && b.type !== "maturity_today") return -1;
      if (b.type === "maturity_today" && a.type !== "maturity_today") return 1;
      return (Number(a.daysPending) || 0) - (Number(b.daysPending) || 0);
    });
  }, [siNotifications]);

  // Filtered list for the slide-out drawer
  const displayedReminders = useMemo(() => {
    if (filter === "today") return dueToday;
    if (filter === "soon") return dueSoon;
    return siNotifications;
  }, [filter, dueToday, dueSoon, siNotifications]);

  const hasUrgentToday = dueToday.length > 0;
  const unreadTotal = siNotifications.length;

  return (
    <>
      <style>{CARD_ANIMATION_CSS}</style>

      {/* ========================================================================= */}
      {/* 1. EDGE REMINDER TAB & INLINE CARDS (Situated between Header and Table) */}
      {/* ========================================================================= */}
      <div className="w-full space-y-3">
        {/* The Reminder Tab Header Bar */}
        <div
          className={cn(
            "w-full group relative flex flex-col sm:flex-row sm:items-center sm:justify-between px-4 py-3 rounded-xl border shadow-xs transition-all duration-200 select-none gap-3 sm:gap-0",
            hasUrgentToday
              ? "bg-gradient-to-r from-rose-50/90 via-white to-rose-50/50 dark:from-rose-950/25 dark:via-[#141923] dark:to-rose-950/10 border-rose-300 dark:border-rose-900/60 hover:border-rose-400 hover:shadow-md"
              : unreadTotal > 0
                ? "bg-gradient-to-r from-amber-50/90 via-white to-amber-50/40 dark:from-amber-950/20 dark:via-[#141923] dark:to-transparent border-amber-200 dark:border-amber-900/50 hover:border-amber-300 hover:shadow-md"
                : "bg-white dark:bg-[#141923] border-stone-200 dark:border-stone-800 hover:border-stone-300 hover:shadow-xs",
          )}
        >
          {/* Left: Icon & Summary (Clickable to toggle inline cards) */}
          <div
            onClick={() => unreadTotal > 0 && setIsExpanded((prev) => !prev)}
            className={cn(
              "flex items-center gap-3",
              unreadTotal > 0 ? "cursor-pointer" : "cursor-default",
            )}
            title={
              unreadTotal > 0
                ? isExpanded
                  ? "Click to collapse cards"
                  : "Click to view cards"
                : undefined
            }
          >
            <div
              className={cn(
                "relative h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
                hasUrgentToday
                  ? "bg-rose-500 text-white shadow-rose-200 shadow-sm"
                  : unreadTotal > 0
                    ? "bg-[#C88A35] text-white shadow-amber-200 shadow-sm"
                    : "bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400",
              )}
            >
              <Bell className="h-4 w-4" />
              {hasUrgentToday && (
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-600 ring-2 ring-white dark:ring-stone-900" />
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-900 dark:text-white uppercase tracking-wider">
                  SI Auto-Debit Reminders
                </span>
                {unreadTotal > 0 ? (
                  <span
                    className={cn(
                      "text-[10px] font-extrabold px-2 py-0.5 rounded-full font-mono uppercase tracking-wider",
                      hasUrgentToday
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border border-rose-300 dark:border-rose-800"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800",
                    )}
                  >
                    {hasUrgentToday
                      ? `${dueToday.length} Due Today`
                      : `${unreadTotal} Pending`}
                  </span>
                ) : (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-mono">
                    All Clear
                  </span>
                )}
              </div>

              <span className="text-xs text-stone-500 dark:text-stone-400 hidden sm:inline">
                {hasUrgentToday
                  ? "Standing instruction installments scheduled for auto-debit from clearing accounts today."
                  : unreadTotal > 0
                    ? "Upcoming installments and vehicle loan clearance dates across company accounts."
                    : "All standing instruction debits and vehicle loans are verified and up to date."}
              </span>
            </div>
          </div>

          {/* Right: Actions (Horizontal Scroll Arrows, Expand/Collapse & Open Drawer) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Horizontal Scroll Navigation Arrows (visible when more than 1 item) */}
            {unreadTotal > 1 && isExpanded && (
              <div className="flex items-center gap-0.5 border border-stone-200 dark:border-stone-700 rounded-lg p-0.5 bg-white/70 dark:bg-[#141923]/70 shadow-2xs">
                <button
                  type="button"
                  onClick={() => scrollHorizontally(-380)}
                  className="p-1 rounded text-stone-500 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                  title="Scroll reminders left"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollHorizontally(380)}
                  className="p-1 rounded text-stone-500 hover:text-stone-900 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                  title="Scroll reminders right"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {unreadTotal > 0 && (
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white/70 dark:bg-[#141923]/70 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 flex items-center gap-1 transition-colors cursor-pointer"
                title={
                  isExpanded ? "Collapse inline cards" : "Expand inline cards"
                }
              >
                <span>
                  {isExpanded ? "Hide Cards" : `Show Cards (${unreadTotal})`}
                </span>
                {isExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="text-xs font-bold text-[#C88A35] hover:text-[#a66f28] flex items-center gap-1 transition-colors cursor-pointer px-2 py-1 rounded-lg hover:bg-[#C88A35]/10"
              title="Open full reminder drawer"
            >
              <span>View Drawer</span>
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        {/* 2. REMINDER CARDS UNDER TAB (Single-Row Horizontal Scroll) */}
        {unreadTotal > 0 && isExpanded && (
          <div
            ref={scrollContainerRef}
            className="grid grid-flow-col auto-cols-[310px] sm:auto-cols-[360px] md:auto-cols-[380px] gap-3 pb-2 pt-0.5 overflow-x-auto scroll-smooth transition-all duration-200 animate-in fade-in slide-in-from-top-2"
          >
            {sortedInlineNotifications.map((notif, index) => {
              const matchedLoan =
                loansMap.get(String(notif.loanId || notif.id)) || {};
              const compId =
                matchedLoan.companyNameId ||
                matchedLoan.companyId ||
                notif.companyNameId;
              const compName =
                (getCompanyCode ? getCompanyCode(compId) : null) ||
                (getCompanyName ? getCompanyName(compId) : null) ||
                (compId ? `Entity #${compId}` : "Entity");

              return (
                <ReminderCard
                  key={`inline-${notif.id}`}
                  notif={notif}
                  index={index}
                  compName={compName}
                  isOpen={true}
                  isInline={true}
                  onCardClick={handleCardClick}
                  onSpeak={handleSpeak}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. FULLSCREEN BACKDROP & SLIDE-OUT DRAWER VIA PORTAL */}
      {/* ========================================================================= */}
      {createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="SI Auto-Debit Reminders"
          className={cn(
            "fixed inset-0 z-[9999] transition-[visibility] duration-300",
            isOpen
              ? "visible pointer-events-auto"
              : "invisible pointer-events-none",
          )}
          aria-hidden={!isOpen}
        >
          {/* Full Screen Backdrop Shadow */}
          <div
            onClick={() => setIsOpen(false)}
            className={cn(
              "fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ease-in-out",
              isOpen ? "opacity-100" : "opacity-0",
            )}
          />

          {/* Full Height Slide-Out Sidebar */}
          <div
            className={cn(
              "fixed top-0 bottom-0 right-0 h-screen w-full sm:w-[480px] bg-white dark:bg-[#141923] shadow-2xl flex flex-col z-[10000] border-l border-stone-200 dark:border-stone-800 transition-transform duration-300 ease-in-out",
              isOpen ? "translate-x-0" : "translate-x-full",
            )}
          >
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-stone-200 dark:border-stone-800 bg-[#FAF9F5] dark:bg-[#0E131C] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-white dark:bg-[#191F2B] border border-stone-200 dark:border-stone-700 flex items-center justify-center text-[#C88A35] shadow-2xs">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900 dark:text-white tracking-tight flex items-center gap-2">
                    SI Auto-Debit Reminders
                    {unreadTotal > 0 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-mono">
                        {unreadTotal}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    Payment clearance & vehicle loan schedule reminders
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                title="Close Reminders (Esc)"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="px-5 pt-3 pb-2.5 flex items-center gap-2 text-xs font-medium border-b border-stone-100 dark:border-stone-800/80 bg-stone-50/50 dark:bg-[#191F2B]/30 shrink-0">
              {[
                {
                  id: "active",
                  label: `All Reminders (${siNotifications.length})`,
                  countColor: "",
                },
                {
                  id: "today",
                  label: `Due Today (${dueToday.length})`,
                  isToday: true,
                },
                {
                  id: "soon",
                  label: `Upcoming 1–5d (${dueSoon.length})`,
                  isSoon: true,
                },
              ].map((tab) => {
                const isSelected = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg transition-colors cursor-pointer font-semibold flex items-center gap-1.5",
                      isSelected
                        ? tab.isToday
                          ? "bg-rose-600 text-white shadow-2xs"
                          : tab.isSoon
                            ? "bg-amber-600 text-white shadow-2xs"
                            : "bg-[#1E1C1A] dark:bg-[#C88A35] text-white dark:text-stone-950 shadow-2xs"
                        : "text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800",
                    )}
                  >
                    {tab.isToday && (
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Drawer Body: Reminder Cards Feed */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
              {displayedReminders.length === 0 ? (
                <div className="p-8 text-center bg-[#FAF9F5] dark:bg-[#191F2B]/40 rounded-xl border border-stone-200 dark:border-stone-800 space-y-2 mt-4">
                  <ShieldCheck className="h-8 w-8 text-emerald-500 mx-auto" />
                  <h4 className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    No Reminders in this filter
                  </h4>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    All standing instruction debits under this category are
                    clear.
                  </p>
                </div>
              ) : (
                displayedReminders.map((notif, index) => {
                  const matchedLoan =
                    loansMap.get(String(notif.loanId || notif.id)) || {};
                  const compId =
                    matchedLoan.companyNameId ||
                    matchedLoan.companyId ||
                    notif.companyNameId;
                  const compName =
                    (getCompanyCode ? getCompanyCode(compId) : null) ||
                    (getCompanyName ? getCompanyName(compId) : null) ||
                    (compId ? `Entity #${compId}` : "Entity");

                  return (
                    <ReminderCard
                      key={`${notif.id}-${isOpen ? `open-${filter}` : "closed"}`}
                      notif={notif}
                      index={index}
                      compName={compName}
                      isOpen={isOpen}
                      isInline={false}
                      onCardClick={handleCardClick}
                      onSpeak={handleSpeak}
                    />
                  );
                })
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-3.5 border-t border-stone-200 dark:border-stone-800 bg-[#FAF9F5] dark:bg-[#0E131C] flex items-center justify-between text-xs shrink-0">
              <span className="text-stone-500 dark:text-stone-400 font-mono text-[11px]">
                {loans.length} agreements monitored in portfolio
              </span>
              <span className="text-[11px] font-medium text-stone-400 dark:text-stone-500">
                Clicking any card opens register
              </span>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
