import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authenticateAdmin } from "@/lib/admin-auth";
import { logAdminLogin } from "@/lib/admin-users";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
} from "@/lib/admin-session";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const username = body?.username;
  const password = body?.password;

  if (typeof username !== "string" || typeof password !== "string") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    request.headers.get("x-real-ip") ??
    undefined;
  const userAgent = request.headers.get("user-agent") ?? undefined;

  const identity = await authenticateAdmin(username, password);
  try {
    await logAdminLogin(username, !!identity, ip, userAgent);
  } catch {
    // Logging must never block a sign-in attempt.
  }
  if (!identity) {
    // Small fixed delay to slow down naive brute-force attempts.
    await new Promise((resolve) => setTimeout(resolve, 400));
    return NextResponse.json(
      { error: "Incorrect username or password." },
      { status: 401 }
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(
    ADMIN_SESSION_COOKIE,
    await createAdminSessionToken(identity.name, identity.username ?? undefined, identity.role),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ADMIN_SESSION_MAX_AGE,
    }
  );

  return NextResponse.json({ success: true });
}
