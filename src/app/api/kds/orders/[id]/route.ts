import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireKdsSession } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const kds = await requireKdsSession();
  if (!kds) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const body = await request.json();
  const nextStatus = String(body?.status || "");

  const existing = await prisma.order.findFirst({
    where: { id, restaurantId: kds.restaurantId },
    select: { id: true, status: true },
  });
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const allowedNext: Record<string, string[]> = {
    PENDING: ["PREPARING"],
    PREPARING: ["READY"],
    READY: ["SERVED"],
  };
  if (!allowedNext[existing.status]?.includes(nextStatus)) {
    return NextResponse.json(
      { error: `Invalid kitchen transition from ${existing.status} to ${nextStatus}.` },
      { status: 409 }
    );
  }

  await prisma.order.updateMany({
    where: { id, restaurantId: kds.restaurantId },
    data: { status: nextStatus },
  });

  return NextResponse.json({ ok: true, status: nextStatus });
}
