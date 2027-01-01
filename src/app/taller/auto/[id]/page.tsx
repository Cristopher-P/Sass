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
  Copy,
  Edit3,
  ExternalLink,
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
      setFeedback("Avance registrado en la bitácora del vehículo.");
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
      setFeedback("Vehículo marcado como entregado.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar estado.");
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
      setFeedback("Datos de la orden actualizados.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al actualizar orden.");
    }
  }

  async function handleDeleteOrder() {
    if (!vehicle) return;
    if (!vehicle.is_demo) {
      const confirmed = window.confirm(
        `¿Seguro que deseas eliminar la orden de ${vehicle.vehicle_name} (${vehicle.plate_or_folio})?`
      );
      if (!confirmed) return;
    }
    await deleteWorkshopVehicle(vehicle.id);
    router.replace("/taller");
  }

  if (loading || !workshop || !vehicle) {
    return (
      <div className="min-h-svh bg-[#F4F5F7]">
        <div className="h-15 bg-[#090D16]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          <div className="lg:col-span-5 h-72 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  const balance = Math.max(0, vehicle.total_amount - vehicle.deposit_amount);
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
    <div className="min-h-svh bg-[#F4F5F7] pb-12">
      {/* Barra superior compacta (#090D16) */}
      <header className="bg-[#090D16] text-white sticky top-0 z-30 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-2">
          <Link
            href="/taller"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-200 hover:text-white py-1"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Piso del taller</span>
          </Link>

          <div className="flex items-center gap-2">
            {vehicle.order_status !== "delivered" && (
              <button
                type="button"
                onClick={handleMarkDelivered}
                className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/[0.08] hover:bg-white/[0.14] border border-white/12 px-3 py-1.5 rounded-lg text-white transition"
              >
                <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Marcar entregado</span>
              </button>
            )}
            <button
              type="button"
              onClick={openEditOrderModal}
              className="inline-flex items-center gap-1 text-xs font-bold bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 px-2.5 py-1.5 rounded-lg text-slate-200"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Editar</span>
            </button>
            <button
              type="button"
              onClick={handleDeleteOrder}
              aria-label="Eliminar orden"
              className="inline-flex items-center gap-1 text-xs font-bold bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 px-2.5 py-1.5 rounded-lg text-red-300"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 space-y-4">
        {feedback && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* Cabecera compacta de la orden */}
        <section className="card-elevated rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <LicensePlateBadge value={vehicle.plate_or_folio} size="md" />
            <div className="min-w-0">
              <h1 className="font-extrabold text-base sm:text-lg text-[#0F172A] leading-tight truncate">
                {vehicle.vehicle_name}
              </h1>
              <p className="text-xs text-slate-500 truncate mt-0.5 tabular-nums">
                {vehicle.client_name} · {vehicle.client_phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {vehicle.order_status === "delivered" ? (
              <span className="text-xs font-bold bg-[#0F172A] text-white px-2.5 py-1 rounded-full">
                Entregado
              </span>
            ) : vehicle.order_status === "ready" ? (
              <span className="text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-full">
                Listo para entrega
              </span>
            ) : (
              <span className="text-xs font-bold bg-blue-50 text-[#2563EB] border border-blue-200 px-2.5 py-1 rounded-full tabular-nums">
                Etapa {vehicle.current_stage}/4 · {currentStageLabel}
              </span>
            )}
          </div>
        </section>

        {/* LAYOUT 2 COLUMNAS EN DESKTOP (7 cols operación / 5 cols finanzas + bitácora) */}
        <div className="grid lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* COLUMNA IZQUIERDA (7 cols): Operación rápida del mecánico en 1 pantalla */}
          <div className="lg:col-span-7 space-y-3.5">
            <section className="card-elevated rounded-2xl p-4 sm:p-5 space-y-4">
              <form onSubmit={handleSaveStageUpdate} className="space-y-3.5">
                {/* Selector compacto 2x2 de las 4 etapas */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      Etapa actual del vehículo
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      Paso {selectedStage} de 4
                    </span>
                  </div>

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
                          className={`px-3 py-2.5 rounded-xl border text-left transition flex items-center gap-2.5 active:scale-[0.99] ${
                            isSelected
                              ? "bg-[#2563EB] border-[#2563EB] text-white"
                              : "bg-[#F8FAFC] border-slate-200 text-[#0F172A] hover:border-slate-300"
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 tabular-nums ${
                              isSelected
                                ? "bg-white/20 text-white"
                                : isCompleted
                                  ? "bg-[#16A34A] text-white"
                                  : "bg-white border border-slate-300 text-slate-600"
                            }`}
                          >
                            {isCompleted && !isSelected ? (
                              <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                            ) : (
                              stepNum
                            )}
                          </span>
                          <span className="font-bold text-xs sm:text-sm leading-tight line-clamp-2">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Chips tipo píldora para notas rápidas (cero signo + duplicado) */}
                {templatesForSelectedStage.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 block">
                      Notas sugeridas (toca para rellenar):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {templatesForSelectedStage.map((tpl, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setNote(tpl)}
                          className={`text-left text-xs px-3 py-1.5 rounded-full border font-medium transition active:scale-[0.99] ${
                            note === tpl
                              ? "bg-blue-50 border-[#2563EB] text-[#2563EB]"
                              : "bg-[#F4F5F7] hover:bg-slate-200/70 border-slate-200 text-slate-700"
                          }`}
                        >
                          {tpl}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Nota corta */}
                <div>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={`Escribe nota de avance para "${workshop.stages[selectedStage - 1]}"...`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] text-sm focus:bg-white transition"
                  />
                </div>

                {/* Cámara / Galería compacta */}
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#0F172A]">
                      Evidencia fotográfica
                    </span>
                    <div className="flex items-center gap-1">
                      {(["ANTES", "AVANCE", "LISTO"] as PhotoTag[]).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setPhotoTag(tag)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition ${
                            photoTag === tag
                              ? "bg-[#2563EB] text-white"
                              : "bg-white border border-slate-200 text-slate-600"
                          }`}
                        >
                          {tag === "ANTES" ? "ANTES" : tag}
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
                      className="py-2.5 px-3 rounded-xl bg-white border border-slate-300 hover:border-slate-400 text-[#0F172A] font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.99]"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Cámara</span>
                    </button>
                    <button
                      type="button"
                      disabled={compressing}
                      onClick={() => galleryRef.current?.click()}
                      className="py-2.5 px-3 rounded-xl bg-white border border-slate-300 hover:border-slate-400 text-[#0F172A] font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.99]"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>Galería</span>
                    </button>
                  </div>

                  {compressing && (
                    <p className="text-xs font-semibold text-[#2563EB]">
                      Comprimiendo fotos a WebP ligero...
                    </p>
                  )}

                  {stagedPhotos.length > 0 && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                      {stagedPhotos.map((p, idx) => (
                        <div key={idx} className="relative">
                          <img
                            src={p.previewUrl}
                            alt={`Evidencia ${idx + 1}`}
                            className="w-full h-15 object-cover rounded-lg border border-slate-300"
                          />
                          <span className="absolute bottom-1 left-1 bg-[#090D16]/85 text-white text-[9px] font-semibold tabular-nums px-1 rounded">
                            {p.sizeKB} KB
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setStagedPhotos((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* CTA primario operativo (#0F172A) */}
                <button
                  type="submit"
                  disabled={savingUpdate || compressing}
                  className="w-full bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-base py-3.5 rounded-xl disabled:opacity-60 active:scale-[0.99] transition"
                >
                  {savingUpdate ? "Guardando avance..." : "Guardar avance"}
                </button>
              </form>
            </section>

            {/* Barra limpia de comunicación con el cliente: WhatsApp verde + íconos compactos */}
            <section className="card-elevated rounded-2xl p-3 flex items-center gap-2">
              <a
                href={clientWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-[#16A34A] hover:bg-emerald-700 text-white font-bold text-sm sm:text-base py-3 px-4 rounded-xl flex items-center justify-center gap-2 active:scale-[0.99] transition"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Avisar por WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleCopyClientLink}
                title="Copiar link del cliente"
                aria-label="Copiar link del cliente"
                className="h-12 px-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F172A] font-bold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 active:scale-[0.98] transition"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#16A34A]" />
                    <span className="hidden sm:inline">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span className="hidden sm:inline">Copiar link</span>
                  </>
                )}
              </button>

              <Link
                href={`/auto/${vehicle.public_token}`}
                target="_blank"
                title="Ver vista cliente"
                aria-label="Ver vista cliente"
                className="h-12 px-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F172A] font-bold text-xs inline-flex items-center justify-center gap-1.5 shrink-0 active:scale-[0.98] transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span className="hidden sm:inline">Vista cliente</span>
              </Link>
            </section>
          </div>

          {/* COLUMNA DERECHA (5 cols): Ficha financiera + entrega + bitácora cronológica */}
          <aside className="lg:col-span-5 space-y-3.5">
            {/* Ficha financiera y entrega */}
            <section className="card-elevated rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#0F172A] inline-flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-slate-400" />
                  Resumen de orden
                </span>
                <button
                  type="button"
                  onClick={openEditOrderModal}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Editar montos
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F4F5F7] border border-slate-200/80 p-3 text-xs tabular-nums">
                <div>
                  <span className="text-slate-500 block">Presupuesto</span>
                  <span className="font-bold text-sm text-[#0F172A]">
                    {formatMXN(vehicle.total_amount)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Anticipo</span>
                  <span className="font-bold text-sm text-[#16A34A]">
                    {formatMXN(vehicle.deposit_amount)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Por cobrar</span>
                  <span className="font-extrabold text-sm text-[#0F172A]">
                    {formatMXN(balance)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-0.5">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                  Entrega: <strong className="text-slate-700">{formatDateTimeMX(vehicle.estimated_delivery)}</strong>
                </span>
                <span>
                  {vehicle.show_balance ? "Saldo visible al cliente" : "Saldo oculto al cliente"}
                </span>
              </div>
            </section>

            {/* Bitácora cronológica */}
            <section className="card-elevated rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-sm text-[#0F172A]">
                  Bitácora de avances
                </h2>
                <span className="text-xs text-slate-500 font-semibold tabular-nums">
                  {vehicle.updates.length}{" "}
                  {vehicle.updates.length === 1 ? "registro" : "registros"}
                </span>
              </div>

              <div className="space-y-2.5">
                {vehicle.updates.map((upd) => (
                  <div
                    key={upd.id}
                    className="rounded-xl border border-slate-200/90 bg-[#F8FAFC] p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#0F172A] text-white">
                          {upd.photo_tag === "ANTES" ? "ANTES / Recepción" : upd.photo_tag}
                        </span>
                        <span className="text-xs font-bold text-[#0F172A]">
                          {upd.stage_label}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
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
                            className="block overflow-hidden rounded-lg border border-slate-200"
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

      {/* MODAL EDITAR DATOS Y SALDO DE LA ORDEN */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-[#090D16]/75 flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl p-5 space-y-4 max-h-[92dvh] overflow-y-auto border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#0F172A]">
                Editar datos de la orden
              </h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg bg-[#F4F5F7] text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOrderEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Vehículo
                </label>
                <input
                  type="text"
                  required
                  value={editVehicleName}
                  onChange={(e) => setEditVehicleName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Placa / Folio
                  </label>
                  <input
                    type="text"
                    required
                    value={editPlate}
                    onChange={(e) => setEditPlate(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono font-bold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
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
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre del cliente
                </label>
                <input
                  type="text"
                  required
                  value={editClientName}
                  onChange={(e) => setEditClientName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Entrega estimada
                </label>
                <input
                  type="datetime-local"
                  value={editDelivery}
                  onChange={(e) => setEditDelivery(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Presupuesto total ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editTotal}
                    onChange={(e) => setEditTotal(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Anticipo ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editDeposit}
                    onChange={(e) => setEditDeposit(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editShowBalance}
                  onChange={(e) => setEditShowBalance(e.target.checked)}
                  className="w-4 h-4 accent-[#2563EB]"
                />
                <span className="text-xs font-bold text-slate-700">
                  Mostrar saldo pendiente en el link público del cliente
                </span>
              </label>

              <button
                type="submit"
                className="w-full bg-[#0F172A] hover:bg-slate-800 text-white font-bold py-3.5 rounded-xl transition"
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
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/15 text-white"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Evidencia"
            className="max-w-full max-h-[88dvh] object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
}
