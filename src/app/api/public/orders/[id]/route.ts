import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/format";
import { verifyCustomerOrderToken } from "@/lib/customer-order-access";

async function authorizedOrder(id: string, request: Request) {
  const token = request.headers.get("x-order-token") || "";
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      table: { select: { id: true, name: true, code: true } },
      items: true,
    },
  });
  if (!order || !verifyCustomerOrderToken(token, order.customerTokenHash)) {
    return null;
  }
  return order;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await authorizedOrder(id, request);
  if (!order) {
    return NextResponse.json(
      { error: "Order not found or access expired." },
      { status: 404 }
    );
  }
  return NextResponse.json({
    order: { ...order, customerTokenHash: undefined },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const order = await authorizedOrder(id, request);
  if (!order) {
    return NextResponse.json(
      { error: "Order not found or access expired." },
      { status: 404 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const action = String(body?.action || "");

  if (action === "SUBMIT_FEEDBACK") {
    const rating = Math.floor(Number(body?.rating) || 0);
    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating must be between 1 and 5." },
        { status: 400 }
      );
    }
    const tags = Array.isArray(body?.tags)
      ? body.tags
          .slice(0, 6)
          .map((t) => String(t).trim().slice(0, 30))
          .filter(Boolean)
          .join(",")
      : "";
    const feedbackNote = String(body?.note || "").trim().slice(0, 300);

    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.order.update({
        where: { id },
        data: { rating, feedbackTags: tags, feedbackNote },
        include: { table: { select: { name: true, code: true } }, items: true },
      });

      if (rating <= 3) {
        await tx.tableAlert.create({
          data: {
            restaurantId: order.restaurantId,
            tableId: order.tableId,
            orderId: order.id,
            type: "LOW_RATING",
            message: `${order.table.name} (${order.orderNumber}) rated ${rating}/5 stars${feedbackNote ? ` — "${feedbackNote}"` : ""} — Manager follow-up suggested.`,
          },
        });
      }
      return next;
    });

    return NextResponse.json({
      order: { ...updated, customerTokenHash: undefined },
    });
  }

  if (order.status === "CANCELLED" || order.paymentStatus === "PAID") {
    return NextResponse.json(
      { error: "This order can no longer accept payment actions." },
      { status: 409 }
    );
  }

  if (action === "PAY_CASH") {
    if (
      order.paymentStatus !== "UNPAID" &&
      order.paymentStatus !== "CASH_REQUESTED"
    ) {
      return NextResponse.json(
        { error: "Payment is already submitted." },
        { status: 409 }
      );
    }
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: { paymentMethod: "CASH", paymentStatus: "CASH_REQUESTED" },
        include: { table: { select: { name: true, code: true } }, items: true },
      });
      await tx.tableAlert.create({
        data: {
          restaurantId: order.restaurantId,
          tableId: order.tableId,
          orderId: order.id,
          type: "CASH_PAYMENT",
          message: `${order.table.name} (${order.orderNumber}) wants to pay ${formatINR(order.totalAmount)} by CASH — Send waiter to collect.`,
        },
      });
      return updated;
    });
    metric("payments.customer_action", 1, { method: "CASH" });
    return NextResponse.json({
      order: { ...result, customerTokenHash: undefined },
    });
  }

  if (action === "PAY_UPI_CLAIM") {
    const upiRef = String(body?.upiRef || "").trim();
    if (!upiRef || upiRef.length > 40 || !/^[a-zA-Z0-9._/-]+$/.test(upiRef)) {
      return NextResponse.json(
        {
          error:
            "Please enter the last 4 digits or UPI Transaction Ref before confirming.",
        },
        { status: 400 }
      );
    }
    if (
      order.paymentStatus !== "UNPAID" &&
      order.paymentStatus !== "UPI_CLAIMED"
    ) {
      return NextResponse.json(
        { error: "Payment is already submitted." },
        { status: 409 }
      );
    }
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: { paymentMethod: "UPI", paymentStatus: "UPI_CLAIMED", upiRef },
        include: { table: { select: { name: true, code: true } }, items: true },
      });
      await tx.tableAlert.create({
        data: {
          restaurantId: order.restaurantId,
          tableId: order.tableId,
          orderId: order.id,
          type: "UPI_VERIFICATION",
          message: `${order.table.name} (${order.orderNumber}) submitted UPI payment ${formatINR(order.totalAmount)} (Ref: ${upiRef}) — Please verify.`,
        },
      });
      return updated;
    });
    metric("payments.customer_action", 1, { method: "UPI" });
    return NextResponse.json({
      order: { ...result, customerTokenHash: undefined },
    });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
