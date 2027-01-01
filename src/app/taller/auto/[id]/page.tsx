"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  MessageCircle,
  PackageCheck,
  Receipt,
  Trash2,
  X,
} from "lucide-react";
import {
  addVehicleStageUpdate,
  deleteWorkshopVehicle,
  getWorkshopVehicleById,
  refreshWorkshopSession,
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
import { PhotoTag, VehicleWithUpdates, Workshop } from "@/lib/types";

interface StagedPhoto {
  file: File;
  previewUrl: string;
  sizeKB: number;
}

export default function TallerVehicleDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const vehicleId = params?.id || "";

  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [vehicle, setVehicle] = useState<VehicleWithUpdates | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedStage, setSelectedStage] = useState<1 | 2 | 3 | 4>(1);
  const [note, setNote] = useState("");
  const [photoTag, setPhotoTag] = useState<PhotoTag>("AVANCE");
  const [stagedPhotos, setStagedPhotos] = useState<StagedPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [togglingBalance, setTogglingBalance] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editVehicleName, setEditVehicleName] = useState("");
  const [editPlate, setEditPlate] = useState("");
  const [editClientName, setEditClientName] = useState("");
  const [editClientPhone, setEditClientPhone] = useState("");
  const [editDelivery, setEditDelivery] = useState("");
  const [editTotal, setEditTotal] = useState("");
  const [editDeposit, setEditDeposit] = useState("");
  const [editShowBalance, setEditShowBalance] = useState(true);

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxUrl(null);
        setShowEditModal(false);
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
        setSelectedStage(found.current_stage);
        setPhotoTag(
          found.current_stage === 1
            ? "ANTES"
            : found.current_stage === 4
              ? "LISTO"
              : "AVANCE"
        );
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

  const publicUrl = useMemo(() => {
    if (!vehicle) return "";
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/auto/${vehicle.public_token}`;
  }, [vehicle]);

  const currentStageLabel = useMemo(() => {
    if (!workshop || !vehicle) return "";
    return (
      workshop.stages[vehicle.current_stage - 1] ||
      `Etapa ${vehicle.current_stage}`
    );
  }, [workshop, vehicle]);

  const templatesForSelectedStage = useMemo(() => {
    if (!workshop) return [];
    return QUICK_NOTE_TEMPLATES[workshop.giro]?.[selectedStage] || [];
  }, [workshop, selectedStage]);

  function handleSelectStage(stage: 1 | 2 | 3 | 4) {
    setSelectedStage(stage);
    setPhotoTag(stage === 1 ? "ANTES" : stage === 4 ? "LISTO" : "AVANCE");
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
          sizeKB: compressed.sizeKB,
        });
      }
      setStagedPhotos((prev) => [...prev, ...next].slice(0, 6));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al comprimir imagen.");
    } finally {
      setCompressing(false);
    }
  }

  async function handleSaveStageUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicle) return;
    setSavingUpdate(true);
    setError(null);
    setFeedback(null);
    try {
      const updated = await addVehicleStageUpdate({
        vehicle_id: vehicle.id,
        stage_index: selectedStage,
        note,
        photo_tag: photoTag,
        photos: stagedPhotos.map((p) => p.file),
      });
      setVehicle(updated);
      setNote("");
      setStagedPhotos([]);
      setFeedback("Avance guardado en la bitácora del vehículo.");
      setTimeout(() => setFeedback(null), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el avance.");
    } finally {
      setSavingUpdate(false);
    }
  }

  async function handleCopyClientLink() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFeedback(`Enlace del cliente: ${publicUrl}`);
    }
  }

  async function handleMarkDelivered() {
    if (!vehicle) return;
    setError(null);
    try {
      const updated = await updateVehicleMetadata(vehicle.id, {
        order_status: "delivered",
      });
      setVehicle(updated);
      setSelectedStage(4);
      setFeedback("Unidad marcada como entregada.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar estado.");
    }
  }

  async function handleQuickToggleShowBalance() {
    if (!vehicle || togglingBalance) return;
    setTogglingBalance(true);
    setError(null);
    try {
      const nextVal = !vehicle.show_balance;
      const updated = await updateVehicleMetadata(vehicle.id, {
        show_balance: nextVal,
      });
      setVehicle(updated);
      setFeedback(
        nextVal
          ? "Saldo ahora visible en el enlace del cliente."
          : "Saldo oculto en el enlace del cliente."
      );
      setTimeout(() => setFeedback(null), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar visibilidad.");
    } finally {
      setTogglingBalance(false);
    }
  }

  function openEditOrderModal() {
    if (!vehicle) return;
    setEditVehicleName(vehicle.vehicle_name);
    setEditPlate(vehicle.plate_or_folio);
    setEditClientName(vehicle.client_name);
    setEditClientPhone(vehicle.client_phone);
    setEditDelivery(vehicle.estimated_delivery || "");
    setEditTotal(String(vehicle.total_amount || 0));
    setEditDeposit(String(vehicle.deposit_amount || 0));
    setEditShowBalance(vehicle.show_balance);
    setShowEditModal(true);
  }

  async function handleSaveOrderEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!vehicle) return;
    try {
      const updated = await updateVehicleMetadata(vehicle.id, {
        vehicle_name: editVehicleName,
        plate_or_folio: editPlate,
        client_name: editClientName,
        client_phone: editClientPhone,
        estimated_delivery: editDelivery || null,
        total_amount: Number(editTotal) || 0,
        deposit_amount: Number(editDeposit) || 0,
        show_balance: editShowBalance,
      });
      setVehicle(updated);
      setShowEditModal(false);
      setFeedback("Expediente actualizado.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar orden.");
    }
  }

  async function handleDeleteOrder() {
    if (!vehicle) return;
    if (!vehicle.is_demo) {
      const confirmed = window.confirm(
        `¿Seguro que deseas eliminar el expediente de ${vehicle.vehicle_name} (${vehicle.plate_or_folio})?`
      );
      if (!confirmed) return;
    }
    await deleteWorkshopVehicle(vehicle.id);
    router.replace("/taller");
  }

  if (loading || !workshop || !vehicle) {
    return (
      <div className="min-h-svh bg-[#ECEEF2]">
        <div className="h-36 bg-[#0B0E13]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-96 rounded-md bg-white border border-slate-300 animate-pulse" />
          <div className="lg:col-span-5 h-72 rounded-md bg-white border border-slate-300 animate-pulse" />
        </div>
      </div>
    );
  }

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
    stageLabel: currentStageLabel,
    publicUrl,
  });

  return (
    <div className="min-h-svh bg-[#ECEEF2] pb-12 overflow-x-clip">
      {/* PRIORIDAD #1 ARRIBA: CABECERA COMPACTA #0B0E13 + UNIDAD + BARRA RÁPIDA DE COMUNICACIÓN */}
      <header className="bg-[#0B0E13] text-white border-b border-white/15 safe-top">
        {/* Riel superior: regreso a /taller + edición/borrado */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2 border-b border-white/10">
          <Link
            href="/taller"
            className="tactile-btn min-h-[42px] inline-flex items-center gap-1.5 text-sm font-bold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Piso del taller</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openEditOrderModal}
              aria-label="Editar orden"
              className="tactile-btn inline-flex items-center gap-1.5 text-xs font-bold bg-[#131822] hover:bg-white/10 border border-white/15 px-3 rounded-md text-slate-200 min-h-[38px]"
            >
              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Editar datos</span>
            </button>
            <button
              type="button"
              onClick={handleDeleteOrder}
              aria-label="Eliminar orden"
              title="Eliminar orden"
              className="tactile-btn inline-flex items-center justify-center w-10 h-10 rounded-md bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Placa de unidad + Barra rápida de comunicación y entrega */}
        <div className="bg-[#131822]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 space-y-3.5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <LicensePlateBadge value={vehicle.plate_or_folio} size="md" inverted />
                <div className="min-w-0">
                  <h1 className="font-display font-extrabold uppercase tracking-wide text-2xl sm:text-3xl text-white leading-none break-words">
                    {vehicle.vehicle_name}
                  </h1>
                  <p className="text-xs text-slate-300 truncate mt-1 tabular-nums">
                    {vehicle.client_name} · WhatsApp {vehicle.client_phone}
                  </p>
                </div>
              </div>

              <div className="shrink-0">
                {vehicle.order_status === "delivered" ? (
                  <span className="font-mono text-xs font-bold bg-white text-[#0B0E13] px-2.5 py-1 rounded-[4px]">
                    ENTREGADO
                  </span>
                ) : vehicle.order_status === "ready" ? (
                  <span className="font-mono text-xs font-bold bg-[#15803D] text-white px-2.5 py-1 rounded-[4px]">
                    LISTO ENTREGA
                  </span>
                ) : (
                  <span className="font-mono text-xs font-bold bg-[#DC2626] text-white px-2.5 py-1 rounded-[4px] tabular-nums">
                    0{vehicle.current_stage}/04 · {currentStageLabel.toUpperCase()}
                  </span>
                )}
              </div>
            </div>

            {/* BARRA RÁPIDA DE COMUNICACIÓN (sin scroll: WhatsApp #15803D + Copiar link + Ver link público + Marcar Entregado) */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={clientWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn flex-1 min-w-[210px] bg-[#15803D] hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-md inline-flex items-center justify-center gap-2 min-h-[44px]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Avisar avance por WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleCopyClientLink}
                title="Copiar link del cliente"
                className="tactile-btn min-h-[44px] px-3 rounded-md border border-white/15 bg-[#0B0E13] hover:bg-white/10 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copiar link</span>
                  </>
                )}
              </button>

              <Link
                href={`/auto/${vehicle.public_token}`}
                target="_blank"
                title="Ver link público del cliente"
                className="tactile-btn min-h-[44px] px-3 rounded-md border border-white/15 bg-[#0B0E13] hover:bg-white/10 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Ver link público</span>
              </Link>

              {vehicle.order_status !== "delivered" && (
                <button
                  type="button"
                  onClick={handleMarkDelivered}
                  className="tactile-btn min-h-[44px] px-3 rounded-md border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <PackageCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>Marcar Entregado</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {feedback && (
          <div
            role="status"
            className="rounded-md bg-emerald-50 border border-emerald-300 px-4 py-2.5 text-sm font-bold text-emerald-900 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-md bg-red-50 border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-800"
          >
            {error}
          </div>
        )}

        {/* LAYOUT 2 COLUMNAS EN DESKTOP (7 / 5) Y ORDEN OPERATIVO DIRECTO EN MÓVIL */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* COLUMNA PRINCIPAL (7 cols): Operación de etapa, nota rápida, fotos WebP y Guardar avance */}
          <div className="lg:col-span-7 min-w-0">
            <section className="bay-slab rounded-md overflow-hidden">
              <div className="bg-[#0B0E13] text-white px-4 py-3 flex items-center justify-between gap-2">
                <span className="font-display font-extrabold uppercase tracking-wider text-base">
                  Operación de estación en 1 mano
                </span>
                <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                  ESTACIÓN 0{selectedStage}/04
                </span>
              </div>

              <form onSubmit={handleSaveStageUpdate} className="p-4 sm:p-5 space-y-4">
                {/* 1. Selector visual compacto 2x2 de las 4 etapas */}
                <div>
                  <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    01 · Selecciona la etapa actual
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {workshop.stages.map((label, idx) => {
                      const stepNum = (idx + 1) as 1 | 2 | 3 | 4;
                      const isSelected = selectedStage === stepNum;
                      const isCompleted = stepNum < vehicle.current_stage;
                      return (
                        <button
                          key={stepNum}
                          type="button"
                          onClick={() => handleSelectStage(stepNum)}
                          className={`tactile-btn relative px-3 py-3 rounded-md border text-left flex items-center gap-2.5 min-h-[54px] ${
                            isSelected
                              ? "bg-[#0B0E13] border-[#0B0E13] text-white"
                              : "bg-[#F8FAFC] border-slate-300 text-[#0B0E13] hover:border-slate-500"
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-[3px] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                              isSelected
                                ? "bg-[#DC2626] text-white"
                                : isCompleted
                                  ? "bg-[#16A34A] text-white"
                                  : "bg-white border border-slate-300 text-slate-700"
                            }`}
                          >
                            {isCompleted && !isSelected ? (
                              <Check className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
                            ) : (
                              `0${stepNum}`
                            )}
                          </span>
                          <span className="font-bold text-xs sm:text-sm leading-tight line-clamp-2">
                            {label}
                          </span>
                          {isSelected && (
                            <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#DC2626]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Chips rápidos de nota en 1 toque + Campo de nota */}
                <div className="space-y-2">
                  <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    02 · Nota técnica para el cliente
                  </span>
                  {templatesForSelectedStage.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {templatesForSelectedStage.map((tpl, i) => {
                        const isSelectedNote = note.trim() === tpl.trim();
                        return (
                          <button
                            key={i}
                            type="button"
                            aria-pressed={isSelectedNote}
                            onClick={() => setNote(tpl)}
                            style={isSelectedNote ? { color: "#FFFFFF" } : undefined}
                            className={`tactile-btn text-left text-xs px-2.5 py-1.5 rounded-[4px] border font-semibold ${
                              isSelectedNote
                                ? "bg-[#0B0E13] border-[#0B0E13] text-white! hover:text-white! focus:text-white! active:text-white!"
                                : "bg-[#ECEEF2] hover:bg-slate-300/70 border-slate-300 text-[#0B0E13] active:bg-[#0B0E13] active:border-[#0B0E13] active:text-white!"
                            }`}
                          >
                            <span className={isSelectedNote ? "text-white!" : undefined}>
                              {tpl}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <label htmlFor="stage-note" className="sr-only">
                    Nota de avance para el cliente
                  </label>
                  <textarea
                    id="stage-note"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={`Escribe detalle para "${workshop.stages[selectedStage - 1]}"...`}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] text-sm font-medium focus:bg-white transition"
                  />
                </div>

                {/* 3. Carga de foto WebP (cámara/galería) */}
                <div className="rounded-md bg-[#F8FAFC] border border-slate-300 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0B0E13]">
                      03 · Evidencia WebP (&lt;150 KB)
                    </span>
                    <div className="flex items-center gap-1">
                      {(["ANTES", "AVANCE", "LISTO"] as PhotoTag[]).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setPhotoTag(tag)}
                          className={`tactile-btn font-mono px-2.5 min-h-[32px] rounded-[3px] text-[11px] font-bold ${
                            photoTag === tag
                              ? tag === "LISTO"
                                ? "bg-[#15803D] text-white"
                                : tag === "AVANCE"
                                  ? "bg-[#DC2626] text-white"
                                  : "bg-[#0B0E13] text-white"
                              : "bg-white border border-slate-300 text-slate-600"
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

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

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={compressing}
                      onClick={() => cameraRef.current?.click()}
                      className="tactile-btn py-2.5 px-3 rounded-md bg-[#0B0E13] text-white font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px]"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      <span>Cámara directa</span>
                    </button>
                    <button
                      type="button"
                      disabled={compressing}
                      onClick={() => galleryRef.current?.click()}
                      className="tactile-btn py-2.5 px-3 rounded-md bg-white border border-slate-300 hover:border-[#0B0E13] text-[#0B0E13] font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px]"
                    >
                      <ImagePlus className="w-4 h-4" aria-hidden="true" />
                      <span>Subir galería</span>
                    </button>
                  </div>

                  {compressing && (
                    <p className="text-xs font-semibold text-[#1D4ED8]">
                      Comprimiendo evidencia a WebP ligero...
                    </p>
                  )}

                  {stagedPhotos.length > 0 && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                      {stagedPhotos.map((p, idx) => (
                        <div key={idx} className="relative">
                          <img
                            src={p.previewUrl}
                            alt={`Evidencia ${idx + 1}`}
                            className="w-full h-16 object-cover rounded-[4px] border border-slate-300"
                          />
                          <span className="absolute bottom-1 left-1 bg-[#0B0E13]/85 text-white font-mono text-[9px] font-bold tabular-nums px-1 rounded-[2px]">
                            {p.sizeKB} KB
                          </span>
                          <button
                            type="button"
                            aria-label={`Eliminar foto ${idx + 1}`}
                            onClick={() =>
                              setStagedPhotos((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#DC2626] text-white flex items-center justify-center"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. CTA primario #DC2626 */}
                <button
                  type="submit"
                  disabled={savingUpdate || compressing}
                  className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-lg py-3.5 rounded-md disabled:opacity-60 min-h-[52px]"
                >
                  {savingUpdate ? "Guardando en bitácora..." : "Guardar avance"}
                </button>
              </form>
            </section>
          </div>

          {/* COLUMNA SECUNDARIA (5 cols): Resumen financiero con switch + Bitácora cronológica */}
          <aside className="lg:col-span-5 min-w-0 space-y-4">
            {/* Resumen financiero */}
            <section className="bay-slab rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#0B0E13] text-white flex items-center justify-between gap-2">
                <span className="font-display font-bold uppercase tracking-wider text-sm inline-flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-slate-400" aria-hidden="true" />
                  <span>Resumen financiero</span>
                </span>
                <button
                  type="button"
                  onClick={openEditOrderModal}
                  className="font-mono text-[11px] font-bold text-red-400 hover:text-red-300"
                >
                  EDITAR MONTOS
                </button>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 tabular-nums">
                <div className="p-3">
                  <span className="text-[11px] font-bold uppercase text-slate-500 block">
                    Presupuesto
                  </span>
                  <span className="font-display font-extrabold text-xl text-[#0B0E13] mt-0.5 block truncate">
                    {formatMXN(vehicle.total_amount)}
                  </span>
                </div>
                <div className="p-3">
                  <span className="text-[11px] font-bold uppercase text-slate-500 block">
                    Anticipo
                  </span>
                  <span className="font-display font-extrabold text-xl text-[#15803D] mt-0.5 block truncate">
                    {formatMXN(vehicle.deposit_amount)}
                  </span>
                </div>
                <div className="p-3 bg-[#F8FAFC]">
                  <span className="text-[11px] font-bold uppercase text-[#DC2626] block">
                    Saldo
                  </span>
                  <span className="font-display font-extrabold text-xl text-[#0B0E13] mt-0.5 block truncate">
                    {formatMXN(balance)}
                  </span>
                </div>
              </div>

              <div className="p-3.5 space-y-2.5 bg-white">
                {/* Switch directo de visibilidad al cliente */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B0E13] inline-flex items-center gap-1.5">
                    {vehicle.show_balance ? (
                      <Eye className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    )}
                    <span>Mostrar saldo en link del cliente</span>
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={vehicle.show_balance}
                    disabled={togglingBalance}
                    onClick={handleQuickToggleShowBalance}
                    className={`tactile-btn relative w-11 h-6 rounded-full transition-colors ${
                      vehicle.show_balance ? "bg-[#15803D]" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                        vehicle.show_balance ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    <span>Entrega estimada:</span>
                  </span>
                  <strong className="text-[#0B0E13]">
                    {formatDateTimeMX(vehicle.estimated_delivery)}
                  </strong>
                </div>
              </div>
            </section>

            {/* Bitácora cronológica limpia con miniaturas y etiquetas */}
            <section className="bay-slab rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#0B0E13] text-white flex items-center justify-between">
                <h2 className="font-display font-bold uppercase tracking-wider text-sm">
                  Bitácora cronológica
                </h2>
                <span className="font-mono text-[11px] text-slate-300 font-bold tabular-nums">
                  {vehicle.updates.length} REG.
                </span>
              </div>

              <div className="divide-y divide-slate-200">
                {vehicle.updates.map((upd) => (
                  <div key={upd.id} className="p-3.5 space-y-2 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-[3px] text-white ${
                            upd.photo_tag === "LISTO"
                              ? "bg-[#15803D]"
                              : upd.photo_tag === "AVANCE"
                                ? "bg-[#DC2626]"
                                : "bg-[#0B0E13]"
                          }`}
                        >
                          {upd.photo_tag === "ANTES" ? "ANTES" : upd.photo_tag}
                        </span>
                        <span className="font-display font-extrabold uppercase text-sm text-[#0B0E13]">
                          {upd.stage_label}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 tabular-nums">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {formatDateTimeMX(upd.created_at)}
                      </span>
                    </div>

                    {upd.note && (
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {upd.note}
                      </p>
                    )}

                    {upd.photos && upd.photos.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 pt-0.5">
                        {upd.photos.map((url, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setLightboxUrl(url)}
                            className="tactile-btn block overflow-hidden rounded-[4px] border border-slate-300 bg-[#0B0E13]"
                          >
                            <img
                              src={url}
                              alt={`${upd.stage_label} ${i + 1}`}
                              className="w-full h-20 object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </main>

      {/* MODAL EDITAR EXPEDIENTE */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-[#0B0E13]/85 flex items-end sm:items-center justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-order-title"
            className="bg-white w-full sm:max-w-md sm:rounded-md rounded-t-md max-h-[92dvh] flex flex-col border border-slate-300 overflow-hidden"
          >
            <div className="bg-[#0B0E13] text-white px-5 py-3.5 flex items-center justify-between">
              <h3
                id="edit-order-title"
                className="font-display font-extrabold uppercase tracking-wide text-lg"
              >
                Editar orden y cobro
              </h3>
              <button
                type="button"
                aria-label="Cerrar edición"
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-md bg-[#131822] border border-white/15 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveOrderEdit} className="p-5 sheet-scroll space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                  Vehículo
                </label>
                <input
                  type="text"
                  required
                  value={editVehicleName}
                  onChange={(e) => setEditVehicleName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                    Placa / Folio
                  </label>
                  <input
                    type="text"
                    required
                    value={editPlate}
                    onChange={(e) => setEditPlate(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] font-mono font-bold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                    WhatsApp cliente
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
                    className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                  Nombre del cliente
                </label>
                <input
                  type="text"
                  required
                  value={editClientName}
                  onChange={(e) => setEditClientName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                  Entrega estimada
                </label>
                <input
                  type="datetime-local"
                  value={editDelivery}
                  onChange={(e) => setEditDelivery(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                    Presupuesto total ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editTotal}
                    onChange={(e) => setEditTotal(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                    Anticipo ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editDeposit}
                    onChange={(e) => setEditDeposit(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold tabular-nums"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editShowBalance}
                  onChange={(e) => setEditShowBalance(e.target.checked)}
                  className="w-4 h-4 accent-[#DC2626]"
                />
                <span className="text-xs font-bold text-slate-700">
                  Mostrar saldo pendiente en el enlace público del cliente
                </span>
              </label>

              <button
                type="submit"
                className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-lg py-3.5 rounded-md min-h-[48px]"
              >
                Guardar cambios
              </button>
            </form>
          </div>
        </div>
      )}

      {/* LIGHTBOX DE FOTO */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Cerrar imagen"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 w-11 h-11 rounded-md bg-white/15 text-white flex items-center justify-center"
          >
            <X className="w-6 h-6" aria-hidden="true" />
          </button>
          <img
            src={lightboxUrl}
            alt="Evidencia ampliada"
            className="max-w-full max-h-[88dvh] object-contain rounded-[4px]"
          />
        </div>
      )}
    </div>
  );
}
