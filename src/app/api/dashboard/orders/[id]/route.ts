import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

const VALID_STATUSES = ["PENDING", "PREPARING", "READY", "SERVED", "CANCELLED"];
const VALID_PAYMENT_STATUSES = [
  "UNPAID",
  "CASH_REQUESTED",
  "UPI_CLAIMED",
  "PAID",
];

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const { id } = await context.params;

  const existing = await prisma.order.findFirst({
    where: { id, restaurantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const body = await request.json();
  const data: Record<string, unknown> = {};

  if (typeof body.status === "string" && VALID_STATUSES.includes(body.status)) {
    data.status = body.status;
  }
  if (
    typeof body.paymentStatus === "string" &&
    VALID_PAYMENT_STATUSES.includes(body.paymentStatus)
  ) {
    data.paymentStatus = body.paymentStatus;
  }
  if (
    typeof body.paymentMethod === "string" &&
    ["NONE", "UPI", "CASH"].includes(body.paymentMethod)
  ) {
    data.paymentMethod = body.paymentMethod;
  }

  const updated = await prisma.order.update({
    where: { id },
    data,
    include: {
      table: { select: { id: true, name: true, code: true } },
      items: true,
    },
  });

  if (data.paymentStatus === "PAID") {
    await prisma.tableAlert.updateMany({
      where: {
        restaurantId,
        orderId: id,
        status: "OPEN",
        type: { in: ["CASH_PAYMENT", "UPI_VERIFICATION", "ASK_BILL"] },
      },
      data: {
        status: "RESOLVED",
        resolvedAt: new Date(),
      },
    });
    metric("payments.settled", 1, {
      method: updated.paymentMethod || "UNKNOWN",
    });
  }

  return NextResponse.json({ order: updated });
}
