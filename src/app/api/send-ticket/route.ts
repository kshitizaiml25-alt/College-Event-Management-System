import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import QRCode from "qrcode";

const DEFAULT_ADMIN_EMAIL = "admin7651@gmail.com";

export async function GET() {
  const senderEmail = process.env.SMTP_USER || DEFAULT_ADMIN_EMAIL;
  const pass = process.env.SMTP_PASS?.trim() || "";
  const liveEmailEnabled = Boolean(pass && !pass.includes("xxxx") && !pass.includes("your16char"));
  return NextResponse.json({
    senderEmail,
    bccEmail: process.env.ADMIN_BCC_EMAIL || DEFAULT_ADMIN_EMAIL,
    liveEmailEnabled,
  });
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

    const qrPayload = JSON.stringify({
      org: "CMRIT-CAMPUSHUB",
      code: confirmationId,
      usn: studentUsn || "N/A",
      name: studentName,
      event: eventTitle,
      feeINR: Number(feeAmount) || 0,
      txn: transactionId || "FREE",
    });

    const qrDataUrl = await QRCode.toDataURL(qrPayload, {
      width: 180,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    });

    const feeDisplay =
      Number(feeAmount) > 0
        ? `₹${feeAmount} Paid (${paymentMethod || "UPI"}) · Ref: ${transactionId || "N/A"}`
        : "₹0 · Free Entry";

    const subject = `Registration Confirmed – ${eventTitle} | CampusHub CMRIT`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
      </head>
      <body style="margin: 0; padding: 24px 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center">
              <table role="presentation" style="max-width: 600px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.06);" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding: 32px; background: linear-gradient(135deg, #4f46e5 0%, #0284c7 100%); text-align: center; color: #ffffff;">
                    <span style="display: inline-block; padding: 4px 12px; background: rgba(255,255,255,0.2); border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 10px;">
                      CMRIT CampusHub Official Pass
                    </span>
                    <h1 style="margin: 0; font-size: 24px; font-weight: 800; line-height: 1.25;">
                      Registration Confirmed!
                    </h1>
                    <p style="margin: 8px 0 0; font-size: 14px; color: rgba(255,255,255,0.92);">
                      You are officially registered for <strong>${eventTitle}</strong>
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 24px 32px 10px; text-align: center;">
                    <div style="background-color: #f8fafc; border: 1px dashed #818cf8; border-radius: 12px; padding: 18px;">
                      <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #4f46e5; font-weight: 700; display: block; margin-bottom: 4px;">
                        Registration Code
                      </span>
                      <span style="font-family: 'Courier New', Courier, monospace; font-size: 22px; font-weight: 800; color: #1e1b4b; letter-spacing: 0.06em; display: block; margin-bottom: 12px;">
                        ${confirmationId}
                      </span>
                      <img src="${qrDataUrl}" alt="Event QR Code" width="150" height="150" style="display: inline-block; border: 1px solid #e2e8f0; border-radius: 8px; padding: 6px; background: #ffffff;" />
                      <span style="font-size: 11px; color: #475569; display: block; margin-top: 8px;">
                        Show this QR Code &amp; Registration Code at the venue check-in desk.
                      </span>
                    </div>
                  </td>
                </tr>

                <tr>
                  <td style="padding: 16px 32px;">
                    <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px; color: #334155;">
                      Hello <strong>${studentName}</strong> (${studentUsn || "CMRIT"}), your verified event entry details are below:
                    </p>

                    <table role="presentation" width="100%" style="border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px;" border="0" cellspacing="0" cellpadding="0">
                      <tr style="background-color: #f8fafc;">
                        <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px; width: 38%;">Event</td>
                        <td style="padding: 10px 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 700;">${eventTitle}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px;">USN</td>
                        <td style="padding: 10px 14px; color: #4f46e5; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 700; font-family: monospace;">${studentUsn || "N/A"}</td>
                      </tr>
                      <tr style="background-color: #f8fafc;">
                        <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px;">Department</td>
                        <td style="padding: 10px 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${department || "CMRIT"}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px;">Date &amp; Venue</td>
                        <td style="padding: 10px 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${eventDate} · ${eventVenue}</td>
                      </tr>
                      <tr style="background-color: #f8fafc;">
                        <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px;">Category / Track</td>
                        <td style="padding: 10px 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${eventCategory} · ${year || "Participant"}</td>
                      </tr>
                      <tr>
                        <td style="padding: 10px 14px; font-weight: 600; color: #475569; font-size: 13px;">Payment (INR)</td>
                        <td style="padding: 10px 14px; color: #16a34a; font-size: 13px; font-weight: 700;">${feeDisplay}</td>
                      </tr>
                    </table>
                    ${
                      whatsappUrl
                        ? `<div style="margin-top: 18px; text-align: center;">
                            <a href="${whatsappUrl}" style="display: inline-block; background-color: #16a34a; color: #ffffff; padding: 11px 22px; border-radius: 10px; font-size: 13px; font-weight: 700; text-decoration: none;">
                              Join Official Event WhatsApp Group →
                            </a>
                          </div>`
                        : ""
                    }
                  </td>
                </tr>

                <tr>
                  <td style="padding: 20px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; font-size: 12px; color: #64748b;">
                    <p style="margin: 0 0 4px;">CMR Institute of Technology · #132, AECS Layout, Bengaluru – 37</p>
                    <p style="margin: 0;">Automated Pass by <strong>CampusHub × CMRIT</strong> (${college || "CMRIT"})</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const smtpUser = process.env.SMTP_USER || DEFAULT_ADMIN_EMAIL;
    const smtpPass = process.env.SMTP_PASS?.trim();
    const bccEmail = process.env.ADMIN_BCC_EMAIL || DEFAULT_ADMIN_EMAIL;

    if (smtpUser && smtpPass && !smtpPass.includes("xxxx") && !smtpPass.includes("your16char")) {
      const transporter = nodemailer.createTransport({
        service: process.env.SMTP_SERVICE || "gmail",
        host: process.env.SMTP_HOST || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT) || 465,
        secure: true,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: `"CampusHub CMRIT Events" <${smtpUser}>`,
        to: studentEmail,
        replyTo: smtpUser,
        ...(bccEmail && bccEmail.toLowerCase() !== studentEmail.toLowerCase() ? { bcc: bccEmail } : {}),
        subject,
        html: htmlContent,
      });

      return NextResponse.json({
        success: true,
        emailSent: true,
        sender: smtpUser,
        recipient: studentEmail,
        confirmationId,
      });
    }

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey && !resendKey.includes("xxxx")) {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "onboarding@resend.dev",
          to: [studentEmail],
          subject,
          html: htmlContent,
        }),
      });

      if (resendRes.ok) {
        return NextResponse.json({
          success: true,
          emailSent: true,
          recipient: studentEmail,
          confirmationId,
        });
      }
    }

    return NextResponse.json({
      success: true,
      emailSent: false,
      simulated: true,
      recipient: studentEmail,
      confirmationId,
      note: "Ticket + QR recorded. Configure SMTP_USER & SMTP_PASS in .env.local for live email delivery.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to process ticket email";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
