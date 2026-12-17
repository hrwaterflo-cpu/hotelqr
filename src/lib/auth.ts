import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "restroqr_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "restroqr-dev-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  username: string;
  role: "SUPER_ADMIN" | "RESTAURANT_OWNER";
  restaurantId: string | null;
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
