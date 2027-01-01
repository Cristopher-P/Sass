import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  computeAdminCookieHash,
  isAdminPasswordConfigured,
  isAdminRequestAuthorized,
  verifyAdminPasswordConstantTime,
} from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  return NextResponse.json({
    configured: isAdminPasswordConfigured(),
    authenticated: isAdminRequestAuthorized(req),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { password?: string; logout?: boolean };

    if (body.logout) {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete(ADMIN_COOKIE_NAME);
      return res;
    }

    if (!isAdminPasswordConfigured()) {
      return NextResponse.json(
        {
          error:
            "Acceso deshabilitado: Define la variable de entorno ADMIN_PASSWORD en el servidor.",
        },
        { status: 503 }
      );
    }

    if (!verifyAdminPasswordConstantTime(body.password || "")) {
      return NextResponse.json(
        { error: "Contraseña maestra incorrecta." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, computeAdminCookieHash(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
}
