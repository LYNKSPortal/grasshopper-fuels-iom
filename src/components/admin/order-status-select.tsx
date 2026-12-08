"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { orderStatuses, type OrderStatus } from "@/lib/order-types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const statusStyles: Record<OrderStatus, string> = {
  pending: "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30",
  in_process: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30",
  done: "bg-[#63cd26]/10 text-[#3f8a12] border-[#63cd26]/30 dark:text-[#8fe94f]",
};

const statusIconStyles: Record<OrderStatus, string> = {
  pending: "text-blue-600 dark:text-blue-300",
  in_process: "text-amber-700 dark:text-amber-300",
  done: "text-[#3f8a12] dark:text-[#8fe94f]",
};

const statusLabels: Record<OrderStatus, string> = {
  pending: "Payment has been received",
  in_process: "Order is on its way",
  done: "Order is complete",
};

export function OrderStatusSelect({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(status);
  const [pendingStatus, setPendingStatus] = useState<OrderStatus | null>(null);
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSelectChange(newStatus: OrderStatus) {
    if (newStatus === current) return;
    setPendingStatus(newStatus);
    setNote("");
  }

  function confirmStatusChange(sendEmail: boolean) {
    if (!pendingStatus) return;
    const newStatus = pendingStatus;
    setPendingStatus(null);
    setCurrent(newStatus);

    startTransition(async () => {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, note, sendEmail }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        setCurrent(status);
      }
    });
  }

  function cancelStatusChange() {
    setPendingStatus(null);
    setNote("");
  }

  return (
    <>
      <div className="relative inline-flex items-center">
        <select
          value={current}
          disabled={isPending}
          title="Change order status"
          aria-label="Change order status"
          onChange={(e) => handleSelectChange(e.target.value as OrderStatus)}
          className={cn(
            "cursor-pointer appearance-none rounded-full border px-3 py-2.5 pr-8 text-sm font-bold outline-none sm:py-1.5 sm:pr-7 sm:text-xs transition-shadow hover:shadow-sm focus-visible:ring-2 focus-visible:ring-[#18af8a]/50 disabled:cursor-not-allowed disabled:opacity-60",
            statusStyles[current]
          )}
        >
          {orderStatuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        {isPending ? (
          <Loader2 className="pointer-events-none absolute right-2 h-3 w-3 animate-spin" />
        ) : (
          <ChevronDown
            className={cn(
              "pointer-events-none absolute right-2 h-3.5 w-3.5",
              statusIconStyles[current]
            )}
          />
        )}
      </div>

      <Dialog
        open={pendingStatus !== null}
        onOpenChange={(open) => {
          if (!open) cancelStatusChange();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Update status to{" "}
              {pendingStatus ? statusLabels[pendingStatus] : ""}
            </DialogTitle>
            <DialogDescription>
              Leave a note for this order. This will be saved to the
              customer&apos;s order history. Choose whether to also email the
              customer about this update.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            autoFocus
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Order confirmed, delivery scheduled for Thursday."
            rows={4}
            className="mt-4 min-h-[300px]"
          />

          <DialogFooter className="flex-col gap-2 sm:flex-col sm:justify-stretch">
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={cancelStatusChange}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => confirmStatusChange(false)}
            >
              Just Confirm
            </Button>
            <Button
              type="button"
              className="w-full"
              onClick={() => confirmStatusChange(true)}
            >
              Confirm &amp; Email Customer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
