/**
 * Decodes standard JWT base64 payload
 */
export function parseJwt(token) {
  try {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * Checks if stored session has expired
 */
export function isSessionExpired(user) {
  if (!user) return true;
  if (!user.expiresAt) return false;
  return Date.now() >= user.expiresAt;
}

/**
 * Parses the backend login response:
 * {
 *   "accessToken": "...",
 *   "expiresIn": 86400,
 *   "tokenType": "Bearer",
 *   "user": {
 *     "id": 3,
 *     "name": "Accountant",
 *     "email": "accountant@gmail.com",
 *     "role": "ACCOUNTANT",
 *     "mobileNo": "0583058867",
 *     "active": true
 *   }
 * }
 */
export function parseLoginResponse(data, fallbackEmail = "") {
  // Support direct object or { data: { ... } } wrapper
  const payload = (data?.data && !data.accessToken) ? data.data : data;

  const accessToken =
    payload?.accessToken ||
    payload?.token ||
    payload?.jwt ||
    (typeof payload === "string" ? payload : null);

  const tokenType = payload?.tokenType || "Bearer";
  const expiresIn = payload?.expiresIn;
  const expiresAt = expiresIn ? Date.now() + Number(expiresIn) * 1000 : null;

  // Decoded claims from the JWT token
  const jwtClaims = accessToken ? parseJwt(accessToken) : null;

  const rawUser = payload?.user || (payload?.email ? payload : {});
  const email = rawUser.email || payload?.email || jwtClaims?.sub || fallbackEmail;

  // Extract role from rawUser, payload, or JWT claims with full resilience
  let detectedRole =
    rawUser.role ||
    payload?.role ||
    payload?.userRole ||
    (Array.isArray(payload?.roles) ? payload.roles[0] : null) ||
    jwtClaims?.role ||
    (Array.isArray(jwtClaims?.roles) ? jwtClaims.roles[0] : null) ||
    (Array.isArray(jwtClaims?.authorities)
      ? jwtClaims.authorities[0]?.authority || jwtClaims.authorities[0]
      : null) ||
    jwtClaims?.auth ||
    jwtClaims?.scope;

  if (typeof detectedRole === "string") {
    detectedRole = detectedRole.replace(/^ROLE_/i, "").toUpperCase();
  } else if (!detectedRole && email.toLowerCase().includes("admin")) {
    detectedRole = "ADMIN";
  } else if (!detectedRole && email.toLowerCase().includes("management")) {
    detectedRole = "MANAGEMENT";
  } else if (!detectedRole && email.toLowerCase().includes("manager")) {
    detectedRole = "MANAGER";
  } else if (!detectedRole) {
    detectedRole = "ACCOUNTANT";
  }

  const name = rawUser.name || payload?.name || (email ? email.split("@")[0] : "User");
  const id = rawUser.id ?? payload?.id ?? jwtClaims?.userId ?? null;

  const user = {
    ...rawUser,
    id,
    name,
    email,
    role: detectedRole,
    active: rawUser.active !== undefined ? rawUser.active : true,
    expiresAt: expiresAt || (jwtClaims?.exp ? jwtClaims.exp * 1000 : null),
  };

  return {
    accessToken,
    tokenType,
    user,
  };
}
