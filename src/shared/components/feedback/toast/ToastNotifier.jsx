import { ToastContainer, toast, Bounce } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export const defaultToastOptions = {
  position: "top-right",
  autoClose: 5000,
  hideProgressBar: false,
  closeOnClick: false,
  pauseOnHover: true,
  draggable: true,
  progress: undefined,
  theme: "dark",
  transition: Bounce,
};

// Recent toast cache to prevent duplicate toasts firing simultaneously
const recentToasts = new Map();
const DEDUPE_WINDOW_MS = 2500;

function shouldThrottleToast(message, type) {
  const key = `${type}:${String(message)}`;
  const now = Date.now();
  const lastEmitted = recentToasts.get(key);
  if (lastEmitted && now - lastEmitted < DEDUPE_WINDOW_MS) {
    return true;
  }
  recentToasts.set(key, now);
  // Cleanup old entries
  if (recentToasts.size > 50) {
    for (const [k, timestamp] of recentToasts.entries()) {
      if (now - timestamp > DEDUPE_WINDOW_MS * 2) {
        recentToasts.delete(k);
      }
    }
  }
  return false;
}

/**
 * Toast emitter functions configured with dark theme, Bounce transition,
 * and automatic deduplication for network/server errors.
 */
export const showToast = {
  info: (message, options = {}) => {
    if (shouldThrottleToast(message, "info")) return null;
    return toast.info(message, {
      ...defaultToastOptions,
      ...options,
    });
  },
  error: (message, options = {}) => {
    // If it's a network/banking server sync error, pin to a single toastId
    const isNetworkError =
      typeof message === "string" &&
      (message.includes("Unable to sync") ||
        message.includes("banking server") ||
        message.includes("network connection") ||
        message.includes("Connection timed out") ||
        message.includes("Network error") ||
        message.includes("Failed to load"));

    const toastId = isNetworkError ? "network-sync-error" : options.toastId;

    if (shouldThrottleToast(message, "error")) {
      return null;
    }

    return toast.error(message, {
      ...defaultToastOptions,
      ...(toastId ? { toastId } : {}),
      ...options,
    });
  },
  success: (message, options = {}) => {
    if (shouldThrottleToast(message, "success")) return null;
    return toast.success(message, {
      ...defaultToastOptions,
      ...options,
    });
  },
  warn: (message, options = {}) => {
    if (shouldThrottleToast(message, "warn")) return null;
    return toast.warn(message, {
      ...defaultToastOptions,
      ...options,
    });
  },
  warning: (message, options = {}) => {
    if (shouldThrottleToast(message, "warn")) return null;
    return toast.warn(message, {
      ...defaultToastOptions,
      ...options,
    });
  },
};

/**
 * ToastContainer component configured with the required props
 */
export function ToastNotifier(props) {
  return (
    <ToastContainer
      position="top-right"
      autoClose={5000}
      hideProgressBar={false}
      newestOnTop={false}
      closeOnClick={false}
      rtl={false}
      pauseOnFocusLoss
      draggable
      pauseOnHover
      theme="dark"
      limit={3}
      transition={Bounce}
      {...props}
    />
  );
}

export { ToastContainer, toast, Bounce };
