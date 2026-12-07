import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { adminUserExists } from "@/lib/admin-users";
import {
  AdminThemeProvider,
  adminThemeInitScript,
} from "@/components/admin/admin-theme-provider";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSessionUser();
  // Kick out any session that doesn't map to a real admin_users account
  // (deleted users, and sessions issued before per-user logins existed).
  const validAccount =
    !!session?.username && (await adminUserExists(session.username));
  if (!validAccount) {
    redirect("/api/admin/logout");
  }
  return (
    <AdminThemeProvider>
      {/* Applies the stored/system theme to <html> before first paint, so
          there's no flash of the wrong theme on load. */}
      <script dangerouslySetInnerHTML={{ __html: adminThemeInitScript }} />
      <div className="min-h-screen bg-[#e9efec] dark:bg-[#14191a]">
        <AdminSidebar userName={session?.name} userRole={session?.role} />
        <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </AdminThemeProvider>
  );
}
