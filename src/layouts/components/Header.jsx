import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Bell,
  ChevronRight,
  Clock,
  AlertCircle,
  CalendarClock,
  X,
  ExternalLink,
  FileCheck2,
  Volume2,
  VolumeX,
  Play,
  Check,
  ArrowLeft,
  SlidersHorizontal,
  Speech,
  Megaphone,
} from "lucide-react";
import { useTheme } from "../../shared/context/ThemeContext";
import { useNotifications } from "../../shared/context/NotificationContext";
import { useAuth } from "../../modules/auth/hooks/useAuth";
import { formatCurrency } from "../../shared/utils/formatCurrency";

export function Header({
  title,
  breadcrumbs = ["Cash Flow Modules"],
  onMenuClick,
  collapsed,
  onToggleCollapse,
}) {
  const { isDark, toggleTheme } = useTheme();
  const { user, isManager, role } = useAuth();
  const userIsManager = isManager || String(role || user?.role || "").toUpperCase() === "MANAGER";

  const {
    notifications,
    siNotifications = [],
    approvalNotifications = [],
    unreadCount,
    approvalCount = 0,
    siCount = 0,
    playBellSound,
    soundOptions = [],
    selectedSoundId = "classic_bell",
    changeSound,
    playSound,
    voiceAnnouncementEnabled = true,
    toggleVoiceAnnouncement,
    testVoiceAnnouncement,
  } = useNotifications();

  const [showNotifications, setShowNotifications] = useState(false);
  const [showSoundSettings, setShowSoundSettings] = useState(false);
  const [activeTab, setActiveTab] = useState("all"); // "all" | "approvals" | "si"
  const notificationRef = useRef(null);

  // Set default tab when opened
  useEffect(() => {
    if (showNotifications) {
      setShowSoundSettings(false);
      if (userIsManager && approvalCount > 0 && siCount === 0) {
        setActiveTab("approvals");
      } else if (siCount > 0 && approvalCount === 0) {
        setActiveTab("si");
      } else {
        setActiveTab("all");
      }
    }
  }, [showNotifications, userIsManager, approvalCount, siCount]);

  // Close notifications popover on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter notifications according to active tab
  const displayedNotifications =
    activeTab === "approvals"
      ? approvalNotifications
      : activeTab === "si"
      ? siNotifications
      : notifications;

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E6E4DD] dark:border-[#262E3F] bg-white dark:bg-[#141923] px-4 sm:px-6 z-20 transition-colors duration-200">
      {/* Left: Collapse Button & Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile menu trigger */}
        <button
          onClick={onMenuClick}
          className="rounded-md p-1.5 text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 lg:hidden cursor-pointer"
          aria-label="Open sidebar menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop collapse toggle */}
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex rounded-md p-1.5 text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>

        <div className="h-5 w-[1px] bg-stone-200 dark:bg-stone-700 hidden lg:block" />

        {/* Breadcrumbs Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 text-xs truncate">
          {breadcrumbs.map((crumb, idx) => (
            <div key={idx} className="flex items-center gap-1.5 sm:gap-2">
              {idx > 0 && (
                <ChevronRight className="h-3.5 w-3.5 text-stone-400 dark:text-stone-600 shrink-0" />
              )}
              <span
                className={
                  idx === breadcrumbs.length - 1
                    ? "font-bold text-stone-900 dark:text-stone-100 text-sm sm:text-base truncate"
                    : "font-medium text-stone-500 dark:text-stone-400 hidden sm:inline truncate"
                }
              >
                {crumb}
              </span>
            </div>
          ))}
          {title && !breadcrumbs.includes(title) && (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <ChevronRight className="h-3.5 w-3.5 text-stone-400 dark:text-stone-600 shrink-0" />
              <span className="font-bold text-stone-900 dark:text-stone-100 text-sm sm:text-base truncate">
                {title}
              </span>
            </div>
          )}
        </nav>
      </div>

      {/* Right: Notifications, Theme Toggle */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Notifications Popover */}
        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => setShowNotifications((prev) => !prev)}
            type="button"
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer border border-transparent hover:border-stone-200 dark:border-stone-700"
            title={unreadCount > 0 ? `${unreadCount} auto debit alerts` : "Notifications"}
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 px-1 items-center justify-center rounded-full bg-rose-600 text-white text-[10px] font-extrabold ring-2 ring-white dark:ring-[#141923] animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white dark:bg-[#191F2B] border border-stone-200 dark:border-stone-700 shadow-xl z-50 p-4 animate-in fade-in zoom-in-95 duration-150">
              {/* Sound Selection Panel (Commented out for now) */}
              {/*
              {showSoundSettings ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-stone-100 dark:border-stone-800">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setShowSoundSettings(false)}
                        className="p-1 -ml-1 rounded text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                        title="Back to notifications"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100">
                        Notification Sound
                      </h4>
                    </div>
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                    Choose your preferred chime. Click any option to select and preview its synthesized sound:
                  </p>
                  <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                    {soundOptions.map((opt) => (
                      <div key={opt.id} ...>...</div>
                    ))}
                  </div>
                </div>
              ) : null}
              */}

              {/* Notifications Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100">
                    Notifications
                  </h4>
                  {unreadCount > 0 ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                      {unreadCount} Active
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      Up to Date
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {/* Sound selection option commented out */}
                  {/*
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSoundSettings(true);
                    }}
                    title="Change notification sound options"
                    className="p-1 rounded text-stone-400 hover:text-[#C88A35] hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </button>
                  */}

                  {/* Manual Sound Test Icon (Ascending Melody) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playBellSound?.();
                    }}
                    title="Test notification chime (Ascending Melody)"
                    className="p-1.5 rounded-lg text-stone-500 hover:text-[#C88A35] hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>

                  {/* Test Voice Announcement */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      testVoiceAnnouncement?.();
                    }}
                    title="Test spoken notification voice alert (SI Auto Debit)"
                    className="p-1.5 rounded-lg text-stone-500 hover:text-[#C88A35] hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    <Speech className="h-4 w-4" />
                  </button>

                  {/* Voice Announcement Enable/Disable Toggle */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleVoiceAnnouncement?.();
                    }}
                    title={
                      voiceAnnouncementEnabled
                        ? "Spoken voice alerts enabled for SI Auto Debit (Click to mute voice)"
                        : "Spoken voice alerts muted (Click to enable)"
                    }
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      voiceAnnouncementEnabled
                        ? "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                        : "text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                    }`}
                  >
                    <Megaphone className={`h-4 w-4 ${!voiceAnnouncementEnabled ? "opacity-35" : ""}`} />
                  </button>

                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

                  {/* Category Tabs if user is Manager */}
                  {userIsManager && (
                    <div className="flex items-center gap-1 mt-2.5 p-1 bg-stone-100 dark:bg-stone-800/60 rounded-lg text-xs">
                      <button
                        onClick={() => setActiveTab("all")}
                        className={`flex-1 py-1 px-2 rounded-md font-semibold text-center transition-all cursor-pointer ${
                          activeTab === "all"
                            ? "bg-white dark:bg-[#141923] text-stone-900 dark:text-white shadow-2xs"
                            : "text-stone-600 dark:text-stone-400 hover:text-stone-900"
                        }`}
                      >
                        All ({unreadCount})
                      </button>
                      <button
                        onClick={() => setActiveTab("approvals")}
                        className={`flex-1 py-1 px-2 rounded-md font-semibold text-center transition-all cursor-pointer ${
                          activeTab === "approvals"
                            ? "bg-white dark:bg-[#141923] text-[#C88A35] shadow-2xs font-bold"
                            : "text-stone-600 dark:text-stone-400 hover:text-stone-900"
                        }`}
                      >
                        Approvals ({approvalCount})
                      </button>
                      <button
                        onClick={() => setActiveTab("si")}
                        className={`flex-1 py-1 px-2 rounded-md font-semibold text-center transition-all cursor-pointer ${
                          activeTab === "si"
                            ? "bg-white dark:bg-[#141923] text-stone-900 dark:text-white shadow-2xs"
                            : "text-stone-600 dark:text-stone-400 hover:text-stone-900"
                        }`}
                      >
                        Auto Debit ({siCount})
                      </button>
                    </div>
                  )}

                  {/* Notification List */}
                  <div className="mt-3 space-y-2 max-h-80 overflow-y-auto pr-1">
                    {displayedNotifications.length === 0 ? (
                      <div className="py-6 text-center text-xs text-stone-500 dark:text-stone-400">
                        <CalendarClock className="h-8 w-8 mx-auto text-stone-400 mb-2 opacity-60" />
                        <p className="font-medium">No pending alerts</p>
                        <p className="text-[11px] text-stone-400 mt-0.5">Everything is up to date.</p>
                      </div>
                    ) : (
                      displayedNotifications.map((n) => {
                        // Check if it's an Approval notification
                        if (n.category === "approval") {
                          const isNew = n.status === "NEW";
                          const isModified = n.status === "MODIFIED";
                          const isDeleted = n.status === "DELETED";

                          const borderClass = isNew
                            ? "bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-900/40 hover:bg-emerald-100/70"
                            : isModified
                            ? "bg-amber-50/80 dark:bg-amber-950/25 border-amber-200 dark:border-amber-900/40 hover:bg-amber-100/70"
                            : "bg-rose-50/80 dark:bg-rose-950/25 border-rose-200 dark:border-rose-900/40 hover:bg-rose-100/70";

                          const badgeClass = isNew
                            ? "bg-emerald-600 text-white"
                            : isModified
                            ? "bg-amber-500 text-white"
                            : "bg-rose-600 text-white";

                          return (
                            <Link
                              key={n.id}
                              to={n.link || (n.module === "TT" ? "/tt-register" : "/cheques")}
                              onClick={() => setShowNotifications(false)}
                              className={`block p-2.5 rounded-lg border text-left transition-all hover:scale-[1.01] ${borderClass}`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <FileCheck2 className="h-3.5 w-3.5 text-[#C88A35] shrink-0" />
                                  <span className="font-bold text-xs text-stone-900 dark:text-stone-100 truncate">
                                    {n.title}
                                  </span>
                                </div>
                                <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0 ${badgeClass}`}>
                                  {n.status}
                                </span>
                              </div>
                              <div className="mt-1 flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-300">
                                <span className="font-mono font-bold text-stone-800 dark:text-stone-200 truncate">
                                  {n.docNo}
                                </span>
                                <span className="font-mono font-bold text-stone-900 dark:text-white">
                                  {formatCurrency(n.amount)}
                                </span>
                              </div>
                              <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 flex items-center justify-between gap-2 border-t border-stone-100 dark:border-stone-800/60 pt-1">
                                <span className="font-semibold text-stone-700 dark:text-stone-300 truncate max-w-[200px]" title={n.company}>
                                  {n.company}
                                </span>
                                {n.bank ? (
                                  <span className="shrink-0 text-stone-600 dark:text-stone-400 font-mono text-[10px] bg-stone-100 dark:bg-stone-800 px-1.5 py-0.5 rounded border border-stone-200/80 dark:border-stone-700">
                                    {n.bank}
                                  </span>
                                ) : null}
                              </div>
                            </Link>
                          );
                        }

                        // Otherwise SI Auto Debit notification
                        const isToday = n.type === "emi_today";
                        const isMaturityToday = n.type === "maturity_today";

                        return (
                          <Link
                            key={n.id}
                            to="/si-auto-debit"
                            onClick={() => setShowNotifications(false)}
                            className={`block p-2.5 rounded-lg border text-left transition-all hover:scale-[1.01] ${
                              isToday || isMaturityToday
                                ? "bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/50 hover:bg-rose-100/70"
                                : "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/50 hover:bg-amber-100/70"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5">
                                {isToday || isMaturityToday ? (
                                  <AlertCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                                ) : (
                                  <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                )}
                                <span
                                  className={`font-bold text-xs ${
                                    isToday || isMaturityToday
                                      ? "text-rose-900 dark:text-rose-200"
                                      : "text-amber-900 dark:text-amber-200"
                                  }`}
                                >
                                  {n.title}
                                </span>
                              </div>
                              <span
                                className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded font-mono ${
                                  isToday || isMaturityToday
                                    ? "bg-rose-600 text-white"
                                    : "bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-100"
                                }`}
                              >
                                {isToday || isMaturityToday ? "TODAY" : `${n.daysPending}d left`}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-300">
                              <span className="font-medium truncate max-w-[180px]">{n.loanName}</span>
                              <span className="font-mono font-bold text-stone-900 dark:text-stone-100">
                                {formatCurrency(n.amount)}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[10px] text-stone-500 dark:text-stone-400">
                              Debit from: <span className="font-medium">{n.bank}</span>
                            </div>
                          </Link>
                        );
                      })
                    )}
                  </div>

                  {/* Popover Footer Links */}
                  <div className="mt-3 pt-2.5 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs">
                    {userIsManager && approvalCount > 0 ? (
                      <Link
                        to="/manager-dashboard"
                        onClick={() => setShowNotifications(false)}
                        className="font-bold text-[#C88A35] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Manager Approvals ({approvalCount})</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : (
                      /* Sound Settings link commented out for now */
                      /*
                      <button
                        onClick={() => setShowSoundSettings(true)}
                        className="text-stone-500 hover:text-[#C88A35] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        <span>Sound Settings</span>
                      </button>
                      */
                      <span className="text-[11px] text-stone-400">Audio: Ascending Melody</span>
                    )}
                    <Link
                      to="/si-auto-debit"
                      onClick={() => setShowNotifications(false)}
                      className="font-medium text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 inline-flex items-center gap-1"
                    >
                      <span>SI Auto Debit</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
              </div>
            )}
          </div>

        {/* Light / Dark Mode Toggle */}
        <button
          onClick={toggleTheme}
          type="button"
          aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="p-2 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer border border-transparent hover:border-stone-200 dark:border-stone-700"
        >
          {isDark ? (
            <Sun className="h-5 w-5 text-[#F2D39F] animate-in spin-in-90 duration-200" />
          ) : (
            <Moon className="h-5 w-5 text-stone-600 animate-in spin-in-90 duration-200" />
          )}
        </button>
      </div>
    </header>
  );
}
export default Header;
