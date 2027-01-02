"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Camera,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  ImagePlus,
  MessageCircle,
  PackageCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  addVehicleStageUpdate,
  deleteWorkshopVehicle,
  getWorkshopVehicleById,
  refreshWorkshopSession,
  syncVehicleChecklistStage,
  updateVehicleMetadata,
} from "@/lib/data-service";
import {
  buildClientWhatsAppUrl,
  formatDateTimeMX,
  formatMXN,
  QUICK_NOTE_TEMPLATES,
} from "@/lib/constants";
import { compressImageToWebP } from "@/lib/image-compressor";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";
import { OrderStatus, VehicleUpdate, VehicleWithUpdates, Workshop } from "@/lib/types";

interface StagedPhoto {
  file: File;
  previewUrl: string;
}

function formatShortTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function TallerVehicleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const vehicleId = params?.id || "";

  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [vehicle, setVehicle] = useState<VehicleWithUpdates | null>(null);
  const [loading, setLoading] = useState(true);

  const [syncState, setSyncState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Modal limpio de Foto / Nota por etapa
  const [activeMediaStage, setActiveMediaStage] = useState<1 | 2 | 3 | 4 | null>(null);
  const [stageNote, setStageNote] = useState("");
  const [stagedPhotos, setStagedPhotos] = useState<StagedPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [savingMedia, setSavingMedia] = useState(false);

  // Sección Cuenta y entrega (plegable en móvil, abierta en desktop)
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [showEditDetails, setShowEditDetails] = useState(false);
  const [editTotal, setEditTotal] = useState("");
  const [editDeposit, setEditDeposit] = useState("");
  const [editDelivery, setEditDelivery] = useState("");
  const [editVehicleName, setEditVehicleName] = useState("");
  const [editPlate, setEditPlate] = useState("");
  const [editClientName, setEditClientName] = useState("");
  const [editClientPhone, setEditClientPhone] = useState("");

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxUrl(null);
        setActiveMediaStage(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const session = await refreshWorkshopSession();
        if (!active) return;
        if (!session) {
          router.replace("/login");
          return;
        }
        setWorkshop(session.workshop);

        const found = await getWorkshopVehicleById(vehicleId);
        if (!active) return;
        if (!found) {
          router.replace("/taller");
          return;
        }
        setVehicle(found);
        setEditTotal(String(found.total_amount || ""));
        setEditDeposit(String(found.deposit_amount || ""));
        setEditDelivery(found.estimated_delivery || "");
        setEditVehicleName(found.vehicle_name);
        setEditPlate(found.plate_or_folio);
        setEditClientName(found.client_name);
        setEditClientPhone(found.client_phone);
      } catch {
        if (active) router.replace("/taller");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router, vehicleId]);

  function markSavedBadge() {
    setSyncState("saved");
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => setSyncState("idle"), 2500);
  }

  const publicUrl = useMemo(() => {
    if (!vehicle) return "";
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/auto/${vehicle.public_token}`;
  }, [vehicle]);

  const currentStageLabel = useMemo(() => {
    if (!workshop || !vehicle) return "";
    return (
      workshop.stages[vehicle.current_stage - 1] ||
      `Etapa ${vehicle.current_stage}`
    );
  }, [workshop, vehicle]);

  // 0ms Optimistic UI + Auto-guardado instantáneo en Supabase
  async function handleToggleStage(step: 1 | 2 | 3 | 4) {
    if (!vehicle || !workshop) return;
    setError(null);

    const isDelivered = vehicle.order_status === "delivered";
    const currentStage = isDelivered ? 4 : vehicle.current_stage;

    let targetStage: 1 | 2 | 3 | 4 = step;
    if (step === currentStage && step > 1) {
      targetStage = (step - 1) as 1 | 2 | 3 | 4;
    } else if (step === 1 && currentStage === 1) {
      return;
    }

    const nextStatus: OrderStatus =
      targetStage === 4
        ? isDelivered
          ? "delivered"
          : "ready"
        : "in_shop";

    const previousSnapshot = vehicle;
    const nowIso = new Date().toISOString();
    const optimisticUpdates: VehicleUpdate[] =
      targetStage > currentStage
        ? [
            {
              id: `temp-${Date.now()}`,
              workshop_id: vehicle.workshop_id,
              vehicle_id: vehicle.id,
              stage_index: targetStage,
              stage_label: workshop.stages[targetStage - 1] || `Etapa ${targetStage}`,
              photo_tag:
                targetStage === 1 ? "ANTES" : targetStage === 4 ? "LISTO" : "AVANCE",
              note: "",
              photos: [],
              created_at: nowIso,
            },
            ...vehicle.updates,
          ]
        : vehicle.updates;

    setVehicle({
      ...vehicle,
      current_stage: targetStage,
      order_status: nextStatus,
      updated_at: nowIso,
      updates: optimisticUpdates,
    });
    setSyncState("saving");

    try {
      const synced = await syncVehicleChecklistStage(vehicle.id, targetStage);
      setVehicle(synced);
      markSavedBadge();
    } catch (err) {
      setVehicle(previousSnapshot);
      setSyncState("idle");
      setError(
        err instanceof Error ? err.message : "No se pudo sincronizar el avance."
      );
    }
  }

  function openMediaModalForStage(step: 1 | 2 | 3 | 4) {
    setError(null);
    setStageNote("");
    setStagedPhotos([]);
    setActiveMediaStage(step);
  }

  async function handlePhotosSelected(files: FileList | null) {
    if (!files || files.length === 0) return;
    setCompressing(true);
    setError(null);
    try {
      const next: StagedPhoto[] = [];
      for (const raw of Array.from(files).slice(0, 6)) {
        const compressed = await compressImageToWebP(raw);
        const webpFile = new File(
          [compressed.blob],
          `${raw.name.replace(/\.[^.]+$/, "") || "avance"}.webp`,
          { type: "image/webp" }
        );
        next.push({
          file: webpFile,
          previewUrl: compressed.dataUrl,
        });
      }
      setStagedPhotos((prev) => [...prev, ...next].slice(0, 6));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al procesar la foto.");
    } finally {
      setCompressing(false);
    }
  }

  async function handleSaveStageMedia(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicle || !activeMediaStage) return;
    if (!stageNote.trim() && stagedPhotos.length === 0) {
      setActiveMediaStage(null);
      return;
    }

    setSavingMedia(true);
    setSyncState("saving");
    setError(null);
    try {
      const updated = await addVehicleStageUpdate({
        vehicle_id: vehicle.id,
        stage_index: activeMediaStage,
        note: stageNote,
        photo_tag:
          activeMediaStage === 1
            ? "ANTES"
            : activeMediaStage === 4
              ? "LISTO"
              : "AVANCE",
        photos: stagedPhotos.map((p) => p.file),
      });
      setVehicle(updated);
      setStageNote("");
      setStagedPhotos([]);
      setActiveMediaStage(null);
      markSavedBadge();
    } catch (err) {
      setSyncState("idle");
      setError(err instanceof Error ? err.message : "No se pudo guardar la foto o nota.");
    } finally {
      setSavingMedia(false);
    }
  }

  async function handleToggleShowBalance() {
    if (!vehicle) return;
    const prev = vehicle;
    const nextShow = !vehicle.show_balance;
    setVehicle({ ...vehicle, show_balance: nextShow });
    setSyncState("saving");
    try {
      const updated = await updateVehicleMetadata(vehicle.id, {
        show_balance: nextShow,
      });
      setVehicle(updated);
      markSavedBadge();
    } catch {
      setVehicle(prev);
      setSyncState("idle");
    }
  }

  async function handleSaveAccountAndDelivery(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicle) return;
    setSyncState("saving");
    setError(null);
    try {
      const updated = await updateVehicleMetadata(vehicle.id, {
        total_amount: Number(editTotal) || 0,
        deposit_amount: Number(editDeposit) || 0,
        estimated_delivery: editDelivery || null,
        vehicle_name: editVehicleName,
        plate_or_folio: editPlate,
        client_name: editClientName,
        client_phone: editClientPhone,
      });
      setVehicle(updated);
      setShowEditDetails(false);
      markSavedBadge();
    } catch (err) {
      setSyncState("idle");
      setError(err instanceof Error ? err.message : "Error al guardar cambios.");
    }
  }

  async function handleToggleDelivered() {
    if (!vehicle) return;
    const prev = vehicle;
    const nextStatus: OrderStatus =
      vehicle.order_status === "delivered" ? "ready" : "delivered";
    setVehicle({
      ...vehicle,
      order_status: nextStatus,
      current_stage: 4,
    });
    setSyncState("saving");
    try {
      const updated = await updateVehicleMetadata(vehicle.id, {
        order_status: nextStatus,
      });
      setVehicle(updated);
      markSavedBadge();
    } catch {
      setVehicle(prev);
      setSyncState("idle");
    }
  }

  async function handleCopyClientLink() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  }

  async function handleDeleteOrder() {
    if (!vehicle) return;
    if (!vehicle.is_demo) {
      const confirmed = window.confirm(
        `¿Seguro que deseas eliminar la orden de ${vehicle.vehicle_name}?`
      );
      if (!confirmed) return;
    }
    await deleteWorkshopVehicle(vehicle.id);
    router.replace("/taller");
  }

  if (loading || !workshop || !vehicle) {
    return (
      <div className="min-h-svh bg-[#F1F5F9]">
        <div className="h-28 bg-[#0B1220]" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-xl bg-white border border-[#CBD5E1] animate-pulse" />
          <div className="lg:col-span-5 h-64 rounded-xl bg-white border border-[#CBD5E1] animate-pulse" />
        </div>
      </div>
    );
  }

  const isDelivered = vehicle.order_status === "delivered";
  const isReady = vehicle.order_status === "ready" || vehicle.current_stage === 4;
  const balance = Math.max(
    0,
    Number(vehicle.total_amount) - Number(vehicle.deposit_amount)
  );

  const clientWaUrl = buildClientWhatsAppUrl({
    clientPhone: vehicle.client_phone,
    clientName: vehicle.client_name,
    workshopName: workshop.name,
    vehicleName: vehicle.vehicle_name,
    plateOrFolio: vehicle.plate_or_folio,
    stageLabel: isDelivered ? "Entregado" : currentStageLabel,
    publicUrl,
  });

  const stageTemplates =
    activeMediaStage && workshop
      ? QUICK_NOTE_TEMPLATES[workshop.giro]?.[activeMediaStage] || []
      : [];

  return (
    <div className="min-h-svh bg-[#F1F5F9] text-slate-900">
      {/* CABECERA OSCURA #0B1220 COMPACTA */}
      <header className="bg-[#0B1220] text-white border-b border-white/10 safe-top">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/taller"
              className="tactile-btn inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Órdenes</span>
            </Link>

            <div className="flex items-center gap-2">
              {syncState === "saving" && (
                <span className="text-xs text-slate-300 bg-[#162033] border border-white/10 px-2.5 py-1 rounded-full">
                  Guardando...
                </span>
              )}
              {syncState === "saved" && (
                <span className="text-xs text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full font-semibold inline-flex items-center gap-1">
                  <span>Guardado</span>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                </span>
              )}
              {vehicle.is_demo && (
                <button
                  type="button"
                  onClick={handleDeleteOrder}
                  className="text-xs font-medium text-slate-300 hover:text-white bg-[#162033] border border-white/10 px-2.5 py-1 rounded-lg"
                >
                  Quitar ejemplo
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {vehicle.vehicle_name}
                </h1>
                <LicensePlateBadge code={vehicle.plate_or_folio} />
              </div>
              <p className="text-xs sm:text-sm text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                <span>
                  Cliente: <strong className="text-white">{vehicle.client_name}</strong> ({vehicle.client_phone})
                </span>
                {vehicle.estimated_delivery && (
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Entrega: {formatDateTimeMX(vehicle.estimated_delivery)}</span>
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* CONTENIDO: 2 COLUMNAS EN DESKTOP (7 / 5), 1 COLUMNA EN MÓVIL CON pb-36 REAL */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-36 lg:pb-16">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMNA IZQUIERDA (7 cols): Tarjeta "Progreso de la orden" (Checklist directo) */}
          <section className="lg:col-span-7 order-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Progreso de la orden
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Toca una etapa para marcar y sincronizar al instante
                </p>
              </div>

              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                  isDelivered || isReady
                    ? "bg-[#DCFCE7] text-[#15803D]"
                    : vehicle.current_stage === 1
                      ? "bg-[#FEF3C7] text-[#B45309]"
                      : "bg-[#E0F2FE] text-[#0369A1]"
                }`}
              >
                {isDelivered
                  ? "Entregado"
                  : isReady
                    ? "Listo para entrega"
                    : `Etapa ${vehicle.current_stage} de 4`}
              </span>
            </div>

            <div className="px-5">
              {workshop.stages.map((stageName, idx) => {
                const step = (idx + 1) as 1 | 2 | 3 | 4;
                const isCompletedStage =
                  isDelivered ||
                  (vehicle.current_stage === 4 && step <= 4) ||
                  step < vehicle.current_stage;
                const isActiveStage =
                  !isDelivered &&
                  vehicle.current_stage < 4 &&
                  step === vehicle.current_stage;
                const isChecked = isCompletedStage || isActiveStage;

                const updatesForStage = vehicle.updates.filter(
                  (u) => u.stage_index === step
                );
                const latestStageTime = updatesForStage[0]?.created_at;
                const latestNote = updatesForStage.find((u) => u.note?.trim())?.note;
                const stagePhotos = updatesForStage.flatMap((u) =>
                  Array.isArray(u.photos) ? u.photos : []
                );

                return (
                  <div
                    key={step}
                    className="py-4 border-b border-slate-100 last:border-b-0 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      {/* Indicador circular DVI: #16A34A completadas, #0284C7 etapa actual, gris pendientes */}
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isChecked}
                        aria-label={`Marcar etapa ${stageName}`}
                        onClick={() => handleToggleStage(step)}
                        className={`tactile-btn mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          isCompletedStage
                            ? "bg-[#16A34A] text-white"
                            : isActiveStage
                              ? "bg-[#0284C7] text-white ring-4 ring-[#E0F2FE]"
                              : "border-2 border-slate-300 bg-white text-slate-400 hover:border-[#0284C7]"
                        }`}
                      >
                        {isChecked && (
                          <Check
                            className="w-3.5 h-3.5 text-white stroke-[2.75]"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleStage(step)}
                          className="text-left w-full"
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[15px] leading-snug ${
                                isChecked
                                  ? "font-semibold text-slate-900"
                                  : "font-medium text-slate-500"
                              }`}
                            >
                              {stageName}
                            </span>
                            {isActiveStage && (
                              <span className="text-[11px] font-semibold bg-[#E0F2FE] text-[#0369A1] px-2 py-0.5 rounded-full">
                                En proceso
                              </span>
                            )}
                          </div>

                          {isChecked && latestStageTime && (
                            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                              {formatShortTime(latestStageTime)}
                            </p>
                          )}
                        </button>

                        {latestNote && (
                          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                            {latestNote}
                          </p>
                        )}

                        {stagePhotos.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 mt-2.5">
                            {stagePhotos.map((url, pIdx) => (
                              <button
                                key={pIdx}
                                type="button"
                                onClick={() => setLightboxUrl(url)}
                                className="tactile-btn block overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                              >
                                <img
                                  src={url}
                                  alt={`${stageName} ${pIdx + 1}`}
                                  className="w-[52px] h-[52px] object-cover rounded-lg"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 1 solo botón compacto a la derecha: Foto / Nota */}
                    <button
                      type="button"
                      onClick={() => openMediaModalForStage(step)}
                      className="tactile-btn px-2.5 py-1.5 rounded-lg bg-[#F1F5F9] hover:bg-slate-200/80 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                      <span>Foto / Nota</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* COLUMNA DERECHA (5 cols): Acciones al cliente (Desktop) + Cuenta y entrega */}
          <aside className="lg:col-span-5 space-y-5">
            {/* Tarjeta de comunicación al cliente en Desktop */}
            <section className="hidden lg:block order-card p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Notificación al cliente
              </h2>
              <a
                href={clientWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn w-full bg-[#16A34A] hover:bg-[#15803D] text-white rounded-xl py-3 px-4 text-sm sm:text-base font-semibold whitespace-nowrap inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Avisar avance por WhatsApp</span>
              </a>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyClientLink}
                  className="tactile-btn rounded-xl bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] py-2.5 px-3 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                      <span>Link copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      <span>Copiar link</span>
                    </>
                  )}
                </button>

                <Link
                  href={`/auto/${vehicle.public_token}`}
                  target="_blank"
                  className="tactile-btn rounded-xl bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] py-2.5 px-3 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>Ver vista cliente</span>
                </Link>
              </div>
            </section>

            {/* Tarjeta "Cuenta y entrega" (plegable en móvil con margen inferior amplio, fija en desktop) */}
            <section className="order-card overflow-hidden">
              <button
                type="button"
                onClick={() => setMobileAccountOpen((v) => !v)}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left lg:cursor-default"
              >
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Cuenta y entrega
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 lg:hidden">
                    {Number(vehicle.total_amount) > 0
                      ? balance > 0
                        ? `Saldo pendiente: ${formatMXN(balance)}`
                        : "Orden liquidada"
                      : "Montos, entrega y estado final"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {Number(vehicle.total_amount) > 0 && (
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-md tabular-nums ${
                        balance > 0
                          ? "bg-[#FEF3C7] text-[#B45309]"
                          : "bg-[#DCFCE7] text-[#15803D]"
                      }`}
                    >
                      {balance > 0 ? formatMXN(balance) : "Liquidado"}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform lg:hidden ${
                      mobileAccountOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </button>

              <div
                className={`px-5 pb-5 space-y-4 border-t border-slate-100 pt-4 ${
                  mobileAccountOpen ? "block" : "hidden lg:block"
                }`}
              >
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 space-y-2 text-sm tabular-nums">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Presupuesto</span>
                    <span className="text-slate-900 font-semibold">
                      {formatMXN(vehicle.total_amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Anticipo</span>
                    <span className="text-[#15803D] font-semibold">
                      {formatMXN(vehicle.deposit_amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 font-bold text-slate-900">
                    <span>Saldo al entregar</span>
                    <span className={balance > 0 ? "text-[#B45309]" : "text-[#15803D]"}>
                      {formatMXN(balance)}
                    </span>
                  </div>
                </div>

                {/* Switch mostrar saldo al cliente */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 font-medium">
                    Mostrar saldo en enlace del cliente
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={vehicle.show_balance}
                    onClick={handleToggleShowBalance}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      vehicle.show_balance ? "bg-[#0284C7]" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        vehicle.show_balance ? "translate-x-5.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleToggleDelivered}
                    className={`tactile-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
                      isDelivered
                        ? "bg-slate-100 border-slate-300 text-slate-700"
                        : "bg-[#DCFCE7] border-emerald-300 text-[#15803D]"
                    }`}
                  >
                    <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isDelivered ? "Regresar a taller" : "Marcar como entregado"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowEditDetails((v) => !v)}
                    className="tactile-btn rounded-xl bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] px-3.5 py-2 text-xs font-semibold text-slate-800"
                  >
                    {showEditDetails ? "Cerrar edición" : "Editar montos"}
                  </button>

                  <button
                    type="button"
                    onClick={handleDeleteOrder}
                    className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#DC2626] hover:bg-red-50 px-2.5 py-2 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Eliminar orden</span>
                  </button>
                </div>

                {showEditDetails && (
                  <form
                    onSubmit={handleSaveAccountAndDelivery}
                    className="pt-3 space-y-3 border-t border-slate-200"
                  >
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Presupuesto ($)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={editTotal}
                          onChange={(e) => setEditTotal(e.target.value)}
                          className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3 py-2 text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Anticipo ($)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={editDeposit}
                          onChange={(e) => setEditDeposit(e.target.value)}
                          className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3 py-2 text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Entrega estimada
                      </label>
                      <input
                        type="datetime-local"
                        value={editDelivery}
                        onChange={(e) => setEditDelivery(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3 py-2 text-sm tabular-nums"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Vehículo
                        </label>
                        <input
                          type="text"
                          required
                          value={editVehicleName}
                          onChange={(e) => setEditVehicleName(e.target.value)}
                          className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Placa o folio
                        </label>
                        <input
                          type="text"
                          required
                          value={editPlate}
                          onChange={(e) => setEditPlate(e.target.value.toUpperCase())}
                          className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3 py-2 text-sm font-mono font-bold uppercase"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Cliente
                        </label>
                        <input
                          type="text"
                          required
                          value={editClientName}
                          onChange={(e) => setEditClientName(e.target.value)}
                          className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          WhatsApp
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          required
                          value={editClientPhone}
                          onChange={(e) =>
                            setEditClientPhone(
                              e.target.value.replace(/\D/g, "").slice(0, 10)
                            )
                          }
                          className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3 py-2 text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="tactile-btn w-full bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-xl py-2.5 text-sm font-semibold"
                    >
                      Guardar cambios
                    </button>
                  </form>
                )}
              </div>
            </section>
          </aside>
        </div>
      </main>

      {/* BARRA INFERIOR FIJA EN MÓVIL: Botón verde #16A34A en 1 sola línea + Copiar link + Vista cliente */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#CBD5E1] safe-bottom">
        <div className="max-w-xl mx-auto px-4 pt-2.5 flex items-center gap-2">
          <a
            href={clientWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile-btn flex-1 min-w-0 bg-[#16A34A] hover:bg-[#15803D] text-white rounded-xl py-3 px-3.5 text-sm sm:text-base font-semibold whitespace-nowrap inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Avisar avance por WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={handleCopyClientLink}
            aria-label="Copiar link del cliente"
            title="Copiar link"
            className="tactile-btn w-11 h-11 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-slate-800 flex items-center justify-center shrink-0"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <Link
            href={`/auto/${vehicle.public_token}`}
            target="_blank"
            aria-label="Ver vista cliente"
            title="Ver vista cliente"
            className="tactile-btn w-11 h-11 rounded-xl bg-[#F1F5F9] border border-[#CBD5E1] text-slate-800 flex items-center justify-center shrink-0"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Modal limpio de Foto / Nota por etapa */}
      {activeMediaStage && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="stage-media-title"
            className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-xl border border-[#CBD5E1] max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="bg-[#0B1220] text-white px-5 py-3.5 flex items-center justify-between">
              <h2 id="stage-media-title" className="text-base font-bold truncate">
                {workshop.stages[activeMediaStage - 1]}
              </h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setActiveMediaStage(null)}
                className="w-8 h-8 rounded-lg bg-[#162033] text-slate-300 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSaveStageMedia}
              className="p-5 sheet-scroll space-y-4"
            >
              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handlePhotosSelected(e.target.files)}
                className="hidden"
              />
              <input
                ref={galleryRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handlePhotosSelected(e.target.files)}
                className="hidden"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => cameraRef.current?.click()}
                  className="tactile-btn bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] text-slate-800 rounded-xl py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Camera className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <span>Tomar foto</span>
                </button>
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => galleryRef.current?.click()}
                  className="tactile-btn bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] text-slate-800 rounded-xl py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-2"
                >
                  <ImagePlus className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <span>Elegir galería</span>
                </button>
              </div>

              {compressing && (
                <p className="text-xs font-medium text-[#0284C7]">
                  Comprimiendo imagen a WebP...
                </p>
              )}

              {stagedPhotos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {stagedPhotos.map((p, idx) => (
                    <div key={idx} className="relative">
                      <img
                        src={p.previewUrl}
                        alt={`Evidencia ${idx + 1}`}
                        className="w-14 h-14 rounded-lg object-cover border border-[#CBD5E1]"
                      />
                      <button
                        type="button"
                        aria-label="Quitar foto"
                        onClick={() =>
                          setStagedPhotos((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#DC2626] text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                <textarea
                  rows={2}
                  value={stageNote}
                  onChange={(e) => setStageNote(e.target.value)}
                  placeholder="Nota corta del técnico (opcional)"
                  className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white"
                />

                {stageTemplates.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {stageTemplates.map((tpl, i) => {
                      const active = stageNote.trim() === tpl.trim();
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setStageNote(tpl)}
                          style={active ? { color: "#FFFFFF" } : undefined}
                          className={`tactile-btn text-left text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                            active
                              ? "bg-[#0284C7] border-[#0284C7] text-white!"
                              : "bg-[#F1F5F9] border-slate-200 text-slate-700 hover:bg-slate-200/70"
                          }`}
                        >
                          <span className={active ? "text-white!" : undefined}>
                            {tpl}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingMedia || compressing}
                className="tactile-btn w-full bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-xl py-3 text-sm font-semibold disabled:opacity-50"
              >
                {savingMedia ? "Subiendo evidencia..." : "Guardar en etapa"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox de foto */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Cerrar imagen"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
          <img
            src={lightboxUrl}
            alt="Evidencia"
            className="max-w-full max-h-[88dvh] object-contain rounded-xl"
          />
        </div>
      )}
    </div>
  );
}
