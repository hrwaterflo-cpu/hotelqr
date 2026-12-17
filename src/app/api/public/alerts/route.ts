import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ALERT_LABELS: Record<string, string> = {
  CALL_WAITER: "is calling a waiter.",
  ASK_BILL: "is asking for the paper bill.",
  WATER: "needs drinking water & glasses.",
  PLATES: "requested extra plates & cutlery.",
  CLEAN_TABLE: "requested table cleaning / tissues.",
};

export async function POST(request: Request) {
  const body = await request.json();
  const slug = String(body?.slug || "").trim().toLowerCase();
  const tableCode = String(body?.tableCode || "").trim().toUpperCase();
  const rawType = String(body?.type || "CALL_WAITER").toUpperCase();
  const type = ALERT_LABELS[rawType] ? rawType : "CALL_WAITER";
  const customNote = String(body?.note || "").trim().slice(0, 120);

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    select: { id: true, isActive: true },
  });
  if (!restaurant || !restaurant.isActive) {
    return NextResponse.json(
      { error: "Restaurant unavailable" },
      { status: 404 }
    );
  }

  const table = await prisma.restaurantTable.findFirst({
    where: { restaurantId: restaurant.id, code: tableCode, isActive: true },
    select: { id: true, name: true },
  });
  if (!table) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  // Anti-spam 20-second cooldown for identical open table alerts
  const cooldownCutoff = new Date(Date.now() - 20_000);
  const mappedType = type === "ASK_BILL" ? "ASK_BILL" : "CALL_WAITER";
  const recentSame = await prisma.tableAlert.findFirst({
    where: {
      restaurantId: restaurant.id,
      tableId: table.id,
      type: mappedType,
      status: "OPEN",
      createdAt: { gte: cooldownCutoff },
    },
  });
  if (recentSame) {
    return NextResponse.json(
      { error: "Request already sent to staff! Please wait a few seconds." },
      { status: 429 }
    );
  }

  const baseMessage = `${table.name} ${ALERT_LABELS[type]}`;
  const alert = await prisma.tableAlert.create({
    data: {
      restaurantId: restaurant.id,
      tableId: table.id,
      type: mappedType,
      message: customNote ? `${baseMessage} Note: ${customNote}` : baseMessage,
    },
  });

  return NextResponse.json({ alert }, { status: 201 });
}
