import { NextResponse } from "next/server";
import { registerIssuedBarcode } from "@/lib/barcodeLedger";
import { getMailerConfigStatus, sendQrTicketEmail } from "@/lib/mailer";

export async function GET() {
  return NextResponse.json(getMailerConfigStatus());
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      studentName,
      studentUsn,
      studentEmail,
      department,
      eventTitle,
      eventDate,
      eventVenue,
      eventCategory,
      confirmationId,
      college,
      year,
      feeAmount,
      paymentMethod,
      transactionId,
      whatsappUrl,
    } = body;

    if (!studentEmail || !eventTitle || !confirmationId) {
      return NextResponse.json(
        { success: false, error: "Missing required registration details" },
        { status: 400 }
      );
    }

    const passCode = String(confirmationId).trim().toUpperCase();

    // Register this single-use QR code in the server verification ledger
    registerIssuedBarcode({
      code: passCode,
      studentName,
      usn: studentUsn,
      studentEmail,
      eventTitle,
    });

    const mailResult = await sendQrTicketEmail({
      studentName: studentName || "Student",
      studentUsn,
      studentEmail,
      department,
      eventTitle,
      eventDate,
      eventVenue,
      eventCategory,
      confirmationId: passCode,
      college,
      year,
      feeAmount,
      paymentMethod,
      transactionId,
      whatsappUrl,
    });

    return NextResponse.json({
      success: true,
      emailSent: mailResult.emailSent,
      simulated: mailResult.simulated,
      sender: mailResult.sender,
      recipient: studentEmail,
      confirmationId: passCode,
      qrDataUrl: mailResult.qrDataUrl,
      ...(mailResult.simulated
        ? {
            note: "Single-use QR code recorded in verification ledger. Add Gmail App Password in .env.local SMTP_PASS to dispatch live email.",
          }
        : {}),
      ...(mailResult.error ? { warning: mailResult.error } : {}),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to process QR ticket email";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
