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
      restaurant: { select: { gstPercent: true, isAcceptingOrders: true, isActive: true } },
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
    order: { ...order, customerTokenHash: undefined, restaurant: undefined },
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
      if (body?.fromTableCart) {
        await tx.tableCartItem.deleteMany({
          where: { restaurantId: order.restaurantId, tableId: order.tableId },
        });
      }
      return next;
    });

    return NextResponse.json({
      order: { ...updated, customerTokenHash: undefined },
    });
  }

  if (action === "ADD_ITEMS") {
    if (order.status === "CANCELLED" || order.paymentStatus === "PAID") {
      return NextResponse.json(
        { error: "Cannot add items to a closed or paid bill." },
        { status: 409 }
      );
    }
    if (!order.restaurant.isActive || !order.restaurant.isAcceptingOrders) {
      return NextResponse.json(
        { error: "Kitchen is currently paused." },
        { status: 403 }
      );
    }

    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 30) {
      return NextResponse.json(
        { error: "Select at least one dish to add." },
        { status: 400 }
      );
    }

    const qtyById = new Map<string, number>();
    for (const entry of rawItems) {
      const itemId = String((entry as { menuItemId?: string })?.menuItemId || "");
      const qty = Math.floor(Number((entry as { quantity?: number })?.quantity) || 0);
      if (!itemId || qty < 1 || qty > 20) {
        return NextResponse.json({ error: "Invalid quantity." }, { status: 400 });
      }
      qtyById.set(itemId, Math.min(20, (qtyById.get(itemId) || 0) + qty));
    }

    const requestedIds = Array.from(qtyById.keys());
    const dbItems = await prisma.menuItem.findMany({
      where: {
        restaurantId: order.restaurantId,
        id: { in: requestedIds },
        isAvailable: true,
      },
    });
    if (dbItems.length !== requestedIds.length) {
      return NextResponse.json(
        { error: "Some items are currently unavailable." },
        { status: 400 }
      );
    }

    let addedSubtotal = 0;
    const summaryLabels: string[] = [];
    const newItemsData = dbItems.map((it) => {
      const q = qtyById.get(it.id) || 1;
      addedSubtotal += it.price * q;
      summaryLabels.push(`${q}x ${it.name}`);
      return {
        orderId: order.id,
        menuItemId: it.id,
        name: it.name,
        price: it.price,
        quantity: q,
        dietType: it.dietType,
      };
    });

    const newSubtotal = order.subtotal + addedSubtotal;
    const newGst =
      Math.round(newSubtotal * (order.restaurant.gstPercent / 100) * 100) / 100;
    const newTotal = Math.max(
      0,
      Math.round((newSubtotal + newGst - order.discountAmount) * 100) / 100
    );
    const nextKitchenStatus =
      order.status === "READY" || order.status === "SERVED"
        ? "PREPARING"
        : order.status;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.orderItem.createMany({ data: newItemsData });
      const next = await tx.order.update({
        where: { id: order.id },
        data: {
          subtotal: newSubtotal,
          gstAmount: newGst,
          totalAmount: newTotal,
          status: nextKitchenStatus,
          notes: body.notes
            ? `${order.notes ? `${order.notes} | ` : ""}Add-on: ${String(body.notes).trim().slice(0, 200)}`
            : order.notes,
        },
        include: { table: { select: { name: true, code: true } }, items: true },
      });

      await tx.tableAlert.create({
        data: {
          restaurantId: order.restaurantId,
          tableId: order.tableId,
          orderId: order.id,
          type: "CALL_WAITER",
          message: `ADD-ON on ${order.table.name} (${order.orderNumber}): +${summaryLabels.join(", ")}`,
        },
      });
      if (body?.fromTableCart) {
        await tx.tableCartItem.deleteMany({
          where: { restaurantId: order.restaurantId, tableId: order.tableId },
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
