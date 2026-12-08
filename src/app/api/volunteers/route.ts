import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";
import {
  assignVolunteerToEvent,
  getServerVolunteerByEmail,
  listServerVolunteers,
  setVolunteerLockServer,
  touchVolunteerSession,
} from "@/lib/serverVolunteersStore";

export async function GET() {
  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  if (user.role === "admin") {
    return NextResponse.json({ volunteers: listServerVolunteers() });
  }

  if (user.role === "volunteer") {
    const volunteer = touchVolunteerSession(user);
    return NextResponse.json({ volunteer });
  }

  return NextResponse.json({ error: "Volunteer or Admin authorization required" }, { status: 403 });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user || (user.role !== "admin" && user.role !== "volunteer")) {
      return NextResponse.json(
        { success: false, error: "Volunteer or Admin authorization required" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const eventId = String(body.eventId || "").trim();
    if (!eventId) {
      return NextResponse.json({ success: false, error: "Event selection is required" }, { status: 400 });
    }

    let volunteerEmail = user.email;
    let assignedBy = "self";

    if (user.role === "admin") {
      volunteerEmail = String(body.volunteerEmail || "").trim();
      if (!volunteerEmail) {
        return NextResponse.json(
          { success: false, error: "Volunteer email is required" },
          { status: 400 }
        );
      }
      assignedBy = `Admin (${user.email})`;
    } else if (body.volunteerEmail && String(body.volunteerEmail).trim().toLowerCase() !== user.email.toLowerCase()) {
      return NextResponse.json(
        { success: false, error: "Volunteers can only engage their own console account." },
        { status: 403 }
      );
    }

    const result = assignVolunteerToEvent({
      volunteerEmail,
      eventId,
      assignedBy,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      success: true,
      volunteer: result.volunteer || getServerVolunteerByEmail(volunteerEmail),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to assign volunteer";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Only Admin can lock or unlock a volunteer." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const volunteerEmail = String(body.volunteerEmail || "").trim();
    if (!volunteerEmail || typeof body.locked !== "boolean") {
      return NextResponse.json(
        { success: false, error: "volunteerEmail and locked (boolean) are required." },
        { status: 400 }
      );
    }

    const result = setVolunteerLockServer({
      volunteerEmail,
      locked: body.locked,
      adminEmail: user.email,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      success: true,
      volunteer: result.volunteer,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update volunteer lock";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
