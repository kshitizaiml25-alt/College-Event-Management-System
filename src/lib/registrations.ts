// ─────────────────────────────────────────────────────────────
//  Registration & Single-Use Barcode Check-in Store
// ─────────────────────────────────────────────────────────────

export interface Registration {
  id: string;
  registrationCode: string;
  confirmationId: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  eventCategory: string;
  name: string;
  usn: string;
  email: string;
  phone: string;
  department: string;
  semester: string;
  college: string;
  year: string;
  eventSpecificAnswer?: string;
  feeAmount: number;
  paymentStatus: "free" | "paid";
  paymentMethod: "Free Entry" | "UPI" | "Card / NetBanking";
  transactionId: string;
  checkedIn: boolean;
  scanCount?: number;
  checkedInAt?: string;
  checkedInBy?: string;
  whatsappUrl?: string;
  registeredAt: string;
}

const KEY = "campushub_registrations";

function buildRegistrationCode(eventId: string): string {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  const tail = Date.now().toString(36).toUpperCase().slice(-4);
  return `CMRIT26-E${eventId}-${rand}${tail}`;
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
  localStorage.setItem(KEY, JSON.stringify(all));
  window.dispatchEvent(new Event("campushub:registrations"));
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
 * STRICT ONE-TIME BARCODE SCANNER:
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
      message: `No registration found for barcode "${regIdOrCode}".`,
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
  localStorage.setItem(KEY, JSON.stringify(all));
  window.dispatchEvent(new Event("campushub:registrations"));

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
