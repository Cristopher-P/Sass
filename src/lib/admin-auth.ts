import { NextRequest } from "next/server";
import crypto from "crypto";

export const ADMIN_COOKIE_NAME = "kualli_superadmin_token";

export function getAdminMasterPassword(): string | null {
  const pwd = process.env.ADMIN_PASSWORD?.trim();
  return pwd && pwd.length > 0 ? pwd : null;
}

export function isAdminPasswordConfigured(): boolean {
  return getAdminMasterPassword() !== null;
}

export function verifyAdminPasswordConstantTime(submitted: string): boolean {
  const expected = getAdminMasterPassword();
  if (!expected) return false;
  const cleanSubmitted = (submitted || "").trim();
  if (!cleanSubmitted) return false;

  const expectedDigest = crypto.createHash("sha256").update(expected).digest();
  const submittedDigest = crypto.createHash("sha256").update(cleanSubmitted).digest();
  return crypto.timingSafeEqual(expectedDigest, submittedDigest);
}

export function computeAdminCookieHash(): string {
  const expected = getAdminMasterPassword();
  if (!expected) {
    throw new Error("ADMIN_PASSWORD no está configurada en el servidor.");
  }
  return crypto
    .createHmac("sha256", "kualli-autotrack-superadmin-prod-v1")
    .update(expected)
    .digest("hex");
}

export function isAdminRequestAuthorized(req: NextRequest): boolean {
  if (!isAdminPasswordConfigured()) return false;
  const cookie = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!cookie) return false;
  const expected = computeAdminCookieHash();
  if (cookie.length !== expected.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(cookie), Buffer.from(expected));
  } catch {
    return false;
  }
}
