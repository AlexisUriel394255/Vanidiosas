import { persistentAtom } from "@nanostores/persistent";

export type SessionUser = {
  id: number;
  name: string;
  email: string;
};

// localStorage can be edited by anyone, so we validate what we read
function decodeUser(raw: string): SessionUser | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const user = parsed as Record<string, unknown>;

    if (
      typeof user.id === "number" &&
      typeof user.name === "string" &&
      typeof user.email === "string"
    ) {
      return { id: user.id, name: user.name, email: user.email };
    }
    return null;
  } catch {
    return null;
  }
}

// TEMPORARY: with the real API the session lives in an HttpOnly cookie
// and this store is filled from GET /api/auth/me
export const $user = persistentAtom<SessionUser | null>("vanidiosas-user", null, {
  encode: (value) => (value === null ? "" : JSON.stringify(value)),
  decode: (raw) => (raw === "" ? null : decodeUser(raw)),
});

export function setUser(user: SessionUser) {
  $user.set(user);
}

export function clearUser() {
  $user.set(null);
}