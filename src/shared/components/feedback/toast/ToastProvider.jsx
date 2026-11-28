import { createContext, useContext, useCallback } from "react";
import { ToastNotifier, showToast, toast, Bounce } from "./ToastNotifier";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const error = useCallback((message, options) => {
    return showToast.error(message, options);
  }, []);

  const success = useCallback((message, options) => {
    return showToast.success(message, options);
  }, []);

  const info = useCallback((message, options) => {
    return showToast.info(message, options);
  }, []);

  const warn = useCallback((message, options) => {
    return showToast.warn(message, options);
  }, []);

  const addToast = useCallback(({ message, type = "info", ...options }) => {
    if (type === "error") return showToast.error(message, options);
    if (type === "success") return showToast.success(message, options);
    if (type === "warn" || type === "warning") return showToast.warn(message, options);
    return showToast.info(message, options);
  }, []);

  const removeToast = useCallback((id) => {
    toast.dismiss(id);
  }, []);

  return (
    <ToastContext.Provider
      value={{
        error,
        success,
        info,
        warn,
        warning: warn,
        addToast,
        removeToast,
        toast,
        showToast,
        Bounce,
      }}
    >
      {children}
      <ToastNotifier />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

export { ToastNotifier, showToast, toast, Bounce };
