import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";
import {
  addToWaitlistServer,
  getAllWaitlistEntries,
  getWaitlistCountsByEvent,
} from "@/lib/serverWaitlistStore";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const eventId = searchParams.get("eventId")?.trim();
  const counts = getWaitlistCountsByEvent();

  if (eventId) {
    return NextResponse.json({ eventId, count: counts[eventId] || 0 });
  }

  const user = await getSessionUserFromCookies();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ counts });
  }

  return NextResponse.json({
    waitlist: getAllWaitlistEntries(),
    counts,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const eventId = String(body.eventId || "").trim();
    const eventTitle = String(body.eventTitle || "").trim();
    const name = String(body.name || "").trim();
    const usn = String(body.usn || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();

    if (!eventId || !eventTitle || !name || !usn || !email) {
      return NextResponse.json(
        { success: false, error: "Name, USN, Email, and Event details are required to join waitlist." },
        { status: 400 }
      );
    }

    const res = addToWaitlistServer({ eventId, eventTitle, name, usn, email, phone });
    if (!res.success) {
      return NextResponse.json(
        { success: false, error: res.error, position: res.position },
        { status: res.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        position: res.position,
        entry: res.entry,
        message: `Added to waitlist (#${res.position}). We will email ${email} as soon as a seat opens.`,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to join waitlist";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
