import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

async function resolveTable(slug: string, tableCode: string) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { slug: slug.toLowerCase() },
    select: { id: true, isActive: true, isAcceptingOrders: true },
  });
  if (!restaurant || !restaurant.isActive) return null;

  const table = await prisma.restaurantTable.findFirst({
    where: {
      restaurantId: restaurant.id,
      code: tableCode.trim().toUpperCase(),
      isActive: true,
    },
    select: { id: true, name: true, code: true },
  });
  if (!table) return null;

  return { restaurant, table };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = String(searchParams.get("slug") || "").trim();
  const tableCode = String(searchParams.get("tableCode") || "").trim();
  if (!slug || !tableCode) {
    return NextResponse.json({ items: [] });
  }

  const resolved = await resolveTable(slug, tableCode);
  if (!resolved) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  const rows = await prisma.tableCartItem.findMany({
    where: {
      restaurantId: resolved.restaurant.id,
      tableId: resolved.table.id,
    },
    orderBy: { createdAt: "asc" },
    include: {
      menuItem: {
        select: {
          id: true,
          name: true,
          price: true,
          dietType: true,
          isAvailable: true,
          imageDataUrl: true,
        },
      },
    },
  });

  const cleanRows = rows.filter((r) => r.menuItem && r.menuItem.isAvailable);
  return NextResponse.json({ items: cleanRows });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const slug = String(body.slug || "").trim();
  const tableCode = String(body.tableCode || "").trim();
  const guestId = String(body.guestId || "").trim().slice(0, 60);
  const guestName = String(body.guestName || "Guest").trim().slice(0, 30) || "Guest";

  if (!slug || !tableCode || !guestId) {
    return NextResponse.json({ error: "Missing table or guest info" }, { status: 400 });
  }

  const resolved = await resolveTable(slug, tableCode);
  if (!resolved) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }
  if (!resolved.restaurant.isAcceptingOrders) {
    return NextResponse.json({ error: "Kitchen is currently paused." }, { status: 403 });
  }

  // Support bulk add (for 1-tap Budget Combo!) or single item update
  const bulkItems = Array.isArray(body.bulkItems) ? body.bulkItems : null;

  if (bulkItems) {
    for (const entry of bulkItems) {
      const menuItemId = String((entry as { menuItemId?: string })?.menuItemId || "");
      const addQty = Math.min(10, Math.max(1, Math.floor(Number((entry as { quantity?: number })?.quantity) || 1)));
      if (!menuItemId) continue;

      const menu = await prisma.menuItem.findFirst({
        where: { id: menuItemId, restaurantId: resolved.restaurant.id, isAvailable: true },
        select: { id: true },
      });
      if (!menu) continue;

      const existing = await prisma.tableCartItem.findUnique({
        where: {
          tableId_menuItemId_guestId: {
            tableId: resolved.table.id,
            menuItemId,
            guestId,
          },
        },
      });
      if (existing) {
        await prisma.tableCartItem.update({
          where: { id: existing.id },
          data: {
            quantity: Math.min(20, existing.quantity + addQty),
            guestName,
          },
        });
      } else {
        await prisma.tableCartItem.create({
          data: {
            restaurantId: resolved.restaurant.id,
            tableId: resolved.table.id,
            menuItemId,
            guestId,
            guestName,
            quantity: addQty,
          },
        });
      }
    }
  } else {
    const menuItemId = String(body.menuItemId || "");
    const delta = Math.floor(Number(body.delta) || 0);
    if (!menuItemId || delta === 0) {
      return NextResponse.json({ error: "Invalid item update" }, { status: 400 });
    }

    const menu = await prisma.menuItem.findFirst({
      where: { id: menuItemId, restaurantId: resolved.restaurant.id, isAvailable: true },
      select: { id: true },
    });
    if (!menu) {
      return NextResponse.json({ error: "Dish unavailable" }, { status: 400 });
    }

    const existing = await prisma.tableCartItem.findUnique({
      where: {
        tableId_menuItemId_guestId: {
          tableId: resolved.table.id,
          menuItemId,
          guestId,
        },
      },
    });

    const nextQty = (existing?.quantity || 0) + delta;
    if (nextQty <= 0) {
      if (existing) {
        await prisma.tableCartItem.delete({ where: { id: existing.id } });
      }
    } else if (existing) {
      await prisma.tableCartItem.update({
        where: { id: existing.id },
        data: { quantity: Math.min(20, nextQty), guestName },
      });
    } else {
      await prisma.tableCartItem.create({
        data: {
          restaurantId: resolved.restaurant.id,
          tableId: resolved.table.id,
          menuItemId,
          guestId,
          guestName,
          quantity: Math.min(20, nextQty),
        },
      });
    }
  }

  const rows = await prisma.tableCartItem.findMany({
    where: { restaurantId: resolved.restaurant.id, tableId: resolved.table.id },
    orderBy: { createdAt: "asc" },
    include: {
      menuItem: {
        select: {
          id: true,
          name: true,
          price: true,
          dietType: true,
          isAvailable: true,
          imageDataUrl: true,
        },
      },
    },
  });

  return NextResponse.json({ items: rows });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = String(searchParams.get("slug") || "").trim();
  const tableCode = String(searchParams.get("tableCode") || "").trim();
  const resolved = await resolveTable(slug, tableCode);
  if (!resolved) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  await prisma.tableCartItem.deleteMany({
    where: { restaurantId: resolved.restaurant.id, tableId: resolved.table.id },
  });

  return NextResponse.json({ ok: true });
}
