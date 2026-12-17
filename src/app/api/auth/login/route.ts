import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  const startedAt = performance.now();
  try {
    await ensureSeeded();
    const body = await request.json();
    const username = String(body?.username || "")
      .trim()
      .toLowerCase();
    const password = String(body?.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { error: "Please enter both User ID and Password." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        restaurant: {
          select: { id: true, name: true, isActive: true, slug: true },
        },
      },
    });

    if (!user || !user.isActive) {
      metric("auth.login", 1, { outcome: "invalid_user" });
      return NextResponse.json(
        { error: "Invalid User ID or Password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      metric("auth.login", 1, { outcome: "invalid_password" });
      return NextResponse.json(
        { error: "Invalid User ID or Password." },
        { status: 401 }
      );
    }

    if (
      user.role === "RESTAURANT_OWNER" &&
      (!user.restaurant || !user.restaurant.isActive)
    ) {
      metric("auth.login", 1, { outcome: "suspended" });
      return NextResponse.json(
        {
          error:
            "Your hotel subscription is currently paused. Please contact platform admin.",
        },
        { status: 403 }
      );
    }

    const role =
      user.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "RESTAURANT_OWNER";

    const token = await signSessionToken({
      userId: user.id,
      username: user.username,
      role,
      restaurantId: user.restaurantId,
    });

    const redirectTo = role === "SUPER_ADMIN" ? "/admin" : "/dashboard";
    const response = NextResponse.json({
      ok: true,
      role,
      redirectTo,
      restaurantName: user.restaurant?.name ?? null,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    metric("auth.login", 1, { outcome: "success", role });
    return response;
  } catch (error) {
    console.error("Login error:", error);
    metric("auth.login", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Unable to login right now." },
      { status: 500 }
    );
  } finally {
    metric("auth.login_duration_ms", performance.now() - startedAt);
  }
}
