import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRestaurantSession } from "@/lib/auth";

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
  const body = await request.json();

  const existing = await prisma.restaurantTable.findFirst({
    where: { id, restaurantId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  await prisma.restaurantTable.updateMany({
    where: { id, restaurantId },
    data: {
      name:
        typeof body.name === "string" && body.name.trim()
          ? body.name.trim().slice(0, 60)
          : existing.name,
      seats:
        typeof body.seats === "number"
          ? Math.min(30, Math.max(1, body.seats))
          : existing.seats,
      isActive:
        typeof body.isActive === "boolean" ? body.isActive : existing.isActive,
    },
  });

  const table = await prisma.restaurantTable.findFirst({
    where: { id, restaurantId },
  });
  return NextResponse.json({ table });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRestaurantSession();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { restaurantId } = auth;
  const { id } = await context.params;

  await prisma.restaurantTable.deleteMany({ where: { id, restaurantId } });
  return NextResponse.json({ ok: true });
}
