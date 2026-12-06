import { NextResponse } from "next/server";
import { getBarcodeStatus, registerIssuedBarcode, scanBarcodeOnceServer } from "@/lib/barcodeLedger";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ error: "Missing barcode code" }, { status: 400 });
  }
  const record = getBarcodeStatus(code);
  return NextResponse.json({ found: Boolean(record), record });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = String(body.code || "").trim();
    if (!code) {
      return NextResponse.json({ valid: false, error: "Barcode code is required" }, { status: 400 });
    }

    const result = scanBarcodeOnceServer({
      code,
      scannerEmail: body.scannerEmail,
      studentName: body.studentName,
      usn: body.usn,
      eventTitle: body.eventTitle,
    });

    return NextResponse.json(result, { status: result.valid ? 200 : 409 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Verification error";
    return NextResponse.json({ valid: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const code = String(body.code || "").trim();
    if (!code) {
      return NextResponse.json({ success: false, error: "Barcode code is required" }, { status: 400 });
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
    const msg = err instanceof Error ? err.message : "Failed to register barcode";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
