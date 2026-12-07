import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionUser, isAdminAuthenticated } from "@/lib/admin-auth";
import { createAdminUser, getAdminUsers } from "@/lib/admin-users";

async function isMaster() {
  const session = await getAdminSessionUser();
  return session?.role === "master";
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ users: await getAdminUsers() });
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated()) || !(await isMaster())) {
    return NextResponse.json(
      { error: "Only the master admin can add users." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!name || !username || password.length < 8) {
    return NextResponse.json(
      { error: "Name and username are required, and the password must be at least 8 characters." },
      { status: 400 }
    );
  }

  try {
    const user = await createAdminUser(name, username, password);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json(
      { error: "That username is already taken." },
      { status: 409 }
    );
  }
}
