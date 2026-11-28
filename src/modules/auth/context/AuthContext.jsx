import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { authApi } from "../api/auth.api";
import {
  getAuthToken,
  setAuthToken,
  getStoredUser,
  setStoredUser,
  AUTH_UNAUTHORIZED_EVENT,
} from "../../../shared/api/axiosInstance";
import { parseLoginResponse, isSessionExpired } from "../utils/session";
import { showToast } from "../../../shared/components/feedback/toast/ToastNotifier";

const AuthContext = createContext(null);

function getInitialSession() {
  const token = getAuthToken();
  const user = getStoredUser();
  if (!token || !user || isSessionExpired(user)) {
    setAuthToken(null);
    setStoredUser(null);
    return { token: null, user: null };
  }
  return { token, user };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getInitialSession);
  const [loading, setLoading] = useState(false);

  const logout = useCallback(() => {
    setAuthToken(null);
    setStoredUser(null);
    setSession({ token: null, user: null });
    // Reset history state for a completely fresh start on next login
    try {
      window.history.replaceState(null, "", "/login");
    } catch {
      // fallback
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    setLoading(true);
    try {
      const responseData = await authApi.login({ email, password });

      const { accessToken, user } = parseLoginResponse(responseData, email);

      if (!accessToken) {
        throw new Error("The server did not return a valid accessToken.");
      }

      setAuthToken(accessToken);
      setStoredUser(user);
      setSession({ token: accessToken, user });

      return user;
    } finally {
      setLoading(false);
    }
  }, []);

  // Listen for unauthorized 401 events dispatched by axiosInstance
  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
      showToast.error("Your session has expired. Please sign in again.");
    };
    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () =>
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [logout]);

  const roleUpper = String(session.user?.role || "").toUpperCase();

  const value = {
    token: session.token,
    user: session.user,
    role: roleUpper || null,
    isAuthenticated: !!session.token && !!session.user,
    isAccountant: roleUpper === "ACCOUNTANT",
    isManager: roleUpper === "MANAGER",
    isAdmin: roleUpper === "ADMIN",
    isManagement: roleUpper === "MANAGEMENT",
    login,
    logout,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
