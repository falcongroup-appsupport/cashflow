import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar, MobileSidebar } from "./components/Sidebar";
import { Header } from "./components/Header";

function getPageInfo(pathname) {
  if (pathname.startsWith("/cheques")) {
    const hasCompany = pathname.split("/").length > 2;
    return {
      title: "Cheque Register",
      breadcrumbs: hasCompany
        ? ["Cash Flow Modules", "Cheque Register", "Company Detail"]
        : ["Cash Flow Modules", "Cheque Register"],
    };
  }
  if (pathname.startsWith("/ic-settlement")) {
    const hasCompany = pathname.split("/").length > 2;
    return {
      title: "Inter-Company Settlement",
      breadcrumbs: hasCompany
        ? ["Cash Flow Modules", "IC Settlement", "Company Detail"]
        : ["Cash Flow Modules", "IC Settlement"],
    };
  }
  if (pathname.startsWith("/si-auto-debit")) {
    return {
      title: "SI Auto Debit & Vehicle Loans",
      breadcrumbs: ["Cash Flow Modules", "SI Auto Debit"],
    };
  }
  if (pathname.startsWith("/tt-register")) {
    const hasCompany = pathname.split("/").length > 2;
    return {
      title: "Telegraphic Transfer (TT) Register",
      breadcrumbs: hasCompany
        ? ["Cash Flow Modules", "TT Register", "Company Detail"]
        : ["Cash Flow Modules", "TT Register"],
    };
  }
  if (pathname.startsWith("/gl-bank-balance")) {
    return {
      title: "GL & Bank Balance Reconciliation",
      breadcrumbs: ["Cash Flow Modules", "GL & Bank Balance"],
    };
  }
  if (pathname.startsWith("/register-master")) {
    return {
      title: "Register Master Directory",
      breadcrumbs: ["System Settings", "Master Directory"],
    };
  }
  if (pathname.startsWith("/user-management")) {
    return {
      title: "User Management Directory",
      breadcrumbs: ["Administration", "User Management"],
    };
  }
  if (pathname.startsWith("/daily-cash-report")) {
    return {
      title: "Daily Cash Report",
      breadcrumbs: ["Cash Flow Modules", "Daily Cash Report"],
    };
  }
  if (pathname.startsWith("/manager-dashboard")) {
    return {
      title: "Manager Approval Dashboard",
      breadcrumbs: ["Executive Portal", "Approval Dashboard"],
    };
  }
  return {
    title: "Falcon Cash Flow Management",
    breadcrumbs: ["Cash Flow Modules"],
  };
}

export function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();
  const pageInfo = getPageInfo(pathname);

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-page)] transition-colors duration-250">
      {/* Desktop sidebar */}
      <Sidebar collapsed={collapsed} className="hidden lg:flex" />

      {/* Mobile drawer sidebar */}
      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          title={pageInfo.title}
          breadcrumbs={pageInfo.breadcrumbs}
          onMenuClick={() => setMobileOpen(true)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7 scroll-smooth">
          <div key={pathname} className="page-transition">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
