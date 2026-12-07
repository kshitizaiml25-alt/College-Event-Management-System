// ─────────────────────────────────────────────────────────────
//  CampusHub × CMRIT Client Auth Helper (HTTP-Only Session + Cache)
//  All role codes, passwords, and session tokens are verified server-side.
// ─────────────────────────────────────────────────────────────

import { isOpenToExternalColleges, type Event } from "@/data/events";
import type { AuthUser, UserRole } from "@/types/campus";

export type { AuthUser, UserRole };

const ACTIVE_USER_KEY = "campushub_user";

/** Check if a USN belongs to CMRIT (must contain "CR", e.g., 1CR23CS045) */
export function isCmritUsn(usn?: string | null): boolean {
  if (!usn) return false;
  return usn.trim().toUpperCase().includes("CR");
}

/** Check if a USN belongs to SMVIT (contains "MV", e.g., 1MV23CS099) */
export function isSmvitUsn(usn?: string | null): boolean {
  if (!usn) return false;
  return usn.trim().toUpperCase().includes("MV");
}

/**
 * Determine if the user can register for a specific event (or general internal events).
 * Spardha & Cultural events allow external colleges (including SMVIT "MV" USNs).
 */
export function canRegisterForEvents(
  user: AuthUser | null,
  event?: Pick<Event, "category" | "allowExternalColleges" | "title">
): { allowed: boolean; reason?: string } {
  if (event && isOpenToExternalColleges(event)) {
    return { allowed: true };
  }
  if (!user) return { allowed: true };

  if (user.role === "student" && !isCmritUsn(user.usn)) {
    if (isSmvitUsn(user.usn)) {
      return {
        allowed: false,
        reason: `SMVIT USN (${user.usn}) is signed in for browsing & Inter-College Cultural / SPARDHA'26 events. Internal CMRIT technical events require a "CR" USN.`,
      };
    }
    return {
      allowed: false,
      reason: `External USN (${user.usn || "Missing"}) can register for SPARDHA'26 & Cultural Fests (AURA'26). Internal events are restricted to CMRIT "CR" USNs.`,
    };
  }
  return { allowed: true };
}

export function saveUser(user: AuthUser): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(user));
    window.dispatchEvent(new Event("campushub:auth"));
  }
}

export function getUser(): AuthUser | null {
  if (typeof window !== "undefined") {
    try {
      const data = localStorage.getItem(ACTIVE_USER_KEY);
      if (!data) return null;
      const parsed = JSON.parse(data) as AuthUser;
      if (!parsed.role) parsed.role = "student";
      if (parsed.email?.toLowerCase() === "kshitiz.aiml25@cmrit.ac.in" && parsed.role === "admin") {
        localStorage.removeItem(ACTIVE_USER_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
  return null;
}

/** Verify current HTTP-only session cookie with /api/auth and keep client cache aligned */
export async function syncSessionFromServer(): Promise<AuthUser | null> {
  if (typeof window === "undefined") return null;
  try {
    const res = await fetch("/api/auth", { cache: "no-store" });
    if (!res.ok) return getUser();
    const data = await res.json();
    if (data.authenticated && data.user) {
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(data.user));
      window.dispatchEvent(new Event("campushub:auth"));
      return data.user as AuthUser;
    }
    localStorage.removeItem(ACTIVE_USER_KEY);
    window.dispatchEvent(new Event("campushub:auth"));
    return null;
  } catch {
    return getUser();
  }
}

/** Sign in via server API (sets HTTP-only signed session cookie) */
export async function authenticateUserServer(
  identifier: string,
  password: string,
  selectedRole: UserRole = "student",
  accessCode?: string
): Promise<{ success: boolean; error?: string; user?: AuthUser }> {
  try {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "login",
        identifier,
        password,
        role: selectedRole,
        accessCode,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.user) {
      return { success: false, error: data.error || "Authentication failed." };
    }
    saveUser(data.user as AuthUser);
    return { success: true, user: data.user as AuthUser };
  } catch {
    return { success: false, error: "Unable to reach authentication server." };
  }
}

/** Register new account via server API (sets HTTP-only signed session cookie) */
export async function registerAccountServer(data: {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  accessCode?: string;
  usn: string;
  department: string;
  college: string;
  password: string;
  confirmPassword: string;
}): Promise<{ success: boolean; error?: string; user?: AuthUser }> {
  try {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "signup", ...data }),
    });
    const payload = await res.json();
    if (!res.ok || !payload.success || !payload.user) {
      return { success: false, error: payload.error || "Registration failed." };
    }
    saveUser(payload.user as AuthUser);
    return { success: true, user: payload.user as AuthUser };
  } catch {
    return { success: false, error: "Unable to reach authentication server." };
  }
}

export function logoutUser(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(ACTIVE_USER_KEY);
    window.dispatchEvent(new Event("campushub:auth"));
    fetch("/api/auth", { method: "DELETE" }).catch(() => {});
  }
}

export async function logoutUserServer(): Promise<void> {
  if (typeof window !== "undefined") {
    localStorage.removeItem(ACTIVE_USER_KEY);
    window.dispatchEvent(new Event("campushub:auth"));
    try {
      await fetch("/api/auth", { method: "DELETE" });
    } catch {
      // Cache cleared even if offline
    }
  }
}

export function getInitials(first: string, last: string): string {
  const f = first ? first.charAt(0) : "";
  const l = last ? last.charAt(0) : "";
  return `${f}${l}`.toUpperCase() || "U";
}

export function getRoleLabel(role: UserRole): string {
  if (role === "admin") return "Admin / Faculty";
  if (role === "volunteer") return "Volunteer";
  return "Student";
}

export async function requestPasswordResetClient(
  identifier: string
): Promise<{ success: boolean; maskedEmail?: string; message?: string; error?: string }> {
  try {
    const res = await fetch("/api/auth/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request", identifier }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || "Failed to send reset code." };
    }
    return { success: true, maskedEmail: data.maskedEmail, message: data.message };
  } catch {
    return { success: false, error: "Unable to reach password reset service." };
  }
}

export async function confirmPasswordResetClient(params: {
  identifier: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch("/api/auth/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm", ...params }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data.error || "Failed to reset password." };
    }
    return { success: true, message: data.message };
  } catch {
    return { success: false, error: "Unable to reach password reset service." };
  }
}
