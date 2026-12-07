// ─────────────────────────────────────────────────────────────
//  Registration & Single-Use QR Check-in Client Store + Server Sync
// ─────────────────────────────────────────────────────────────

import type { Registration } from "@/types/campus";
import { syncEventsFromServer } from "@/lib/eventsStore";

export type { Registration };

const KEY = "campushub_registrations";

function buildRegistrationCode(eventId: string): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const tail = Date.now().toString(36).toUpperCase().slice(-4);
  return `CMRIT26-E${eventId}-${rand}${tail}`;
}

function saveRegistrationsCache(list: Registration[], notify = true): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Ignore cache write errors; server JSON remains authoritative
  }
  if (notify) {
    window.dispatchEvent(new Event("campushub:registrations"));
  }
}

export function getRegistrations(): Registration[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(KEY);
    return data ? (JSON.parse(data) as Registration[]) : [];
  } catch {
    return [];
  }
}

/** Sync live registrations & gate QR check-ins from /api/registrations */
export async function syncRegistrationsFromServer(): Promise<Registration[]> {
  if (typeof window === "undefined") return [];
  try {
    const res = await fetch("/api/registrations", { cache: "no-store" });
    if (!res.ok) return getRegistrations();
    const data = await res.json();
    if (Array.isArray(data.registrations)) {
      saveRegistrationsCache(data.registrations, true);
      return data.registrations as Registration[];
    }
  } catch {
    // Fallback to local cache offline
  }
  return getRegistrations();
}

/** Create registration on server (enforces seat cap, cross-device dedup, & QR ledger registration) */
export async function createRegistrationOnServer(
  reg: Omit<Registration, "id" | "registeredAt" | "confirmationId" | "registrationCode" | "checkedIn">
): Promise<{ success: boolean; error?: string; registration?: Registration }> {
  const res = await fetch("/api/registrations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reg),
  });
  const data = await res.json();
  if (!res.ok || !data.success || !data.registration) {
    return {
      success: false,
      error: data.error || "Unable to save registration.",
    };
  }

  const created = data.registration as Registration;
  const current = getRegistrations();
  if (!current.some((r) => r.registrationCode === created.registrationCode)) {
    saveRegistrationsCache([...current, created], true);
  }
  syncEventsFromServer().catch(() => {});
  return { success: true, registration: created };
}

/** Delete/cancel a registration as Admin (releases event seat & removes QR ledger entry) */
export async function removeRegistrationOnServer(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(`/api/registrations?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    return { success: false, error: data.error || "Failed to remove registration." };
  }
  const filtered = getRegistrations().filter((r) => r.id !== id && r.registrationCode !== id);
  saveRegistrationsCache(filtered, true);
  syncEventsFromServer().catch(() => {});
  return { success: true };
}

export function addRegistration(
  reg: Omit<Registration, "id" | "registeredAt" | "confirmationId" | "registrationCode" | "checkedIn">
): Registration {
  const all = getRegistrations();
  const code = buildRegistrationCode(reg.eventId);
  const newReg: Registration = {
    ...reg,
    id: Date.now().toString(),
    registrationCode: code,
    confirmationId: code,
    checkedIn: false,
    scanCount: 0,
    registeredAt: new Date().toISOString(),
  };
  all.push(newReg);
  saveRegistrationsCache(all, true);
  return newReg;
}

/** Check if a given email or USN has already registered for an event */
export function isAlreadyRegistered(eventId: string, email: string, usn?: string): boolean {
  const emailLow = email.trim().toLowerCase();
  const usnUp = usn ? usn.trim().toUpperCase() : "";
  return getRegistrations().some(
    (r) =>
      r.eventId === eventId &&
      (r.email.toLowerCase() === emailLow || (usnUp && r.usn && r.usn.toUpperCase() === usnUp))
  );
}

/** Find ticket by registration/barcode code, USN, or name */
export function findRegistrationsByQuery(query: string): Registration[] {
  const q = query.trim().toUpperCase();
  if (!q) return [];
  return getRegistrations().filter(
    (r) =>
      (r.registrationCode && r.registrationCode.toUpperCase().includes(q)) ||
      (r.confirmationId && r.confirmationId.toUpperCase().includes(q)) ||
      (r.usn && r.usn.toUpperCase().includes(q)) ||
      r.name.toUpperCase().includes(q)
  );
}

/** Find exact registration matching a barcode string */
export function findRegistrationByExactBarcode(code: string): Registration | null {
  const clean = code.trim().toUpperCase();
  if (!clean) return null;
  return (
    getRegistrations().find(
      (r) =>
        r.registrationCode?.toUpperCase() === clean ||
        r.confirmationId?.toUpperCase() === clean
    ) || null
  );
}

/**
 * STRICT ONE-TIME QR SCANNER FALLBACK:
 * Consumes ticket on 1st scan only. Rejects duplicate scans permanently.
 */
export function scanTicketOnce(
  regIdOrCode: string,
  scannerEmail: string
): {
  valid: boolean;
  alreadyScanned: boolean;
  registration: Registration | null;
  message: string;
} {
  const all = getRegistrations();
  const target = regIdOrCode.trim().toUpperCase();
  const idx = all.findIndex(
    (r) =>
      r.id === regIdOrCode ||
      r.registrationCode?.toUpperCase() === target ||
      r.confirmationId?.toUpperCase() === target
  );

  if (idx === -1) {
    return {
      valid: false,
      alreadyScanned: false,
      registration: null,
      message: `No registration found for QR Code "${regIdOrCode}".`,
    };
  }

  const current = all[idx];
  if (current.checkedIn) {
    return {
      valid: false,
      alreadyScanned: true,
      registration: current,
      message: `ALREADY SCANNED ONCE! Duplicate scan blocked for ${current.name} (${current.usn}). First scanned at ${new Date(
        current.checkedInAt || current.registeredAt
      ).toLocaleString()}.`,
    };
  }

  const updated: Registration = {
    ...current,
    checkedIn: true,
    scanCount: 1,
    checkedInAt: new Date().toISOString(),
    checkedInBy: scannerEmail,
  };
  all[idx] = updated;
  saveRegistrationsCache(all, true);

  return {
    valid: true,
    alreadyScanned: false,
    registration: updated,
    message: `VALID 1ST SCAN — Admitted ${updated.name} (${updated.usn}). QR Code is now permanently locked.`,
  };
}

export function clearRegistrations(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(KEY);
  }
}
