// ─────────────────────────────────────────────────────────────
//  Registration & QR Check-in Store — localStorage persistence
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

/** Find ticket by registration code or USN (for Volunteer/Admin check-in) */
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

/** Mark attendee checked in at venue */
export function toggleCheckIn(regId: string, volunteerEmail: string): Registration | null {
  const all = getRegistrations();
  const idx = all.findIndex((r) => r.id === regId);
  if (idx === -1) return null;

  const current = all[idx];
  const updated: Registration = {
    ...current,
    checkedIn: !current.checkedIn,
    checkedInAt: !current.checkedIn ? new Date().toISOString() : undefined,
    checkedInBy: !current.checkedIn ? volunteerEmail : undefined,
  };
  all[idx] = updated;
  localStorage.setItem(KEY, JSON.stringify(all));
  window.dispatchEvent(new Event("campushub:registrations"));
  return updated;
}

export function clearRegistrations(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(KEY);
  }
}
