import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://192.168.20.123:8086";

const TOKEN_STORAGE_KEY = "falcon-cashflow.auth-token";
const USER_STORAGE_KEY = "falcon-cashflow.auth-user";

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // storage not available
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user) {
  try {
    if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // storage not available
  }
}

/**
 * Checks if a JWT token has expired based on its exp timestamp payload.
 */
export function isTokenExpired(token) {
  if (!token) return true;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const parsed = JSON.parse(jsonPayload);
    if (parsed && typeof parsed.exp === "number") {
      return Date.now() >= parsed.exp * 1000;
    }
    return false;
  } catch {
    return false;
  }
}

export const AUTH_UNAUTHORIZED_EVENT = "falcon-cashflow:unauthorized";

export const FRIENDLY_NETWORK_ERROR_MESSAGE =
  "Unable to sync with the banking server right now. Check your network connection or try refreshing.";

export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}, technicalDetails = null) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.technicalDetails = technicalDetails;
  }
}

export function parseErrorBody(data, status) {
  const fieldErrors = {};
  if (typeof data === "string") {
    const text = data.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    return { message: text.slice(0, 300) || `Request failed (${status})`, fieldErrors };
  }
  if (!data || typeof data !== "object") {
    return { message: `Request failed (${status})`, fieldErrors };
  }

  // Handle spring validation fields
  if (Array.isArray(data.errors)) {
    data.errors.forEach((e) => {
      if (e.field && e.defaultMessage) {
        fieldErrors[e.field] = e.defaultMessage;
      }
    });
  } else if (data.errors && typeof data.errors === "object") {
    Object.entries(data.errors).forEach(([field, msg]) => {
      fieldErrors[field] = typeof msg === "string" ? msg : JSON.stringify(msg);
    });
  }

  let message = data.message || data.error;

  if (status === 409) {
    if (!message || message.toLowerCase() === "conflict" || message.includes("409")) {
      message = "Conflict (409): A record with this BPV reference number already exists in the system. Please verify or update the BPV number.";
    }
  }

  const errorDetails = Object.values(fieldErrors).join(", ");
  if (errorDetails) {
    if (!message || message === "Validation failed" || message.toLowerCase().includes("failed")) {
      message = `${message || "Validation failed"}: ${errorDetails}`;
    }
  }

  if (!message) {
    message = status === 401 ? "Unauthorized. Please sign in again." : `Request failed (${status})`;
  }
  return { message, fieldErrors };
}

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    if (isTokenExpired(token)) {
      setAuthToken(null);
      setStoredUser(null);
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
      return Promise.reject(new ApiError("Your login session has expired. Please sign in again.", 401));
    }
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (res) => res,
  (err) => {
    if (axios.isCancel(err)) {
      return Promise.reject(new ApiError("Request cancelled", 0));
    }
    if (err.code === "ECONNABORTED") {
      return Promise.reject(
        new ApiError(
          FRIENDLY_NETWORK_ERROR_MESSAGE,
          0,
          {},
          `Request timeout (${err.code}) after 15000ms.`
        )
      );
    }
    if (err.response) {
      const status = err.response.status;
      const { message, fieldErrors } = parseErrorBody(err.response.data, status);
      if (status === 401 || (status === 403 && isTokenExpired(getAuthToken()))) {
        setAuthToken(null);
        setStoredUser(null);
        window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
      }
      let finalMessage = message;
      if (status === 403 && (!message || message.includes("403") || message.toLowerCase().includes("forbidden"))) {
        finalMessage = "Access Forbidden (403). Your session may have expired or your account lacks write permission. Try logging out and signing in again.";
      }
      return Promise.reject(new ApiError(finalMessage, status, fieldErrors, `HTTP ${status}: ${err.message}`));
    }
    return Promise.reject(
      new ApiError(
        FRIENDLY_NETWORK_ERROR_MESSAGE,
        0,
        {},
        err.message || "Failed to establish TCP connection to backend."
      )
    );
  }
);
