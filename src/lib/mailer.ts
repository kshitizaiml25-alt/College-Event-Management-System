import nodemailer from "nodemailer";

export interface ConfirmationEmailPayload {
  studentName: string;
  studentEmail: string;
  eventName: string;
  eventDate?: string;
  eventTime?: string;
  eventVenue?: string;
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
 * Sends a registration confirmation email using Gmail SMTP + App Password from .env.
 * Never throws so an email failure will not break registration persistence.
 */
export async function sendRegistrationConfirmationEmail(
  payload: ConfirmationEmailPayload
): Promise<{ sent: boolean; error?: string }> {
  const adminEmail = process.env.SMTP_USER || "kshitijaman1235@gmail.com";
  const appPassword = process.env.SMTP_PASS?.trim();
  const bccEmail = process.env.ADMIN_BCC_EMAIL || "kshitijaman1235@gmail.com";

  if (!adminEmail || !appPassword) {
    console.error("[Mailer] Missing SMTP_USER or SMTP_PASS in environment variables.");
    return { sent: false, error: "SMTP credentials not configured" };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT) || 465,
      secure: true,
      auth: {
        user: adminEmail,
        pass: appPassword,
      },
    });

    const safeName = escapeHtml(payload.studentName);
    const safeEvent = escapeHtml(payload.eventName);
    const safeDate = payload.eventDate ? escapeHtml(payload.eventDate) : "";
    const safeTime = payload.eventTime ? escapeHtml(payload.eventTime) : "";
    const safeVenue = payload.eventVenue ? escapeHtml(payload.eventVenue) : "";

    const subject = `Registration Confirmed: ${payload.eventName}`;

    const html = `
      <div style="font-family: Arial, Helvetica, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; color: #0f172a;">
        <h2 style="margin-top: 0; color: #4f46e5;">Registration Confirmed</h2>
        <p>Hello <strong>${safeName}</strong>,</p>
        <p>You have successfully registered for <strong>${safeEvent}</strong>.</p>
        ${
          safeDate || safeTime || safeVenue
            ? `<div style="background: #f8fafc; padding: 14px 16px; border-radius: 8px; margin: 16px 0; font-size: 14px;">
                ${safeDate ? `<p style="margin: 4px 0;"><strong>Date:</strong> ${safeDate}</p>` : ""}
                ${safeTime ? `<p style="margin: 4px 0;"><strong>Time:</strong> ${safeTime}</p>` : ""}
                ${safeVenue ? `<p style="margin: 4px 0;"><strong>Venue:</strong> ${safeVenue}</p>` : ""}
              </div>`
            : ""
        }
        <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">
          We look forward to seeing you at the event.
        </p>
      </div>
    `;

    await transporter.sendMail({
      from: `"CampusHub Events" <${adminEmail}>`,
      to: payload.studentEmail,
      ...(bccEmail ? { bcc: bccEmail } : {}),
      subject,
      html,
    });

    return { sent: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown email error";
    console.error("[Mailer Error] Failed to send confirmation email:", message);
    return { sent: false, error: message };
  }
}
