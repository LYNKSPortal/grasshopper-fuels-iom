import { randomUUID } from "crypto";
import { query, withConnection } from "@/lib/db";
import type {
  Customer,
  EmailLog,
  EmailType,
  NewOrderInput,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  StatusNote,
} from "@/lib/order-types";

export type { Customer, NewOrderInput, Order, OrderStatus, PaymentStatus };
export { orderStatuses } from "@/lib/order-types";
export type { EmailLog, EmailType, StatusNote } from "@/lib/order-types";

type OrderRow = {
  id: string;
  created_at: Date;
  status: OrderStatus;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  order_summary: string;
  items: OrderItem[] | null;
  address: string;
  message: string;
  payment_status: PaymentStatus;
  payment_job_reference: string | null;
  payment_reference: string | null;
  amount_to_collect: string | null;
};

type StatusNoteRow = {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string;
  created_at: Date;
};

type EmailLogRow = {
  id: string;
  order_id: string;
  email_type: EmailType;
  recipient: string;
  success: boolean;
  error_message: string | null;
  created_at: Date;
};

function toOrder(row: OrderRow, notes: StatusNoteRow[], emails: EmailLogRow[] = []): Order {
  return {
    id: row.id,
    createdAt: row.created_at.toISOString(),
    status: row.status,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    order: row.order_summary,
    items: row.items ?? [],
    address: row.address,
    message: row.message,
    statusNotes: notes.map(toStatusNote),
    paymentStatus: row.payment_status,
    paymentJobReference: row.payment_job_reference,
    paymentReference: row.payment_reference,
    amountToCollect: row.amount_to_collect,
    emailLogs: emails.map(toEmailLog),
  };
}

function toStatusNote(row: StatusNoteRow): StatusNote {
  return {
    id: row.id,
    status: row.status,
    note: row.note,
    createdAt: row.created_at.toISOString(),
  };
}

function toEmailLog(row: EmailLogRow): EmailLog {
  return {
    id: row.id,
    emailType: row.email_type,
    recipient: row.recipient,
    success: row.success,
    errorMessage: row.error_message,
    createdAt: row.created_at.toISOString(),
  };
}

/** Logs an email send attempt against an order, for the admin audit trail. */
export async function logOrderEmail(params: {
  orderId: string;
  emailType: EmailType;
  recipient: string;
  success: boolean;
  errorMessage?: string;
  resendId?: string;
}): Promise<void> {
  await query(
    `INSERT INTO order_emails (id, order_id, email_type, recipient, success, error_message, resend_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      randomUUID(),
      params.orderId,
      params.emailType,
      params.recipient,
      params.success,
      params.errorMessage ?? null,
      params.resendId ?? null,
    ]
  );
}

export async function getOrderById(id: string): Promise<Order | null> {
  const { rows } = await query<OrderRow>("SELECT * FROM orders WHERE id = $1", [id]);
  if (rows.length === 0) return null;

  const { rows: noteRows } = await query<StatusNoteRow>(
    "SELECT * FROM order_status_notes WHERE order_id = $1 ORDER BY created_at ASC",
    [id]
  );
  const { rows: emailRows } = await query<EmailLogRow>(
    "SELECT * FROM order_emails WHERE order_id = $1 ORDER BY created_at ASC",
    [id]
  );

  return toOrder(rows[0], noteRows, emailRows);
}

/**
 * Re-checks an order's payment status directly with Cashflows and updates
 * the database if it has changed. We can't rely solely on Cashflows'
 * notification webhook (e.g. if it isn't registered in Cashflows Portal, or
 * delivery is delayed), so this is called both when a customer returns from
 * the Cashflows payment page and from the admin "Refresh payment status"
 * action, to keep orders accurate even if the webhook never arrives.
 */
export async function syncPaymentStatus(order: Order): Promise<Order> {
  if (
    !order.paymentJobReference ||
    !order.paymentReference ||
    order.paymentStatus === "paid"
  ) {
    return order;
  }

  try {
    const { retrievePayment, mapCashflowsStatus } = await import("@/lib/cashflows");
    const result = await retrievePayment(order.paymentJobReference, order.paymentReference);
    const newStatus = mapCashflowsStatus(result.status);
    if (newStatus === order.paymentStatus) return order;
    const updated = await updatePaymentStatusByJobReference(
      order.paymentJobReference,
      newStatus
    );
    return updated ?? order;
  } catch (err) {
    console.error("syncPaymentStatus failed:", err);
    return order;
  }
}

export async function getOrders(): Promise<Order[]> {
  const { rows: orderRows } = await query<OrderRow>(
    "SELECT * FROM orders WHERE payment_status = 'paid' ORDER BY created_at DESC"
  );
  if (orderRows.length === 0) return [];

  const { rows: noteRows } = await query<StatusNoteRow>(
    "SELECT * FROM order_status_notes WHERE order_id = ANY($1) ORDER BY created_at ASC",
    [orderRows.map((o) => o.id)]
  );
  const { rows: emailRows } = await query<EmailLogRow>(
    "SELECT * FROM order_emails WHERE order_id = ANY($1) ORDER BY created_at ASC",
    [orderRows.map((o) => o.id)]
  );

  const notesByOrderId = new Map<string, StatusNoteRow[]>();
  for (const note of noteRows) {
    const existing = notesByOrderId.get(note.order_id);
    if (existing) {
      existing.push(note);
    } else {
      notesByOrderId.set(note.order_id, [note]);
    }
  }

  const emailsByOrderId = new Map<string, EmailLogRow[]>();
  for (const email of emailRows) {
    const existing = emailsByOrderId.get(email.order_id);
    if (existing) {
      existing.push(email);
    } else {
      emailsByOrderId.set(email.order_id, [email]);
    }
  }

  return orderRows.map((row) =>
    toOrder(row, notesByOrderId.get(row.id) ?? [], emailsByOrderId.get(row.id) ?? [])
  );
}

export async function createOrder(input: NewOrderInput): Promise<Order> {
  const id = randomUUID();
  const { rows } = await query<OrderRow>(
    `INSERT INTO orders
      (id, first_name, last_name, email, phone, order_summary, items, address, message, amount_to_collect)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [
      id,
      input.firstName,
      input.lastName,
      input.email,
      input.phone,
      input.order,
      input.items && input.items.length > 0 ? JSON.stringify(input.items) : null,
      input.address,
      input.message,
      input.amountToCollect,
    ]
  );
  return toOrder(rows[0], []);
}

export async function attachPaymentJob(
  id: string,
  params: { paymentJobReference: string; paymentReference: string; amountToCollect: string }
): Promise<Order | null> {
  const { rows } = await query<OrderRow>(
    `UPDATE orders
     SET payment_status = 'pending',
         payment_job_reference = $1,
         payment_reference = $2,
         amount_to_collect = $3
     WHERE id = $4
     RETURNING *`,
    [params.paymentJobReference, params.paymentReference, params.amountToCollect, id]
  );
  if (rows.length === 0) return null;
  return toOrder(rows[0], []);
}

export async function updatePaymentStatusByJobReference(
  paymentJobReference: string,
  paymentStatus: PaymentStatus
): Promise<Order | null> {
  const { rows } = await query<OrderRow>(
    `UPDATE orders SET payment_status = $1
     WHERE payment_job_reference = $2 AND payment_status IS DISTINCT FROM $1
     RETURNING *`,
    [paymentStatus, paymentJobReference]
  );
  if (rows.length === 0) return null;
  const order = toOrder(rows[0], []);

  // The order confirmation email only goes out once payment is actually
  // confirmed - customers whose payment fails or is never completed should
  // not receive an email implying their order went through. Dynamic import
  // avoids an import cycle (email.ts imports logOrderEmail from this file).
  if (paymentStatus === "paid") {
    const { sendOrderConfirmationEmail } = await import("@/lib/email");
    sendOrderConfirmationEmail(order).catch((err) =>
      console.error("Failed to send order confirmation email:", err)
    );
  }

  return order;
}

export async function deleteOrder(id: string): Promise<boolean> {
  // order_status_notes has ON DELETE CASCADE on order_id, so its notes are
  // removed automatically.
  const { rowCount } = await query("DELETE FROM orders WHERE id = $1", [id]);
  return (rowCount ?? 0) > 0;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
  note?: string
): Promise<Order | null> {
  return withConnection(async (client) => {
    const { rows } = await client.query<OrderRow>(
      "UPDATE orders SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );
    if (rows.length === 0) return null;

    if (note && note.trim()) {
      await client.query(
        `INSERT INTO order_status_notes (id, order_id, status, note)
         VALUES ($1, $2, $3, $4)`,
        [randomUUID(), id, status, note.trim()]
      );
    }

    const { rows: noteRows } = await client.query<StatusNoteRow>(
      "SELECT * FROM order_status_notes WHERE order_id = $1 ORDER BY created_at ASC",
      [id]
    );

    return toOrder(rows[0], noteRows);
  });
}

export async function getCustomers(): Promise<Customer[]> {
  const orders = await getOrders();
  const byEmail = new Map<string, Order[]>();

  for (const order of orders) {
    const key = order.email.trim().toLowerCase();
    const existing = byEmail.get(key);
    if (existing) {
      existing.push(order);
    } else {
      byEmail.set(key, [order]);
    }
  }

  const customers: Customer[] = Array.from(byEmail.entries()).map(
    ([email, customerOrders]) => {
      const latest = customerOrders[0];
      return {
        email,
        firstName: latest.firstName,
        lastName: latest.lastName,
        phone: latest.phone,
        address: latest.address,
        orders: customerOrders,
        totalOrders: customerOrders.length,
        totalSpent: customerOrders
          .filter((o) => o.paymentStatus === "paid")
          .reduce((sum, o) => sum + (Number(o.amountToCollect) || 0), 0),
        lastOrderDate: latest.createdAt,
      };
    }
  );

  return customers.sort(
    (a, b) => new Date(b.lastOrderDate).getTime() - new Date(a.lastOrderDate).getTime()
  );
}

export async function getCustomerByEmail(email: string): Promise<Customer | null> {
  const customers = await getCustomers();
  return (
    customers.find((c) => c.email === email.trim().toLowerCase()) ?? null
  );
}
