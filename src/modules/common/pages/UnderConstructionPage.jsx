import { Navigate, Link } from "react-router-dom";
import { HardHat, LogOut, ShieldCheck, User, ArrowRight } from "lucide-react";
import { useAuth } from "../../auth/hooks/useAuth";
import { Button } from "../../../shared/components/ui/Button";
import { Badge } from "../../../shared/components/ui/Badge";

export function UnderConstructionPage() {
  const { user, role, isAccountant, isManager, isAdmin, isManagement, logout } = useAuth();

  const userRole = String(role || user?.role || "").toUpperCase();
  const accountantRole = userRole === "ACCOUNTANT" || isAccountant;
  const managerRole = userRole === "MANAGER" || isManager;
  const adminRole = userRole === "ADMIN" || isAdmin;
  const managementRole = userRole === "MANAGEMENT" || isManagement;

  // If logged in user is Management, redirect immediately to Daily Cash Report
  if (managementRole) {
    return <Navigate to="/daily-cash-report" replace />;
  }
  // If logged in user is Admin, redirect immediately to User Management
  if (adminRole) {
    return <Navigate to="/user-management" replace />;
  }
  // If logged in user is Manager, redirect immediately to Manager Approval Dashboard
  if (managerRole) {
    return <Navigate to="/manager-dashboard" replace />;
  }
  // If logged in user is Accountant, redirect immediately to Accountant workspace
  if (accountantRole) {
    return <Navigate to="/cheques" replace />;
  }

  return (
    <div className="min-h-screen w-full flex flex-col justify-center items-center p-6 bg-[#FAF9F5]">
      <div className="w-full max-w-lg bg-white rounded-xl border border-[#E6E4DD] shadow-sm p-8 text-center">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-[#D97706] border border-amber-200 mb-5">
          <HardHat className="h-7 w-7" />
        </div>

        <h1 className="text-xl font-bold tracking-tight text-stone-900">
          Module Under Construction
        </h1>
        <p className="mt-2 text-sm text-stone-600 leading-relaxed">
          The Management & Manager workspaces are currently in active
          development. At present, only the{" "}
          <strong>Accountant Workspace</strong> (Cheque Register, TT Register,
          SI Auto Debit, IC Settlement, GL Balances, and Register Master) is
          operational.
        </p>

        {/* User Card */}
        <div className="mt-6 p-4 rounded-lg bg-[#FAF9F5] border border-[#E6E4DD] text-left">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-stone-200 flex items-center justify-center text-stone-600 font-semibold text-xs">
                {user?.name ? (
                  user.name.slice(0, 2).toUpperCase()
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-stone-900">
                  {user?.name || user?.email}
                </p>
                <p className="text-[11px] text-stone-500">{user?.email}</p>
              </div>
            </div>
            <Badge variant="bronze" dot={false}>
              <ShieldCheck className="h-3 w-3 mr-1" />
              {userRole || "USER"}
            </Badge>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          {accountantRole ? (
            <Link to="/cheques">
              <Button
                variant="primary"
                size="md"
                className="gap-2 bg-[#1E1C1A]"
              >
                <span>Go to Accountant Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          ) : (
            <Button
              variant="secondary"
              size="md"
              onClick={logout}
              className="gap-2"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out & Switch Account</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
