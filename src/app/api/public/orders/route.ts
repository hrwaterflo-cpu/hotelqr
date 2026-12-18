import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/format";
import {
  createCustomerOrderToken,
  hashCustomerOrderToken,
} from "@/lib/customer-order-access";

export async function POST(request: Request) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const slug = String(body?.slug || "").trim().toLowerCase();
    const tableCode = String(body?.tableCode || "").trim().toUpperCase();
    const customerName = String(body?.customerName || "").trim();
    const notes = String(body?.notes || "").trim();
    const rawItems = Array.isArray(body?.items) ? body.items : [];

    if (
      !slug ||
      slug.length > 80 ||
      !tableCode ||
      tableCode.length > 32 ||
      customerName.length > 80 ||
      notes.length > 500 ||
      rawItems.length === 0 ||
      rawItems.length > 50
    ) {
      return NextResponse.json(
        { error: "Table info and valid menu items are required." },
        { status: 400 }
      );
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { slug },
      select: { id: true, isActive: true, isAcceptingOrders: true, gstPercent: true, tablePinEnabled: true, tablePin: true },
    });

    if (!restaurant || !restaurant.isActive || !restaurant.isAcceptingOrders) {
      return NextResponse.json(
        { error: "Restaurant is not accepting orders right now." },
        { status: 403 }
      );
    }

    if (restaurant.tablePinEnabled && restaurant.tablePin) {
      const providedPin = String(body?.tablePin || "").trim();
      if (providedPin !== restaurant.tablePin) {
        return NextResponse.json(
          { error: "Invalid Table PIN. Ask your waiter for the 4-digit table code." },
          { status: 403 }
        );
      }
    }

    if (false) {
      return NextResponse.json(
        { error: "Restaurant is not accepting orders right now." },
        { status: 403 }
      );
    }

    const table = await prisma.restaurantTable.findFirst({
      where: { restaurantId: restaurant.id, code: tableCode, isActive: true },
      select: { id: true, name: true, code: true },
    });

    if (!table) {
      return NextResponse.json({ error: "Table not found." }, { status: 404 });
    }

    const qtyById = new Map<string, number>();
    for (const entry of rawItems) {
      const id = String(entry?.menuItemId || "");
      const qty = Math.floor(Number(entry?.quantity) || 0);
      if (!id || qty < 1 || qty > 20) {
        return NextResponse.json(
          { error: "Invalid item quantity." },
          { status: 400 }
        );
      }
      qtyById.set(id, Math.min(20, (qtyById.get(id) || 0) + qty));
    }

    const requestedIds = Array.from(qtyById.keys());
    const dbItems = await prisma.menuItem.findMany({
      where: {
        restaurantId: restaurant.id,
        id: { in: requestedIds },
        isAvailable: true,
      },
    });

    if (dbItems.length !== requestedIds.length) {
      return NextResponse.json(
        { error: "One or more items are unavailable. Please refresh the menu." },
        { status: 400 }
      );
    }

    let subtotal = 0;
    const orderItemsData = dbItems.map((item) => {
      const quantity = qtyById.get(item.id) || 1;
      subtotal += item.price * quantity;
      return {
        menuItemId: item.id,
        name: item.name,
        price: item.price,
        quantity,
        dietType: item.dietType,
      };
    });

    const gstAmount =
      Math.round(subtotal * (restaurant.gstPercent / 100) * 100) / 100;
    const totalAmount = Math.round((subtotal + gstAmount) * 100) / 100;

    const customerToken = createCustomerOrderToken();
    const customerTokenHash = hashCustomerOrderToken(customerToken);

    const order = await prisma.order.create({
      data: {
        restaurantId: restaurant.id,
        tableId: table.id,
        orderNumber: generateOrderNumber(),
        customerName,
        notes,
        status: "PENDING",
        paymentMethod: "NONE",
        paymentStatus: "UNPAID",
        customerTokenHash,
        subtotal,
        gstAmount,
        totalAmount,
        items: { create: orderItemsData },
      },
      include: {
        table: { select: { name: true, code: true } },
        items: true,
      },
    });

    if (body?.fromTableCart) {
      await prisma.tableCartItem.deleteMany({
        where: { restaurantId: restaurant.id, tableId: table.id },
      });
    }
    metric("orders.created", 1, { outcome: "success" });
    return NextResponse.json(
      {
        order: { ...order, customerTokenHash: undefined },
        customerToken,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create public order error:", error);
    metric("orders.created", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Could not place order. Please try again." },
      { status: 500 }
    );
  } finally {
    metric("orders.duration_ms", performance.now() - startedAt);
  }
}
