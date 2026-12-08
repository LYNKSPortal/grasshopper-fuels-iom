import bcrypt from "bcryptjs";
import { query } from "@/lib/db";

export type AdminRole = "master" | "admin";

export type AdminUser = {
  id: string;
  username: string;
  name: string;
  role: AdminRole;
  createdAt: string;
};

type AdminUserRow = {
  id: string;
  username: string;
  name: string;
  role: AdminRole;
  created_at: string;
};

function mapRow(row: AdminUserRow): AdminUser {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    role: row.role,
    createdAt: row.created_at,
  };
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const result = await query<AdminUserRow>(
    "SELECT id, username, name, role, created_at FROM admin_users ORDER BY created_at ASC"
  );
  return result.rows.map(mapRow);
}

export async function createAdminUser(
  name: string,
  username: string,
  password: string
): Promise<AdminUser> {
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await query<AdminUserRow>(
    "INSERT INTO admin_users (username, name, password_hash) VALUES ($1, $2, $3) RETURNING id, username, name, role, created_at",
    [username.trim().toLowerCase(), name.trim(), passwordHash]
  );
  return mapRow(result.rows[0]);
}

export async function updateAdminUser(
  username: string,
  updates: { name?: string; password?: string }
): Promise<boolean> {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (updates.name) {
    params.push(updates.name.trim());
    sets.push(`name = $${params.length}`);
  }
  if (updates.password) {
    params.push(await bcrypt.hash(updates.password, 10));
    sets.push(`password_hash = $${params.length}`);
  }
  if (sets.length === 0) return false;
  params.push(username.trim().toLowerCase());
  const result = await query(
    `UPDATE admin_users SET ${sets.join(", ")} WHERE username = $${params.length}`,
    params
  );
  return (result.rowCount ?? 0) > 0;
}

export async function resetAdminUserPassword(
  id: string,
  password: string
): Promise<boolean> {
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await query(
    "UPDATE admin_users SET password_hash = $1 WHERE id = $2",
    [passwordHash, id]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteAdminUser(id: string): Promise<boolean> {
  const result = await query(
    "DELETE FROM admin_users WHERE id = $1 AND role <> 'master'",
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function logAdminLogin(
  username: string,
  success: boolean,
  ip?: string,
  userAgent?: string
): Promise<void> {
  await query(
    "INSERT INTO admin_login_log (username, success, ip, user_agent) VALUES ($1, $2, $3, $4)",
    [username.trim().toLowerCase(), success, ip ?? null, userAgent ?? null]
  );
}

export type LoginLogEntry = {
  id: string;
  username: string;
  success: boolean;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
};

export async function getLoginLog(limit = 200): Promise<LoginLogEntry[]> {
  const result = await query<{
    id: string;
    username: string;
    success: boolean;
    ip: string | null;
    user_agent: string | null;
    created_at: string;
  }>(
    "SELECT id, username, success, ip, user_agent, created_at FROM admin_login_log ORDER BY created_at DESC LIMIT $1",
    [limit]
  );
  return result.rows.map((r) => ({
    id: r.id,
    username: r.username,
    success: r.success,
    ip: r.ip,
    userAgent: r.user_agent,
    createdAt: r.created_at,
  }));
}

export type StatusChangeEntry = {
  id: string;
  orderId: string;
  customer: string;
  status: string;
  note: string;
  createdAt: string;
};

/** Order status-change notes across all orders, newest first — the site's
 *  "what changed" audit trail. */
export async function getStatusChangeLog(limit = 200): Promise<StatusChangeEntry[]> {
  const result = await query<{
    id: string;
    order_id: string;
    first_name: string;
    last_name: string;
    status: string;
    note: string;
    created_at: string;
  }>(
    `SELECT n.id, n.order_id, o.first_name, o.last_name, n.status, n.note, n.created_at
     FROM order_status_notes n
     JOIN orders o ON o.id = n.order_id
     ORDER BY n.created_at DESC
     LIMIT $1`,
    [limit]
  );
  return result.rows.map((r) => ({
    id: r.id,
    orderId: r.order_id,
    customer: `${r.first_name} ${r.last_name}`,
    status: r.status,
    note: r.note,
    createdAt: r.created_at,
  }));
}

export async function adminUserExists(username: string): Promise<boolean> {
  const result = await query(
    "SELECT 1 FROM admin_users WHERE username = $1",
    [username.trim().toLowerCase()]
  );
  return result.rows.length > 0;
}

/** Checks username/password against the admin_users table. Returns the user's name and role on success. */
export async function verifyAdminUserCredentials(
  username: string,
  password: string
): Promise<{ name: string; role: AdminRole } | null> {
  const result = await query<{ password_hash: string; name: string; role: AdminRole }>(
    "SELECT password_hash, name, role FROM admin_users WHERE username = $1",
    [username.trim().toLowerCase()]
  );
  if (result.rows.length === 0) return null;
  const ok = await bcrypt.compare(password, result.rows[0].password_hash);
  return ok ? { name: result.rows[0].name, role: result.rows[0].role } : null;
}
