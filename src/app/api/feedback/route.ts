import { NextResponse } from "next/server";
import { getSessionUserFromCookies } from "@/lib/serverAuthStore";
import {
  deleteFeedbackById,
  getAllFeedback,
  getFeedbackStatsByEvent,
  getSubmittedFeedbackCodesForEmail,
  submitFeedbackServer,
} from "@/lib/serverFeedbackStore";

export async function GET() {
  const stats = getFeedbackStatsByEvent();
  const user = await getSessionUserFromCookies();

  if (!user) {
    return NextResponse.json({ stats });
  }

  if (user.role === "admin") {
    return NextResponse.json({
      stats,
      feedback: getAllFeedback(),
      submittedCodes: getSubmittedFeedbackCodesForEmail(user.email),
    });
  }

  return NextResponse.json({
    stats,
    submittedCodes: getSubmittedFeedbackCodesForEmail(user.email),
  });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUserFromCookies();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Sign in to submit event feedback." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const res = submitFeedbackServer({
      registrationCode: String(body.registrationCode || ""),
      studentEmail: user.email,
      studentRole: user.role,
      rating: Number(body.rating),
      comment: body.comment ? String(body.comment) : "",
    });

    if (!res.success) {
      return NextResponse.json(
        { success: false, error: res.error },
        { status: res.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        entry: res.entry,
        stats: getFeedbackStatsByEvent(),
        submittedCodes: getSubmittedFeedbackCodesForEmail(user.email),
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to submit feedback";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getSessionUserFromCookies();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ success: false, error: "Admin authorization required" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ success: false, error: "Feedback id or code required" }, { status: 400 });
  }

  const deleted = deleteFeedbackById(id);
  return NextResponse.json({ success: deleted });
}
