import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getServerServiceSupabaseClient, SUPABASE_CONFIG_ERROR } from "@/lib/supabase";
import { DEFAULT_STAGES_BY_GIRO, generateSlug, normalizePhone } from "@/lib/constants";
import { hashPinServer } from "@/lib/pin-crypto";
import { GiroType } from "@/lib/types";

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
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      pin?: string;
      giro?: GiroType;
    };

    const cleanName = (body.name || "").trim();
    const cleanPhone = normalizePhone(body.phone || "");
    const cleanPin = (body.pin || "").trim();
    const giro: GiroType =
      body.giro === "detallado" || body.giro === "mecanica" || body.giro === "hojalateria"
        ? body.giro
        : "hojalateria";

    if (cleanName.length < 2) {
      return NextResponse.json(
        { error: "Ingresa el nombre comercial de tu taller." },
        { status: 400 }
      );
    }
    if (cleanPhone.length !== 10) {
      return NextResponse.json(
        { error: "Ingresa un número de WhatsApp válido de 10 dígitos." },
        { status: 400 }
      );
    }
    if (cleanPin.length < 4) {
      return NextResponse.json(
        { error: "Elige un PIN o contraseña de al menos 4 caracteres." },
        { status: 400 }
      );
    }

    const { data: existing } = await service
      .from("workshops")
      .select("id")
      .eq("phone", cleanPhone)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        {
          error:
            "Ya existe un taller registrado con este número de WhatsApp. Inicia sesión en /login.",
        },
        { status: 409 }
      );
    }

    const slug = generateSlug(cleanName);
    const stages = DEFAULT_STAGES_BY_GIRO[giro];
    const trialEnds = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: created, error: insErr } = await service
      .from("workshops")
      .insert({
        slug,
        name: cleanName,
        phone: cleanPhone,
        pin_hash: hashPinServer(cleanPin),
        giro,
        status: "trial",
        plan_type: "trial",
        trial_ends_at: trialEnds,
        stages,
      })
      .select(
        "id, slug, name, phone, giro, status, plan_type, trial_ends_at, logo_url, accent_color, address, maps_url, stages, created_at"
      )
      .single();

    if (insErr || !created) {
      return NextResponse.json(
        { error: insErr?.message || "No se pudo registrar el taller." },
        { status: 500 }
      );
    }

    const sessionToken = crypto.randomBytes(32).toString("hex");
    const { error: sessErr } = await service.from("workshop_sessions").insert({
      token: sessionToken,
      workshop_id: created.id,
    });

    if (sessErr) {
      return NextResponse.json({ error: sessErr.message }, { status: 500 });
    }

    return NextResponse.json({
      session_token: sessionToken,
      workshop: created,
    });
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }
}
