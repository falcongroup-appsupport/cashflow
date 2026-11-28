/**
 * Format an ISO string or Date to dd.MM.yyyy
 * Example: "2026-11-09T10:00:00" -> "09.11.2026"
 */
export function formatDate(dateVal) {
  if (!dateVal) return "—";
  if (typeof dateVal === "string" && /^\d{2}\.\d{2}\.\d{4}$/.test(dateVal)) {
    return dateVal;
  }
  const date = new Date(dateVal);
  if (isNaN(date.getTime())) {
    // If it's already in dd.MM.yyyy or similar
    return String(dateVal);
  }
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

/**
 * Format an ISO string or Date to dd.MM.yyyy HH:mm
 * Example: "2026-11-21T09:27:43.964943" -> "21.11.2026 09:27"
 */
export function formatDateTime(dateVal) {
  if (!dateVal) return "—";
  const date = new Date(dateVal);
  if (isNaN(date.getTime())) return String(dateVal);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day}.${month}.${year} ${hours}:${minutes}`;
}

/**
 * Converts any date representation to standard backend LocalDateTime ISO string
 * Example: "2026-11-10T10:00:00" (no milliseconds, no Z)
 */
export function toIsoDateTime(val) {
  if (!val) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (
      !trimmed ||
      trimmed.toLowerCase() === "null" ||
      trimmed.toLowerCase() === "undefined" ||
      trimmed.toLowerCase() === "cleared" ||
      trimmed.toLowerCase() === "notcleared" ||
      trimmed.toLowerCase() === "active" ||
      trimmed.toLowerCase() === "not cleared"
    ) {
      return null;
    }
    // Check if format is dd.MM.yyyy
    const parts = trimmed.split(".");
    if (parts.length === 3) {
      const [d, m, y] = parts;
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}T00:00:00`;
    }
    // Check if format is yyyy-MM-dd
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return `${trimmed}T00:00:00`;
    }
    // Check if format is yyyy-MM-ddTHH:mm (missing seconds)
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
      return `${trimmed}:00`;
    }
    // Check if already yyyy-MM-ddTHH:mm:ss
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    // If has Z or milliseconds or space
    if (trimmed.includes("T") || trimmed.includes(" ")) {
      const d = new Date(trimmed);
      if (!isNaN(d.getTime())) {
        const pad = (n) => String(n).padStart(2, "0");
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      }
    }
  }
  const d = new Date(val);
  if (isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Converts an ISO string (from API) into YYYY-MM-DD for native HTML date input
 */
export function toInputDate(isoVal) {
  if (!isoVal) return "";
  if (typeof isoVal === "string") {
    const trimmed = isoVal.trim();
    if (
      !trimmed ||
      trimmed.toLowerCase() === "cleared" ||
      trimmed.toLowerCase() === "notcleared" ||
      trimmed.toLowerCase() === "active" ||
      trimmed.toLowerCase() === "not cleared"
    ) {
      return "";
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    if (/^\d{2}\.\d{2}\.\d{4}$/.test(trimmed)) {
      const [d, m, y] = trimmed.split(".");
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    }
  }
  const d = new Date(isoVal);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
