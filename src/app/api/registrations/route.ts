import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";
import {
  addServerRegistration,
  getServerRegistrations,
  removeServerRegistration,
} from "@/lib/serverRegistrationsStore";
import { popAndNotifyWaitlist } from "@/lib/serverWaitlistStore";

export async function GET() {
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ error: "Authentication required", registrations: [] }, { status: 401 });
  }

  const all = getServerRegistrations();
  if (user.role === "admin" || user.role === "volunteer") {
    return NextResponse.json({ registrations: all });
  }

  const emailLow = user.email.trim().toLowerCase();
  const usnUp = user.usn?.trim().toUpperCase() || "";
  const own = all.filter(
    (r) =>
      r.email.toLowerCase() === emailLow ||
      (usnUp && r.usn && r.usn.toUpperCase() === usnUp)
  );
  return NextResponse.json({ registrations: own });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body.eventId || !body.eventTitle || !body.email || !body.name) {
      return NextResponse.json(
        { success: false, error: "Missing required student or event registration details" },
        { status: 400 }
      );
    }

    const result = addServerRegistration(body);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { success: true, registration: result.registration },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to save registration";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getSessionUserFromCookies();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Admin authorization required" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ success: false, error: "Registration id is required" }, { status: 400 });
  }

  const res = removeServerRegistration(id);
  if (!res.removed) {
    return NextResponse.json({ success: false, error: "Registration not found" }, { status: 404 });
  }
  let waitlistNotified = 0;
  if (res.registration?.eventId) {
    const origin = new URL(req.url).origin;
    const wlRes = await popAndNotifyWaitlist(res.registration.eventId, origin);
    waitlistNotified = wlRes.notified;
  }
  return NextResponse.json({ success: true, removed: res.registration, waitlistNotified });
}
