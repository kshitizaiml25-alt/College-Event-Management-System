import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";
import {
  getBarcodeStatus,
  getRecentScans,
  registerIssuedBarcode,
  scanBarcodeOnceServer,
} from "@/lib/barcodeLedger";
import {
  findServerRegistrationByCode,
  markServerRegistrationCheckedIn,
} from "@/lib/serverRegistrationsStore";
import { getServerVolunteerByEmail } from "@/lib/serverVolunteersStore";

export async function GET(req: Request) {
  const user = await getSessionUserFromCookies();
  if (!user || (user.role !== "admin" && user.role !== "volunteer")) {
    return NextResponse.json({ error: "Volunteer or Admin authorization required" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code")?.trim();
  if (!code) {
    const recent = getRecentScans(25);
    return NextResponse.json(recent);
  }
  const record = getBarcodeStatus(code);
  return NextResponse.json({ found: Boolean(record), record });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user || (user.role !== "admin" && user.role !== "volunteer")) {
      return NextResponse.json(
        { valid: false, error: "Volunteer or Admin authorization required to scan QR codes." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const code = String(body.code || "").trim();
    if (!code) {
      return NextResponse.json({ valid: false, error: "QR Pass code is required" }, { status: 400 });
    }

    const serverReg = findServerRegistrationByCode(code);
    const ledgerRec = getBarcodeStatus(code);
    const isRegistered = Boolean(body.isRegistered) || Boolean(serverReg);

    // Enforce Wrong-Event QR Guard for Volunteers without burning the pass
    if (user.role === "volunteer") {
      const vol = getServerVolunteerByEmail(user.email);
      if (!vol?.assignedEventId || !vol.assignedEventTitle) {
        return NextResponse.json(
          {
            valid: false,
            wrongEvent: true,
            message: "Assign yourself (or wait for Admin assignment) to an ongoing event before scanning student QR passes.",
          },
          { status: 403 }
        );
      }

      const ticketEventTitle = String(
        serverReg?.eventTitle || ledgerRec?.eventTitle || body.eventTitle || ""
      ).trim();

      if (
        ticketEventTitle &&
        ticketEventTitle.toLowerCase() !== vol.assignedEventTitle.trim().toLowerCase()
      ) {
        return NextResponse.json(
          {
            valid: false,
            wrongEvent: true,
            alreadyScanned: false,
            record: ledgerRec || null,
            message: `WRONG EVENT GATE! This QR pass is for "${ticketEventTitle}", but your console is engaged in "${vol.assignedEventTitle}". Pass was NOT consumed.`,
          },
          { status: 409 }
        );
      }
    }

    const result = scanBarcodeOnceServer({
      code,
      scannerEmail: user.email || body.scannerEmail,
      studentName: body.studentName || serverReg?.name,
      usn: body.usn || serverReg?.usn,
      eventTitle: body.eventTitle || serverReg?.eventTitle,
      isRegistered,
    });

    if (result.valid || result.alreadyScanned) {
      markServerRegistrationCheckedIn(code, user.email || body.scannerEmail || "kshitijaman1235@gmail.com");
    }

    const status = result.valid ? 200 : result.unregistered ? 404 : 409;
    return NextResponse.json(result, { status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Verification error";
    return NextResponse.json({ valid: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user || (user.role !== "admin" && user.role !== "volunteer")) {
      return NextResponse.json({ success: false, error: "Authorization required" }, { status: 403 });
    }

    const body = await req.json();
    const code = String(body.code || "").trim();
    if (!code) {
      return NextResponse.json({ success: false, error: "QR Pass code is required" }, { status: 400 });
    }
    const record = registerIssuedBarcode({
      code,
      studentName: body.studentName,
      usn: body.usn,
      studentEmail: body.studentEmail,
      eventTitle: body.eventTitle,
    });
    return NextResponse.json({ success: true, record });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to register QR code";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
