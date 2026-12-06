// ─────────────────────────────────────────────────────────────
//  CampusHub × CMRIT Authentication & Role Registry (LocalStorage)
//  Supports: Student | Volunteer | Admin
//  Enforces:
//   1. Special Role Access Codes for Volunteer & Admin Login/Signup
//   2. CMRIT USN ("CR") for internal events; Open to all colleges for Spardha & Cultural
// ─────────────────────────────────────────────────────────────

import { isOpenToExternalColleges, type Event } from "@/data/events";

export type UserRole = "student" | "volunteer" | "admin";

export interface AuthUser {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  usn?: string;
  department?: string;
  college?: string;
}

export interface RegisteredUser {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  usn?: string;
  department?: string;
  college?: string;
  passwordHash: string;
  createdAt: string;
}

const ACTIVE_USER_KEY = "campushub_user";
const ACCOUNTS_KEY = "campushub_accounts_v2";

/** Consistent password / code hashing with salt */
export function hashPassword(password: string): string {
  let hash = 0;
  const salted = `campushub_cmrit_salt_${password}_2026`;
  for (let i = 0; i < salted.length; i++) {
    const char = salted.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `ch2_${Math.abs(hash).toString(36)}`;
}

// Pre-computed salted hashes for Volunteer ("CMRIT-VOL-2026") and Admin ("CMRIT-ADM-2026")
const VOLUNTEER_CODE_HASH = hashPassword("CMRIT-VOL-2026");
const ADMIN_CODE_HASH = hashPassword("CMRIT-ADM-2026");

/** Verify role-specific secret access code for Volunteer & Admin */
export function verifyRoleAccessCode(role: UserRole, code?: string): boolean {
  if (role === "student") return true;
  if (!code || !code.trim()) return false;
  const candidateHash = hashPassword(code.trim().toUpperCase());
  if (role === "volunteer") return candidateHash === VOLUNTEER_CODE_HASH;
  if (role === "admin") return candidateHash === ADMIN_CODE_HASH;
  return false;
}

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

/** Pre-seeded accounts for CMRIT & SMVIT external test */
const DEFAULT_ACCOUNTS: RegisteredUser[] = [
  {
    firstName: "Aryan",
    lastName: "Kumar",
    email: "student@cmrit.ac.in",
    role: "student",
    usn: "1CR23CS042",
    department: "CSE",
    college: "CMR Institute of Technology, Bengaluru",
    passwordHash: hashPassword("password123"),
    createdAt: "2026-07-20T09:00:00.000Z",
  },
  {
    firstName: "Rohan",
    lastName: "Verma",
    email: "smvit@mvit.edu",
    role: "student",
    usn: "1MV23CS099",
    department: "CSE",
    college: "Sir M. Visvesvaraya Institute of Technology (SMVIT)",
    passwordHash: hashPassword("password123"),
    createdAt: "2026-07-20T09:15:00.000Z",
  },
  {
    firstName: "Sneha",
    lastName: "Rao",
    email: "volunteer@cmrit.ac.in",
    role: "volunteer",
    usn: "1CR23IS018",
    department: "ISE (IEEE SB Volunteer)",
    college: "CMR Institute of Technology, Bengaluru",
    passwordHash: hashPassword("volunteer123"),
    createdAt: "2026-07-20T09:30:00.000Z",
  },
  {
    firstName: "Dr. Priya",
    lastName: "Sharma",
    email: "kshitijaman1235@gmail.com",
    role: "admin",
    usn: "CMRIT-ADM-01",
    department: "Student Affairs & I&E Cell",
    college: "CMR Institute of Technology, Bengaluru",
    passwordHash: hashPassword("Aman@12345"),
    createdAt: "2026-07-20T10:00:00.000Z",
  },
];

/** Retrieve all registered accounts from localStorage */
export function getAccounts(): RegisteredUser[] {
  if (typeof window === "undefined") return DEFAULT_ACCOUNTS;
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
      return DEFAULT_ACCOUNTS;
    }
    const parsed = JSON.parse(raw) as RegisteredUser[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
      return DEFAULT_ACCOUNTS;
    }
    // Migrate legacy demo admin emails, revoke removed admin emails, and merge missing defaults
    let changed = false;
    const upgraded = parsed
      .filter((p) => {
        if (p.email.toLowerCase() === "kshitiz.aiml25@cmrit.ac.in" && p.role === "admin") {
          changed = true;
          return false;
        }
        return true;
      })
      .map((p) => {
        const low = p.email.toLowerCase();
        if (low === "admin@cmrit.ac.in" || low === "admin7651@gmail.com") {
          changed = true;
          return {
            ...p,
            email: "kshitijaman1235@gmail.com",
            usn: "CMRIT-ADM-01",
            passwordHash: hashPassword("Aman@12345"),
          };
        }
        return p;
      });
    const missingDefaults = DEFAULT_ACCOUNTS.filter(
      (def) => !upgraded.some((p) => p.email.toLowerCase() === def.email.toLowerCase())
    );
    if (missingDefaults.length > 0 || changed) {
      const merged = [...upgraded, ...missingDefaults];
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(merged));
      return merged;
    }
    return upgraded;
  } catch {
    return DEFAULT_ACCOUNTS;
  }
}

/** Register a new account with strict password match and role access code enforcement */
export function registerAccount(data: {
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
}): { success: boolean; error?: string; user?: AuthUser } {
  if (typeof window === "undefined") {
    return { success: false, error: "Cannot register on server" };
  }

  if (data.role !== "student" && !verifyRoleAccessCode(data.role, data.accessCode)) {
    const roleName = data.role === "admin" ? "Admin" : "Volunteer";
    return {
      success: false,
      error: `Invalid ${roleName} Authorization Code. Only authorized CMRIT ${roleName}s with a valid access code can create a ${roleName} account.`,
    };
  }

  if (data.password !== data.confirmPassword) {
    return {
      success: false,
      error: "Passwords do not match. Both password fields must be identical.",
    };
  }

  const emailClean = data.email.trim().toLowerCase();
  const usnClean = data.usn.trim().toUpperCase();

  if (data.role === "admin" && emailClean === "kshitiz.aiml25@cmrit.ac.in") {
    return {
      success: false,
      error: "Admin access has been removed for kshitiz.aiml25@cmrit.ac.in. Please sign up as a Student or use the official Admin account.",
    };
  }

  const accounts = getAccounts();

  const existing = accounts.find(
    (acc) => acc.email.toLowerCase() === emailClean || (usnClean && acc.usn?.toUpperCase() === usnClean)
  );
  if (existing) {
    return {
      success: false,
      error:
        existing.email.toLowerCase() === emailClean
          ? "An account with this email already exists. Please sign in instead."
          : `An account with USN ${usnClean} already exists. Please sign in instead.`,
    };
  }

  const newAccount: RegisteredUser = {
    firstName: data.firstName.trim(),
    lastName: data.lastName.trim(),
    email: emailClean,
    role: data.role,
    usn: usnClean,
    department: data.department.trim(),
    college: data.college.trim() || "CMR Institute of Technology, Bengaluru",
    passwordHash: hashPassword(data.password),
    createdAt: new Date().toISOString(),
  };

  const updatedAccounts = [...accounts, newAccount];
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updatedAccounts));

  const authUser: AuthUser = {
    firstName: newAccount.firstName,
    lastName: newAccount.lastName,
    email: newAccount.email,
    role: newAccount.role,
    usn: newAccount.usn,
    department: newAccount.department,
    college: newAccount.college,
  };

  saveUser(authUser);
  window.dispatchEvent(new Event("campushub:auth"));

  return { success: true, user: authUser };
}

/** Authenticate user via Email OR USN: strict password, role, & Volunteer/Admin access code verification */
export function authenticateUser(
  identifier: string,
  password: string,
  selectedRole: UserRole = "student",
  accessCode?: string
): { success: boolean; error?: string; user?: AuthUser } {
  if (typeof window === "undefined") {
    return { success: false, error: "Cannot authenticate on server" };
  }

  if (selectedRole !== "student" && !verifyRoleAccessCode(selectedRole, accessCode)) {
    const roleName = selectedRole === "admin" ? "Admin" : "Volunteer";
    return {
      success: false,
      error: `Invalid ${roleName} Special Access Code. Access denied.`,
    };
  }

  const clean = identifier.trim().toLowerCase();

  if (selectedRole === "admin" && clean === "kshitiz.aiml25@cmrit.ac.in") {
    return {
      success: false,
      error: "Admin access for kshitiz.aiml25@cmrit.ac.in has been removed. Sign in with the official Admin account (kshitijaman1235@gmail.com).",
    };
  }

  const accounts = getAccounts();

  const account = accounts.find(
    (acc) => acc.email.toLowerCase() === clean || (acc.usn && acc.usn.toLowerCase() === clean)
  );

  if (!account) {
    return {
      success: false,
      error: "No account found with this email or USN. Please verify or sign up first.",
    };
  }

  const hashedAttempt = hashPassword(password);
  if (account.passwordHash !== hashedAttempt) {
    return {
      success: false,
      error: "Incorrect password. Password does not match our records.",
    };
  }

  if (account.role !== selectedRole) {
    const label = account.role.charAt(0).toUpperCase() + account.role.slice(1);
    return {
      success: false,
      error: `This account is registered as ${label}. Please select the "${label}" category to sign in.`,
    };
  }

  const authUser: AuthUser = {
    firstName: account.firstName,
    lastName: account.lastName,
    email: account.email,
    role: account.role,
    usn: account.usn,
    department: account.department,
    college: account.college,
  };

  saveUser(authUser);
  window.dispatchEvent(new Event("campushub:auth"));

  return { success: true, user: authUser };
}

export function saveUser(user: AuthUser): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(user));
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

export function logoutUser(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(ACTIVE_USER_KEY);
    window.dispatchEvent(new Event("campushub:auth"));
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
