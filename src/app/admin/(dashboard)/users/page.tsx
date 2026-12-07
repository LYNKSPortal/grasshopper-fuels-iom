import { getAdminUsers } from "@/lib/admin-users";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { UsersManager } from "@/components/admin/users-manager";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const [users, session] = await Promise.all([
    getAdminUsers(),
    getAdminSessionUser(),
  ]);

  return (
    <div className="p-4 sm:p-8">
      <UsersManager users={users} isMaster={session?.role === "master"} />
    </div>
  );
}
