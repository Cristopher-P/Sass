"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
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
  updateVehicleMetadata,
} from "@/lib/data-service";
import {
  buildClientWhatsAppUrl,
  formatDateTimeMX,
  formatMXN,
  QUICK_NOTE_TEMPLATES,
} from "@/lib/constants";
import { compressImageToWebP } from "@/lib/image-compressor";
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

  // Estado para actualizar etapa + nota + fotos en 1 toque
  const [selectedStage, setSelectedStage] = useState<1 | 2 | 3 | 4>(1);
  const [note, setNote] = useState("");
  const [photoTag, setPhotoTag] = useState<PhotoTag>("AVANCE");
  const [stagedPhotos, setStagedPhotos] = useState<StagedPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Modal de edición de datos/saldo de la orden
  const [showEditModal, setShowEditModal] = useState(false);
  const [editVehicleName, setEditVehicleName] = useState("");
  const [editPlate, setEditPlate] = useState("");
  const [editClientName, setEditClientName] = useState("");
  const [editClientPhone, setEditClientPhone] = useState("");
  const [editDelivery, setEditDelivery] = useState("");
  const [editTotal, setEditTotal] = useState("");
  const [editDeposit, setEditDeposit] = useState("");
  const [editShowBalance, setEditShowBalance] = useState(true);

  // Lightbox para revisar fotos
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
      setFeedback("Avance guardado en la bitácora del cliente.");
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
      setFeedback(`Link del cliente: ${publicUrl}`);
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
      setFeedback("Orden marcada como Entregada.");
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
    const confirmed = window.confirm(
      `¿Seguro que deseas eliminar la orden de ${vehicle.vehicle_name} (${vehicle.plate_or_folio})?`
    );
    if (!confirmed) return;
    await deleteWorkshopVehicle(vehicle.id);
    router.replace("/taller");
  }

  if (loading || !workshop || !vehicle) {
    return (
      <main className="min-h-svh bg-[#F1F5F9] flex items-center justify-center">
        <span className="text-sm font-semibold text-slate-600">
          Cargando orden...
        </span>
      </main>
    );
  }

  const accentColor = workshop.accent_color || "#1D4ED8";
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
    <div className="min-h-svh bg-[#F1F5F9] pb-10">
      {/* Barra superior */}
      <header className="bg-[#0F172A] text-white sticky top-0 z-30">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <Link
            href="/taller"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-200 py-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openEditOrderModal}
              className="inline-flex items-center gap-1 text-xs font-bold bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-lg text-slate-200"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Editar
            </button>
            <button
              type="button"
              onClick={handleDeleteOrder}
              aria-label="Eliminar orden"
              className="inline-flex items-center gap-1 text-xs font-bold bg-red-950/70 border border-red-800/60 px-2.5 py-1.5 rounded-lg text-red-300"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {feedback && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* RESUMEN DEL VEHÍCULO Y BOTÓN GIGANTE WHATSAPP */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-bold bg-slate-100 border border-slate-300 px-2.5 py-0.5 rounded text-slate-800">
                  {vehicle.plate_or_folio}
                </span>
                {vehicle.order_status === "delivered" ? (
                  <span className="text-xs font-bold bg-slate-800 text-white px-2.5 py-0.5 rounded-full">
                    Entregado
                  </span>
                ) : vehicle.order_status === "ready" ? (
                  <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                    Listo para entrega
                  </span>
                ) : (
                  <span className="text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full">
                    Etapa {vehicle.current_stage}/4 · {currentStageLabel}
                  </span>
                )}
              </div>
              <h1 className="font-extrabold text-xl text-slate-900 mt-1.5">
                {vehicle.vehicle_name}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Cliente: <strong className="text-slate-800">{vehicle.client_name}</strong> ·{" "}
                <span className="font-mono">{vehicle.client_phone}</span>
              </p>
              {vehicle.estimated_delivery && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Entrega estimada:{" "}
                  <strong className="text-slate-700">
                    {formatDateTimeMX(vehicle.estimated_delivery)}
                  </strong>
                </p>
              )}
            </div>
          </div>

          {vehicle.total_amount > 0 && (
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-xs">
              <div>
                <span className="text-slate-500 block">Total</span>
                <span className="font-mono font-bold text-slate-800">
                  {formatMXN(vehicle.total_amount)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Anticipo</span>
                <span className="font-mono font-bold text-emerald-700">
                  {formatMXN(vehicle.deposit_amount)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Saldo</span>
                <span className="font-mono font-extrabold text-slate-900">
                  {formatMXN(balance)}
                </span>
              </div>
            </div>
          )}

          {/* BOTÓN VERDE GIGANTE: AVISAR AVANCE AL CLIENTE POR WHATSAPP */}
          <a
            href={clientWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-[#16A34A] hover:bg-emerald-700 text-white font-extrabold text-base py-4 px-4 rounded-xl shadow-md flex items-center justify-center gap-2.5 active:scale-[0.99] transition text-center"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span>Avisar avance al cliente por WhatsApp</span>
          </a>

          {/* ACCIONES RÁPIDAS: COPIAR LINK / VER LINK / MARCAR ENTREGADO */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleCopyClientLink}
              className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  ¡Link copiado!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copiar link del cliente
                </>
              )}
            </button>

            <Link
              href={`/auto/${vehicle.public_token}`}
              target="_blank"
              className="py-2.5 px-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir link público
            </Link>

            {vehicle.order_status !== "delivered" && (
              <button
                type="button"
                onClick={handleMarkDelivered}
                className="col-span-2 sm:col-span-1 py-2.5 px-3 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
              >
                <PackageCheck className="w-4 h-4" />
                Marcar como Entregado
              </button>
            )}
          </div>
        </section>

        {/* OPERACIÓN EN 1 TOQUE: CAMBIAR ETAPA + NOTA RÁPIDA + SUBIR FOTOS */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-4">
          <div>
            <h2 className="font-extrabold text-base text-slate-900">
              Actualizar etapa y subir evidencia
            </h2>
            <p className="text-xs text-slate-500">
              Selecciona la etapa actual, agrega fotos o usa una nota rápida de 1 toque.
            </p>
          </div>

          <form onSubmit={handleSaveStageUpdate} className="space-y-4">
            {/* 4 Botones grandes de etapas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {workshop.stages.map((label, idx) => {
                const stepNum = (idx + 1) as 1 | 2 | 3 | 4;
                const isSelected = selectedStage === stepNum;
                const isCompleted = stepNum < vehicle.current_stage;
                return (
                  <button
                    key={stepNum}
                    type="button"
                    onClick={() => handleSelectStage(stepNum)}
                    style={
                      isSelected
                        ? { backgroundColor: accentColor, borderColor: accentColor }
                        : undefined
                    }
                    className={`p-3.5 rounded-xl border text-left transition flex items-center gap-3 active:scale-[0.99] ${
                      isSelected
                        ? "text-white shadow-sm"
                        : "bg-slate-50 border-slate-200 text-slate-800"
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : isCompleted
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-white border border-slate-300 text-slate-600"
                      }`}
                    >
                      {isCompleted && !isSelected ? "✓" : stepNum}
                    </span>
                    <div className="min-w-0">
                      <span className="text-[11px] opacity-80 block">
                        Etapa {stepNum}
                      </span>
                      <span className="font-bold text-sm block truncate">
                        {label}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Plantillas rápidas de 1 toque según etapa */}
            {templatesForSelectedStage.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-slate-600 block">
                  Notas rápidas (1 toque):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {templatesForSelectedStage.map((tpl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setNote(tpl)}
                      className="text-left text-xs bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-medium active:scale-[0.99]"
                    >
                      + {tpl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nota de avance para el cliente
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={`Ej. ${workshop.stages[selectedStage - 1]} en proceso...`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>

            {/* Subida de fotos con compresión automática WebP */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-700">
                  Fotos de evidencia (WebP &lt;150 KB)
                </span>
                <div className="flex items-center gap-1">
                  {(["ANTES", "AVANCE", "LISTO"] as PhotoTag[]).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setPhotoTag(tag)}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        photoTag === tag
                          ? "bg-slate-900 text-white"
                          : "bg-white border border-slate-200 text-slate-600"
                      }`}
                    >
                      {tag === "ANTES" ? "ANTES / Recepción" : tag}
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
                  className="py-2.5 px-3 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  Tomar foto ahora
                </button>
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => galleryRef.current?.click()}
                  className="py-2.5 px-3 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <ImagePlus className="w-4 h-4" />
                  Elegir de galería
                </button>
              </div>

              {compressing && (
                <p className="text-xs font-semibold text-blue-700">
                  Comprimiendo fotos automáticamente...
                </p>
              )}

              {stagedPhotos.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                  {stagedPhotos.map((p, idx) => (
                    <div key={idx} className="relative">
                      <img
                        src={p.previewUrl}
                        alt={`Foto ${idx + 1}`}
                        className="w-full h-16 object-cover rounded-lg border border-slate-300"
                      />
                      <span className="absolute bottom-1 left-1 bg-slate-950/80 text-white text-[9px] font-mono px-1 rounded">
                        {p.sizeKB}KB
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setStagedPhotos((prev) => prev.filter((_, i) => i !== idx))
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

            <button
              type="submit"
              disabled={savingUpdate || compressing}
              style={{ backgroundColor: accentColor }}
              className="w-full text-white font-extrabold text-base py-3.5 rounded-xl shadow-sm disabled:opacity-60 active:scale-[0.99] transition"
            >
              {savingUpdate
                ? "Guardando en bitácora..."
                : `Guardar avance (Etapa ${selectedStage})`}
            </button>
          </form>
        </section>

        {/* BITÁCORA CRONOLÓGICA COMPLETA */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
          <h2 className="font-extrabold text-base text-slate-900">
            Bitácora cronológica ({vehicle.updates.length})
          </h2>

          <div className="space-y-3">
            {vehicle.updates.map((upd) => (
              <div
                key={upd.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                      {upd.photo_tag === "ANTES" ? "ANTES / Recepción" : upd.photo_tag}
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      {upd.stage_label}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {formatDateTimeMX(upd.created_at)}
                  </span>
                </div>

                {upd.note && (
                  <p className="text-sm text-slate-700 leading-relaxed">{upd.note}</p>
                )}

                {upd.photos && upd.photos.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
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
                          className="w-full h-24 object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* MODAL EDITAR DATOS Y SALDO DE LA ORDEN */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl p-5 space-y-4 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900">
                Editar datos de la orden
              </h3>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg bg-slate-100 text-slate-600"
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
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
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
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono uppercase"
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
                      setEditClientPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono"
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
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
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
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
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
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono"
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
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editShowBalance}
                  onChange={(e) => setEditShowBalance(e.target.checked)}
                  className="w-4 h-4 accent-blue-600"
                />
                <span className="text-xs font-bold text-slate-700">
                  Mostrar saldo pendiente en el link público del cliente
                </span>
              </label>

              <button
                type="submit"
                style={{ backgroundColor: accentColor }}
                className="w-full text-white font-bold py-3.5 rounded-xl"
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
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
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
