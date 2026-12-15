import nodemailer from "nodemailer";
import QRCode from "qrcode";

const DEFAULT_ADMIN_EMAIL = "kshitijaman1235@gmail.com";

export interface TicketEmailPayload {
  studentName: string;
  studentUsn?: string;
  studentEmail: string;
  department?: string;
  eventTitle: string;
  eventDate?: string;
  eventVenue?: string;
  eventCategory?: string;
  confirmationId: string;
  college?: string;
  year?: string;
  feeAmount?: number;
  paymentMethod?: string;
  transactionId?: string;
  whatsappUrl?: string;
}

export function getMailerConfigStatus() {
  const senderEmail = process.env.SMTP_USER || DEFAULT_ADMIN_EMAIL;
  const pass = process.env.SMTP_PASS?.trim() || "";
  const liveEmailEnabled = Boolean(pass && !pass.includes("xxxx") && !pass.includes("your16char"));
  return {
    senderEmail,
    bccEmail: process.env.ADMIN_BCC_EMAIL || DEFAULT_ADMIN_EMAIL,
    liveEmailEnabled,
  };
}

function createGmailTransporter(smtpUser: string, smtpPass: string) {
  return nodemailer.createTransport({
    service: process.env.SMTP_SERVICE || "gmail",
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 465,
    secure: true,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Generates the single-use QR pass image and emails it via Gmail SMTP (or Resend fallback).
 * Never throws so registration persistence is never blocked by mail errors.
 */
export async function sendQrTicketEmail(payload: TicketEmailPayload): Promise<{
  emailSent: boolean;
  simulated?: boolean;
  sender: string;
  qrDataUrl: string;
  error?: string;
}> {
  const passCode = String(payload.confirmationId).trim().toUpperCase();
  const qrPayload = JSON.stringify({
    org: "CMRIT-CAMPUSHUB",
    code: passCode,
    usn: payload.studentUsn || "N/A",
    name: payload.studentName,
    event: payload.eventTitle,
    singleUse: true,
    feeINR: Number(payload.feeAmount) || 0,
    txn: payload.transactionId || "FREE",
  });

  const qrBuffer = await QRCode.toBuffer(qrPayload, {
    width: 240,
    margin: 2,
    color: { dark: "#0f172a", light: "#ffffff" },
    errorCorrectionLevel: "M",
  });

  const qrDataUrl = `data:image/png;base64,${qrBuffer.toString("base64")}`;
  const { senderEmail: smtpUser, bccEmail, liveEmailEnabled } = getMailerConfigStatus();
  const smtpPass = process.env.SMTP_PASS?.trim();

  const safeName = escapeHtml(payload.studentName || "Student");
  const safeUsn = escapeHtml(payload.studentUsn || "CMRIT");
  const safeDept = escapeHtml(payload.department || "CMRIT");
  const safeEvent = escapeHtml(payload.eventTitle);
  const safeDate = escapeHtml(payload.eventDate || "TBA");
  const safeVenue = escapeHtml(payload.eventVenue || "CMRIT Campus");
  const safeCat = escapeHtml(payload.eventCategory || "Event");
  const safeYear = escapeHtml(payload.year || "Participant");
  const safeCollege = escapeHtml(payload.college || "CMRIT");
  const safeMethod = escapeHtml(payload.paymentMethod || "UPI");
  const safeTxn = escapeHtml(payload.transactionId || "N/A");

  const feeDisplay =
    Number(payload.feeAmount) > 0
      ? `₹${Number(payload.feeAmount)} Paid (${safeMethod}) · Ref: ${safeTxn}`
      : "₹0 · Free Entry";

  const subject = `Single-Use Event Pass & QR Code – ${payload.eventTitle} | CampusHub CMRIT`;

  const buildEmailHtml = (useCid: boolean) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${escapeHtml(subject)}</title>
    </head>
    <body style="margin: 0; padding: 24px 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
      <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
        <tr>
          <td align="center">
            <table role="presentation" style="max-width: 600px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0,0,0,0.06);" border="0" cellspacing="0" cellpadding="0">
              <tr>
                <td style="padding: 30px 32px; background: linear-gradient(135deg, #4f46e5 0%, #0284c7 100%); text-align: center; color: #ffffff;">
                  <span style="display: inline-block; padding: 4px 12px; background: rgba(255,255,255,0.22); border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 10px;">
                    SINGLE-USE QR CODE ENTRY PASS
                  </span>
                  <h1 style="margin: 0; font-size: 24px; font-weight: 800; line-height: 1.25;">
                    Registration Confirmed!
                  </h1>
                  <p style="margin: 8px 0 0; font-size: 14px; color: rgba(255,255,255,0.94);">
                    Official QR entry pass for <strong>${safeEvent}</strong>
                  </p>
                </td>
              </tr>

              <tr>
                <td style="padding: 24px 28px 12px; text-align: center;">
                  <div style="background-color: #f8fafc; border: 1px dashed #6366f1; border-radius: 14px; padding: 20px 16px;">
                    <span style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #dc2626; font-weight: 800; display: block; margin-bottom: 6px;">
                      ⚠ VALID FOR ONE SCAN ONLY (SINGLE-USE QR CODE)
                    </span>
                    <span style="font-family: 'Courier New', Courier, monospace; font-size: 20px; font-weight: 800; color: #1e1b4b; letter-spacing: 0.06em; display: block; margin-bottom: 14px;">
                      ${escapeHtml(passCode)}
                    </span>

                    <div>
                      <img src="${useCid ? "cid:ticket-qrcode" : qrDataUrl}" alt="Single-Use Event QR Code ${escapeHtml(passCode)}" width="190" height="190" style="display: inline-block; border: 1px solid #cbd5e1; border-radius: 12px; padding: 8px; background: #ffffff;" />
                    </div>

                    <span style="font-size: 11.5px; color: #475569; display: block; margin-top: 12px; line-height: 1.45;">
                      Show this QR Code at the CMRIT venue gate. Once scanned by Admin/Volunteer, it is <strong>permanently locked</strong> and cannot be scanned a second time.
                    </span>
                  </div>
                </td>
              </tr>

              <tr>
                <td style="padding: 16px 32px;">
                  <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px; color: #334155;">
                    Hello <strong>${safeName}</strong> (${safeUsn}), your verified event entry details are below:
                  </p>

                  <table role="presentation" width="100%" style="border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px;" border="0" cellspacing="0" cellpadding="0">
                    <tr style="background-color: #f8fafc;">
                      <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px; width: 38%;">Event</td>
                      <td style="padding: 10px 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 700;">${safeEvent}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px;">USN</td>
                      <td style="padding: 10px 14px; color: #4f46e5; border-bottom: 1px solid #e2e8f0; font-size: 13px; font-weight: 700; font-family: monospace;">${safeUsn}</td>
                    </tr>
                    <tr style="background-color: #f8fafc;">
                      <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px;">Department</td>
                      <td style="padding: 10px 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${safeDept}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px;">Date &amp; Venue</td>
                      <td style="padding: 10px 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${safeDate} · ${safeVenue}</td>
                    </tr>
                    <tr style="background-color: #f8fafc;">
                      <td style="padding: 10px 14px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; font-size: 13px;">Category / Track</td>
                      <td style="padding: 10px 14px; color: #0f172a; border-bottom: 1px solid #e2e8f0; font-size: 13px;">${safeCat} · ${safeYear}</td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 14px; font-weight: 600; color: #475569; font-size: 13px;">Payment (INR)</td>
                      <td style="padding: 10px 14px; color: #16a34a; font-size: 13px; font-weight: 700;">${feeDisplay}</td>
                    </tr>
                  </table>
                  ${
                    payload.whatsappUrl
                      ? `<div style="margin-top: 18px; text-align: center;">
                          <a href="${escapeHtml(payload.whatsappUrl)}" style="display: inline-block; background-color: #16a34a; color: #ffffff; padding: 11px 22px; border-radius: 10px; font-size: 13px; font-weight: 700; text-decoration: none;">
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
                  <p style="margin: 0;">Dispatched from Admin (<strong>${escapeHtml(smtpUser)}</strong>) · <strong>CampusHub × CMRIT</strong> (${safeCollege})</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  if (smtpUser && smtpPass && liveEmailEnabled) {
    try {
      const transporter = createGmailTransporter(smtpUser, smtpPass);

      await transporter.sendMail({
        from: `"CampusHub CMRIT Admin" <${smtpUser}>`,
        to: payload.studentEmail,
        replyTo: smtpUser,
        ...(bccEmail && bccEmail.toLowerCase() !== payload.studentEmail.toLowerCase()
          ? { bcc: bccEmail }
          : {}),
        subject,
        html: buildEmailHtml(true),
        attachments: [
          {
            filename: `${passCode}-qrcode.png`,
            content: qrBuffer,
            cid: "ticket-qrcode",
          },
        ],
      });

      return { emailSent: true, sender: smtpUser, qrDataUrl };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown SMTP error";
      console.error("[Mailer Error] Failed sending Gmail SMTP pass:", message);
      return { emailSent: false, sender: smtpUser, qrDataUrl, error: message };
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey && !resendKey.includes("xxxx")) {
    try {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "onboarding@resend.dev",
          to: [payload.studentEmail],
          subject,
          html: buildEmailHtml(false),
        }),
      });
      if (resendRes.ok) {
        return { emailSent: true, sender: smtpUser, qrDataUrl };
      }
    } catch {
      // fall through to simulated result
    }
  }

  return { emailSent: false, simulated: true, sender: smtpUser, qrDataUrl };
}

/** Sends a 6-digit password reset OTP via Gmail SMTP */
export async function sendPasswordResetEmail(params: {
  email: string;
  firstName: string;
  role: string;
  code: string;
}): Promise<{ sent: boolean; sender: string; error?: string }> {
  const { senderEmail: smtpUser, liveEmailEnabled } = getMailerConfigStatus();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (!smtpUser || !smtpPass || !liveEmailEnabled) {
    return { sent: false, sender: smtpUser, error: "Gmail SMTP password is not configured." };
  }

  try {
    const transporter = createGmailTransporter(smtpUser, smtpPass);
    const safeName = escapeHtml(params.firstName || "User");
    const safeCode = escapeHtml(params.code);
    const safeRole = escapeHtml(params.role.toUpperCase());

    await transporter.sendMail({
      from: `"CampusHub CMRIT Security" <${smtpUser}>`,
      to: params.email,
      replyTo: smtpUser,
      subject: `Password Reset Code (${params.code}) · CampusHub CMRIT`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff; color: #0f172a;">
          <h2 style="margin: 0 0 8px; color: #4f46e5;">Password Reset Request</h2>
          <p style="margin: 0 0 18px; font-size: 14px; color: #475569;">
            Hello <strong>${safeName}</strong> (${safeRole}), use the 6-digit verification code below to reset your CampusHub password. It expires in <strong>15 minutes</strong>.
          </p>
          <div style="background: #f8fafc; border: 1px dashed #6366f1; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 18px;">
            <span style="font-family: 'Courier New', Courier, monospace; font-size: 30px; font-weight: 800; letter-spacing: 0.2em; color: #1e1b4b;">
              ${safeCode}
            </span>
          </div>
          <p style="margin: 0; font-size: 12px; color: #64748b;">
            If you did not request a password reset, you can safely ignore this email. Sent from ${escapeHtml(smtpUser)}.
          </p>
        </div>
      `,
    });

    return { sent: true, sender: smtpUser };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to send reset email";
    return { sent: false, sender: smtpUser, error: msg };
  }
}

/** Dispatches bulk announcements from Admin via BCC batches to preserve student email privacy */
export async function sendAnnouncementEmail(params: {
  recipients: string[];
  eventTitle: string;
  subject: string;
  message: string;
  senderAdminName?: string;
}): Promise<{ sentCount: number; sender: string; error?: string }> {
  const { senderEmail: smtpUser, liveEmailEnabled } = getMailerConfigStatus();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (!smtpUser || !smtpPass || !liveEmailEnabled) {
    return { sentCount: 0, sender: smtpUser, error: "Gmail SMTP password is not configured in .env.local." };
  }

  const uniqueEmails = Array.from(
    new Set(params.recipients.map((e) => e.trim().toLowerCase()).filter(Boolean))
  );
  if (uniqueEmails.length === 0) {
    return { sentCount: 0, sender: smtpUser, error: "No matching student email recipients found." };
  }

  try {
    const transporter = createGmailTransporter(smtpUser, smtpPass);
    const safeEvent = escapeHtml(params.eventTitle);
    const safeSubject = escapeHtml(params.subject);
    const safeBody = escapeHtml(params.message).replace(/\n/g, "<br/>");
    const safeAdmin = escapeHtml(params.senderAdminName || "CMRIT Organizing Committee");

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 580px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background: #ffffff; color: #0f172a;">
        <div style="padding: 24px 28px; background: linear-gradient(135deg, #4f46e5 0%, #0284c7 100%); color: #ffffff;">
          <span style="display: inline-block; padding: 3px 10px; border-radius: 999px; background: rgba(255,255,255,0.2); font-size: 11px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase;">
            OFFICIAL EVENT ANNOUNCEMENT
          </span>
          <h2 style="margin: 8px 0 4px; font-size: 20px; font-weight: 800;">${safeSubject}</h2>
          <p style="margin: 0; font-size: 13px; opacity: 0.92;">Event: <strong>${safeEvent}</strong></p>
        </div>
        <div style="padding: 24px 28px; font-size: 14px; line-height: 1.65; color: #334155;">
          ${safeBody}
        </div>
        <div style="padding: 16px 28px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b;">
          Sent by <strong>${safeAdmin}</strong> (${escapeHtml(smtpUser)}) · <strong>CampusHub × CMRIT</strong>
        </div>
      </div>
    `;

    const batchSize = 30;
    let sentCount = 0;
    for (let i = 0; i < uniqueEmails.length; i += batchSize) {
      const batch = uniqueEmails.slice(i, i + batchSize);
      await transporter.sendMail({
        from: `"CampusHub CMRIT Admin" <${smtpUser}>`,
        to: smtpUser,
        bcc: batch,
        replyTo: smtpUser,
        subject: `[CampusHub · ${params.eventTitle}] ${params.subject}`,
        html,
      });
      sentCount += batch.length;
    }

    return { sentCount, sender: smtpUser };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed sending announcement email";
    return { sentCount: 0, sender: smtpUser, error: msg };
  }
}

/** Notifies a waitlisted student via Gmail SMTP when a seat opens */
export async function sendWaitlistSeatOpenEmail(params: {
  studentName: string;
  studentEmail: string;
  eventTitle: string;
  eventDate?: string;
  eventVenue?: string;
  registerUrl: string;
}): Promise<{ sent: boolean; sender: string; error?: string }> {
  const { senderEmail: smtpUser, liveEmailEnabled } = getMailerConfigStatus();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (!smtpUser || !smtpPass || !liveEmailEnabled) {
    return { sent: false, sender: smtpUser, error: "Gmail SMTP password not configured" };
  }

  try {
    const transporter = createGmailTransporter(smtpUser, smtpPass);
    const safeName = escapeHtml(params.studentName || "Student");
    const safeEvent = escapeHtml(params.eventTitle);
    const safeDate = escapeHtml(params.eventDate || "TBA");
    const safeVenue = escapeHtml(params.eventVenue || "CMRIT Campus");
    const safeUrl = escapeHtml(params.registerUrl);

    await transporter.sendMail({
      from: `"CampusHub CMRIT Waitlist" <${smtpUser}>`,
      to: params.studentEmail,
      replyTo: smtpUser,
      subject: `Seat Available Now! ${params.eventTitle} | CampusHub CMRIT`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; max-width: 540px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; background: #ffffff; color: #0f172a;">
          <div style="padding: 24px 28px; background: linear-gradient(135deg, #16a34a 0%, #0284c7 100%); color: #ffffff; text-align: center;">
            <span style="display: inline-block; padding: 4px 12px; border-radius: 999px; background: rgba(255,255,255,0.2); font-size: 11px; font-weight: 700; text-transform: uppercase;">
              WAITLIST SEAT OPENED
            </span>
            <h2 style="margin: 10px 0 4px; font-size: 22px; font-weight: 800;">A Seat Just Opened Up!</h2>
          </div>
          <div style="padding: 24px 28px; font-size: 14px; line-height: 1.65; color: #334155;">
            <p style="margin-top: 0;">Hello <strong>${safeName}</strong>,</p>
            <p>Good news! A spot has just become available for <strong>${safeEvent}</strong> (${safeDate} · ${safeVenue}).</p>
            <div style="margin: 22px 0; text-align: center;">
              <a href="${safeUrl}" style="display: inline-block; background-color: #4f46e5; color: #ffffff; padding: 12px 24px; border-radius: 10px; font-size: 14px; font-weight: 700; text-decoration: none;">
                Claim Your Seat &amp; Get QR Pass →
              </a>
            </div>
            <p style="margin-bottom: 0; font-size: 12px; color: #64748b;">
              Seats fill first-come, first-served. Sent from ${escapeHtml(smtpUser)} · CampusHub × CMRIT.
            </p>
          </div>
        </div>
      `,
    });

    return { sent: true, sender: smtpUser };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed sending waitlist alert";
    return { sent: false, sender: smtpUser, error: msg };
  }
}
