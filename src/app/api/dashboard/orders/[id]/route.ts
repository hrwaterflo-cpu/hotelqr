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

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const data: Record<string, unknown> = {};

  const allowedNext: Record<string, string[]> = {
    PENDING: ["PREPARING", "CANCELLED"],
    PREPARING: ["READY", "CANCELLED"],
    READY: ["SERVED", "CANCELLED"],
    SERVED: [],
    CANCELLED: [],
  };

  if (typeof body.status === "string" && VALID_STATUSES.includes(body.status)) {
    if (
      body.status !== existing.status &&
      !allowedNext[existing.status]?.includes(body.status)
    ) {
      return NextResponse.json(
        { error: `Cannot change order from ${existing.status} to ${body.status}.` },
        { status: 409 }
      );
    }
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

  if (typeof body.discountAmount === "number" && body.discountAmount >= 0) {
    const gross = existing.subtotal + existing.gstAmount;
    const discountAmount = Math.min(
      gross,
      Math.round(body.discountAmount * 100) / 100
    );
    data.discountAmount = discountAmount;
    data.totalAmount = Math.max(
      0,
      Math.round((gross - discountAmount) * 100) / 100
    );
    if (typeof body.discountNote === "string") {
      data.discountNote = body.discountNote.trim().slice(0, 80);
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid changes supplied." }, { status: 400 });
  }

  const updated = await prisma.order.updateMany({
    where: { id, restaurantId },
    data,
  });
  if (updated.count !== 1) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  const refreshed = await prisma.order.findFirst({
    where: { id, restaurantId },
    include: {
      table: { select: { id: true, name: true, code: true } },
      items: true,
    },
  });
  if (!refreshed) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  await prisma.auditLog.create({
    data: {
      restaurantId,
      actorUserId: auth.session.userId,
      action: "ORDER_UPDATED",
      entityType: "Order",
      entityId: id,
      metadata: JSON.stringify({ changedFields: Object.keys(data) }),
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
      method: refreshed.paymentMethod || "UNKNOWN",
    });
  }

  return NextResponse.json({ order: refreshed });
}
