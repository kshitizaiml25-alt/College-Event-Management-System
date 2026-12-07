import type { Registration } from "@/types/campus";
import { readJsonStore, writeJsonStore } from "@/lib/serverJsonStore";
import { getAllLedgerRecords, registerIssuedBarcode, removeIssuedBarcode } from "@/lib/barcodeLedger";
import {
  decrementServerEventRegistered,
  getServerEventById,
  incrementServerEventRegistered,
} from "@/lib/serverEventsStore";

const REGISTRATIONS_FILE = "registrations.json";

function buildRegistrationCode(eventId: string): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const tail = Date.now().toString(36).toUpperCase().slice(-4);
  return `CMRIT26-E${eventId}-${rand}${tail}`;
}

export function getServerRegistrations(): Registration[] {
  const stored = readJsonStore<Registration[]>(REGISTRATIONS_FILE, []);
  if (!Array.isArray(stored)) return [];

  const ledger = getAllLedgerRecords();
  let changed = false;

  const synced = stored.map((r) => {
    const codeKey = (r.registrationCode || r.confirmationId || "").trim().toUpperCase();
    const ledgerRec = ledger[codeKey];
    if (ledgerRec && ledgerRec.scanned && !r.checkedIn) {
      changed = true;
      return {
        ...r,
        checkedIn: true,
        scanCount: ledgerRec.scanAttempts || 1,
        checkedInAt: ledgerRec.scannedAt || new Date().toISOString(),
        checkedInBy: ledgerRec.scannedBy || r.checkedInBy,
      };
    }
    return r;
  });

  if (changed) {
    writeJsonStore(REGISTRATIONS_FILE, synced);
  }
  return synced;
}

export function findServerRegistrationByCode(code: string): Registration | null {
  const clean = code.trim().toUpperCase();
  if (!clean) return null;
  return (
    getServerRegistrations().find(
      (r) =>
        r.registrationCode?.toUpperCase() === clean ||
        r.confirmationId?.toUpperCase() === clean
    ) || null
  );
}

export function addServerRegistration(
  input: Omit<Registration, "id" | "registeredAt" | "checkedIn"> & {
    id?: string;
    registrationCode?: string;
    confirmationId?: string;
  }
): {
  success: boolean;
  status: number;
  error?: string;
  registration?: Registration;
} {
  const event = getServerEventById(input.eventId);
  if (event && event.registered >= event.seats) {
    return {
      success: false,
      status: 409,
      error: `Registration Full! All ${event.seats} seats for "${event.title}" are taken.`,
    };
  }

  const all = getServerRegistrations();
  const emailLow = input.email.trim().toLowerCase();
  const usnUp = input.usn ? input.usn.trim().toUpperCase() : "";

  const dup = all.find(
    (r) =>
      r.eventId === input.eventId &&
      (r.email.toLowerCase() === emailLow || (usnUp && r.usn && r.usn.toUpperCase() === usnUp))
  );

  if (dup) {
    return {
      success: false,
      status: 409,
      error: `This Email or USN (${usnUp || emailLow}) is already registered for "${input.eventTitle}".`,
    };
  }

  const code = (input.registrationCode || input.confirmationId || buildRegistrationCode(input.eventId))
    .trim()
    .toUpperCase();

  const created: Registration = {
    ...input,
    id: input.id || Date.now().toString(),
    registrationCode: code,
    confirmationId: code,
    checkedIn: false,
    scanCount: 0,
    registeredAt: new Date().toISOString(),
  };

  all.push(created);
  writeJsonStore(REGISTRATIONS_FILE, all);
  incrementServerEventRegistered(input.eventId);

  // Immediately pre-register single-use QR pass in ledger for gate scanning
  registerIssuedBarcode({
    code,
    studentName: created.name,
    usn: created.usn,
    studentEmail: created.email,
    eventTitle: created.eventTitle,
  });

  return { success: true, status: 201, registration: created };
}

export function markServerRegistrationCheckedIn(code: string, scannerEmail: string): Registration | null {
  const clean = code.trim().toUpperCase();
  const all = getServerRegistrations();
  const idx = all.findIndex(
    (r) =>
      r.registrationCode?.toUpperCase() === clean ||
      r.confirmationId?.toUpperCase() === clean
  );
  if (idx === -1) return null;

  const updated: Registration = {
    ...all[idx],
    checkedIn: true,
    scanCount: 1,
    checkedInAt: all[idx].checkedInAt || new Date().toISOString(),
    checkedInBy: all[idx].checkedInBy || scannerEmail,
  };
  all[idx] = updated;
  writeJsonStore(REGISTRATIONS_FILE, all);
  return updated;
}

export function removeServerRegistration(idOrCode: string): {
  removed: boolean;
  registration?: Registration;
} {
  const targetClean = idOrCode.trim();
  const targetUpper = targetClean.toUpperCase();
  const all = getServerRegistrations();
  const idx = all.findIndex(
    (r) =>
      r.id === targetClean ||
      r.registrationCode?.toUpperCase() === targetUpper ||
      r.confirmationId?.toUpperCase() === targetUpper
  );
  if (idx === -1) return { removed: false };

  const [removedItem] = all.splice(idx, 1);
  writeJsonStore(REGISTRATIONS_FILE, all);
  decrementServerEventRegistered(removedItem.eventId);
  const code = removedItem.registrationCode || removedItem.confirmationId;
  if (code) {
    removeIssuedBarcode(code);
  }
  return { removed: true, registration: removedItem };
}
