"use client";

import { CheckCircle2, Inbox, XCircle } from "lucide-react";
import { OrderStatusSelect } from "@/components/admin/order-status-select";
import { RefreshPaymentButton } from "@/components/admin/refresh-payment-button";
import { DeleteOrderButton } from "@/components/admin/delete-order-button";
import { orderStatuses, type EmailType, type Order, type OrderStatus } from "@/lib/order-types";

function splitOrderItems(order: string): string[] {
  return order
    .split(", ")
    .map((item) => item.trim())
    .filter(Boolean);
}

const paymentStatusStyles: Record<Order["paymentStatus"], string> = {
  unpaid: "bg-black/5 text-[#202e25]/50 dark:bg-white/5 dark:text-white/50",
  pending: "bg-black/5 text-[#202e25]/60 dark:bg-white/5 dark:text-white/60",
  paid: "bg-black/5 text-[#202e25]/60 dark:bg-white/5 dark:text-white/60",
  failed: "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400",
  cancelled: "bg-black/5 text-[#202e25]/50 dark:bg-white/5 dark:text-white/50",
};

const paymentStatusLabels: Record<Order["paymentStatus"], string> = {
  unpaid: "Unpaid",
  pending: "Payment Pending via Cashflows",
  paid: "Payment Taken via Cashflows",
  failed: "Payment Failed via Cashflows",
  cancelled: "Payment Cancelled via Cashflows",
};

function PaymentBadge({ status }: { status: Order["paymentStatus"] }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${paymentStatusStyles[status]}`}
    >
      {paymentStatusLabels[status]}
    </span>
  );
}

const statusBadgeStyles: Record<OrderStatus, string> = {
  pending: "border-red-200 bg-red-50 text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400",
  in_process: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400",
  done: "border-[#63cd26]/30 bg-[#63cd26]/10 text-[#3f8a12] dark:text-[#8fe94f]",
};

const statusLabels = Object.fromEntries(
  orderStatuses.map((s) => [s.value, s.label])
) as Record<OrderStatus, string>;

const emailTypeLabels: Record<EmailType, string> = {
  confirmation: "Order confirmation",
  status_pending: "Status update: Payment has been made",
  status_in_process: "Status update: Order is on its way",
  status_done: "Status update: Order is complete",
};

function EmailLogList({ logs }: { logs: Order["emailLogs"] }) {
  if (logs.length === 0) return null;
  return (
    <div className="mt-2 space-y-1 border-t border-black/5 pt-2 dark:border-white/10">
      <p className="text-[0.65rem] font-bold uppercase tracking-wide text-[#202e25]/40 dark:text-white/40">
        Emails
      </p>
      {logs.map((log) => (
        <div key={log.id} className="flex items-start gap-1.5 text-xs">
          {log.success ? (
            <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#18af8a]" />
          ) : (
            <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-red-500 dark:text-red-400" />
          )}
          <span
            className={
              log.success
                ? "text-[#202e25]/60 dark:text-white/60"
                : "text-red-600 dark:text-red-400"
            }
          >
            {emailTypeLabels[log.emailType]} &ndash; {formatDate(log.createdAt)}
            {!log.success && log.errorMessage ? ` (${log.errorMessage})` : ""}
          </span>
        </div>
      ))}
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OrdersTable({
  title,
  description,
  orders,
  statsOrders,
  summaryStatuses,
  emptyLabel,
}: {
  title?: string;
  description?: string;
  orders: Order[];
  statsOrders?: Order[];
  summaryStatuses?: OrderStatus[];
  emptyLabel: string;
}) {
  const stats = statsOrders ?? orders;
  const paidOrders = stats.filter((o) => o.paymentStatus === "paid");
  const totalTaken = paidOrders.reduce(
    (sum, o) => sum + (Number(o.amountToCollect) || 0),
    0
  );
  const presentStatuses = new Set(stats.map((o) => o.status));
  const shownStatuses = summaryStatuses ?? [...presentStatuses];
  const statusCounts = orderStatuses
    .filter((s) => shownStatuses.includes(s.value))
    .map((s) => ({
      ...s,
      count: stats.filter((o) => o.status === s.value).length,
    }));

  return (
    <section>
      {(title || description) && (
        <div className="mb-4">
          {title && (
            <h2 className="text-lg font-extrabold text-[#202e25] dark:text-white">{title}</h2>
          )}
          {description && (
            <p className="text-sm text-[#202e25]/55 dark:text-white/55">{description}</p>
          )}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-black/10 bg-white py-14 text-center dark:border-white/15 dark:bg-[#1c2225]">
          <Inbox className="h-8 w-8 text-[#202e25]/25 dark:text-white/25" />
          <p className="text-sm font-semibold text-[#202e25]/55 dark:text-white/55">
            {emptyLabel}
          </p>
        </div>
      ) : (
        <>
          {/* Instructions + card grid */}
          <div>
            <div className="mb-4 grid gap-4 rounded-2xl border border-black/5 bg-white p-4 text-sm shadow-sm dark:border-white/10 dark:bg-[#1c2225] sm:p-5 lg:grid-cols-2 lg:gap-8">
              <div>
                <p className="font-bold text-[#202e25] dark:text-white">
                  How to update an order
                </p>
                <p className="mt-1 text-[#202e25]/70 dark:text-white/70">
                  Click the coloured status badge in the top right of each card —
                  the one with the ▾ arrow — then choose the next stage:
                </p>
                <div className="my-4 space-y-3">
                  <div>
                    <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
                      Payment has been made
                    </span>
                    <p className="mt-0.5 text-[#202e25]/70 dark:text-white/70">
                      Order received and paid, awaiting action from you
                    </p>
                  </div>
                  <div>
                    <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-400">
                      Order is on its way
                    </span>
                    <p className="mt-0.5 text-[#202e25]/70 dark:text-white/70">
                      Being arranged / out for delivery with Lewis
                    </p>
                  </div>
                  <div>
                    <span className="inline-flex items-center rounded-full border border-[#63cd26]/30 bg-[#63cd26]/10 px-2.5 py-0.5 text-xs font-bold text-[#3f8a12] dark:text-[#8fe94f]">
                      Order is complete
                    </span>
                    <p className="mt-0.5 text-[#202e25]/70 dark:text-white/70">
                      Delivered and finished — moves to the Completed tab
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[#202e25]/60 dark:text-white/60">
                  After choosing a status you can add a note, then pick{" "}
                  <span className="font-semibold">Just Confirm</span> or{" "}
                  <span className="font-semibold">Confirm &amp; Email Customer</span>{" "}
                  to notify the customer.
                </p>
              </div>

              <div className="border-t border-black/5 pt-4 dark:border-white/10 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <p className="font-bold text-[#202e25] dark:text-white">
                  Order summary
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-black/[0.03] p-3 dark:bg-white/5">
                    <p className="text-2xl font-extrabold text-[#202e25] dark:text-white">
                      £{totalTaken.toFixed(2)}
                    </p>
                    <p className="text-xs font-semibold text-[#202e25]/50 dark:text-white/50">
                      Total taken ({paidOrders.length} paid)
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/[0.03] p-3 dark:bg-white/5">
                    <p className="text-2xl font-extrabold text-[#202e25] dark:text-white">
                      {stats.length}
                    </p>
                    <p className="text-xs font-semibold text-[#202e25]/50 dark:text-white/50">
                      Total orders
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  {statusCounts.map((s) => (
                    <div key={s.value} className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusBadgeStyles[s.value]}`}
                      >
                        {s.label}
                      </span>
                      <span className="text-sm font-extrabold text-[#202e25] dark:text-white">
                        {s.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm dark:border-white/10 dark:bg-[#1c2225]"
                >
                  {/* Mobile: full-width status tab across the top */}
                  <div className="sm:hidden [&>div]:block [&>div]:w-full [&_select]:w-full [&_select]:rounded-none [&_select]:border-0 [&_select]:px-4 [&_select]:py-3 [&_select]:pr-10 [&_select]:text-center [&_select]:text-sm">
                    <OrderStatusSelect orderId={order.id} status={order.status} />
                  </div>

                  <div className="flex items-start justify-between gap-3 p-4 sm:p-5">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#202e25] dark:text-white">
                        {order.firstName} {order.lastName}
                      </p>
                      <p className="text-xs font-medium text-[#202e25]/50 dark:text-white/50">
                        {formatDate(order.createdAt)}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <PaymentBadge status={order.paymentStatus} />
                        {order.amountToCollect && (
                          <span className="text-xs font-semibold text-[#202e25]/60 dark:text-white/60">
                            £{order.amountToCollect}
                          </span>
                        )}
                        {order.paymentJobReference && order.paymentStatus !== "paid" && (
                          <RefreshPaymentButton orderId={order.id} />
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="hidden sm:block">
                        <OrderStatusSelect orderId={order.id} status={order.status} />
                      </div>
                      <DeleteOrderButton
                        orderId={order.id}
                        customerName={`${order.firstName} ${order.lastName}`}
                      />
                    </div>
                  </div>

                  <dl className="space-y-2.5 border-t border-black/5 px-4 pb-4 pt-3 text-sm dark:border-white/10 sm:px-5 sm:pb-5">
                    <MobileField label="Email">
                      <a
                        href={`mailto:${order.email}`}
                        className="break-all text-[#202e25]/80 dark:text-white/80"
                      >
                        {order.email}
                      </a>
                    </MobileField>
                    <MobileField label="Phone">
                      <a href={`tel:${order.phone}`} className="text-[#202e25]/80 dark:text-white/80">
                        {order.phone}
                      </a>
                    </MobileField>
                    <MobileField label="Order">
                      <div className="flex flex-col gap-1 text-[#202e25]/80 dark:text-white/80">
                        {splitOrderItems(order.order).map((item, i) => (
                          <div key={i}>{item}</div>
                        ))}
                      </div>
                    </MobileField>
                    <MobileField label="Address">
                      <span className="text-[#202e25]/80 dark:text-white/80">{order.address}</span>
                    </MobileField>
                    {(order.message || order.statusNotes.length > 0 || order.emailLogs.length > 0) && (
                      <MobileField label="Notes">
                        {order.message && (
                          <div className="text-[#202e25]/80 dark:text-white/80">{order.message}</div>
                        )}
                        {order.statusNotes.length > 0 && (
                          <div className="mt-1.5 space-y-1.5 border-t border-black/5 pt-1.5 dark:border-white/10">
                            {order.statusNotes.map((sn) => (
                              <div key={sn.id} className="text-xs">
                                <span className="font-bold text-[#202e25]/70 dark:text-white/70">
                                  {statusLabels[sn.status]}:
                                </span>{" "}
                                <span className="text-[#202e25]/60 dark:text-white/60">{sn.note}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        <EmailLogList logs={order.emailLogs} />
                      </MobileField>
                    )}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function MobileField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-[0.65rem] font-bold uppercase tracking-wide text-[#202e25]/40 dark:text-white/40">
        {label}
      </dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
