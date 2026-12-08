import crypto from "crypto";
import type { AuthUser, UserRole } from "@/types/campus";
import { readJsonStore, writeJsonStore } from "@/lib/serverJsonStore";

interface ServerAccount {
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

const ACCOUNTS_FILE = "accounts.json";
const PASSWORD_RESETS_FILE = "password-resets.json";
export const SESSION_COOKIE_NAME = "campushub_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const RESET_OTP_TTL_MS = 1000 * 60 * 15; // 15 minutes

function getSessionSecret(): string {
  return process.env.AUTH_SESSION_SECRET?.trim() || "campushub-cmrit-2026-hmac-secret-key";
}

export function hashPasswordServer(password: string, existingSalt?: string): string {
  const salt = existingSalt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPasswordServer(password: string, storedHash: string): boolean {
  if (!storedHash.startsWith("scrypt$")) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3) return false;
  const [, salt, originalHex] = parts;
  const derivedHex = crypto.scryptSync(password, salt, 64).toString("hex");
  const a = Buffer.from(originalHex, "hex");
  const b = Buffer.from(derivedHex, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyServerRoleAccessCode(role: UserRole, code?: string): boolean {
  if (role === "student") return true;
  if (!code || !code.trim()) return false;
  const provided = code.trim().toUpperCase();
  const expectedVolunteer = (process.env.VOLUNTEER_ACCESS_CODE || "CMRIT-VOL-2026").trim().toUpperCase();
  const expectedAdmin = (process.env.ADMIN_ACCESS_CODE || "CMRIT-ADM-2026").trim().toUpperCase();
  if (role === "volunteer") return provided === expectedVolunteer;
  if (role === "admin") return provided === expectedAdmin;
  return false;
}

function buildDefaultAccounts(): ServerAccount[] {
  return [
    {
      firstName: "Aryan",
      lastName: "Kumar",
      email: "student@cmrit.ac.in",
      role: "student",
      usn: "1CR23CS042",
      department: "CSE",
      college: "CMR Institute of Technology, Bengaluru",
      passwordHash: hashPasswordServer("password123"),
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
      passwordHash: hashPasswordServer("password123"),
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
      passwordHash: hashPasswordServer("volunteer123"),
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
      passwordHash: hashPasswordServer("Aman@12345"),
      createdAt: "2026-07-20T10:00:00.000Z",
    },
  ];
}

function getServerAccounts(): ServerAccount[] {
  const stored = readJsonStore<ServerAccount[] | null>(ACCOUNTS_FILE, null);
  const defaults = buildDefaultAccounts();
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    writeJsonStore(ACCOUNTS_FILE, defaults);
    return defaults;
  }

  let changed = false;
  const filtered = stored.filter((acc) => {
    if (acc.email.toLowerCase() === "kshitiz.aiml25@cmrit.ac.in" && acc.role === "admin") {
      changed = true;
      return false;
    }
    return true;
  });

  for (const def of defaults) {
    if (!filtered.some((acc) => acc.email.toLowerCase() === def.email.toLowerCase())) {
      filtered.push(def);
      changed = true;
    }
  }

  if (changed) {
    writeJsonStore(ACCOUNTS_FILE, filtered);
  }
  return filtered;
}

function toAuthUser(account: ServerAccount): AuthUser {
  return {
    firstName: account.firstName,
    lastName: account.lastName,
    email: account.email,
    role: account.role,
    usn: account.usn,
    department: account.department,
    college: account.college,
  };
}

export function authenticateServerUser(params: {
  identifier: string;
  password: string;
  role: UserRole;
  accessCode?: string;
}): { success: boolean; error?: string; user?: AuthUser } {
  if (params.role !== "student" && !verifyServerRoleAccessCode(params.role, params.accessCode)) {
    const roleName = params.role === "admin" ? "Admin" : "Volunteer";
    return {
      success: false,
      error: `Invalid ${roleName} Special Access Code. Access denied.`,
    };
  }

  const clean = params.identifier.trim().toLowerCase();
  if (params.role === "admin" && clean === "kshitiz.aiml25@cmrit.ac.in") {
    return {
      success: false,
      error:
        "Admin access for kshitiz.aiml25@cmrit.ac.in has been removed. Sign in with the official Admin account (kshitijaman1235@gmail.com).",
    };
  }

  const accounts = getServerAccounts();
  const account = accounts.find(
    (acc) => acc.email.toLowerCase() === clean || (acc.usn && acc.usn.toLowerCase() === clean)
  );

  if (!account) {
    return {
      success: false,
      error: "No account found with this email or USN. Please verify or sign up first.",
    };
  }

  if (!verifyPasswordServer(params.password, account.passwordHash)) {
    return {
      success: false,
      error: "Incorrect password. Password does not match our records.",
    };
  }

  if (account.role !== params.role) {
    const label = account.role.charAt(0).toUpperCase() + account.role.slice(1);
    return {
      success: false,
      error: `This account is registered as ${label}. Please select the "${label}" category to sign in.`,
    };
  }

  return { success: true, user: toAuthUser(account) };
}

export function registerServerAccount(data: {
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
  if (data.role !== "student" && !verifyServerRoleAccessCode(data.role, data.accessCode)) {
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
      error:
        "Admin access has been removed for kshitiz.aiml25@cmrit.ac.in. Please sign up as a Student or use the official Admin account.",
    };
  }

  const accounts = getServerAccounts();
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

  const newAccount: ServerAccount = {
    firstName: data.firstName.trim(),
    lastName: data.lastName.trim(),
    email: emailClean,
    role: data.role,
    usn: usnClean,
    department: data.department.trim(),
    college: data.college.trim() || "CMR Institute of Technology, Bengaluru",
    passwordHash: hashPasswordServer(data.password),
    createdAt: new Date().toISOString(),
  };

  accounts.push(newAccount);
  writeJsonStore(ACCOUNTS_FILE, accounts);
  return { success: true, user: toAuthUser(newAccount) };
}

export function signSessionToken(user: AuthUser): string {
  const payload = {
    user,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token?: string | null): AuthUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8")) as {
      user: AuthUser;
      exp: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.user) return null;
    if (
      parsed.user.email?.toLowerCase() === "kshitiz.aiml25@cmrit.ac.in" &&
      parsed.user.role === "admin"
    ) {
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

export async function getSessionUserFromCookies(): Promise<AuthUser | null> {
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function listServerVolunteerAccounts(): AuthUser[] {
  return getServerAccounts()
    .filter((acc) => acc.role === "volunteer")
    .map(toAuthUser);
}

interface PasswordResetRecord {
  email: string;
  codeHash: string;
  expiresAt: number;
}

function hashOtpCode(code: string): string {
  return crypto.createHash("sha256").update(code.trim()).digest("hex");
}

function findAccountByIdentifier(accounts: ServerAccount[], identifier: string): ServerAccount | undefined {
  const clean = identifier.trim().toLowerCase();
  return accounts.find(
    (acc) => acc.email.toLowerCase() === clean || (acc.usn && acc.usn.toLowerCase() === clean)
  );
}

export function requestPasswordResetServer(identifier: string): {
  success: boolean;
  error?: string;
  email?: string;
  firstName?: string;
  role?: UserRole;
  code?: string;
} {
  const clean = identifier.trim().toLowerCase();
  if (!clean) {
    return { success: false, error: "Enter your registered email or USN first." };
  }
  if (clean === "kshitiz.aiml25@cmrit.ac.in") {
    return { success: false, error: "Admin access for this account has been revoked." };
  }

  const accounts = getServerAccounts();
  const account = findAccountByIdentifier(accounts, clean);
  if (!account) {
    return { success: false, error: "No account found matching that email or USN." };
  }

  const code = String(crypto.randomInt(100000, 999999));
  const resets = readJsonStore<Record<string, PasswordResetRecord>>(PASSWORD_RESETS_FILE, {});
  resets[account.email.toLowerCase()] = {
    email: account.email,
    codeHash: hashOtpCode(code),
    expiresAt: Date.now() + RESET_OTP_TTL_MS,
  };
  writeJsonStore(PASSWORD_RESETS_FILE, resets);

  return {
    success: true,
    email: account.email,
    firstName: account.firstName,
    role: account.role,
    code,
  };
}

export function confirmPasswordResetServer(params: {
  identifier: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}): { success: boolean; error?: string } {
  if (!params.newPassword || params.newPassword.length < 8) {
    return { success: false, error: "New password must be at least 8 characters." };
  }
  if (params.newPassword !== params.confirmPassword) {
    return { success: false, error: "Passwords do not match." };
  }
  if (!params.code.trim()) {
    return { success: false, error: "Enter the 6-digit verification code from your email." };
  }

  const accounts = getServerAccounts();
  const idx = accounts.findIndex((acc) => {
    const clean = params.identifier.trim().toLowerCase();
    return acc.email.toLowerCase() === clean || (acc.usn && acc.usn.toLowerCase() === clean);
  });

  if (idx === -1) {
    return { success: false, error: "Account not found." };
  }

  const emailKey = accounts[idx].email.toLowerCase();
  const resets = readJsonStore<Record<string, PasswordResetRecord>>(PASSWORD_RESETS_FILE, {});
  const record = resets[emailKey];

  if (!record || Date.now() > record.expiresAt) {
    return { success: false, error: "Reset code expired or not requested. Request a new code." };
  }

  if (hashOtpCode(params.code) !== record.codeHash) {
    return { success: false, error: "Invalid verification code. Please check your email and try again." };
  }

  accounts[idx] = {
    ...accounts[idx],
    passwordHash: hashPasswordServer(params.newPassword),
  };
  writeJsonStore(ACCOUNTS_FILE, accounts);

  delete resets[emailKey];
  writeJsonStore(PASSWORD_RESETS_FILE, resets);

  return { success: true };
}
