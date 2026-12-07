import { NextResponse } from "next/server";
import { sendPasswordResetEmail } from "@/lib/mailer";
import { confirmPasswordResetServer, requestPasswordResetServer } from "@/lib/serverAuthStore";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const visible = local.length <= 2 ? local[0] : local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action === "confirm" ? "confirm" : "request";

    if (action === "request") {
      const result = requestPasswordResetServer(String(body.identifier || ""));
      if (!result.success || !result.email || !result.code) {
        return NextResponse.json(
          { success: false, error: result.error || "Unable to create reset code." },
          { status: 400 }
        );
      }

      const mailRes = await sendPasswordResetEmail({
        email: result.email,
        firstName: result.firstName || "User",
        role: result.role || "student",
        code: result.code,
      });

      if (!mailRes.sent) {
        return NextResponse.json(
          {
            success: false,
            error: mailRes.error || "Failed to email reset code. Check Gmail SMTP settings.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        maskedEmail: maskEmail(result.email),
        message: `Sent a 6-digit password reset code to ${maskEmail(result.email)}.`,
      });
    }

    const confirmRes = confirmPasswordResetServer({
      identifier: String(body.identifier || ""),
      code: String(body.code || ""),
      newPassword: String(body.newPassword || ""),
      confirmPassword: String(body.confirmPassword || ""),
    });

    if (!confirmRes.success) {
      return NextResponse.json(
        { success: false, error: confirmRes.error || "Password reset failed." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password updated! You can now sign in with your new password.",
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Password reset error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
