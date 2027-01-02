import {
  AddUpdateInput,
  AdminWorkshopSummary,
  CreateVehicleInput,
  GiroType,
  OrderStatus,
  PhotoTag,
  PublicVehicleTracking,
  UpdateWorkshopSettingsInput,
  Vehicle,
  VehicleUpdate,
  VehicleWithUpdates,
  Workshop,
  WorkshopSession,
} from "./types";
import {
  DEMO_VEHICLE_BY_GIRO,
  generatePublicToken,
  getTrialStatus,
  normalizePhone,
} from "./constants";
import { compressImageToWebP } from "./image-compressor";
import {
  getPublicSupabaseClient,
  getTenantSupabaseClient,
  isSupabaseConfigured,
  SUPABASE_CONFIG_ERROR,
} from "./supabase";

// Únicamente persiste el token de sesión emitido por Supabase Postgres (jamás datos ni autos locales)
const ACTIVE_SESSION_KEY = "kualli_autotrack_supabase_session_v1";

function assertSupabaseReady(): void {
  if (!isSupabaseConfigured()) {
    throw new Error(SUPABASE_CONFIG_ERROR);
  }
}

function safeUUID(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ============================================================================
// GESTIÓN DE TOKEN DE SESIÓN DEL TALLER (VALIDADO CONTRA SUPABASE POSTGRES)
// ============================================================================
export function getSavedSession(): WorkshopSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WorkshopSession;
  } catch {
    return null;
  }
}

export function saveSession(session: WorkshopSession): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACTIVE_SESSION_KEY);
}

// ============================================================================
// SUBIDA Y COMPRESIÓN DE IMÁGENES WEBP (< 150 KB) A SUPABASE STORAGE ("autos")
// ============================================================================
async function processAndUploadPhotos(
  files: File[],
  workshop: Workshop,
  vehicleId: string,
  sessionToken: string,
  options?: { maxWidth?: number; maxSizeKB?: number }
): Promise<string[]> {
  assertSupabaseReady();
  if (!files || files.length === 0) return [];

  const urls: string[] = [];

  for (const file of files) {
    const compressed = await compressImageToWebP(file, {
      maxWidth: options?.maxWidth ?? 1100,
      quality: 0.78,
      maxSizeKB: options?.maxSizeKB ?? 148,
    });

    const formData = new FormData();
    formData.append("file", compressed.blob, "evidencia.webp");
    formData.append("folder", vehicleId || workshop.id);

    const res = await fetch("/api/upload", {
      method: "POST",
      headers: {
        "x-workshop-token": sessionToken,
      },
      body: formData,
    });

    const payload = (await res.json()) as { publicUrl?: string; error?: string };
    if (!res.ok || !payload.publicUrl) {
      throw new Error(
        payload.error || "Error al subir foto comprimida a Supabase Storage."
      );
    }

    urls.push(payload.publicUrl);
  }

  return urls;
}

// ============================================================================
// 1. ONBOARDING INSTANTÁNEO DE PRUEBA 7 DÍAS (/probar) — ARRANQUE LIMPIO (0 AUTOS)
// ============================================================================
export async function registerWorkshopTrial(params: {
  name: string;
  phone: string;
  pin: string;
  giro: GiroType;
}): Promise<WorkshopSession> {
  assertSupabaseReady();

  const cleanName = params.name.trim();
  const cleanPhone = normalizePhone(params.phone);
  const cleanPin = params.pin.trim();
  const giro: GiroType = ["hojalateria", "detallado", "mecanica"].includes(params.giro)
    ? params.giro
    : "hojalateria";

  if (cleanName.length < 2) {
    throw new Error("Ingresa el nombre comercial de tu taller.");
  }
  if (cleanPhone.length !== 10) {
    throw new Error("Ingresa un número de WhatsApp válido de 10 dígitos.");
  }
  if (cleanPin.length < 4) {
    throw new Error("Elige un PIN o contraseña de al menos 4 dígitos.");
  }

  const res = await fetch("/api/workshop/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: cleanName,
      phone: cleanPhone,
      pin: cleanPin,
      giro,
    }),
  });

  const payload = (await res.json()) as WorkshopSession & { error?: string };
  if (!res.ok || !payload.session_token) {
    throw new Error(payload.error || "No se pudo crear la cuenta del taller en Supabase.");
  }

  const session: WorkshopSession = {
    session_token: payload.session_token,
    workshop: payload.workshop,
  };
  saveSession(session);
  return session;
}

// ============================================================================
// 2. LOGIN DEL TALLER (/login)
// ============================================================================
export async function loginWorkshop(phone: string, pin: string): Promise<WorkshopSession> {
  assertSupabaseReady();

  const cleanPhone = normalizePhone(phone);
  const cleanPin = pin.trim();

  if (cleanPhone.length !== 10) {
    throw new Error("Ingresa tu número de WhatsApp de 10 dígitos.");
  }
  if (!cleanPin) {
    throw new Error("Ingresa tu PIN o contraseña.");
  }

  const res = await fetch("/api/workshop/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone: cleanPhone, pin: cleanPin }),
  });

  const payload = (await res.json()) as WorkshopSession & { error?: string };
  if (!res.ok || !payload.session_token) {
    throw new Error(payload.error || "WhatsApp o PIN incorrectos.");
  }

  const session: WorkshopSession = {
    session_token: payload.session_token,
    workshop: payload.workshop,
  };
  saveSession(session);
  return session;
}

// ============================================================================
// 3. VALIDACIÓN EN VIVO DEL TALLER AUTENTICADO EN SUPABASE
// ============================================================================
export async function refreshWorkshopSession(): Promise<WorkshopSession | null> {
  assertSupabaseReady();

  const current = getSavedSession();
  if (!current) return null;

  const client = getTenantSupabaseClient(current.session_token);
  const { data, error } = await client
    .from("workshops")
    .select(
      "id, slug, name, phone, giro, status, plan_type, trial_ends_at, logo_url, accent_color, address, maps_url, stages, created_at"
    )
    .eq("id", current.workshop.id)
    .single();

  if (error || !data) {
    clearSession();
    return null;
  }

  const updated: WorkshopSession = {
    session_token: current.session_token,
    workshop: data as Workshop,
  };
  saveSession(updated);
  return updated;
}

// ============================================================================
// 4. OPERACIONES ESTRICTAMENTE AISLADAS POR WORKSHOP_ID EN SUPABASE POSTGRES
// ============================================================================
export async function listWorkshopVehicles(): Promise<VehicleWithUpdates[]> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");
  const workshopId = session.workshop.id;

  const client = getTenantSupabaseClient(session.session_token);
  const { data: vehicles, error: vError } = await client
    .from("vehicles")
    .select("*")
    .eq("workshop_id", workshopId)
    .order("updated_at", { ascending: false });

  if (vError) throw new Error(vError.message);

  const { data: updates, error: uError } = await client
    .from("vehicle_updates")
    .select("*")
    .eq("workshop_id", workshopId)
    .order("created_at", { ascending: false });

  if (uError) throw new Error(uError.message);

  const updatesByVehicle = new Map<string, VehicleUpdate[]>();
  for (const u of (updates || []) as VehicleUpdate[]) {
    if (u.workshop_id !== workshopId) continue;
    const arr = updatesByVehicle.get(u.vehicle_id) || [];
    arr.push(u);
    updatesByVehicle.set(u.vehicle_id, arr);
  }

  return ((vehicles || []) as Vehicle[])
    .filter((v) => v.workshop_id === workshopId)
    .map((v) => ({
      ...v,
      total_amount: Number(v.total_amount) || 0,
      deposit_amount: Number(v.deposit_amount) || 0,
      updates: updatesByVehicle.get(v.id) || [],
    }));
}

export async function getWorkshopVehicleById(
  vehicleId: string
): Promise<VehicleWithUpdates | null> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");
  const workshopId = session.workshop.id;

  const client = getTenantSupabaseClient(session.session_token);
  const { data: vehicle, error: vErr } = await client
    .from("vehicles")
    .select("*")
    .eq("id", vehicleId)
    .eq("workshop_id", workshopId)
    .maybeSingle();

  if (vErr || !vehicle) return null;

  const { data: updates } = await client
    .from("vehicle_updates")
    .select("*")
    .eq("vehicle_id", vehicleId)
    .eq("workshop_id", workshopId)
    .order("created_at", { ascending: false });

  return {
    ...(vehicle as Vehicle),
    total_amount: Number(vehicle.total_amount) || 0,
    deposit_amount: Number(vehicle.deposit_amount) || 0,
    updates: (updates || []) as VehicleUpdate[],
  };
}

export async function createWorkshopVehicle(
  input: CreateVehicleInput
): Promise<VehicleWithUpdates> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");

  const trial = getTrialStatus(session.workshop);
  if (trial.isTrialExpired) {
    throw new Error(
      "Tu periodo de prueba de 7 días finalizó. Activa tu plan definitivo con Kualli Web para registrar autos nuevos."
    );
  }

  const cleanClientPhone = normalizePhone(input.client_phone);
  if (!input.vehicle_name.trim()) throw new Error("Ingresa el modelo del vehículo.");
  if (!input.plate_or_folio.trim()) throw new Error("Ingresa la placa o folio de orden.");
  if (!input.client_name.trim()) throw new Error("Ingresa el nombre del cliente.");
  if (cleanClientPhone.length !== 10) {
    throw new Error("El WhatsApp del cliente debe tener 10 dígitos.");
  }

  const workshopId = session.workshop.id;
  const vehicleId = safeUUID();
  const publicToken = generatePublicToken();
  const stage1Label = session.workshop.stages[0] || "Recibido";

  const uploadedPhotos = await processAndUploadPhotos(
    input.initial_photos || [],
    session.workshop,
    vehicleId,
    session.session_token
  );

  const initialNote = input.initial_note?.trim() || "";

  const client = getTenantSupabaseClient(session.session_token);
  const { data: created, error: vErr } = await client
    .from("vehicles")
    .insert({
      id: vehicleId,
      workshop_id: workshopId,
      public_token: publicToken,
      vehicle_name: input.vehicle_name.trim(),
      plate_or_folio: input.plate_or_folio.trim().toUpperCase(),
      client_name: input.client_name.trim(),
      client_phone: cleanClientPhone,
      estimated_delivery: input.estimated_delivery || null,
      current_stage: 1,
      order_status: "in_shop",
      total_amount: Math.max(0, Number(input.total_amount) || 0),
      deposit_amount: Math.max(0, Number(input.deposit_amount) || 0),
      show_balance: Boolean(input.show_balance),
      is_demo: false,
    })
    .select("*")
    .single();

  if (vErr || !created) {
    throw new Error(vErr?.message || "No se pudo guardar el vehículo.");
  }

  const { data: createdUpdate, error: uErr } = await client
    .from("vehicle_updates")
    .insert({
      workshop_id: workshopId,
      vehicle_id: vehicleId,
      stage_index: 1,
      stage_label: stage1Label,
      photo_tag: "ANTES",
      note: initialNote,
      photos: uploadedPhotos,
    })
    .select("*")
    .single();

  if (uErr) throw new Error(uErr.message);

  return {
    ...(created as Vehicle),
    total_amount: Number(created.total_amount) || 0,
    deposit_amount: Number(created.deposit_amount) || 0,
    updates: createdUpdate ? [createdUpdate as VehicleUpdate] : [],
  };
}

/**
 * Crea bajo demanda 1 vehículo de prueba en Supabase (solo si el dueño toca el botón secundario)
 * marcado con is_demo=true para borrarse en 1 solo toque.
 */
export async function createOptionalDemoVehicle(): Promise<VehicleWithUpdates> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");

  const trial = getTrialStatus(session.workshop);
  if (trial.isTrialExpired) {
    throw new Error("Tu periodo de prueba finalizó. Activa tu plan para crear órdenes.");
  }

  const workshop = session.workshop;
  const demoInfo = DEMO_VEHICLE_BY_GIRO[workshop.giro];
  const vehicleId = safeUUID();
  const publicToken = generatePublicToken();
  const deliveryEst = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);

  const client = getTenantSupabaseClient(session.session_token);
  const { data: created, error: vErr } = await client
    .from("vehicles")
    .insert({
      id: vehicleId,
      workshop_id: workshop.id,
      public_token: publicToken,
      vehicle_name: demoInfo.vehicle_name,
      plate_or_folio: demoInfo.plate,
      client_name: "Vehículo de Prueba",
      client_phone: workshop.phone,
      estimated_delivery: deliveryEst,
      current_stage: 2,
      order_status: "in_shop",
      total_amount: 4800,
      deposit_amount: 2000,
      show_balance: true,
      is_demo: true,
    })
    .select("*")
    .single();

  if (vErr || !created) {
    throw new Error(vErr?.message || "No se pudo crear el vehículo de prueba.");
  }

  const nowMs = Date.now();
  const stage1CreatedAt = new Date(nowMs - 20 * 60 * 1000).toISOString();
  const stage2CreatedAt = new Date(nowMs - 10 * 60 * 1000).toISOString();

  const { data: updates, error: uErr } = await client
    .from("vehicle_updates")
    .insert([
      {
        workshop_id: workshop.id,
        vehicle_id: vehicleId,
        stage_index: 1,
        stage_label: workshop.stages[0] || "Recibido",
        photo_tag: "ANTES",
        note: "",
        photos: [],
        created_at: stage1CreatedAt,
      },
      {
        workshop_id: workshop.id,
        vehicle_id: vehicleId,
        stage_index: 2,
        stage_label: workshop.stages[1] || "En proceso",
        photo_tag: "AVANCE",
        note: demoInfo.note,
        photos: [],
        created_at: stage2CreatedAt,
      },
    ])
    .select("*");

  if (uErr) {
    // Rollback inmediato para jamás dejar un vehículo huérfano sin bitácora
    await client
      .from("vehicles")
      .delete()
      .eq("id", vehicleId)
      .eq("workshop_id", workshop.id);
    throw new Error(uErr.message);
  }

  return {
    ...(created as Vehicle),
    total_amount: Number(created.total_amount) || 0,
    deposit_amount: Number(created.deposit_amount) || 0,
    updates: ((updates || []) as VehicleUpdate[]).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    ),
  };
}

export async function syncVehicleChecklistStage(
  vehicleId: string,
  targetStage: 1 | 2 | 3 | 4
): Promise<VehicleWithUpdates> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");
  const workshopId = session.workshop.id;

  const existing = await getWorkshopVehicleById(vehicleId);
  if (!existing || existing.workshop_id !== workshopId) {
    throw new Error("Vehículo no encontrado en tu taller.");
  }

  const stageLabel =
    session.workshop.stages[targetStage - 1] || `Etapa ${targetStage}`;
  const defaultTag: PhotoTag =
    targetStage === 1 ? "ANTES" : targetStage === 4 ? "LISTO" : "AVANCE";

  const nextStatus: OrderStatus =
    existing.order_status === "delivered" && targetStage === 4
      ? "delivered"
      : targetStage === 4
        ? "ready"
        : "in_shop";

  const nowIso = new Date().toISOString();
  const client = getTenantSupabaseClient(session.session_token);

  if (targetStage >= existing.current_stage) {
    const { error: uErr } = await client.from("vehicle_updates").insert({
      workshop_id: workshopId,
      vehicle_id: existing.id,
      stage_index: targetStage,
      stage_label: stageLabel,
      photo_tag: defaultTag,
      note: "",
      photos: [],
    });
    if (uErr) throw new Error(uErr.message);
  }

  const { error: vErr } = await client
    .from("vehicles")
    .update({
      current_stage: targetStage,
      order_status: nextStatus,
      updated_at: nowIso,
      is_demo: false,
    })
    .eq("id", existing.id)
    .eq("workshop_id", workshopId);

  if (vErr) throw new Error(vErr.message);

  const refreshed = await getWorkshopVehicleById(existing.id);
  if (!refreshed) throw new Error("Error al recargar vehículo.");
  return refreshed;
}

export async function addVehicleStageUpdate(
  input: AddUpdateInput
): Promise<VehicleWithUpdates> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");
  const workshopId = session.workshop.id;

  const existing = await getWorkshopVehicleById(input.vehicle_id);
  if (!existing || existing.workshop_id !== workshopId) {
    throw new Error("Vehículo no encontrado en tu taller.");
  }

  const stageLabel =
    session.workshop.stages[input.stage_index - 1] || `Etapa ${input.stage_index}`;
  const defaultTag: PhotoTag =
    input.stage_index === 1 ? "ANTES" : input.stage_index === 4 ? "LISTO" : "AVANCE";
  const photoTag = input.photo_tag || defaultTag;

  const uploadedPhotos = await processAndUploadPhotos(
    input.photos || [],
    session.workshop,
    existing.id,
    session.session_token
  );

  const nextStage = Math.max(existing.current_stage, input.stage_index) as 1 | 2 | 3 | 4;
  const nextStatus: OrderStatus =
    existing.order_status === "delivered"
      ? "delivered"
      : nextStage === 4
        ? "ready"
        : "in_shop";

  const nowIso = new Date().toISOString();
  const noteText = input.note.trim();

  const client = getTenantSupabaseClient(session.session_token);
  const { error: uErr } = await client.from("vehicle_updates").insert({
    workshop_id: workshopId,
    vehicle_id: existing.id,
    stage_index: input.stage_index,
    stage_label: stageLabel,
    photo_tag: photoTag,
    note: noteText,
    photos: uploadedPhotos,
  });
  if (uErr) throw new Error(uErr.message);

  const { error: vErr } = await client
    .from("vehicles")
    .update({
      current_stage: nextStage,
      order_status: nextStatus,
      updated_at: nowIso,
      is_demo: false,
    })
    .eq("id", existing.id)
    .eq("workshop_id", workshopId);

  if (vErr) throw new Error(vErr.message);

  const refreshed = await getWorkshopVehicleById(existing.id);
  if (!refreshed) throw new Error("Error al recargar vehículo.");
  return refreshed;
}

export async function updateVehicleMetadata(
  vehicleId: string,
  patch: Partial<
    Pick<
      Vehicle,
      | "vehicle_name"
      | "plate_or_folio"
      | "client_name"
      | "client_phone"
      | "estimated_delivery"
      | "total_amount"
      | "deposit_amount"
      | "show_balance"
      | "order_status"
    >
  >
): Promise<VehicleWithUpdates> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");
  const workshopId = session.workshop.id;

  const nowIso = new Date().toISOString();
  const cleanPatch: Record<string, unknown> = { updated_at: nowIso };

  if (patch.vehicle_name !== undefined) cleanPatch.vehicle_name = patch.vehicle_name.trim();
  if (patch.plate_or_folio !== undefined)
    cleanPatch.plate_or_folio = patch.plate_or_folio.trim().toUpperCase();
  if (patch.client_name !== undefined) cleanPatch.client_name = patch.client_name.trim();
  if (patch.client_phone !== undefined)
    cleanPatch.client_phone = normalizePhone(patch.client_phone);
  if (patch.estimated_delivery !== undefined)
    cleanPatch.estimated_delivery = patch.estimated_delivery;
  if (patch.total_amount !== undefined)
    cleanPatch.total_amount = Math.max(0, Number(patch.total_amount) || 0);
  if (patch.deposit_amount !== undefined)
    cleanPatch.deposit_amount = Math.max(0, Number(patch.deposit_amount) || 0);
  if (patch.show_balance !== undefined) cleanPatch.show_balance = Boolean(patch.show_balance);
  if (patch.order_status !== undefined) {
    cleanPatch.order_status = patch.order_status;
    if (patch.order_status === "delivered") {
      cleanPatch.delivered_at = nowIso;
      cleanPatch.current_stage = 4;
    }
  }
  cleanPatch.is_demo = false;

  const client = getTenantSupabaseClient(session.session_token);
  const { error } = await client
    .from("vehicles")
    .update(cleanPatch)
    .eq("id", vehicleId)
    .eq("workshop_id", workshopId);

  if (error) throw new Error(error.message);

  const refreshed = await getWorkshopVehicleById(vehicleId);
  if (!refreshed) throw new Error("Vehículo no encontrado.");
  return refreshed;
}

export async function deleteWorkshopVehicle(vehicleId: string): Promise<void> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");
  const workshopId = session.workshop.id;

  const client = getTenantSupabaseClient(session.session_token);
  const { error } = await client
    .from("vehicles")
    .delete()
    .eq("id", vehicleId)
    .eq("workshop_id", workshopId);

  if (error) throw new Error(error.message);
}

// ============================================================================
// 5. AJUSTES DEL TALLER (/taller/ajustes)
// ============================================================================
export async function updateWorkshopSettings(
  input: UpdateWorkshopSettingsInput
): Promise<Workshop> {
  assertSupabaseReady();
  const session = await refreshWorkshopSession();
  if (!session) throw new Error("Sesión no iniciada.");

  const cleanPhone = normalizePhone(input.phone);
  if (!input.name.trim()) throw new Error("El nombre del taller es obligatorio.");
  if (cleanPhone.length !== 10) throw new Error("El WhatsApp debe tener 10 dígitos.");

  const stages: [string, string, string, string] = [
    input.stages[0]?.trim() || "Etapa 1",
    input.stages[1]?.trim() || "Etapa 2",
    input.stages[2]?.trim() || "Etapa 3",
    input.stages[3]?.trim() || "Listo para entrega",
  ];

  let nextLogoUrl = session.workshop.logo_url;
  if (input.remove_logo) {
    nextLogoUrl = null;
  }
  if (input.logo_file) {
    const uploaded = await processAndUploadPhotos(
      [input.logo_file],
      session.workshop,
      "branding",
      session.session_token,
      { maxWidth: 360, maxSizeKB: 45 }
    );
    if (uploaded[0]) nextLogoUrl = uploaded[0];
  }

  const client = getTenantSupabaseClient(session.session_token);
  const { data, error } = await client
    .from("workshops")
    .update({
      name: input.name.trim(),
      phone: cleanPhone,
      accent_color: input.accent_color,
      address: input.address?.trim() || null,
      maps_url: input.maps_url?.trim() || null,
      stages,
      logo_url: nextLogoUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", session.workshop.id)
    .select(
      "id, slug, name, phone, giro, status, plan_type, trial_ends_at, logo_url, accent_color, address, maps_url, stages, created_at"
    )
    .single();

  if (error || !data) {
    throw new Error(error?.message || "No se pudieron guardar los ajustes.");
  }

  const updatedWorkshop = data as Workshop;
  saveSession({ session_token: session.session_token, workshop: updatedWorkshop });
  return updatedWorkshop;
}

// ============================================================================
// 6. VISTA PÚBLICA DEL CLIENTE (/auto/[public_token]) — SIN LOGIN, 1 SOLO AUTO
// ============================================================================
export async function getPublicVehicleByToken(
  token: string
): Promise<PublicVehicleTracking | null> {
  assertSupabaseReady();

  const cleanToken = (token || "").trim().toLowerCase();
  if (cleanToken.length !== 10) return null;

  const client = getPublicSupabaseClient();
  const { data, error } = await client.rpc("get_public_vehicle_tracking", {
    p_token: cleanToken,
  });

  if (error) {
    throw new Error(error.message);
  }
  if (!data) return null;

  const parsed = data as PublicVehicleTracking;
  parsed.vehicle.total_amount = Number(parsed.vehicle.total_amount) || 0;
  parsed.vehicle.deposit_amount = Number(parsed.vehicle.deposit_amount) || 0;
  return parsed;
}

// ============================================================================
// 7. SUPER-ADMIN KUALLI WEB (/admin) — EXCLUSIVO BACKEND + SUPABASE
// ============================================================================
export async function adminFetchWorkshops(): Promise<AdminWorkshopSummary[]> {
  assertSupabaseReady();
  const res = await fetch("/api/admin/workshops", { method: "GET" });
  const payload = await res.json();
  if (!res.ok) throw new Error(payload.error || "No autorizado.");
  return payload.workshops as AdminWorkshopSummary[];
}

export async function adminExecuteAction(params: {
  workshopId: string;
  action: "activate_paid" | "extend_trial" | "pause" | "reset_pin";
  value?: string;
}): Promise<void> {
  assertSupabaseReady();
  const res = await fetch("/api/admin/workshops", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const payload = await res.json();
  if (!res.ok) throw new Error(payload.error || "Error al ejecutar acción.");
}
