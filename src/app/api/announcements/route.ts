import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";
import { getServerRegistrations } from "@/lib/serverRegistrationsStore";
import { sendAnnouncementEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user || user.role !== "admin") {
      return NextResponse.json(
        { success: false, error: "Admin authorization required to send announcements." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const eventTitle = String(body.eventTitle || "All").trim();
    const audience = String(body.audience || "all");
    const subject = String(body.subject || "").trim();
    const message = String(body.message || "").trim();

    if (!subject || !message) {
      return NextResponse.json(
        { success: false, error: "Subject and announcement message are required." },
        { status: 400 }
      );
    }

    const registrations = getServerRegistrations();
    const filtered = registrations.filter((r) => {
      const matchesEvent = eventTitle === "All" || r.eventTitle === eventTitle;
      if (!matchesEvent) return false;
      if (audience === "checked_in") return Boolean(r.checkedIn);
      if (audience === "pending") return !r.checkedIn;
      return true;
    });

    const recipients = filtered.map((r) => r.email).filter(Boolean);
    if (recipients.length === 0) {
      return NextResponse.json(
        { success: false, error: "No registered students match the selected event & audience." },
        { status: 400 }
      );
    }

    const res = await sendAnnouncementEmail({
      recipients,
      eventTitle: eventTitle === "All" ? "All CMRIT Events" : eventTitle,
      subject,
      message,
      senderAdminName: `${user.firstName} ${user.lastName}`,
    });

    if (res.error) {
      return NextResponse.json(
        { success: false, error: res.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      sentCount: res.sentCount,
      sender: res.sender,
      message: `Sent announcement to ${res.sentCount} student(s) via ${res.sender}.`,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Announcement dispatch error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
