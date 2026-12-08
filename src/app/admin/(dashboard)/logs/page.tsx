import { redirect } from "next/navigation";
import { getAdminSessionUser } from "@/lib/admin-auth";
import { getLoginLog, getStatusChangeLog } from "@/lib/admin-users";
import { orderStatuses } from "@/lib/order-types";
import { CheckCircle2, XCircle } from "lucide-react";

export const dynamic = "force-dynamic";

const statusLabels = Object.fromEntries(
  orderStatuses.map((s) => [s.value, s.label])
) as Record<string, string>;

const legacyStatusLabels: Record<string, string> = {
  in_process: "Order is on its way",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function AdminLogsPage() {
  const session = await getAdminSessionUser();
  if (session?.role !== "master") redirect("/admin/orders");

  const [logins, changes] = await Promise.all([
    getLoginLog(),
    getStatusChangeLog(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-8 p-4 sm:p-8">
      <section>
        <h2 className="mb-3 font-extrabold text-[#202e25] dark:text-white">
          Sign-in attempts
        </h2>
        {logins.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-black/10 bg-white p-6 text-center text-sm font-semibold text-[#202e25]/55 dark:border-white/15 dark:bg-[#1c2225] dark:text-white/55">
            No sign-in attempts recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {logins.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-3 rounded-2xl border border-black/5 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1c2225]"
              >
                {entry.success ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#18af8a]" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500 dark:text-red-400" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#202e25] dark:text-white">
                    {entry.username}{" "}
                    <span className="font-normal text-[#202e25]/50 dark:text-white/50">
                      {entry.success ? "signed in" : "failed to sign in"}
                    </span>
                  </p>
                  <p className="text-xs text-[#202e25]/50 dark:text-white/50">
                    {formatDate(entry.createdAt)}
                    {entry.ip ? ` · ${entry.ip}` : ""}
                  </p>
                  {entry.userAgent && (
                    <p className="mt-0.5 truncate text-xs text-[#202e25]/40 dark:text-white/40">
                      {entry.userAgent}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-extrabold text-[#202e25] dark:text-white">
          Order status changes
        </h2>
        {changes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-black/10 bg-white p-6 text-center text-sm font-semibold text-[#202e25]/55 dark:border-white/15 dark:bg-[#1c2225] dark:text-white/55">
            No status changes recorded yet.
          </p>
        ) : (
          <div className="space-y-2">
            {changes.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1c2225]"
              >
                <p className="text-sm text-[#202e25]/80 dark:text-white/80">
                  <span className="font-bold text-[#202e25] dark:text-white">
                    {entry.customer}
                  </span>{" "}
                  &rarr;{" "}
                  <span className="font-bold text-[#18af8a]">
                    {statusLabels[entry.status] ?? legacyStatusLabels[entry.status] ?? entry.status}
                  </span>
                </p>
                {entry.note && (
                  <p className="mt-1 text-sm text-[#202e25]/60 dark:text-white/60">
                    {entry.note}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#202e25]/45 dark:text-white/45">
                  {formatDate(entry.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
