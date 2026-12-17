import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdminSession } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();

  const existing = await prisma.restaurant.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (typeof body.planName === "string" && body.planName.trim()) {
    data.planName = body.planName.trim().toUpperCase();
  }
  if (typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim();
  }

  if (Object.keys(data).length > 0) {
    await prisma.restaurant.update({ where: { id }, data });
  }

  if (typeof body.newPassword === "string" && body.newPassword.length >= 4) {
    const passwordHash = await hashPassword(body.newPassword);
    await prisma.user.updateMany({
      where: { restaurantId: id, role: "RESTAURANT_OWNER" },
      data: { passwordHash },
    });
  }

  const updated = await prisma.restaurant.findUnique({
    where: { id },
    include: {
      users: {
        where: { role: "RESTAURANT_OWNER" },
        select: { id: true, username: true, isActive: true },
      },
      _count: {
        select: { tables: true, menuItems: true, orders: true },
      },
    },
  });

  return NextResponse.json({ restaurant: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  await prisma.restaurant.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
