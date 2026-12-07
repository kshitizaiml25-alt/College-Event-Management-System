import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";
import { addServerRegistration, getServerRegistrations } from "@/lib/serverRegistrationsStore";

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
