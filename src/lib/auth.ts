import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "restroqr_session";
export const KDS_COOKIE_NAME = "restroqr_kds_session";

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
    throw new Error(
      "AUTH_SECRET must be set to a random value of at least 32 characters in production."
    );
  }
  return new TextEncoder().encode(
    secret || "local-development-only-restroqr-secret-32chars-minimum"
  );
}

export interface SessionPayload {
  userId: string;
  username: string;
  role: "SUPER_ADMIN" | "RESTAURANT_OWNER";
  restaurantId: string | null;
}

export interface KdsSessionPayload {
  role: "STAFF_KDS";
  restaurantId: string;
  slug: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function signKdsToken(payload: KdsSessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.username !== "string" ||
      (payload.role !== "SUPER_ADMIN" && payload.role !== "RESTAURANT_OWNER")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      username: payload.username,
      role: payload.role,
      restaurantId:
        typeof payload.restaurantId === "string" ? payload.restaurantId : null,
    };
  } catch {
    return null;
  }
}

export async function verifyKdsToken(
  token: string
): Promise<KdsSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      payload.role !== "STAFF_KDS" ||
      typeof payload.restaurantId !== "string" ||
      typeof payload.slug !== "string"
    ) {
      return null;
    }
    return {
      role: "STAFF_KDS",
      restaurantId: payload.restaurantId,
      slug: payload.slug,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireAdminSession(): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, isActive: true, role: true },
  });
  if (!user || !user.isActive || user.role !== "SUPER_ADMIN") return null;
  return session;
}

export async function requireRestaurantSession(): Promise<{
  session: SessionPayload;
  restaurantId: string;
} | null> {
  const session = await getSession();
  if (
    !session ||
    session.role !== "RESTAURANT_OWNER" ||
    !session.restaurantId
  ) {
    return null;
  }
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { restaurant: { select: { id: true, isActive: true } } },
  });
  if (
    !user ||
    !user.isActive ||
    !user.restaurant ||
    !user.restaurant.isActive
  ) {
    return null;
  }
  return { session, restaurantId: user.restaurant.id };
}

export async function requireKdsSession(): Promise<KdsSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(KDS_COOKIE_NAME)?.value;
  if (!token) return null;
  const kds = await verifyKdsToken(token);
  if (!kds) return null;
  const r = await prisma.restaurant.findUnique({
    where: { id: kds.restaurantId },
    select: { isActive: true },
  });
  if (!r || !r.isActive) return null;
  return kds;
}
