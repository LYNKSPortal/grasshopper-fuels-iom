import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { updateAdminUser } from "@/lib/admin-users";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
} from "@/lib/admin-session";

export async function PATCH(request: NextRequest) {
  const session = await getAdminSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!name && !password) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }
  if (password && password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 }
    );
  }
  if (!session.username) {
    return NextResponse.json(
      { error: "This account can't be edited here." },
      { status: 400 }
    );
  }

  const updated = await updateAdminUser(session.username, {
    name: name || undefined,
    password: password || undefined,
  });
  if (!updated) {
    return NextResponse.json(
      { error: "This account can't be edited here." },
      { status: 400 }
    );
  }

  // Re-issue the session so the new display name shows immediately.
  if (name) {
    const cookieStore = await cookies();
    cookieStore.set(
      ADMIN_SESSION_COOKIE,
      await createAdminSessionToken(name, session.username),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ADMIN_SESSION_MAX_AGE,
      }
    );
  }
  return NextResponse.json({ success: true });
}
