import { getOrders } from "@/lib/orders";
import { OrdersTable } from "@/components/admin/orders-table";

export const dynamic = "force-dynamic";

export default async function AdminCompletedPage() {
  const orders = (await getOrders()).filter((o) => o.status === "done");

  return (
    <div className="p-4 sm:p-8">
      <OrdersTable orders={orders} emptyLabel="No completed orders" />
    </div>
  );
}
