import { createBrowserRouter, Navigate } from "react-router-dom";
import { LoginPage } from "../modules/auth/pages/LoginPage";
import { UnderConstructionPage } from "../modules/common/pages/UnderConstructionPage";
import { ProtectedRoute } from "../modules/auth/guards/ProtectedRoute";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useAuth } from "../modules/auth/hooks/useAuth";

import { ChequeRegisterPage } from "../modules/cheque-register/pages/ChequeRegisterPage";
import { ICSettlementPage } from "../modules/ic-settlement/pages/ICSettlementPage";
import { SIAutoDebitPage } from "../modules/si-auto-debit/pages/SIAutoDebitPage";
import { TTRegisterPage } from "../modules/tt-register/pages/TTRegisterPage";
import { GLBankBalancePage } from "../modules/gl-bank-balance/pages/GLBankBalancePage";
import { RegisterMasterPage } from "../modules/register-master/pages/RegisterMasterPage";
import { ManagerApprovalDashboardPage } from "../modules/manager-approval/pages/ManagerApprovalDashboardPage";
import { DailyCashReportPage } from "../modules/manager-approval/pages/DailyCashReportPage";
import { UserManagementPage } from "../modules/user-management/pages/UserManagementPage";
import { ProjectedSalaryPage } from "../modules/projected-salary/pages/ProjectedSalaryPage";

function RootIndexRedirect() {
  const { isManager, isAdmin, isManagement, role } = useAuth();
  const roleUpper = String(role || "").toUpperCase();
  if (roleUpper === "MANAGEMENT" || isManagement) {
    return <Navigate to="/daily-cash-report" replace />;
  }
  if (roleUpper === "ADMIN" || isAdmin) {
    return <Navigate to="/user-management" replace />;
  }
  if (roleUpper === "MANAGER" || isManager) {
    return <Navigate to="/manager-dashboard" replace />;
  }
  return <Navigate to="/cheques" replace />;
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/under-construction",
    element: (
      <ProtectedRoute requireAccountant={false}>
        <UnderConstructionPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/",
    element: (
      <ProtectedRoute requireAccountant={true}>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <RootIndexRedirect />,
      },
      {
        path: "manager-dashboard",
        element: <ManagerApprovalDashboardPage />,
      },
      {
        path: "manager-approval",
        element: <Navigate to="/manager-dashboard" replace />,
      },
      {
        path: "daily-cash-report",
        element: <DailyCashReportPage />,
      },
      {
        path: "projected-salary",
        element: <ProjectedSalaryPage />,
      },
      {
        path: "user-management",
        element: <UserManagementPage />,
      },
      {
        path: "cheques",
        element: <ChequeRegisterPage />,
      },
      {
        path: "cheques/:companyId",
        element: <ChequeRegisterPage />,
      },
      {
        path: "ic-settlement",
        element: <ICSettlementPage />,
      },
      {
        path: "ic-settlement/:companyId",
        element: <ICSettlementPage />,
      },
      {
        path: "si-auto-debit",
        element: <SIAutoDebitPage />,
      },
      {
        path: "si-auto-debit/:companyId",
        element: <SIAutoDebitPage />,
      },
      {
        path: "tt-register",
        element: <TTRegisterPage />,
      },
      {
        path: "tt-register/:companyId",
        element: <TTRegisterPage />,
      },
      {
        path: "gl-bank-balance",
        element: <GLBankBalancePage />,
      },
      {
        path: "register-master",
        element: <RegisterMasterPage />,
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/cheques" replace />,
  },
]);
