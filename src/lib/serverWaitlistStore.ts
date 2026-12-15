import type { WaitlistEntry } from "@/types/campus";
import { readJsonStore, writeJsonStore } from "@/lib/serverJsonStore";
import { getServerRegistrations } from "@/lib/serverRegistrationsStore";
import { getServerEventById } from "@/lib/serverEventsStore";
import { sendWaitlistSeatOpenEmail } from "@/lib/mailer";

const WAITLIST_FILE = "waitlist.json";

export function getAllWaitlistEntries(): WaitlistEntry[] {
  const list = readJsonStore<WaitlistEntry[]>(WAITLIST_FILE, []);
  return Array.isArray(list) ? list : [];
}

export function getWaitlistCountsByEvent(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of getAllWaitlistEntries()) {
    counts[item.eventId] = (counts[item.eventId] || 0) + 1;
  }
  return counts;
}

export function addToWaitlistServer(input: {
  eventId: string;
  eventTitle: string;
  name: string;
  usn: string;
  email: string;
  phone: string;
}): {
  success: boolean;
  status: number;
  position?: number;
  entry?: WaitlistEntry;
  error?: string;
} {
  const emailLow = input.email.trim().toLowerCase();
  const usnUp = input.usn.trim().toUpperCase();

  const alreadyRegistered = getServerRegistrations().some(
    (r) =>
      r.eventId === input.eventId &&
      (r.email.toLowerCase() === emailLow || (usnUp && r.usn?.toUpperCase() === usnUp))
  );
  if (alreadyRegistered) {
    return {
      success: false,
      status: 409,
      error: "You are already registered for this event!",
    };
  }

  const all = getAllWaitlistEntries();
  const existingIdx = all.findIndex(
    (w) =>
      w.eventId === input.eventId &&
      (w.email.toLowerCase() === emailLow || (usnUp && w.usn?.toUpperCase() === usnUp))
  );

  if (existingIdx !== -1) {
    const position =
      all.slice(0, existingIdx + 1).filter((w) => w.eventId === input.eventId).length;
    return {
      success: false,
      status: 409,
      position,
      error: `Already on waitlist (#${position} in queue) for "${input.eventTitle}".`,
    };
  }

  const entry: WaitlistEntry = {
    id: `wl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    eventId: input.eventId,
    eventTitle: input.eventTitle,
    name: input.name.trim(),
    usn: usnUp,
    email: emailLow,
    phone: input.phone.trim(),
    joinedAt: new Date().toISOString(),
  };

  all.push(entry);
  writeJsonStore(WAITLIST_FILE, all);

  const position = all.filter((w) => w.eventId === input.eventId).length;
  return { success: true, status: 201, position, entry };
}

/** Notify waitlisted students FIFO whenever seats open up on an event */
export async function popAndNotifyWaitlist(
  eventId: string,
  baseUrl?: string
): Promise<{ notified: number; emails: string[] }> {
  const ev = getServerEventById(eventId);
  if (!ev || ev.status === "ended") return { notified: 0, emails: [] };

  const openSeats = (Number(ev.seats) || 0) - (Number(ev.registered) || 0);
  if (openSeats <= 0) return { notified: 0, emails: [] };

  const all = getAllWaitlistEntries();
  const remaining: WaitlistEntry[] = [];
  const toNotify: WaitlistEntry[] = [];

  for (const item of all) {
    if (item.eventId === eventId && toNotify.length < openSeats) {
      toNotify.push(item);
    } else {
      remaining.push(item);
    }
  }

  if (toNotify.length === 0) return { notified: 0, emails: [] };

  writeJsonStore(WAITLIST_FILE, remaining);
  const appBase = baseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const registerUrl = `${appBase.replace(/\/$/, "")}/events/${encodeURIComponent(eventId)}/register`;

  const emails: string[] = [];
  for (const candidate of toNotify) {
    emails.push(candidate.email);
    await sendWaitlistSeatOpenEmail({
      studentName: candidate.name,
      studentEmail: candidate.email,
      eventTitle: ev.title,
      eventDate: ev.date,
      eventVenue: ev.venue,
      registerUrl,
    }).catch(() => {});
  }

  return { notified: toNotify.length, emails };
}
