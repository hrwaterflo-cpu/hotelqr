import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function createCustomerOrderToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashCustomerOrderToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function verifyCustomerOrderToken(
  token: string,
  expectedHash: string | null
): boolean {
  if (!expectedHash || !token || token.length > 128) return false;
  const actual = Buffer.from(hashCustomerOrderToken(token), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
