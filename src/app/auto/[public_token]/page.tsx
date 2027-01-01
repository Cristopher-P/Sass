"use client";

import { useEffect, useMemo, useState } from "react";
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
  if (tag === "ANTES") return "bg-slate-900 text-white";
  if (tag === "LISTO") return "bg-emerald-600 text-white";
  return "bg-blue-600 text-white";
}

export default function PublicVehicleTrackingPage() {
  const params = useParams<{ public_token: string }>();
  const token = params?.public_token || "";

  const [tracking, setTracking] = useState<PublicVehicleTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Lightbox con pantalla completa y zoom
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

  const galleryItems = useMemo(() => {
    if (!tracking) return [];
    const items: {
      url: string;
      tag: PhotoTag;
      stageLabel: string;
      note: string;
      createdAt: string;
    }[] = [];

    for (const upd of tracking.updates) {
      if (Array.isArray(upd.photos)) {
        for (const url of upd.photos) {
          items.push({
            url,
            tag: upd.photo_tag,
            stageLabel: upd.stage_label,
            note: upd.note,
            createdAt: upd.created_at,
          });
        }
      }
    }
    return items;
  }, [tracking]);

  if (loading) {
    return (
      <main className="min-h-svh bg-[#F1F5F9] flex items-center justify-center px-4">
        <div className="w-full max-w-[460px] bg-white rounded-2xl border border-slate-200 p-6 text-center space-y-2 shadow-xs">
          <div className="w-8 h-8 rounded-full border-2 border-slate-900 border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            Consultando estado del vehículo en vivo...
          </p>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="min-h-svh bg-[#F1F5F9] flex items-center justify-center px-4">
        <div className="w-full max-w-[460px] bg-white rounded-2xl border border-amber-300 p-7 text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900">
            Configuración pendiente
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!tracking) {
    return (
      <main className="min-h-svh bg-[#F1F5F9] flex items-center justify-center px-4">
        <div className="w-full max-w-[460px] bg-white rounded-2xl border border-slate-200 p-7 text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900">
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
  const latestUpdate = updates[0] || null;
  const isDelivered = vehicle.order_status === "delivered";
  const balance = Math.max(0, Number(vehicle.total_amount) - Number(vehicle.deposit_amount));

  const workshopWaMessage = `Hola ${workshop.name}, consulto por mi vehículo ${vehicle.vehicle_name} (${vehicle.plate_or_folio}).`;
  const workshopWaUrl = `https://wa.me/52${normalizePhone(workshop.phone)}?text=${encodeURIComponent(
    workshopWaMessage
  )}`;

  const resolvedMapsUrl =
    workshop.maps_url ||
    (workshop.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          workshop.address
        )}`
      : null);

  return (
    <div className="min-h-svh bg-[#F1F5F9] flex justify-center">
      <div className="w-full max-w-[460px] min-h-svh flex flex-col bg-[#F1F5F9] sm:my-4 sm:min-h-0 sm:rounded-3xl sm:shadow-xl sm:border sm:border-slate-200/90 overflow-x-hidden pb-24">
        {/* ENCABEZADO OSCURO #0F172A CON LOGO Y BADGE VERDE PULSANTE */}
        <header className="bg-[#0F172A] text-white px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {workshop.logo_url ? (
                <img
                  src={workshop.logo_url}
                  alt={workshop.name}
                  className="w-10 h-10 rounded-xl object-cover bg-white border border-slate-700 shrink-0"
                />
              ) : (
                <div
                  style={{ backgroundColor: workshop.accent_color || "#1D4ED8" }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                >
                  <Wrench className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="font-extrabold text-sm sm:text-base leading-tight truncate">
                  {workshop.name}
                </p>
                <p className="text-[11px] text-slate-400">
                  Orden verificada
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Seguimiento en vivo
            </span>
          </div>
        </header>

        {/* CONTENIDO DEL RASTREADOR */}
        <main className="px-4 pt-4 space-y-3.5 flex-1">
          {/* TARJETA DEL AUTO */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Vehículo en servicio
                </span>
                <h1 className="font-extrabold text-lg text-slate-900 leading-snug break-words">
                  {vehicle.vehicle_name}
                </h1>
              </div>
              <span className="font-mono text-xs font-extrabold bg-slate-100 border border-slate-300 px-2.5 py-1 rounded-md text-slate-900 shrink-0">
                {vehicle.plate_or_folio}
              </span>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">
                Titular: <strong className="text-slate-800">{vehicle.client_name}</strong>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-600 font-semibold">
                <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                {isDelivered
                  ? "Vehículo entregado"
                  : `Entrega est.: ${formatExactDateTime(vehicle.estimated_delivery)}`}
              </span>
            </div>
          </section>

          {/* BARRA DE PROGRESO VISUAL CLARA DE LAS 4 ETAPAS */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm text-slate-900">
                Progreso del servicio
              </h2>
              <span className="text-xs font-bold text-slate-600 tabular-nums">
                Etapa {vehicle.current_stage} de 4
              </span>
            </div>

            <div className="space-y-2.5">
              {workshop.stages.map((stageName, index) => {
                const stepNum = index + 1;
                const isCompleted =
                  isDelivered || stepNum < vehicle.current_stage;
                const isCurrent =
                  !isDelivered && stepNum === vehicle.current_stage;

                return (
                  <div key={stepNum} className="flex items-center gap-3">
                    {isCompleted ? (
                      <div className="w-7 h-7 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Check className="w-4 h-4 stroke-[2.75]" />
                      </div>
                    ) : isCurrent ? (
                      <div className="relative w-7 h-7 flex items-center justify-center shrink-0">
                        <span className="absolute inset-0 rounded-full bg-blue-500/30 animate-ping" />
                        <span className="relative w-7 h-7 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center shadow-xs">
                          {stepNum}
                        </span>
                      </div>
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-300 text-slate-400 text-xs font-bold flex items-center justify-center shrink-0">
                        {stepNum}
                      </div>
                    )}

                    <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          isCurrent
                            ? "font-extrabold text-[#1D4ED8]"
                            : isCompleted
                              ? "font-semibold text-slate-800"
                              : "text-slate-400 font-medium"
                        }`}
                      >
                        {stageName}
                      </span>

                      {isCurrent && (
                        <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full shrink-0">
                          Actual
                        </span>
                      )}
                      {isCompleted && (
                        <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                          Listo
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ÚLTIMA NOTA DESTACADA CON FECHA Y HORA EXACTA */}
          {latestUpdate && (
            <section className="bg-white rounded-2xl border-l-4 border-l-[#1D4ED8] border border-slate-200 p-4 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1D4ED8]">
                  Última actualización del taller
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                  <Clock className="w-3 h-3" />
                  {formatExactDateTime(latestUpdate.created_at)}
                </span>
              </div>
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                {latestUpdate.note || `Avance en etapa: ${latestUpdate.stage_label}`}
              </p>
            </section>
          )}

          {/* GALERÍA CRONOLÓGICA DE EVIDENCIA FOTOGRÁFICA */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm text-slate-900">
                Evidencia fotográfica y bitácora
              </h2>
              {galleryItems.length > 0 && (
                <span className="text-xs font-semibold text-slate-500">
                  {galleryItems.length}{" "}
                  {galleryItems.length === 1 ? "foto" : "fotos"}
                </span>
              )}
            </div>

            {galleryItems.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {galleryItems.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setZoomed(false);
                      setLightboxPhoto({
                        url: item.url,
                        tag: item.tag,
                        caption: item.note || item.stageLabel,
                        date: formatExactDateTime(item.createdAt),
                      });
                    }}
                    className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 text-left active:scale-[0.99] transition"
                  >
                    <img
                      src={item.url}
                      alt={item.stageLabel}
                      className="w-full h-36 object-cover"
                    />
                    <span
                      className={`absolute top-2 left-2 text-[10px] font-extrabold px-2 py-0.5 rounded shadow-xs ${tagBadgeClasses(
                        item.tag
                      )}`}
                    >
                      {tagBadgeLabel(item.tag)}
                    </span>
                    <span className="absolute bottom-2 right-2 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center">
                      <ZoomIn className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Historial cronológico de movimientos */}
            <div className="space-y-2.5 pt-1">
              {updates.map((upd) => (
                <div
                  key={upd.id}
                  className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${tagBadgeClasses(
                          upd.photo_tag
                        )}`}
                      >
                        {tagBadgeLabel(upd.photo_tag)}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {upd.stage_label}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {formatExactDateTime(upd.created_at)}
                    </span>
                  </div>
                  {upd.note && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {upd.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* TARJETA DE SALDO (SOLO SI EL TALLER ACTIVÓ MOSTRAR SALDO) */}
          {vehicle.show_balance && Number(vehicle.total_amount) > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                <Receipt className="w-4 h-4 text-slate-500" />
                Resumen de cuenta
              </div>
              <div className="divide-y divide-slate-100 text-sm">
                <div className="py-1.5 flex items-center justify-between">
                  <span className="text-slate-500">Presupuesto total</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatMXN(vehicle.total_amount)}
                  </span>
                </div>
                <div className="py-1.5 flex items-center justify-between">
                  <span className="text-slate-500">Anticipo registrado</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    - {formatMXN(vehicle.deposit_amount)}
                  </span>
                </div>
                <div className="pt-2.5 flex items-center justify-between">
                  <span className="font-bold text-slate-900">Saldo al recoger</span>
                  <span className="font-mono font-extrabold text-base text-slate-900">
                    {formatMXN(balance)}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* UBICACIÓN DEL TALLER (SI LA CONFIGURÓ) */}
          {(workshop.address || resolvedMapsUrl) && (
            <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-extrabold text-sm text-slate-900">
                    Ubicación del taller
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
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir ubicación en Google Maps
                </a>
              )}
            </section>
          )}

          {/* PIE DISCRETO */}
          <footer className="pt-3 pb-4 text-center">
            <p className="text-[11px] text-slate-400 font-medium">
              Seguimiento en tiempo real · Tecnología Kualli Web
            </p>
          </footer>
        </main>
      </div>

      {/* BOTÓN FIJO VERDE WHATSAPP HACIA EL TALLER */}
      <div className="fixed bottom-0 inset-x-0 z-30 flex justify-center pointer-events-none px-4 pb-3 safe-bottom">
        <div className="w-full max-w-[428px] pointer-events-auto">
          <a
            href={workshopWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-[#16A34A] hover:bg-emerald-700 text-white font-extrabold text-sm sm:text-base py-3.5 px-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 active:scale-[0.98] transition truncate"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span className="truncate">¿Dudas? Escribir a {workshop.name}</span>
          </a>
        </div>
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
              <span className="text-xs text-slate-300 truncate">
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
