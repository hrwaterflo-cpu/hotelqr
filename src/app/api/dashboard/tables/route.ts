import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

export async function GET() {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;

  const [restaurant, tables] = await Promise.all([
    prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, name: true, slug: true, logoDataUrl: true, accentColor: true },
    }),
    prisma.restaurantTable.findMany({
      where: { restaurantId },
      orderBy: { createdAt: "asc" },
      include: {
        _count: { select: { orders: true } },
      },
    }),
  ]);

  return NextResponse.json({ restaurant, tables });
}

export async function POST(request: Request) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const body = await request.json();

  if (body.bulkCount) {
    const count = Math.min(40, Math.max(1, Number(body.bulkCount) || 1));
    const existing = await prisma.restaurantTable.findMany({
      where: { restaurantId },
      select: { code: true },
    });
    const usedCodes = new Set(existing.map((t) => t.code.toUpperCase()));

    const created = [];
    let num = 1;
    while (created.length < count && num < 200) {
      const code = `T${num}`;
      if (!usedCodes.has(code)) {
        usedCodes.add(code);
        const table = await prisma.restaurantTable.create({
          data: {
            restaurantId,
            name: `Table ${num}`,
            code,
            seats: Number(body.seats) || 4,
          },
        });
        created.push(table);
      }
      num++;
    }
    return NextResponse.json({ tables: created }, { status: 201 });
  }

  const name = String(body.name || "").trim();
  const codeRaw = String(body.code || name)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "");
  const seats = Math.max(1, Number(body.seats) || 4);

  if (!name || !codeRaw) {
    return NextResponse.json(
      { error: "Table name and code are required." },
      { status: 400 }
    );
  }

  const duplicate = await prisma.restaurantTable.findFirst({
    where: { restaurantId, code: codeRaw },
  });
  if (duplicate) {
    return NextResponse.json(
      { error: `Table code "${codeRaw}" already exists.` },
      { status: 409 }
    );
  }

  const table = await prisma.restaurantTable.create({
    data: { restaurantId, name, code: codeRaw, seats },
  });

  return NextResponse.json({ table }, { status: 201 });
}
