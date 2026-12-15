import type { EventFeedback } from "@/types/campus";
import { readJsonStore, writeJsonStore } from "@/lib/serverJsonStore";
import { findServerRegistrationByCode } from "@/lib/serverRegistrationsStore";

const FEEDBACK_FILE = "feedback.json";

export function getAllFeedback(): EventFeedback[] {
  const list = readJsonStore<EventFeedback[]>(FEEDBACK_FILE, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
  );
}

export function getFeedbackStatsByEvent(): Record<string, { avgRating: number; count: number }> {
  const totals: Record<string, { sum: number; count: number }> = {};
  for (const fb of getAllFeedback()) {
    if (!totals[fb.eventId]) totals[fb.eventId] = { sum: 0, count: 0 };
    totals[fb.eventId].sum += Number(fb.rating) || 0;
    totals[fb.eventId].count += 1;
  }

  const stats: Record<string, { avgRating: number; count: number }> = {};
  for (const [eventId, agg] of Object.entries(totals)) {
    stats[eventId] = {
      avgRating: Math.round((agg.sum / agg.count) * 10) / 10,
      count: agg.count,
    };
  }
  return stats;
}

export function getSubmittedFeedbackCodesForEmail(email: string): string[] {
  const low = email.trim().toLowerCase();
  return getAllFeedback()
    .filter((f) => f.email.toLowerCase() === low)
    .map((f) => f.registrationCode.toUpperCase());
}

export function submitFeedbackServer(params: {
  registrationCode: string;
  studentEmail: string;
  studentRole?: string;
  rating: number;
  comment?: string;
}): {
  success: boolean;
  status: number;
  error?: string;
  entry?: EventFeedback;
} {
  const code = params.registrationCode.trim().toUpperCase();
  if (!code) {
    return { success: false, status: 400, error: "Registration pass code is required." };
  }

  const rating = Math.round(Number(params.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { success: false, status: 400, error: "Select a star rating between 1 and 5." };
  }

  const reg = findServerRegistrationByCode(code);
  if (!reg) {
    return { success: false, status: 404, error: "Registration record not found." };
  }

  if (
    params.studentRole !== "admin" &&
    reg.email.toLowerCase() !== params.studentEmail.trim().toLowerCase()
  ) {
    return {
      success: false,
      status: 403,
      error: "You can only rate events you registered for.",
    };
  }

  if (!reg.checkedIn) {
    return {
      success: false,
      status: 403,
      error: "Event feedback unlocks only after your QR pass is scanned at the gate.",
    };
  }

  const all = getAllFeedback();
  const existing = all.find(
    (f) => f.registrationCode.toUpperCase() === code
  );
  if (existing) {
    return {
      success: false,
      status: 409,
      error: "You have already submitted feedback for this event pass.",
    };
  }

  const entry: EventFeedback = {
    id: `fb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    eventId: reg.eventId,
    eventTitle: reg.eventTitle,
    registrationCode: code,
    studentName: reg.name,
    usn: reg.usn || "N/A",
    email: reg.email.toLowerCase(),
    rating,
    comment: String(params.comment || "").trim().slice(0, 500),
    submittedAt: new Date().toISOString(),
  };

  all.unshift(entry);
  writeJsonStore(FEEDBACK_FILE, all);
  return { success: true, status: 201, entry };
}

export function deleteFeedbackById(idOrCode: string): boolean {
  const clean = idOrCode.trim();
  const upper = clean.toUpperCase();
  const all = getAllFeedback();
  const filtered = all.filter(
    (f) => f.id !== clean && f.registrationCode.toUpperCase() !== upper
  );
  if (filtered.length === all.length) return false;
  writeJsonStore(FEEDBACK_FILE, filtered);
  return true;
}
