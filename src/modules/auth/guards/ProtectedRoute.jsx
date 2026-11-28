import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { Loader } from "../../../shared/components/feedback/Loader";

export function ProtectedRoute({ children, requireAccountant = true }) {
  const { isAuthenticated, user, isAccountant, isManager, role, loading } =
    useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg-page)]">
        <Loader label="Verifying session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const roleUpper = String(role || user?.role || "").toUpperCase();
  const userIsAccountant = roleUpper === "ACCOUNTANT" || isAccountant;
  const userIsManager = roleUpper === "MANAGER" || isManager;
  const userIsAdmin = roleUpper === "ADMIN";
  const userIsManagement = roleUpper === "MANAGEMENT";
  const isAuthorized = userIsAccountant || userIsManager || userIsAdmin || userIsManagement;

  // If page requires Accountant/Manager and logged-in user is neither -> Under Construction
  if (requireAccountant && !isAuthorized) {
    return <Navigate to="/under-construction" replace />;
  }

  // If user is authorized and lands on /under-construction -> redirect to their default home
  if (
    !requireAccountant &&
    isAuthorized &&
    location.pathname === "/under-construction"
  ) {
    let target = "/cheques";
    if (userIsManagement) target = "/daily-cash-report";
    else if (userIsAdmin) target = "/user-management";
    else if (userIsManager) target = "/manager-dashboard";
    return <Navigate to={target} replace />;
  }

  return children;
}
