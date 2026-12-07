import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionUser, isAdminAuthenticated } from "@/lib/admin-auth";
import { deleteAdminUser } from "@/lib/admin-users";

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
