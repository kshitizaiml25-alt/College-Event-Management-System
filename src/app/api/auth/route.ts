import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  authenticateServerUser,
  getSessionUserFromCookies,
  registerServerAccount,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from "@/lib/serverAuthStore";
import {
  recordVolunteerLogin,
  recordVolunteerLogout,
  touchVolunteerSession,
} from "@/lib/serverVolunteersStore";
import type { AuthUser, UserRole } from "@/types/campus";

function buildSessionResponse(user: AuthUser, req: Request) {
  const token = signSessionToken(user);
  const proto = req.headers.get("x-forwarded-proto") || new URL(req.url).protocol.replace(":", "");
  const isHttps = proto === "https";
  const res = NextResponse.json({ success: true, user });
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: isHttps,
  });
  return res;
}

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  if (user.role === "volunteer") {
    touchVolunteerSession(user);
  }
  return NextResponse.json({ authenticated: true, user });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = body.action === "signup" ? "signup" : "login";

    if (action === "signup") {
      const result = registerServerAccount({
        firstName: String(body.firstName || ""),
        lastName: String(body.lastName || ""),
        email: String(body.email || ""),
        role: (body.role || "student") as UserRole,
        accessCode: body.accessCode ? String(body.accessCode) : undefined,
        usn: String(body.usn || ""),
        department: String(body.department || ""),
        college: String(body.college || ""),
        password: String(body.password || ""),
        confirmPassword: String(body.confirmPassword || ""),
      });

      if (!result.success || !result.user) {
        return NextResponse.json(
          { success: false, error: result.error || "Signup failed." },
          { status: 400 }
        );
      }
      if (result.user.role === "volunteer") {
        recordVolunteerLogin(result.user);
      }
      return buildSessionResponse(result.user, req);
    }

    const result = authenticateServerUser({
      identifier: String(body.identifier || ""),
      password: String(body.password || ""),
      role: (body.role || "student") as UserRole,
      accessCode: body.accessCode ? String(body.accessCode) : undefined,
    });

    if (!result.success || !result.user) {
      return NextResponse.json(
        { success: false, error: result.error || "Invalid credentials." },
        { status: 401 }
      );
    }

    if (result.user.role === "volunteer") {
      recordVolunteerLogin(result.user);
    }
    return buildSessionResponse(result.user, req);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Authentication error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getSessionUserFromCookies();
  if (user?.role === "volunteer") {
    recordVolunteerLogout(user.email);
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
