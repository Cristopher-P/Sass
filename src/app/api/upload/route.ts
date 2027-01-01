import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getServerServiceSupabaseClient } from "@/lib/supabase";

const ALLOWED_TYPES = new Set(["image/webp", "image/jpeg", "image/png"]);
const MAX_BYTES = 1024 * 1024; // 1 MB (el cliente ya envía WebP < 150 KB)

export async function POST(req: NextRequest) {
  const service = getServerServiceSupabaseClient();
  if (!service) {
    return NextResponse.json(
      { error: "Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor." },
      { status: 503 }
    );
  }

  const sessionToken = (req.headers.get("x-workshop-token") || "").trim();
  if (!sessionToken) {
    return NextResponse.json({ error: "Sesión no autorizada." }, { status: 401 });
  }

  const { data: sessionRow, error: sErr } = await service
    .from("workshop_sessions")
    .select("workshop_id, expires_at")
    .eq("token", sessionToken)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (sErr || !sessionRow) {
    return NextResponse.json({ error: "Sesión expirada o inválida." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawFolder = String(formData.get("folder") || "general");
    const safeFolder = rawFolder.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "general";

    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: "Archivo no recibido." }, { status: 400 });
    }

    const mime = file.type || "image/webp";
    if (!ALLOWED_TYPES.has(mime)) {
      return NextResponse.json({ error: "Formato de imagen no permitido." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "La imagen excede el límite permitido de 1 MB." },
        { status: 413 }
      );
    }

    const ext = mime === "image/png" ? "png" : mime === "image/jpeg" ? "jpg" : "webp";
    const storagePath = `${sessionRow.workshop_id}/${safeFolder}/${crypto.randomUUID()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: upErr } = await service.storage
      .from("autos")
      .upload(storagePath, Buffer.from(arrayBuffer), {
        contentType: mime,
        upsert: false,
      });

    if (upErr) {
      return NextResponse.json({ error: upErr.message }, { status: 500 });
    }

    const { data } = service.storage.from("autos").getPublicUrl(storagePath);
    return NextResponse.json({ publicUrl: data.publicUrl });
  } catch {
    return NextResponse.json({ error: "Error al subir imagen." }, { status: 500 });
  }
}
