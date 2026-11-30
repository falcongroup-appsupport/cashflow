import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { X, LogOut, User, ChevronRight, ShieldCheck, FileSpreadsheet, Users, Banknote } from "lucide-react";
import { cn } from "../../shared/utils/cn";
import { ACCOUNTANT_NAV_ITEMS } from "../../app/config/navigation";
import { useAuth } from "../../modules/auth/hooks/useAuth";
import logo from "../../assets/logo.png";

export function Sidebar({ collapsed, className }) {
  const { user, role, isManager, isAdmin, isManagement, logout } = useAuth();
  const roleUpper = String(role || user?.role || "").toUpperCase();
  const userIsManager = isManager || roleUpper === "MANAGER";
  const userIsAdmin = isAdmin || roleUpper === "ADMIN";
  const userIsManagement = isManagement || roleUpper === "MANAGEMENT";

  // Section title
  const portalLabel = userIsManagement
    ? "Executive Portal"
    : userIsAdmin
    ? "Admin Portal"
    : userIsManager
    ? "Manager Portal"
    : "Cash Flow Modules";

  return (
    <aside
      className={cn(
        "flex flex-col h-full bg-[#1E1C1A] text-[#BDB9B2] border-r border-[#2C2825] select-none",
        "transition-[width] duration-300 cubic-bezier(0.4, 0, 0.2, 1) will-change-[width]",
        collapsed ? "w-18" : "w-68",
        className
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          "flex items-center gap-3.5 px-4 h-20 border-b border-[#2C2825] shrink-0 overflow-hidden",
          collapsed && "justify-center px-0"
        )}
      >
        <img
          src={logo}
          alt="Falcon Group"
          className="h-11 sm:h-12 w-auto max-w-[46px] shrink-0 object-contain drop-shadow-[0_2px_10px_rgba(217,165,99,0.4)] transition-transform duration-300"
        />
        <div
          className={cn(
            "overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap",
            collapsed ? "w-0 opacity-0 -translate-x-3 pointer-events-none" : "w-auto opacity-100 translate-x-0"
          )}
        >
          <h1 className="font-bold text-base text-white tracking-tight truncate leading-tight">
            Falcon Group
          </h1>
          <p className="text-[11px] text-[#C88A35] font-bold tracking-wider uppercase mt-0.5">
            Cash Flow Portal
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto py-5 px-3 space-y-1.5 scroll-smooth overflow-x-hidden">
        <div
          className={cn(
            "px-3 overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap",
            collapsed ? "h-0 opacity-0 -translate-x-3 pb-0 pointer-events-none" : "h-auto opacity-100 translate-x-0 pb-2.5"
          )}
        >
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">
            {portalLabel}
          </span>
        </div>

        {/* ==========================================
            MANAGEMENT ROLE NAVIGATION:
            Only two options: Daily Cash Report & User Management
           ========================================== */}
        {userIsManagement ? (
          <>
            <NavLink
              to="/daily-cash-report"
              title={collapsed ? "Daily Cash Report" : undefined}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group relative mb-2",
                  collapsed ? "justify-center p-3" : "px-3.5 py-3",
                  isActive
                    ? "bg-gradient-to-r from-amber-600 to-amber-700 text-white font-bold shadow-md shadow-amber-900/30 ring-1 ring-amber-400/40"
                    : "text-amber-300/90 bg-amber-950/20 hover:bg-amber-900/30 hover:text-white border border-amber-800/30"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute left-0 top-1.5 bottom-1.5 w-1.5 rounded-r-md bg-white shadow-xs animate-in fade-in duration-200"
                      aria-hidden="true"
                    />
                  )}
                  <FileSpreadsheet
                    className={cn(
                      "h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
                      isActive
                        ? "text-white stroke-[2.2]"
                        : "text-amber-400 group-hover:text-white stroke-[1.8]"
                    )}
                  />
                  <span
                    className={cn(
                      "overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap text-sm tracking-tight",
                      isActive ? "text-white font-bold" : "text-amber-100 group-hover:text-white",
                      collapsed ? "w-0 opacity-0 -translate-x-3 pointer-events-none" : "w-auto opacity-100 translate-x-0"
                    )}
                  >
                    Daily Cash Report
                  </span>
                  {isActive && !collapsed && (
                    <ChevronRight
                      className="h-4.5 w-4.5 ml-auto text-white shrink-0 stroke-[2.5]"
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>

            <NavLink
              to="/user-management"
              title={collapsed ? "User Management" : undefined}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group relative mb-2",
                  collapsed ? "justify-center p-3" : "px-3.5 py-3",
                  isActive
                    ? "bg-gradient-to-r from-purple-600 to-indigo-700 text-white font-bold shadow-md shadow-purple-900/30 ring-1 ring-purple-400/40"
                    : "text-purple-300/90 bg-purple-950/20 hover:bg-purple-900/30 hover:text-white border border-purple-800/30"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute left-0 top-1.5 bottom-1.5 w-1.5 rounded-r-md bg-white shadow-xs animate-in fade-in duration-200"
                      aria-hidden="true"
                    />
                  )}
                  <Users
                    className={cn(
                      "h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
                      isActive
                        ? "text-white stroke-[2.2]"
                        : "text-purple-400 group-hover:text-white stroke-[1.8]"
                    )}
                  />
                  <span
                    className={cn(
                      "overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap text-sm tracking-tight",
                      isActive ? "text-white font-bold" : "text-purple-100 group-hover:text-white",
                      collapsed ? "w-0 opacity-0 -translate-x-3 pointer-events-none" : "w-auto opacity-100 translate-x-0"
                    )}
                  >
                    User Management
                  </span>
                  {isActive && !collapsed && (
                    <ChevronRight
                      className="h-4.5 w-4.5 ml-auto text-white shrink-0 stroke-[2.5]"
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>
          </>
        ) : (
          /* ==========================================
              ADMIN, MANAGER, & ACCOUNTANT NAVIGATION
             ========================================== */
          <>
            {/* Manager Dashboard (Prominent for Manager Role Only) */}
            {userIsManager && !userIsAdmin && (
              <NavLink
                to="/manager-dashboard"
                title={collapsed ? "Approval Dashboard" : undefined}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group relative mb-1.5",
                    collapsed ? "justify-center p-3" : "px-3.5 py-3",
                    isActive
                      ? "bg-gradient-to-r from-emerald-600 to-teal-700 text-white font-bold shadow-md shadow-emerald-900/30 ring-1 ring-emerald-400/40"
                      : "text-emerald-300/90 bg-emerald-950/20 hover:bg-emerald-900/30 hover:text-white border border-emerald-800/30"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute left-0 top-1.5 bottom-1.5 w-1.5 rounded-r-md bg-white shadow-xs animate-in fade-in duration-200"
                        aria-hidden="true"
                      />
                    )}
                    <ShieldCheck
                      className={cn(
                        "h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
                        isActive
                          ? "text-white stroke-[2.2]"
                          : "text-emerald-400 group-hover:text-white stroke-[1.8]"
                      )}
                    />
                    <span
                      className={cn(
                        "overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap text-sm tracking-tight",
                        isActive ? "text-white font-bold" : "text-emerald-100 group-hover:text-white",
                        collapsed ? "w-0 opacity-0 -translate-x-3 pointer-events-none" : "w-auto opacity-100 translate-x-0"
                      )}
                    >
                      Approval Dashboard
                    </span>
                    {isActive && !collapsed && (
                      <ChevronRight
                        className="h-4.5 w-4.5 ml-auto text-white shrink-0 stroke-[2.5]"
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            )}

            {/* User Management for Admin */}
            {userIsAdmin && (
              <NavLink
                to="/user-management"
                title={collapsed ? "User Management" : undefined}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group relative mb-2",
                    collapsed ? "justify-center p-3" : "px-3.5 py-3",
                    isActive
                      ? "bg-gradient-to-r from-purple-600 to-indigo-700 text-white font-bold shadow-md shadow-purple-900/30 ring-1 ring-purple-400/40"
                      : "text-purple-300/90 bg-purple-950/20 hover:bg-purple-900/30 hover:text-white border border-purple-800/30"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute left-0 top-1.5 bottom-1.5 w-1.5 rounded-r-md bg-white shadow-xs animate-in fade-in duration-200"
                        aria-hidden="true"
                      />
                    )}
                    <Users
                      className={cn(
                        "h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
                        isActive
                          ? "text-white stroke-[2.2]"
                          : "text-purple-400 group-hover:text-white stroke-[1.8]"
                      )}
                    />
                    <span
                      className={cn(
                        "overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap text-sm tracking-tight",
                        isActive ? "text-white font-bold" : "text-purple-100 group-hover:text-white",
                        collapsed ? "w-0 opacity-0 -translate-x-3 pointer-events-none" : "w-auto opacity-100 translate-x-0"
                      )}
                    >
                      User Management
                    </span>
                    {isActive && !collapsed && (
                      <ChevronRight
                        className="h-4.5 w-4.5 ml-auto text-white shrink-0 stroke-[2.5]"
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            )}

            {/* Daily Cash Report for Manager & Admin */}
            {(userIsManager || userIsAdmin) && (
              <NavLink
                to="/daily-cash-report"
                title={collapsed ? "Daily Cash Report" : undefined}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group relative mb-2.5",
                    collapsed ? "justify-center p-3" : "px-3.5 py-3",
                    isActive
                      ? "bg-gradient-to-r from-amber-600 to-amber-700 text-white font-bold shadow-md shadow-amber-900/30 ring-1 ring-amber-400/40"
                      : "text-amber-300/90 bg-amber-950/20 hover:bg-amber-900/30 hover:text-white border border-amber-800/30"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute left-0 top-1.5 bottom-1.5 w-1.5 rounded-r-md bg-white shadow-xs animate-in fade-in duration-200"
                        aria-hidden="true"
                      />
                    )}
                    <FileSpreadsheet
                      className={cn(
                        "h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
                        isActive
                          ? "text-white stroke-[2.2]"
                          : "text-amber-400 group-hover:text-white stroke-[1.8]"
                      )}
                    />
                    <span
                      className={cn(
                        "overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap text-sm tracking-tight",
                        isActive ? "text-white font-bold" : "text-amber-100 group-hover:text-white",
                        collapsed ? "w-0 opacity-0 -translate-x-3 pointer-events-none" : "w-auto opacity-100 translate-x-0"
                      )}
                    >
                      Daily Cash Report
                    </span>
                    {isActive && !collapsed && (
                      <ChevronRight
                        className="h-4.5 w-4.5 ml-auto text-white shrink-0 stroke-[2.5]"
                        aria-hidden="true"
                      />
                    )}
                  </>
                )}
              </NavLink>
            )}

            {/* All Standard Modules */}
            {(() => {
              // Insert Projected Salary as the second-last option (right before Register Master) for Manager & Admin
              const navList = [...ACCOUNTANT_NAV_ITEMS];
              if (userIsManager || userIsAdmin) {
                const insertIndex = Math.max(0, navList.length - 1);
                navList.splice(insertIndex, 0, {
                  to: "/projected-salary",
                  label: "Projected Salary",
                  icon: Banknote,
                });
              }

              return navList.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group relative",
                        collapsed ? "justify-center p-3" : "px-3.5 py-3",
                        isActive
                          ? "bg-gradient-to-r from-[#C88A35] to-[#B37929] text-white font-bold shadow-md shadow-[#C88A35]/30 ring-1 ring-[#F2D39F]/40"
                          : "text-stone-300 hover:bg-[#2A2624] hover:text-white"
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {/* High-Contrast Left Accent Indicator Bar */}
                        {isActive && (
                          <span
                            className="absolute left-0 top-1.5 bottom-1.5 w-1.5 rounded-r-md bg-white shadow-xs animate-in fade-in duration-200"
                            aria-hidden="true"
                          />
                        )}
                        <Icon
                          className={cn(
                            "h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-110",
                            isActive
                              ? "text-white stroke-[2.2]"
                              : "text-stone-400 group-hover:text-stone-100 stroke-[1.8]"
                          )}
                        />
                        <span
                          className={cn(
                            "overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap text-sm tracking-tight",
                            isActive ? "text-white font-bold" : "text-stone-200 group-hover:text-white",
                            collapsed ? "w-0 opacity-0 -translate-x-3 pointer-events-none" : "w-auto opacity-100 translate-x-0"
                          )}
                        >
                          {item.label}
                        </span>

                        {/* High-visibility Right Arrow Indicator for Active Navigation */}
                        {isActive && !collapsed && (
                          <ChevronRight
                            className="h-4.5 w-4.5 ml-auto text-white shrink-0 stroke-[2.5] animate-in fade-in slide-in-from-left-1 duration-200"
                            aria-hidden="true"
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              });
            })()}
          </>
        )}
      </div>

      {/* User Session Footer */}
      <div className="p-3.5 border-t border-[#2C2825] bg-[#191716] shrink-0 overflow-hidden">
        <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
          <div className="h-9 w-9 rounded-full bg-[#2C2825] text-[#DFC49E] border border-[#3E3834] flex items-center justify-center text-sm font-bold shrink-0 transition-transform duration-200 hover:scale-105">
            {user?.name ? user.name.slice(0, 2).toUpperCase() : <User className="h-4.5 w-4.5" />}
          </div>
          <div
            className={cn(
              "flex-1 min-w-0 overflow-hidden transition-all duration-300 ease-in-out whitespace-nowrap",
              collapsed ? "w-0 opacity-0 -translate-x-3 pointer-events-none" : "w-auto opacity-100 translate-x-0"
            )}
          >
            <p className="text-[.9rem] font-semibold text-stone-100 truncate">{user?.name || user?.email}</p>
            <p className="text-[.5rem] font-bold text-[#C88A35] tracking-wide uppercase">
              {role || "USER"}
            </p>
          </div>
          <div
            className={cn(
              "overflow-hidden transition-all duration-300 ease-in-out",
              collapsed ? "w-0 opacity-0 pointer-events-none" : "w-auto opacity-100"
            )}
          >
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 rounded-md text-stone-400 hover:text-red-400 hover:bg-[#2C2825] transition-colors cursor-pointer"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function MobileSidebar({ open, onClose }) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(id);
    } else {
      setVisible(false);
      const timer = setTimeout(() => {
        setMounted(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [open]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden">
      {/* Smooth backdrop fade in and fade out */}
      <div
        className={cn(
          "fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity duration-300 ease-out",
          visible ? "opacity-100" : "opacity-0"
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Smooth sliding drawer in and out */}
      <div
        className={cn(
          "relative flex flex-col w-68 max-w-[85vw] h-full z-10",
          "transition-transform duration-300 cubic-bezier(0.16, 1, 0.3, 1) will-change-transform",
          visible ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <button
          onClick={onClose}
          className="absolute right-3.5 top-4.5 rounded-md p-1.5 text-stone-400 hover:bg-[#2C2825] hover:text-white transition-colors cursor-pointer z-20"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
        <Sidebar collapsed={false} className="w-full shadow-2xl" />
      </div>
    </div>
  );
}
