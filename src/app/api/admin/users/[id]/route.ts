import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionUser, isAdminAuthenticated } from "@/lib/admin-auth";
import { deleteAdminUser, resetAdminUserPassword } from "@/lib/admin-users";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "master") {
    return NextResponse.json(
      { error: "Only the master admin can reset passwords." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const password = body?.password;
  if (typeof password !== "string" || password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const { id } = await params;
  const updated = await resetAdminUserPassword(id, password);
  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "master") {
    return NextResponse.json(
      { error: "Only the master admin can remove users." },
      { status: 403 }
    );
  }

  const { id } = await params;
  const deleted = await deleteAdminUser(id);
  if (!deleted) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
