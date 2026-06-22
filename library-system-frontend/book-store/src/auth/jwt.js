export function hasRole(user, role) {
  const roles = user?.roles || [];
  return roles.some((r) => String(r).replace("ROLE_", "") === role);
}

export function getUserFromToken(token) {
  if (!token) return null;

  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );

    const rawRoles = payload.authorities || payload.roles || payload.scope || payload.role || [];
    const roles = Array.isArray(rawRoles)
      ? rawRoles
      : String(rawRoles).split(/[ ,]+/).filter(Boolean);

    return {
      id: payload.userId || payload.id || payload.sub,
      email: payload.email || payload.sub,
      roles,
    };
  } catch {
    return null;
  }
}

export function isTokenExpired(token, skewSeconds = 30) {
  if (!token) return true;

  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    );

    if (!payload.exp) return false;

    return Date.now() >= (payload.exp - skewSeconds) * 1000;
  } catch {
    return true;
  }
}

export function buildUserFromAuthResponse(data) {
  const tokenUser = getUserFromToken(data?.accessToken || "");
  const role = data?.role || data?.user?.role;
  const roles = role ? [role] : data?.roles || data?.user?.roles || tokenUser?.roles || [];

  return {
    ...tokenUser,
    ...data?.user,
    email: data?.email || data?.user?.email || tokenUser?.email,
    roles,
  };
}
