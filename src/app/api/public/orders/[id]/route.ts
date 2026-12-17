import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/format";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      table: { select: { name: true, code: true } },
      items: true,
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ order });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();
  const action = String(body?.action || "");

  const order = await prisma.order.findUnique({
    where: { id },
    include: { table: { select: { id: true, name: true, code: true } } },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (action === "PAY_CASH") {
    const updated = await prisma.order.update({
      where: { id },
      data: {
        paymentMethod: "CASH",
        paymentStatus: "CASH_REQUESTED",
      },
      include: {
        table: { select: { name: true, code: true } },
        items: true,
      },
    });

    await prisma.tableAlert.create({
      data: {
        restaurantId: order.restaurantId,
        tableId: order.tableId,
        orderId: order.id,
        type: "CASH_PAYMENT",
        message: `${order.table.name} (${order.orderNumber}) wants to pay ${formatINR(order.totalAmount)} by CASH — Send waiter to collect.`,
      },
    });

    metric("payments.customer_action", 1, { method: "CASH" });
    return NextResponse.json({ order: updated });
  }

  if (action === "PAY_UPI_CLAIM") {
    const upiRef = String(body?.upiRef || "").trim().slice(0, 40);
    const updated = await prisma.order.update({
      where: { id },
      data: {
        paymentMethod: "UPI",
        paymentStatus: "UPI_CLAIMED",
        upiRef,
      },
      include: {
        table: { select: { name: true, code: true } },
        items: true,
      },
    });

    await prisma.tableAlert.create({
      data: {
        restaurantId: order.restaurantId,
        tableId: order.tableId,
        orderId: order.id,
        type: "UPI_VERIFICATION",
        message: `${order.table.name} (${order.orderNumber}) paid ${formatINR(order.totalAmount)} via UPI${upiRef ? ` (Ref: ${upiRef})` : ""} — Please verify.`,
      },
    });

    metric("payments.customer_action", 1, { method: "UPI" });
    return NextResponse.json({ order: updated });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
