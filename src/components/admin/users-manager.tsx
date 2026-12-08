"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Trash2, UserRound } from "lucide-react";
import type { AdminUser } from "@/lib/admin-users";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function UsersManager({
  users,
  isMaster,
}: {
  users: AdminUser[];
  isMaster: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, password }),
      });
      if (res.ok) {
        setName("");
        setUsername("");
        setPassword("");
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Could not create user.");
      }
    });
  }

  function handleDelete(id: string) {
    setDeletingId(id);
    startTransition(async () => {
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      setDeletingId(null);
      if (res.ok) {
        router.refresh();
      } else {
        setError("Could not delete user.");
      }
    });
  }

  function handleResetPassword(id: string) {
    setResetMessage(null);
    startTransition(async () => {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: resetPassword }),
      });
      if (res.ok) {
        setResettingId(null);
        setResetPassword("");
        setResetMessage("Password updated.");
      } else {
        const data = await res.json().catch(() => null);
        setResetMessage(data?.error ?? "Could not reset password.");
      }
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {!isMaster && (
        <div className="rounded-2xl border border-black/5 bg-white p-5 text-sm text-[#202e25]/60 shadow-sm dark:border-white/10 dark:bg-[#1c2225] dark:text-white/60">
          Only the master admin can add or remove users.
        </div>
      )}
      {isMaster && (
      <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1c2225]">
        <h2 className="font-extrabold text-[#202e25] dark:text-white">
          Add a user
        </h2>
        <p className="mt-1 text-sm text-[#202e25]/60 dark:text-white/60">
          Create a login for someone who needs access to this dashboard.
        </p>
        <form onSubmit={handleCreate} className="mt-4 space-y-3">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (e.g. Lewis)"
            autoComplete="off"
            required
          />
          <Input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            autoComplete="off"
            required
          />
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min. 8 characters)"
            autoComplete="new-password"
            required
            minLength={8}
          />
          {error && (
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          <Button type="submit" disabled={isPending} className="w-full">
            {isPending && !deletingId && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Add User
          </Button>
        </form>
      </div>
      )}

      <div className="space-y-3">
        {users.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/10 bg-white p-8 text-center dark:border-white/15 dark:bg-[#1c2225]">
            <p className="text-sm font-semibold text-[#202e25]/55 dark:text-white/55">
              No users yet — only the main admin login works.
            </p>
          </div>
        ) : (
          users.map((user) => (
            <div
              key={user.id}
              className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1c2225]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#18af8a]/10 text-[#18af8a]">
                  <UserRound className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[#202e25] dark:text-white">
                    {user.name}
                  </p>
                  <p className="text-xs font-medium text-[#202e25]/50 dark:text-white/50">
                    {user.username} · added {formatDate(user.createdAt)}
                  </p>
                </div>
                <span
                  className={
                    user.role === "master"
                      ? "shrink-0 rounded-full bg-[#18af8a]/10 px-2.5 py-1 text-xs font-bold text-[#18af8a]"
                      : "shrink-0 rounded-full bg-black/5 px-2.5 py-1 text-xs font-bold text-[#202e25]/50 dark:bg-white/5 dark:text-white/50"
                  }
                >
                  {user.role === "master" ? "Master" : "Admin"}
                </span>
                {isMaster && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetMessage(null);
                      setResetPassword("");
                      setResettingId((prev) => (prev === user.id ? null : user.id));
                    }}
                    aria-label={`Reset password for ${user.name}`}
                    title={`Reset password for ${user.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#202e25]/40 transition-colors hover:bg-[#18af8a]/10 hover:text-[#18af8a] dark:text-white/40"
                  >
                    <KeyRound className="h-4 w-4" />
                  </button>
                )}
                {isMaster && user.role !== "master" && (
                  <button
                    type="button"
                    onClick={() => handleDelete(user.id)}
                    disabled={isPending}
                    aria-label={`Delete ${user.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#202e25]/40 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:text-white/40 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                  >
                    {deletingId === user.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>
              {isMaster && resettingId === user.id && (
                <div className="mt-3 space-y-2 border-t border-black/5 pt-3 dark:border-white/10">
                  <Input
                    type="password"
                    value={resetPassword}
                    onChange={(e) => setResetPassword(e.target.value)}
                    placeholder="New password (min. 8 characters)"
                    autoComplete="new-password"
                    minLength={8}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      className="flex-1"
                      disabled={isPending || resetPassword.length < 8}
                      onClick={() => handleResetPassword(user.id)}
                    >
                      {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                      Set Password
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setResettingId(null);
                        setResetPassword("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                  {resetMessage && (
                    <p className="text-xs font-medium text-[#202e25]/60 dark:text-white/60">
                      {resetMessage}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
