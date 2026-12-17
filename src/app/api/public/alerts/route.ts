import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = await request.json();
  const slug = String(body?.slug || "").trim().toLowerCase();
  const tableCode = String(body?.tableCode || "").trim().toUpperCase();
  const type = body?.type === "ASK_BILL" ? "ASK_BILL" : "CALL_WAITER";
  const customNote = String(body?.note || "").trim().slice(0, 120);

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    select: { id: true, isActive: true },
  });
  if (!restaurant || !restaurant.isActive) {
    return NextResponse.json({ error: "Restaurant unavailable" }, { status: 404 });
  }

  const table = await prisma.restaurantTable.findFirst({
    where: { restaurantId: restaurant.id, code: tableCode, isActive: true },
    select: { id: true, name: true },
  });
  if (!table) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  const defaultMsg =
    type === "ASK_BILL"
      ? `${table.name} is asking for the bill.`
      : `${table.name} is calling a waiter.`;

  const alert = await prisma.tableAlert.create({
    data: {
      restaurantId: restaurant.id,
      tableId: table.id,
      type,
      message: customNote ? `${defaultMsg} Note: ${customNote}` : defaultMsg,
    },
  });

  return NextResponse.json({ alert }, { status: 201 });
}
