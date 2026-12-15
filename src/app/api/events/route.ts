import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";
import {
  addServerEvent,
  getServerEvents,
  removeServerEvent,
  resetServerDefaultEvents,
  updateServerEvent,
} from "@/lib/serverEventsStore";
import { popAndNotifyWaitlist } from "@/lib/serverWaitlistStore";

export async function GET() {
  const events = getServerEvents();
  return NextResponse.json({ events });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ success: false, error: "Admin authorization required" }, { status: 403 });
    }

    const body = await req.json();
    if (body.action === "reset") {
      const events = resetServerDefaultEvents();
      return NextResponse.json({ success: true, events });
    }
    if (!body.title || !body.date || !body.venue) {
      return NextResponse.json(
        { success: false, error: "Title, date, and venue are required" },
        { status: 400 }
      );
    }
    const created = addServerEvent(body);
    return NextResponse.json({ success: true, event: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to save event";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user || user.role !== "admin") {
      return NextResponse.json({ success: false, error: "Admin authorization required" }, { status: 403 });
    }

    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Event id is required" }, { status: 400 });
    }
    const updated = updateServerEvent(String(body.id), body);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Event not found" }, { status: 404 });
    }
    let waitlistNotified = 0;
    if (updated.status !== "ended" && updated.registered < updated.seats) {
      const origin = new URL(req.url).origin;
      const wlRes = await popAndNotifyWaitlist(updated.id, origin);
      waitlistNotified = wlRes.notified;
    }
    return NextResponse.json({ success: true, event: updated, waitlistNotified });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update event";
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
    return NextResponse.json({ success: false, error: "Missing event id" }, { status: 400 });
  }
  const removed = removeServerEvent(id);
  return NextResponse.json({ success: removed });
}
