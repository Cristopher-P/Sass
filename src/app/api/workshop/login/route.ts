import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getServerServiceSupabaseClient, SUPABASE_CONFIG_ERROR } from "@/lib/supabase";
import { normalizePhone } from "@/lib/constants";
import { verifyPinServer } from "@/lib/pin-crypto";

export async function POST(req: NextRequest) {
  const service = getServerServiceSupabaseClient();
  if (!service) {
    return NextResponse.json(
      {
        error: `${SUPABASE_CONFIG_ERROR} También asegúrate de definir SUPABASE_SERVICE_ROLE_KEY en el servidor.`,
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as { phone?: string; pin?: string };
    const cleanPhone = normalizePhone(body.phone || "");
    const cleanPin = (body.pin || "").trim();

    if (cleanPhone.length !== 10 || !cleanPin) {
      return NextResponse.json(
        { error: "Ingresa tu WhatsApp de 10 dígitos y tu PIN." },
        { status: 400 }
      );
    }

    const { data: found, error } = await service
      .from("workshops")
      .select(
        "id, slug, name, phone, pin_hash, giro, status, plan_type, trial_ends_at, logo_url, accent_color, address, maps_url, stages, created_at"
      )
      .eq("phone", cleanPhone)
      .maybeSingle();

    if (error || !found || !verifyPinServer(cleanPin, found.pin_hash)) {
      return NextResponse.json(
        { error: "WhatsApp o PIN incorrectos. Verifica tus datos." },
        { status: 401 }
      );
    }

    const sessionToken = crypto.randomBytes(32).toString("hex");
    const { error: sessErr } = await service.from("workshop_sessions").insert({
      token: sessionToken,
      workshop_id: found.id,
    });

    if (sessErr) {
      return NextResponse.json({ error: sessErr.message }, { status: 500 });
    }

    const { pin_hash: _removed, ...workshop } = found;
    void _removed;

    return NextResponse.json({
      session_token: sessionToken,
      workshop,
    });
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
}
