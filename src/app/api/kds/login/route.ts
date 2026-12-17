import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { KDS_COOKIE_NAME, signKdsToken } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json();
  const slug = String(body?.slug || "").trim().toLowerCase();
  const pin = String(body?.pin || "").trim();

  if (!slug || !pin) {
    return NextResponse.json(
      { error: "Hotel code and Kitchen PIN are required." },
      { status: 400 }
    );
  }

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    select: { id: true, slug: true, name: true, kitchenPin: true, isActive: true },
  });

  if (!restaurant || !restaurant.isActive) {
    return NextResponse.json(
      { error: "Restaurant not found or paused." },
      { status: 404 }
    );
  }

  if (!restaurant.kitchenPin || pin !== restaurant.kitchenPin) {
    return NextResponse.json(
      { error: "Invalid Kitchen Staff PIN." },
      { status: 401 }
    );
  }

  const token = await signKdsToken({
    role: "STAFF_KDS",
    restaurantId: restaurant.id,
    slug: restaurant.slug,
  });

  const response = NextResponse.json({
    ok: true,
    restaurantName: restaurant.name,
    slug: restaurant.slug,
  });

  response.cookies.set(KDS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return response;
}
