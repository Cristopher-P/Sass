import { NextRequest, NextResponse } from "next/server";
import { getAdminMasterPassword, isAdminRequestAuthorized } from "@/lib/admin-auth";
import {
  getPublicSupabaseClient,
  getServerServiceSupabaseClient,
  isSupabaseConfigured,
  SUPABASE_CONFIG_ERROR,
} from "@/lib/supabase";
import { hashPinServer } from "@/lib/pin-crypto";

export async function GET(req: NextRequest) {
  if (!isAdminRequestAuthorized(req)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: SUPABASE_CONFIG_ERROR }, { status: 503 });
  }

  const adminSecret = getAdminMasterPassword();
  const client = getServerServiceSupabaseClient() || getPublicSupabaseClient();

  const { data, error } = await client.rpc("admin_list_workshops", {
    p_admin_secret: adminSecret,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ workshops: data || [] });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequestAuthorized(req)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: SUPABASE_CONFIG_ERROR }, { status: 503 });
  }

  const body = (await req.json()) as {
    workshopId: string;
    action: string;
    value?: string;
  };

  const serviceClient = getServerServiceSupabaseClient();

  if (body.action === "reset_pin" && serviceClient) {
    const newPin = (body.value || "").trim();
    if (newPin.length < 4) {
      return NextResponse.json(
        { error: "El nuevo PIN debe tener al menos 4 dígitos." },
        { status: 400 }
      );
    }
    const { error } = await serviceClient
      .from("workshops")
      .update({
        pin_hash: hashPinServer(newPin),
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.workshopId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  const adminSecret = getAdminMasterPassword();
  const client = serviceClient || getPublicSupabaseClient();

  const { data, error } = await client.rpc("admin_manage_workshop", {
    p_admin_secret: adminSecret,
    p_workshop_id: body.workshopId,
    p_action: body.action,
    p_value: body.value ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, result: data });
}
