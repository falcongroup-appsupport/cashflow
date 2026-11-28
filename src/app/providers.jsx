import { AuthProvider } from "../modules/auth/context/AuthContext";
import { ToastProvider } from "../shared/components/feedback/toast/ToastProvider";
import { ThemeProvider } from "../shared/context/ThemeContext";
import { MasterDataProvider } from "../shared/context/MasterDataContext";
import { NotificationProvider } from "../shared/context/NotificationContext";

export function AppProviders({ children }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MasterDataProvider>
          <NotificationProvider>
            <ToastProvider>
              {children}
            </ToastProvider>
          </NotificationProvider>
        </MasterDataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
