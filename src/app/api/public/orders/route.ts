import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { generateOrderNumber } from "@/lib/format";

export async function POST(request: Request) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const slug = String(body?.slug || "").trim().toLowerCase();
    const tableCode = String(body?.tableCode || "").trim().toUpperCase();
    const customerName = String(body?.customerName || "").trim();
    const notes = String(body?.notes || "").trim();
    const rawItems = Array.isArray(body?.items) ? body.items : [];

    if (!slug || !tableCode || rawItems.length === 0) {
      return NextResponse.json(
        { error: "Table info and at least one menu item are required." },
        { status: 400 }
      );
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { slug },
      select: { id: true, isActive: true, gstPercent: true },
    });

    if (!restaurant || !restaurant.isActive) {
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
      const qty = Math.min(20, Math.max(1, Math.floor(Number(entry?.quantity) || 0)));
      if (id && qty > 0) {
        qtyById.set(id, (qtyById.get(id) || 0) + qty);
      }
    }

    const dbItems = await prisma.menuItem.findMany({
      where: {
        restaurantId: restaurant.id,
        id: { in: Array.from(qtyById.keys()) },
        isAvailable: true,
      },
    });

    if (dbItems.length === 0) {
      return NextResponse.json(
        { error: "Selected items are unavailable. Please refresh the menu." },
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

    metric("orders.created", 1, { outcome: "success" });
    return NextResponse.json({ order }, { status: 201 });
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
