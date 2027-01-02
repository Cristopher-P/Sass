"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  ImagePlus,
  MessageCircle,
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

  // Estado de sincronización silenciosa
  const [syncState, setSyncState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Modal ligero para foto o nota opcional en una etapa específica
  const [activeMediaStage, setActiveMediaStage] = useState<1 | 2 | 3 | 4 | null>(null);
  const [stageNote, setStageNote] = useState("");
  const [stagedPhotos, setStagedPhotos] = useState<StagedPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [savingMedia, setSavingMedia] = useState(false);

  // Sección plegada "Cuenta y entrega"
  const [showAccountSection, setShowAccountSection] = useState(false);
  const [editTotal, setEditTotal] = useState("");
  const [editDeposit, setEditDeposit] = useState("");
  const [editDelivery, setEditDelivery] = useState("");
  const [editVehicleName, setEditVehicleName] = useState("");
  const [editPlate, setEditPlate] = useState("");
  const [editClientName, setEditClientName] = useState("");
  const [editClientPhone, setEditClientPhone] = useState("");
  const [showEditDetails, setShowEditDetails] = useState(false);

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
    syncTimerRef.current = setTimeout(() => setSyncState("idle"), 2400);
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

  // 0ms Optimistic UI + Auto-guardado instantáneo en segundo plano
  async function handleToggleStage(step: 1 | 2 | 3 | 4) {
    if (!vehicle || !workshop) return;
    setError(null);

    const isDelivered = vehicle.order_status === "delivered";
    const currentCompleted = isDelivered ? 4 : vehicle.current_stage;

    let targetStage: 1 | 2 | 3 | 4 = step;
    if (step === currentCompleted && step > 1) {
      targetStage = (step - 1) as 1 | 2 | 3 | 4;
    } else if (step === 1 && currentCompleted === 1) {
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
      targetStage > currentCompleted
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

    // 0ms actualización inmediata en pantalla
    setVehicle({
      ...vehicle,
      current_stage: targetStage,
      order_status: nextStatus,
      updated_at: nowIso,
      is_demo: false,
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
        err instanceof Error ? err.message : "No se pudo sincronizar el cambio."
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
        `¿Eliminar la orden de ${vehicle.vehicle_name}?`
      );
      if (!confirmed) return;
    }
    await deleteWorkshopVehicle(vehicle.id);
    router.replace("/taller");
  }

  if (loading || !workshop || !vehicle) {
    return (
      <div className="min-h-svh bg-[#FFFFFF] max-w-xl mx-auto px-5 pt-6 space-y-6">
        <div className="h-5 w-20 rounded-lg bg-[#F5F5F7] animate-pulse" />
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-lg bg-[#F5F5F7] animate-pulse" />
          <div className="h-4 w-40 rounded-lg bg-[#F5F5F7] animate-pulse" />
        </div>
        <div className="space-y-4 pt-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-14 rounded-xl bg-[#F5F5F7]/70 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const isDelivered = vehicle.order_status === "delivered";
  const completedUpTo = isDelivered ? 4 : vehicle.current_stage;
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
    <div className="min-h-svh bg-[#FFFFFF] text-[#111111] pb-28">
      {/* Encabezado simple */}
      <header className="max-w-xl mx-auto px-5 pt-5 pb-4 safe-top">
        <div className="flex items-center justify-between gap-3 mb-4">
          <Link
            href="/taller"
            className="tactile-btn -ml-2 px-2 py-1.5 rounded-full inline-flex items-center gap-1.5 text-sm text-[#6E6E73] hover:text-[#111111]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Autos</span>
          </Link>

          <div className="flex items-center gap-3">
            {syncState === "saving" && (
              <span className="text-xs text-[#6E6E73]">Guardando...</span>
            )}
            {syncState === "saved" && (
              <span className="text-xs text-[#16A34A] font-medium inline-flex items-center gap-1">
                <span>Guardado</span>
                <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
              </span>
            )}
          </div>
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
          {vehicle.vehicle_name}
        </h1>
        <p className="text-sm text-[#6E6E73] mt-0.5">
          {vehicle.plate_or_folio} · {vehicle.client_name}
          {isDelivered ? " · Entregado" : ""}
        </p>
      </header>

      <main className="max-w-xl mx-auto px-5">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-[#F5F5F7] px-4 py-3 text-sm text-[#111111]"
          >
            {error}
          </div>
        )}

        {/* Checklist vertical en 1 toque */}
        <section aria-label="Etapas del vehículo" className="border-t border-[#EFEFEF]">
          {workshop.stages.map((stageName, idx) => {
            const step = (idx + 1) as 1 | 2 | 3 | 4;
            const isChecked = step <= completedUpTo;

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
                className="py-4 border-b border-[#EFEFEF] flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {/* Casilla circular limpia estilo iOS (24x24px) */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    aria-label={`Marcar etapa ${stageName}`}
                    onClick={() => handleToggleStage(step)}
                    className={`tactile-btn mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isChecked
                        ? "bg-[#111111] text-white"
                        : "border-[1.5px] border-[#D1D1D6] bg-[#FFFFFF]"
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
                      <p
                        className={`text-[15px] leading-snug ${
                          isChecked
                            ? "font-medium text-[#111111]"
                            : "font-normal text-[#6E6E73]"
                        }`}
                      >
                        {stageName}
                      </p>
                      {isChecked && latestStageTime && (
                        <p className="text-xs text-[#6E6E73] mt-0.5 tabular-nums">
                          {formatShortTime(latestStageTime)}
                        </p>
                      )}
                    </button>

                    {/* Nota corta debajo del título si existe */}
                    {latestNote && (
                      <p className="text-sm text-[#6E6E73] mt-1.5 leading-relaxed">
                        {latestNote}
                      </p>
                    )}

                    {/* Miniaturas limpias 44x44px si esa etapa tiene fotos */}
                    {stagePhotos.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 mt-2.5">
                        {stagePhotos.map((url, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => setLightboxUrl(url)}
                            className="tactile-btn block overflow-hidden rounded-lg bg-[#F5F5F7]"
                          >
                            <img
                              src={url}
                              alt={`${stageName} ${pIdx + 1}`}
                              className="w-11 h-11 object-cover rounded-lg"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Botón ícono discreto (40x40px) para subir foto o nota opcional */}
                <button
                  type="button"
                  onClick={() => openMediaModalForStage(step)}
                  aria-label={`Agregar foto o nota en ${stageName}`}
                  title="Agregar foto o nota"
                  className="tactile-btn w-10 h-10 rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#6E6E73] hover:text-[#111111] flex items-center justify-center shrink-0"
                >
                  <Camera className="w-[18px] h-[18px]" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </section>

        {/* Opciones secundarias plegadas: "Cuenta y entrega" */}
        <section className="border-b border-[#EFEFEF]">
          <button
            type="button"
            onClick={() => setShowAccountSection((v) => !v)}
            className="w-full py-4 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-medium text-[#111111]">
              Cuenta y entrega
            </span>
            <div className="flex items-center gap-2 text-xs text-[#6E6E73] tabular-nums">
              {Number(vehicle.total_amount) > 0 && (
                <span>
                  {balance > 0 ? `Restante ${formatMXN(balance)}` : "Liquidado"}
                </span>
              )}
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  showAccountSection ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </div>
          </button>

          {showAccountSection && (
            <div className="pb-5 space-y-4">
              {Number(vehicle.total_amount) > 0 && (
                <div className="rounded-xl bg-[#F5F5F7] p-3.5 space-y-2 text-sm tabular-nums">
                  <div className="flex items-center justify-between text-[#6E6E73]">
                    <span>Total</span>
                    <span className="text-[#111111] font-medium">
                      {formatMXN(vehicle.total_amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#6E6E73]">
                    <span>Anticipo</span>
                    <span className="text-[#111111] font-medium">
                      {formatMXN(vehicle.deposit_amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#E5E5EA] font-semibold text-[#111111]">
                    <span>Restante</span>
                    <span>{formatMXN(balance)}</span>
                  </div>
                </div>
              )}

              {vehicle.estimated_delivery && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6E6E73]">Entrega estimada</span>
                  <span className="text-[#111111] tabular-nums">
                    {formatDateTimeMX(vehicle.estimated_delivery)}
                  </span>
                </div>
              )}

              {/* Switch mostrar saldo */}
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#6E6E73]">Mostrar saldo al cliente</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={vehicle.show_balance}
                  onClick={handleToggleShowBalance}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    vehicle.show_balance ? "bg-[#111111]" : "bg-[#E5E5EA]"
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
                  className="tactile-btn rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] px-4 py-2 text-xs font-medium text-[#111111]"
                >
                  {isDelivered ? "Regresar a activo" : "Marcar como entregado"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowEditDetails((v) => !v)}
                  className="tactile-btn rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] px-4 py-2 text-xs font-medium text-[#111111]"
                >
                  {showEditDetails ? "Cerrar edición" : "Editar montos o datos"}
                </button>

                <button
                  type="button"
                  onClick={handleDeleteOrder}
                  className="ml-auto inline-flex items-center gap-1 text-xs text-[#6E6E73] hover:text-[#111111] py-2 px-2"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Eliminar</span>
                </button>
              </div>

              {showEditDetails && (
                <form
                  onSubmit={handleSaveAccountAndDelivery}
                  className="pt-2 space-y-3 border-t border-[#EFEFEF]"
                >
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-[#6E6E73] mb-1">
                        Total ($)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editTotal}
                        onChange={(e) => setEditTotal(e.target.value)}
                        className="w-full bg-[#F5F5F7] rounded-xl px-3 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#6E6E73] mb-1">
                        Anticipo ($)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editDeposit}
                        onChange={(e) => setEditDeposit(e.target.value)}
                        className="w-full bg-[#F5F5F7] rounded-xl px-3 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#6E6E73] mb-1">
                      Entrega estimada
                    </label>
                    <input
                      type="datetime-local"
                      value={editDelivery}
                      onChange={(e) => setEditDelivery(e.target.value)}
                      className="w-full bg-[#F5F5F7] rounded-xl px-3 py-2.5 text-sm tabular-nums"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-[#6E6E73] mb-1">
                        Vehículo
                      </label>
                      <input
                        type="text"
                        required
                        value={editVehicleName}
                        onChange={(e) => setEditVehicleName(e.target.value)}
                        className="w-full bg-[#F5F5F7] rounded-xl px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#6E6E73] mb-1">
                        Placa o folio
                      </label>
                      <input
                        type="text"
                        required
                        value={editPlate}
                        onChange={(e) => setEditPlate(e.target.value.toUpperCase())}
                        className="w-full bg-[#F5F5F7] rounded-xl px-3 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-[#6E6E73] mb-1">
                        Cliente
                      </label>
                      <input
                        type="text"
                        required
                        value={editClientName}
                        onChange={(e) => setEditClientName(e.target.value)}
                        className="w-full bg-[#F5F5F7] rounded-xl px-3 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#6E6E73] mb-1">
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
                        className="w-full bg-[#F5F5F7] rounded-xl px-3 py-2.5 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="tactile-btn w-full bg-[#111111] text-white rounded-full py-2.5 text-sm font-medium"
                  >
                    Guardar cambios
                  </button>
                </form>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Barra fija inferior: una sola acción principal + botones compactos de enlace */}
      <div className="frosted-bar fixed bottom-0 inset-x-0 z-30 backdrop-blur-md bg-white/90 border-t border-[#EFEFEF] safe-bottom">
        <div className="max-w-xl mx-auto px-5 pt-3 flex items-center gap-2">
          <a
            href={clientWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile-btn flex-1 bg-[#111111] text-white rounded-full py-3.5 px-5 text-sm font-medium inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
            <span>Avisar avance por WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={handleCopyClientLink}
            aria-label="Copiar enlace del cliente"
            title="Copiar enlace"
            className="tactile-btn w-12 h-12 rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] flex items-center justify-center shrink-0"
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
            aria-label="Abrir vista del cliente"
            title="Abrir vista del cliente"
            className="tactile-btn w-12 h-12 rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] flex items-center justify-center shrink-0"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Modal ligero para agregar foto o nota a una etapa */}
      {activeMediaStage && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="stage-media-title"
            className="bg-[#FFFFFF] w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[88dvh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-[#EFEFEF]">
              <h2
                id="stage-media-title"
                className="text-base font-semibold tracking-tight text-[#111111] truncate"
              >
                {workshop.stages[activeMediaStage - 1]}
              </h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setActiveMediaStage(null)}
                className="w-8 h-8 rounded-full bg-[#F5F5F7] text-[#6E6E73] flex items-center justify-center"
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
                  className="tactile-btn bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] rounded-xl py-3 px-3 text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <Camera className="w-4 h-4 text-[#6E6E73]" aria-hidden="true" />
                  <span>Cámara</span>
                </button>
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => galleryRef.current?.click()}
                  className="tactile-btn bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] rounded-xl py-3 px-3 text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <ImagePlus className="w-4 h-4 text-[#6E6E73]" aria-hidden="true" />
                  <span>Galería</span>
                </button>
              </div>

              {compressing && (
                <p className="text-xs text-[#6E6E73]">Optimizando foto...</p>
              )}

              {stagedPhotos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {stagedPhotos.map((p, idx) => (
                    <div key={idx} className="relative">
                      <img
                        src={p.previewUrl}
                        alt={`Foto ${idx + 1}`}
                        className="w-14 h-14 rounded-lg object-cover bg-[#F5F5F7]"
                      />
                      <button
                        type="button"
                        aria-label="Quitar foto"
                        onClick={() =>
                          setStagedPhotos((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#111111] text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={stageNote}
                  onChange={(e) => setStageNote(e.target.value)}
                  placeholder="Agregar nota corta (opcional)"
                  className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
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
                          className={`text-left text-xs px-3 py-1.5 rounded-full transition-colors ${
                            active
                              ? "bg-[#111111] text-white"
                              : "bg-[#F5F5F7] text-[#6E6E73] hover:text-[#111111]"
                          }`}
                        >
                          {tpl}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingMedia || compressing}
                className="tactile-btn w-full bg-[#111111] text-white rounded-full py-3 text-sm font-medium disabled:opacity-50"
              >
                {savingMedia ? "Subiendo..." : "Guardar en etapa"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox de foto */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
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
