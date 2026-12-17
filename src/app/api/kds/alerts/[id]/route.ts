import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireKdsSession } from "@/lib/auth";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const kds = await requireKdsSession();
  if (!kds) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;

  await prisma.tableAlert.updateMany({
    where: { id, restaurantId: kds.restaurantId },
    data: { status: "RESOLVED", resolvedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
