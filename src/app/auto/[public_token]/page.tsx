"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CalendarClock,
  Check,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Receipt,
  ShieldAlert,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { getPublicVehicleByToken } from "@/lib/data-service";
import { formatMXN, normalizePhone } from "@/lib/constants";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";
import { PhotoTag, PublicVehicleTracking } from "@/lib/types";

function formatExactDateTime(iso: string | null | undefined): string {
  if (!iso) return "Por confirmar";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function tagBadgeLabel(tag: PhotoTag): string {
  if (tag === "ANTES") return "ANTES / Recepción";
  if (tag === "LISTO") return "LISTO";
  return "AVANCE";
}

function tagBadgeClasses(tag: PhotoTag): string {
  if (tag === "ANTES") return "bg-[#0B0E13] text-white";
  if (tag === "LISTO") return "bg-[#15803D] text-white";
  return "bg-[#DC2626] text-white";
}

export default function PublicVehicleTrackingPage() {
  const params = useParams<{ public_token: string }>();
  const token = params?.public_token || "";

  const [tracking, setTracking] = useState<PublicVehicleTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
    tag: PhotoTag;
    caption: string;
    date: string;
  } | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxPhoto(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    getPublicVehicleByToken(token)
      .then((res) => {
        if (active) setTracking(res);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Error de conexión con el servidor."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-svh bg-[#ECEEF2]">
        <div className="h-15 bg-[#0B0E13]" />
        <div className="h-32 bg-[#131822]" />
        <div className="max-w-5xl mx-auto px-4 pt-5 grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-72 rounded-md bg-white border border-slate-300 animate-pulse" />
          <div className="lg:col-span-7 h-80 rounded-md bg-white border border-slate-300 animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <main className="min-h-svh bg-[#ECEEF2] flex items-center justify-center px-4">
        <div className="w-full max-w-md bay-slab rounded-md p-7 text-center space-y-3">
          <div className="w-12 h-12 rounded-md bg-amber-50 text-amber-800 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-extrabold uppercase text-[#0B0E13]">
            Configuración pendiente
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!tracking) {
    return (
      <main className="min-h-svh bg-[#ECEEF2] flex items-center justify-center px-4">
        <div className="w-full max-w-md bay-slab rounded-md p-7 text-center space-y-3">
          <div className="w-12 h-12 rounded-md bg-[#ECEEF2] text-slate-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-extrabold uppercase text-[#0B0E13]">
            Expediente no encontrado
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Verifica que el enlace enviado por tu taller esté completo. Por privacidad, cada unidad cuenta con un código único de 10 caracteres.
          </p>
        </div>
      </main>
    );
  }

  const { vehicle, workshop, updates } = tracking;
  const isDelivered = vehicle.order_status === "delivered";
  const balance = Math.max(
    0,
    Number(vehicle.total_amount) - Number(vehicle.deposit_amount)
  );
  const totalPhotosCount = updates.reduce(
    (acc, u) => acc + (Array.isArray(u.photos) ? u.photos.length : 0),
    0
  );

  const workshopWaMessage = `Hola ${workshop.name}, consulto por el expediente de mi ${vehicle.vehicle_name} (${vehicle.plate_or_folio}).`;
  const workshopWaUrl = `https://wa.me/52${normalizePhone(
    workshop.phone
  )}?text=${encodeURIComponent(workshopWaMessage)}`;

  const resolvedMapsUrl =
    workshop.maps_url ||
    (workshop.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          workshop.address
        )}`
      : null);

  return (
    <div className="min-h-svh bg-[#ECEEF2] flex flex-col">
      {/* CABEZAL SUPERIOR DEL ESTUDIO (#0B0E13) */}
      <header className="bg-[#0B0E13] text-white border-b border-white/12 sticky top-0 z-30 safe-top">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {workshop.logo_url ? (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-9 h-9 rounded-[4px] object-cover bg-white border border-white/20 shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: workshop.accent_color || "#DC2626" }}
                className="w-9 h-9 rounded-[4px] flex items-center justify-center text-white shrink-0"
              >
                <Wrench className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-display font-extrabold uppercase tracking-wide text-lg leading-none truncate">
                {workshop.name}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Custodia verificada
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-[4px] shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="sm:hidden">En vivo</span>
            <span className="hidden sm:inline">Seguimiento en vivo</span>
          </span>
        </div>
      </header>

      {/* PLACA ARQUITECTÓNICA DE LA UNIDAD CON BARRA LED DE 4 ESTACIONES */}
      <section className="bg-[#131822] text-white border-b border-white/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-display font-extrabold uppercase tracking-tight text-2xl sm:text-4xl text-white leading-[1.02] break-words">
                {vehicle.vehicle_name}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 tabular-nums">
                <span>
                  Titular: <strong className="text-white">{vehicle.client_name}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  {isDelivered
                    ? "Unidad entregada"
                    : `Entrega est.: ${formatExactDateTime(vehicle.estimated_delivery)}`}
                </span>
              </div>
            </div>

            <LicensePlateBadge value={vehicle.plate_or_folio} size="md" inverted />
          </div>

          {/* Medidor luminoso superior de 4 celdas */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((step) => {
                const done = isDelivered || step < vehicle.current_stage;
                const active = !isDelivered && step === vehicle.current_stage;
                return (
                  <div
                    key={step}
                    className={`h-2 rounded-[2px] ${
                      done
                        ? "bg-[#16A34A]"
                        : active
                          ? "bg-[#DC2626]"
                          : "bg-white/15"
                    }`}
                  />
                );
              })}
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">
                {isDelivered
                  ? "Servicio concluido y entregado"
                  : workshop.stages[vehicle.current_stage - 1]}
              </span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                ESTACIÓN 0{vehicle.current_stage}/04
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CUERPO DE CUSTODIA: 1 col móvil con pb-32 real, 2 cols en desktop (max-w-5xl) */}
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-32 lg:pb-14 flex-1">
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* COLUMNA IZQUIERDA (5 cols): Riel vertical de estaciones + Liquidación + Ubicación */}
          <div className="lg:col-span-5 space-y-4">
            {/* Línea de custodia conectada */}
            <section className="bay-slab rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-display font-bold uppercase tracking-wider text-sm text-[#0B0E13]">
                  Estaciones de servicio
                </h2>
                <span className="font-mono text-[11px] text-slate-500 font-bold tabular-nums">
                  0{vehicle.current_stage}/04
                </span>
              </div>

              <div className="p-4 sm:p-5">
                <div className="relative pl-0.5">
                  {workshop.stages.map((stageName, index) => {
                    const stepNum = index + 1;
                    const isCompleted =
                      isDelivered || stepNum < vehicle.current_stage;
                    const isCurrent =
                      !isDelivered && stepNum === vehicle.current_stage;
                    const isLast = index === workshop.stages.length - 1;

                    return (
                      <div
                        key={stepNum}
                        className="relative flex items-start gap-3.5 pb-5 last:pb-0"
                      >
                        {!isLast && (
                          <span
                            className={`absolute left-3.5 top-7 -bottom-0.5 w-[2px] -translate-x-1/2 ${
                              isCompleted ? "bg-[#16A34A]" : "bg-slate-200"
                            }`}
                          />
                        )}

                        {isCompleted ? (
                          <div className="relative z-10 w-7 h-7 rounded-[4px] bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                            <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                          </div>
                        ) : isCurrent ? (
                          <div className="relative z-10 w-7 h-7 flex items-center justify-center shrink-0">
                            <span className="absolute inset-0 rounded-[4px] bg-[#DC2626]/25 animate-ping" />
                            <span className="relative w-7 h-7 rounded-[4px] bg-[#DC2626] text-white font-mono text-xs font-bold flex items-center justify-center tabular-nums">
                              {stepNum}
                            </span>
                          </div>
                        ) : (
                          <div className="relative z-10 w-7 h-7 rounded-[4px] bg-[#ECEEF2] border border-slate-300 text-slate-500 font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {stepNum}
                          </div>
                        )}

                        <div className="flex-1 min-w-0 pt-1 flex items-center justify-between gap-2">
                          <span
                            className={`text-sm leading-snug ${
                              isCurrent
                                ? "font-extrabold text-[#0B0E13]"
                                : isCompleted
                                  ? "font-semibold text-slate-800"
                                  : "text-slate-400 font-medium"
                            }`}
                          >
                            {stageName}
                          </span>

                          {isCurrent && (
                            <span className="font-mono text-[10px] font-bold text-[#DC2626] bg-red-50 border border-red-200 px-2 py-0.5 rounded-[3px] shrink-0">
                              EN BAHÍA
                            </span>
                          )}
                          {isCompleted && (
                            <span className="font-mono text-[10px] font-bold text-[#15803D] shrink-0">
                              LISTO
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Estado de cuenta (solo si el taller habilitó mostrar saldo) */}
            {vehicle.show_balance && Number(vehicle.total_amount) > 0 && (
              <section className="bay-slab rounded-md overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  <h2 className="font-display font-bold uppercase tracking-wider text-sm text-[#0B0E13]">
                    Estado de cuenta
                  </h2>
                </div>
                <div className="p-4 divide-y divide-slate-200 text-sm tabular-nums">
                  <div className="pb-2 flex items-center justify-between">
                    <span className="text-slate-600">Presupuesto autorizado</span>
                    <span className="font-semibold text-[#0B0E13]">
                      {formatMXN(vehicle.total_amount)}
                    </span>
                  </div>
                  <div className="py-2 flex items-center justify-between">
                    <span className="text-slate-600">Anticipo registrado</span>
                    <span className="font-semibold text-[#15803D]">
                      - {formatMXN(vehicle.deposit_amount)}
                    </span>
                  </div>
                  <div className="pt-2.5 flex items-center justify-between">
                    <span className="font-bold text-[#0B0E13]">Saldo al recoger</span>
                    <span className="font-display font-extrabold text-2xl text-[#0B0E13]">
                      {formatMXN(balance)}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Ubicación del taller */}
            {(workshop.address || resolvedMapsUrl) && (
              <section className="bay-slab rounded-md p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display font-bold uppercase tracking-wider text-sm text-[#0B0E13]">
                      Ubicación del taller
                    </h2>
                    {workshop.address && (
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {workshop.address}
                      </p>
                    )}
                  </div>
                </div>
                {resolvedMapsUrl && (
                  <a
                    href={resolvedMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tactile-btn w-full py-2.5 px-3 rounded-md bg-[#ECEEF2] hover:bg-slate-300/70 border border-slate-300 text-[#0B0E13] font-bold text-xs flex items-center justify-center gap-1.5 min-h-[42px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Abrir ubicación en Google Maps</span>
                  </a>
                )}
              </section>
            )}

            {/* Botón directo a WhatsApp en Desktop */}
            <div className="hidden lg:block">
              <a
                href={workshopWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn w-full bg-[#15803D] hover:bg-emerald-800 text-white font-bold text-sm py-3.5 px-4 rounded-md flex items-center justify-center gap-2 min-h-[48px]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">¿Dudas? Escribir a {workshop.name}</span>
              </a>
            </div>
          </div>

          {/* COLUMNA DERECHA (7 cols): Bitácora fotográfica unificada (cero duplicación) */}
          <div className="lg:col-span-7">
            <section className="bay-slab rounded-md overflow-hidden">
              <div className="px-4 py-2.5 bg-[#0B0E13] text-white flex items-center justify-between gap-2">
                <h2 className="font-display font-bold uppercase tracking-wider text-sm">
                  Bitácora y evidencia fotográfica
                </h2>
                <span className="font-mono text-[11px] text-slate-300 font-bold tabular-nums">
                  {totalPhotosCount > 0
                    ? `${totalPhotosCount} ${totalPhotosCount === 1 ? "FOTO" : "FOTOS"}`
                    : `${updates.length} ${updates.length === 1 ? "REGISTRO" : "REGISTROS"}`}
                </span>
              </div>

              <div className="divide-y divide-slate-200">
                {updates.map((upd, idx) => {
                  const isLatest = idx === 0;
                  const hasPhotos = Array.isArray(upd.photos) && upd.photos.length > 0;

                  return (
                    <article
                      key={upd.id}
                      className={`p-4 sm:p-5 space-y-3 ${
                        isLatest ? "bg-white" : "bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-[3px] ${tagBadgeClasses(
                              upd.photo_tag
                            )}`}
                          >
                            {tagBadgeLabel(upd.photo_tag)}
                          </span>
                          <span className="font-display font-extrabold uppercase text-base text-[#0B0E13]">
                            {upd.stage_label}
                          </span>
                          {isLatest && (
                            <span className="font-mono text-[10px] font-bold text-[#DC2626] bg-red-50 border border-red-200 px-2 py-0.5 rounded-[3px]">
                              ÚLTIMO REPORTE
                            </span>
                          )}
                        </div>

                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                          {formatExactDateTime(upd.created_at)}
                        </span>
                      </div>

                      {upd.note && (
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {upd.note}
                        </p>
                      )}

                      {hasPhotos && (
                        <div
                          className={`grid gap-2.5 ${
                            upd.photos.length === 1 ? "grid-cols-1" : "grid-cols-2"
                          }`}
                        >
                          {upd.photos.map((url, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              onClick={() => {
                                setZoomed(false);
                                setLightboxPhoto({
                                  url,
                                  tag: upd.photo_tag,
                                  caption: upd.note || upd.stage_label,
                                  date: formatExactDateTime(upd.created_at),
                                });
                              }}
                              className="tactile-btn group relative rounded-[4px] overflow-hidden border border-slate-300 bg-[#0B0E13] text-left"
                            >
                              <img
                                src={url}
                                alt={`${upd.stage_label} ${pIdx + 1}`}
                                className={`w-full object-cover ${
                                  upd.photos.length === 1 ? "h-56 sm:h-64" : "h-40 sm:h-48"
                                }`}
                              />
                              <span className="absolute bottom-2 right-2 w-8 h-8 rounded-[4px] bg-[#0B0E13]/85 text-white flex items-center justify-center">
                                <ZoomIn className="w-4 h-4" aria-hidden="true" />
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        </div>

        <footer className="pt-6 text-center">
          <p className="text-xs text-slate-500 font-medium">
            Seguimiento en tiempo real · Tecnología Kualli Web
          </p>
        </footer>
      </main>

      {/* DOCK INFERIOR NATIVO DE WHATSAPP EN MÓVIL */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-[#0B0E13] border-t border-white/15 px-4 pt-2.5 safe-bottom">
        <a
          href={workshopWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="tactile-btn w-full bg-[#15803D] hover:bg-emerald-700 text-white font-bold text-sm sm:text-base py-3.5 px-4 rounded-md flex items-center justify-center gap-2 min-h-[48px] truncate"
        >
          <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="truncate">¿Dudas? Escribir a {workshop.name}</span>
        </a>
      </div>

      {/* LIGHTBOX PANTALLA COMPLETA CON ZOOM */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between safe-top safe-bottom"
        >
          <div className="p-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-[3px] shrink-0 ${tagBadgeClasses(
                  lightboxPhoto.tag
                )}`}
              >
                {tagBadgeLabel(lightboxPhoto.tag)}
              </span>
              <span className="font-mono text-xs text-slate-300 truncate tabular-nums">
                {lightboxPhoto.date}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="w-11 h-11 rounded-md bg-white/15 text-white flex items-center justify-center"
                aria-label="Cambiar zoom"
              >
                {zoomed ? (
                  <ZoomOut className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <ZoomIn className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="w-11 h-11 rounded-md bg-white/15 text-white flex items-center justify-center"
                aria-label="Cerrar foto"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            onClick={() => setZoomed((z) => !z)}
            className="flex-1 overflow-auto flex items-center justify-center p-3 cursor-zoom-in"
          >
            <img
              src={lightboxPhoto.url}
              alt={lightboxPhoto.caption}
              className={`transition-transform duration-200 rounded-[4px] ${
                zoomed
                  ? "scale-175 cursor-zoom-out max-w-none"
                  : "max-w-full max-h-[76dvh] object-contain"
              }`}
            />
          </div>

          <div className="p-4 text-center text-xs text-slate-300 bg-black/70">
            <p>{lightboxPhoto.caption}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Toca la imagen para acercar o alejar
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
