import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireAdminSession } from "@/lib/auth";
import { slugify } from "@/lib/format";

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const restaurants = await prisma.restaurant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      users: {
        where: { role: "RESTAURANT_OWNER" },
        select: { id: true, username: true, isActive: true },
      },
      _count: {
        select: {
          tables: true,
          menuItems: true,
          orders: true,
        },
      },
    },
  });

  const totalOrders = restaurants.reduce((acc, r) => acc + r._count.orders, 0);
  const activeCount = restaurants.filter((r) => r.isActive).length;

  return NextResponse.json({
    restaurants,
    stats: {
      totalRestaurants: restaurants.length,
      activeRestaurants: activeCount,
      totalOrders,
    },
  });
}

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body?.name || "").trim();
    const ownerName = String(body?.ownerName || "").trim();
    const phone = String(body?.phone || "").trim();
    const address = String(body?.address || "").trim();
    const username = String(body?.username || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "");
    const password = String(body?.password || "");
    const planName = String(body?.planName || "PRO").trim().toUpperCase();
    const initialTables = Math.min(
      50,
      Math.max(1, Number(body?.initialTables) || 5)
    );

    if (!name || !username || password.length < 12) {
      return NextResponse.json(
        {
          error:
            "Hotel name, valid User ID, and password (min 12 characters) are required.",
        },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { username },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: `User ID "${username}" is already taken.` },
        { status: 409 }
      );
    }

    let baseSlug = slugify(body?.slug ? String(body.slug) : name);
    if (!baseSlug) baseSlug = `hotel-${Date.now()}`;
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.restaurant.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const passwordHash = await hashPassword(password);

    const restaurant = await prisma.restaurant.create({
      data: {
        name,
        slug,
        ownerName,
        phone,
        address,
        upiPayeeName: name,
        planName,
        isActive: true,
        subscription: {
          create: {
            planName,
            status: "TRIAL",
            maxTables:
              planName === "ENTERPRISE" ? 500 : planName === "PRO" ? 100 : 5,
            maxMenuItems:
              planName === "ENTERPRISE" ? 10000 : planName === "PRO" ? 1000 : 50,
            maxStaff:
              planName === "ENTERPRISE" ? 100 : planName === "PRO" ? 20 : 2,
          },
        },
        users: {
          create: {
            username,
            passwordHash,
            role: "RESTAURANT_OWNER",
            isActive: true,
          },
        },
        categories: {
          create: {
            name: "Popular Dishes",
            sortOrder: 1,
          },
        },
        tables: {
          create: Array.from({ length: initialTables }, (_, idx) => ({
            name: `Table ${idx + 1}`,
            code: `T${idx + 1}`,
            seats: 4,
          })),
        },
      },
      include: {
        users: {
          select: { id: true, username: true, isActive: true },
        },
        _count: {
          select: { tables: true, menuItems: true, orders: true },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        restaurantId: restaurant.id,
        actorUserId: session.userId,
        action: "RESTAURANT_CREATED",
        entityType: "Restaurant",
        entityId: restaurant.id,
        metadata: JSON.stringify({ planName, initialTables }),
      },
    });

    metric("admin.restaurant_created", 1, { plan: planName });
    return NextResponse.json({ restaurant }, { status: 201 });
  } catch (error) {
    console.error("Create restaurant error:", error);
    return NextResponse.json(
      { error: "Failed to create restaurant account." },
      { status: 500 }
    );
  }
}
