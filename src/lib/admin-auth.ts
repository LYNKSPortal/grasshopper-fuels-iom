import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  parseAdminSessionPayload,
  verifyAdminSessionToken,
} from "@/lib/admin-session";
import { verifyAdminUserCredentials } from "@/lib/admin-users";

export { ADMIN_SESSION_COOKIE };

export type AdminIdentity = {
  name: string;
  username: string | null;
  role: "master" | "admin";
};

/** Returns the identity of the authenticated admin, or null. Only users
 *  in the admin_users table can sign in. */
export async function authenticateAdmin(
  username: string,
  password: string
): Promise<AdminIdentity | null> {
  try {
    const dbUser = await verifyAdminUserCredentials(username, password);
    if (!dbUser) return null;
    return {
      name: dbUser.name,
      username: username.trim().toLowerCase(),
      role: dbUser.role,
    };
  } catch {
    return null;
  }
}

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<boolean> {
  return (await authenticateAdmin(username, password)) !== null;
}

/** The display name and username of the currently signed-in admin, if any. */
export async function getAdminSessionUser(): Promise<{
  name: string | null;
  username: string | null;
  role: "master" | "admin" | null;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!(await verifyAdminSessionToken(token))) return null;
  const parsed = parseAdminSessionPayload(token!.split(".")[0]);
  return {
    name: parsed.name,
    username: parsed.username,
    role: parsed.role === "master" || parsed.role === "admin" ? parsed.role : null,
  };
}

/** The display name of the currently signed-in admin, if any. */
export async function getAdminSessionName(): Promise<string | null> {
  return (await getAdminSessionUser())?.name ?? null;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return verifyAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
}
