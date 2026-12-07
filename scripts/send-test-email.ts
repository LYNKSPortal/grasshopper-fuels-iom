import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { sendOrderConfirmationEmail } = await import("../src/lib/email");
  await sendOrderConfirmationEmail({
    id: "00000000-0000-0000-0000-000000000000",
    createdAt: new Date().toISOString(),
    status: "pending",
    firstName: "Test",
    lastName: "Customer",
    email: "support@wearelynks.com",
    phone: "07624 000000",
    order: "2 x Premium Kerosene (500L)",
    items: [{ productSlug: "premium-kerosene", variantLabel: "500L", quantity: 2 }],
    address: "1 Test Lane, Douglas, Isle of Man, IM1 1AA",
    message: "",
    statusNotes: [],
    paymentStatus: "paid",
    paymentJobReference: null,
    paymentReference: "test-ref-123",
    amountToCollect: "420.00",
    emailLogs: [],
  });
  console.log("Done - check inbox for support@wearelynks.com");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
