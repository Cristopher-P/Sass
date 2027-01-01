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
  if (tag === "ANTES") return "bg-[#0F172A] text-white";
  if (tag === "LISTO") return "bg-[#16A34A] text-white";
  return "bg-[#2563EB] text-white";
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
      <div className="min-h-svh bg-[#F4F5F7]">
        <div className="h-16 bg-[#090D16]" />
        <div className="max-w-4xl mx-auto px-4 pt-5 grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-4">
            <div className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          </div>
          <div className="lg:col-span-7 h-80 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <main className="min-h-svh bg-[#F4F5F7] flex items-center justify-center px-4">
        <div className="w-full max-w-md card-elevated rounded-2xl p-7 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-[#0F172A]">
            Configuración pendiente
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!tracking) {
    return (
      <main className="min-h-svh bg-[#F4F5F7] flex items-center justify-center px-4">
        <div className="w-full max-w-md card-elevated rounded-2xl p-7 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F5F7] text-slate-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-[#0F172A]">
            Enlace de seguimiento no encontrado
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Verifica que el enlace enviado por tu taller esté completo. Por privacidad, cada vehículo cuenta con un código único e irrepetible.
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

  const workshopWaMessage = `Hola ${workshop.name}, consulto por mi vehículo ${vehicle.vehicle_name} (${vehicle.plate_or_folio}).`;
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
    <div className="min-h-svh bg-[#F4F5F7] flex flex-col">
      {/* ENCABEZADO CARBÓN PROFUNDO #090D16 CON LOGO Y ESTADO EN VIVO */}
      <header className="bg-[#090D16] text-white border-b border-white/10 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {workshop.logo_url ? (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-10 h-10 rounded-xl object-cover bg-white border border-white/15 shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: workshop.accent_color || "#2563EB" }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
              >
                <Wrench className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base leading-tight truncate">
                {workshop.name}
              </p>
              <p className="text-[11px] text-slate-400">Orden verificada</p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="sm:hidden">En vivo</span>
            <span className="hidden sm:inline">Seguimiento en vivo</span>
          </span>
        </div>
      </header>

      {/* CONTENIDO PRINCIPAL: 1 col en móvil con pb-28 real, 2 cols centradas en desktop (max-w-4xl) */}
      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-28 lg:pb-12 flex-1">
        <div className="grid lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* COLUMNA IZQUIERDA (Desktop 5 cols): Tarjeta del vehículo + Timeline vertical conectado */}
          <div className="lg:col-span-5 space-y-4">
            {/* Tarjeta del vehículo */}
            <section className="card-elevated rounded-2xl p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <h1 className="font-extrabold text-lg sm:text-xl text-[#0F172A] leading-snug break-words">
                  {vehicle.vehicle_name}
                </h1>
                <LicensePlateBadge value={vehicle.plate_or_folio} size="md" />
              </div>

              <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Titular</span>
                  <strong className="text-[#0F172A] font-semibold truncate">
                    {vehicle.client_name}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2 tabular-nums">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                    Entrega estimada
                  </span>
                  <strong className="text-[#0F172A] font-semibold">
                    {isDelivered
                      ? "Vehículo entregado"
                      : formatExactDateTime(vehicle.estimated_delivery)}
                  </strong>
                </div>
              </div>
            </section>

            {/* Timeline vertical conectado de las 4 etapas */}
            <section className="card-elevated rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-sm text-[#0F172A]">
                  Progreso del servicio
                </h2>
                <span className="text-xs font-bold text-slate-500 tabular-nums">
                  Etapa {vehicle.current_stage} de 4
                </span>
              </div>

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
                      {/* Línea vertical conectora real */}
                      {!isLast && (
                        <span
                          className={`absolute left-3.5 top-7 -bottom-0.5 w-0.5 -translate-x-1/2 ${
                            isCompleted ? "bg-[#16A34A]" : "bg-slate-200"
                          }`}
                        />
                      )}

                      {isCompleted ? (
                        <div className="relative z-10 w-7 h-7 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                          <Check className="w-4 h-4 stroke-[2.75]" />
                        </div>
                      ) : isCurrent ? (
                        <div className="relative z-10 w-7 h-7 flex items-center justify-center shrink-0">
                          <span className="absolute inset-0 rounded-full bg-[#2563EB]/25 animate-ping" />
                          <span className="relative w-7 h-7 rounded-full bg-[#2563EB] text-white text-xs font-extrabold flex items-center justify-center tabular-nums">
                            {stepNum}
                          </span>
                        </div>
                      ) : (
                        <div className="relative z-10 w-7 h-7 rounded-full bg-[#F4F5F7] border border-slate-300 text-slate-400 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {stepNum}
                        </div>
                      )}

                      <div className="flex-1 min-w-0 pt-1 flex items-center justify-between gap-2">
                        <span
                          className={`text-sm leading-snug ${
                            isCurrent
                              ? "font-extrabold text-[#2563EB]"
                              : isCompleted
                                ? "font-semibold text-[#0F172A]"
                                : "text-slate-400 font-medium"
                          }`}
                        >
                          {stageName}
                        </span>

                        {isCurrent && (
                          <span className="text-[11px] font-bold text-[#2563EB] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full shrink-0">
                            Actual
                          </span>
                        )}
                        {isCompleted && (
                          <span className="text-[11px] font-semibold text-[#16A34A] shrink-0">
                            Completado
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Contacto directo en Desktop (en móvil va fijo abajo) */}
            <div className="hidden lg:block">
              <a
                href={workshopWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-[#16A34A] hover:bg-emerald-700 text-white font-bold text-sm py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 active:scale-[0.99] transition"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">¿Dudas? Escribir a {workshop.name}</span>
              </a>
            </div>
          </div>

          {/* COLUMNA DERECHA (Desktop 7 cols): Bitácora fotográfica unificada + Saldo + Ubicación */}
          <div className="lg:col-span-7 space-y-4">
            {/* Línea de tiempo cronológica unificada con fotos grandes tocables (cero duplicación) */}
            <section className="card-elevated rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-extrabold text-sm text-[#0F172A]">
                  Bitácora y evidencia fotográfica
                </h2>
                <span className="text-xs font-semibold text-slate-500 tabular-nums">
                  {totalPhotosCount > 0
                    ? `${totalPhotosCount} ${totalPhotosCount === 1 ? "foto" : "fotos"}`
                    : `${updates.length} ${updates.length === 1 ? "avance" : "avances"}`}
                </span>
              </div>

              <div className="space-y-3.5">
                {updates.map((upd, idx) => {
                  const isLatest = idx === 0;
                  const hasPhotos = Array.isArray(upd.photos) && upd.photos.length > 0;

                  return (
                    <article
                      key={upd.id}
                      className={`rounded-xl border p-3.5 sm:p-4 space-y-3 ${
                        isLatest
                          ? "bg-blue-50/40 border-blue-200"
                          : "bg-[#F8FAFC] border-slate-200/90"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${tagBadgeClasses(
                              upd.photo_tag
                            )}`}
                          >
                            {tagBadgeLabel(upd.photo_tag)}
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-[#0F172A]">
                            {upd.stage_label}
                          </span>
                          {isLatest && (
                            <span className="text-[10px] font-bold text-[#2563EB] bg-white border border-blue-200 px-2 py-0.5 rounded-full">
                              Más reciente
                            </span>
                          )}
                        </div>

                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-400" />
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
                              className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 text-left active:scale-[0.99] transition"
                            >
                              <img
                                src={url}
                                alt={`${upd.stage_label} ${pIdx + 1}`}
                                className={`w-full object-cover ${
                                  upd.photos.length === 1 ? "h-52 sm:h-60" : "h-38 sm:h-44"
                                }`}
                              />
                              <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-[#090D16]/75 text-white flex items-center justify-center">
                                <ZoomIn className="w-3.5 h-3.5" />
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

            {/* Tarjeta de saldo (Plus Jakarta Sans tabular-nums, cero font-mono) */}
            {vehicle.show_balance && Number(vehicle.total_amount) > 0 && (
              <section className="card-elevated rounded-2xl p-4 sm:p-5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F172A]">
                  <Receipt className="w-4 h-4 text-slate-400" />
                  Resumen de cuenta
                </div>
                <div className="divide-y divide-slate-100 text-sm tabular-nums">
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-slate-500">Presupuesto total</span>
                    <span className="font-semibold text-[#0F172A]">
                      {formatMXN(vehicle.total_amount)}
                    </span>
                  </div>
                  <div className="py-1.5 flex items-center justify-between">
                    <span className="text-slate-500">Anticipo registrado</span>
                    <span className="font-semibold text-[#16A34A]">
                      - {formatMXN(vehicle.deposit_amount)}
                    </span>
                  </div>
                  <div className="pt-2.5 flex items-center justify-between">
                    <span className="font-bold text-[#0F172A]">Saldo al recoger</span>
                    <span className="font-extrabold text-base text-[#0F172A]">
                      {formatMXN(balance)}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Ubicación del taller (si la configuró) */}
            {(workshop.address || resolvedMapsUrl) && (
              <section className="card-elevated rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-extrabold text-sm text-[#0F172A]">
                      Ubicación para entrega
                    </h2>
                    {workshop.address && (
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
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
                    className="w-full py-2.5 px-3 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 border border-slate-200 text-[#0F172A] font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir ubicación en Google Maps
                  </a>
                )}
              </section>
            )}
          </div>
        </div>

        <footer className="pt-6 text-center">
          <p className="text-[11px] text-slate-400 font-medium">
            Seguimiento en tiempo real · Tecnología Kualli Web
          </p>
        </footer>
      </main>

      {/* BARRA FIJA INFERIOR WHATSAPP EN MÓVIL (pb-28 en main evita cualquier solapamiento) */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-gradient-to-t from-[#F4F5F7] via-[#F4F5F7]/95 to-transparent px-4 pt-2 pb-3 safe-bottom">
        <a
          href={workshopWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full bg-[#16A34A] hover:bg-emerald-700 text-white font-bold text-sm sm:text-base py-3.5 px-4 rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition truncate"
        >
          <MessageCircle className="w-5 h-5 shrink-0" />
          <span className="truncate">¿Dudas? Escribir a {workshop.name}</span>
        </a>
      </div>

      {/* LIGHTBOX DE PANTALLA COMPLETA CON ZOOM */}
      {lightboxPhoto && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between">
          <div className="p-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`text-xs font-extrabold px-2.5 py-0.5 rounded shrink-0 ${tagBadgeClasses(
                  lightboxPhoto.tag
                )}`}
              >
                {tagBadgeLabel(lightboxPhoto.tag)}
              </span>
              <span className="text-xs text-slate-300 truncate tabular-nums">
                {lightboxPhoto.date}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="p-2 rounded-full bg-white/15 text-white"
                aria-label="Cambiar zoom"
              >
                {zoomed ? (
                  <ZoomOut className="w-5 h-5" />
                ) : (
                  <ZoomIn className="w-5 h-5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-2 rounded-full bg-white/15 text-white"
                aria-label="Cerrar foto"
              >
                <X className="w-5 h-5" />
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
              className={`transition-transform duration-200 rounded-lg ${
                zoomed
                  ? "scale-175 cursor-zoom-out max-w-none"
                  : "max-w-full max-h-[76dvh] object-contain"
              }`}
            />
          </div>

          <div className="p-4 text-center text-xs text-slate-300 bg-black/60">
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
