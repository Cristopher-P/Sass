"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  CalendarClock,
  Check,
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
import { PublicVehicleTracking } from "@/lib/types";

function formatShortDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export default function PublicVehicleTrackingPage() {
  const params = useParams<{ public_token: string }>();
  const token = params?.public_token || "";

  const [tracking, setTracking] = useState<PublicVehicleTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [lightboxPhoto, setLightboxPhoto] = useState<{
    url: string;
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
      <div className="min-h-svh bg-[#F1F5F9]">
        <div className="h-16 bg-[#0B1220]" />
        <div className="max-w-4xl mx-auto px-4 pt-5 space-y-4">
          <div className="h-28 rounded-xl bg-white border border-[#CBD5E1] animate-pulse" />
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 h-80 rounded-xl bg-white border border-[#CBD5E1] animate-pulse" />
            <div className="lg:col-span-5 h-56 rounded-xl bg-white border border-[#CBD5E1] animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !tracking) {
    return (
      <main className="min-h-svh bg-[#F1F5F9] flex items-center justify-center p-5">
        <div className="order-card max-w-sm w-full p-7 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            {loadError ? "Servicio no disponible" : "Orden no encontrada"}
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            {loadError ||
              "Verifica que el enlace compartido por tu taller esté completo."}
          </p>
        </div>
      </main>
    );
  }

  const { vehicle, workshop, updates } = tracking;
  const isDelivered = vehicle.order_status === "delivered";
  const isReady = vehicle.order_status === "ready" || vehicle.current_stage === 4;
  const balance = Math.max(
    0,
    Number(vehicle.total_amount) - Number(vehicle.deposit_amount)
  );

  const workshopWaMessage = `Hola ${workshop.name}, consulto por el seguimiento de mi ${vehicle.vehicle_name} (${vehicle.plate_or_folio}).`;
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

  const hasAccountCard =
    vehicle.show_balance && Number(vehicle.total_amount) > 0;
  const hasLocationCard = Boolean(workshop.address || resolvedMapsUrl);

  return (
    <div className="min-h-svh bg-[#F1F5F9] text-slate-900 flex flex-col">
      {/* Cabecera oscura #0B1220 con branding del taller + badge verde pulsante */}
      <header className="bg-[#0B1220] text-white border-b border-white/10 sticky top-0 z-30 safe-top">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {workshop.logo_url ? (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-9 h-9 rounded-lg object-cover bg-white border border-white/15 shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: workshop.accent_color || "#0284C7" }}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
              >
                {workshop.name.slice(0, 1).toUpperCase() || (
                  <Wrench className="w-4 h-4" aria-hidden="true" />
                )}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold text-sm sm:text-base text-white truncate">
                {workshop.name}
              </p>
              <p className="text-xs text-slate-400 truncate">
                Portal de orden de servicio
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Seguimiento en vivo</span>
          </span>
        </div>
      </header>

      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 lg:pb-14 flex-1 space-y-5">
        {/* Tarjeta principal del vehículo */}
        <section className="order-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  {vehicle.vehicle_name}
                </h1>
                <LicensePlateBadge code={vehicle.plate_or_folio} />
              </div>
              <p className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Cliente: <strong className="text-slate-800">{vehicle.client_name}</strong>
                </span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <CalendarClock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  {isDelivered
                    ? "Vehículo entregado"
                    : vehicle.estimated_delivery
                      ? `Entrega estimada: ${formatShortDateTime(
                          vehicle.estimated_delivery
                        )}`
                      : "Entrega por confirmar"}
                </span>
              </p>
            </div>

            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ${
                isDelivered || isReady
                  ? "bg-[#DCFCE7] text-[#15803D]"
                  : vehicle.current_stage === 1
                    ? "bg-[#FEF3C7] text-[#B45309]"
                    : "bg-[#E0F2FE] text-[#0369A1]"
              }`}
            >
              {isDelivered
                ? "Entregado"
                : workshop.stages[vehicle.current_stage - 1]}
            </span>
          </div>

          {/* Barra segmentada de 4 pasos */}
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((step) => {
              const stepDone =
                isDelivered || isReady || step < vehicle.current_stage;
              const stepActive =
                !isDelivered && !isReady && step === vehicle.current_stage;
              return (
                <div
                  key={step}
                  className={`h-2 rounded-full ${
                    stepDone
                      ? "bg-[#16A34A]"
                      : stepActive
                        ? "bg-[#0284C7]"
                        : "bg-[#E2E8F0]"
                  }`}
                />
              );
            })}
          </div>
        </section>

        {/* Layout 2 columnas en Desktop, 1 columna limpia en Móvil */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Línea de tiempo vertical conectada con fotos y notas integradas */}
          <section
            className={`${
              hasAccountCard || hasLocationCard ? "lg:col-span-7" : "lg:col-span-8"
            } order-card p-5`}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">
                Avance y evidencia fotográfica
              </h2>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                Paso {vehicle.current_stage} de 4
              </span>
            </div>

            <div className="relative pl-1">
              {workshop.stages.map((stageName, index) => {
                const stepNum = (index + 1) as 1 | 2 | 3 | 4;
                const isLast = index === workshop.stages.length - 1;

                const isStageCompleted =
                  isDelivered ||
                  (vehicle.current_stage === 4 && stepNum <= 4) ||
                  stepNum < vehicle.current_stage;
                const isStageCurrent =
                  !isDelivered &&
                  vehicle.current_stage < 4 &&
                  stepNum === vehicle.current_stage;
                const isReached = isStageCompleted || isStageCurrent;

                const stageUpdates = updates.filter(
                  (u) => u.stage_index === stepNum
                );
                const latestTime = stageUpdates[0]?.created_at;
                const latestNote = stageUpdates
                  .map((u) => u.note?.trim())
                  .find(Boolean);
                const photosWithMeta = stageUpdates.flatMap((u) =>
                  Array.isArray(u.photos)
                    ? u.photos.map((url) => ({
                        url,
                        caption: u.note?.trim() || stageName,
                        date: formatShortDateTime(u.created_at),
                      }))
                    : []
                );

                return (
                  <div
                    key={stepNum}
                    className="relative flex items-start gap-3.5 pb-6 last:pb-0"
                  >
                    {/* Línea vertical conectada */}
                    {!isLast && (
                      <span
                        className={`absolute left-3.5 top-7 -bottom-0.5 w-[2px] -translate-x-1/2 ${
                          isStageCompleted ? "bg-[#16A34A]" : "bg-slate-200"
                        }`}
                      />
                    )}

                    {/* Nodo circular */}
                    {isStageCompleted ? (
                      <div className="relative z-10 w-7 h-7 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                        <Check className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                      </div>
                    ) : isStageCurrent ? (
                      <div className="relative z-10 w-7 h-7 rounded-full bg-[#0284C7] text-white ring-4 ring-[#E0F2FE] flex items-center justify-center shrink-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
                      </div>
                    ) : (
                      <div className="relative z-10 w-7 h-7 rounded-full bg-slate-100 border-2 border-slate-300 text-slate-400 text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {stepNum}
                      </div>
                    )}

                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3
                            className={`text-[15px] leading-snug ${
                              isReached
                                ? "font-bold text-slate-900"
                                : "font-medium text-slate-400"
                            }`}
                          >
                            {stageName}
                          </h3>
                          {isStageCurrent && (
                            <span className="text-[11px] font-semibold bg-[#E0F2FE] text-[#0369A1] px-2 py-0.5 rounded-full">
                              En proceso
                            </span>
                          )}
                        </div>

                        {isReached && latestTime && (
                          <span className="text-xs text-slate-400 tabular-nums">
                            {formatShortDateTime(latestTime)}
                          </span>
                        )}
                      </div>

                      {isReached && latestNote && (
                        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed bg-[#F8FAFC] border border-slate-200/80 rounded-lg px-3 py-2">
                          {latestNote}
                        </p>
                      )}

                      {isReached && photosWithMeta.length > 0 && (
                        <div
                          className={`mt-3 grid gap-2.5 ${
                            photosWithMeta.length === 1 ? "grid-cols-1" : "grid-cols-2"
                          }`}
                        >
                          {photosWithMeta.map((photo, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              onClick={() => {
                                setZoomed(false);
                                setLightboxPhoto(photo);
                              }}
                              className="tactile-btn group relative block overflow-hidden rounded-xl border border-[#CBD5E1] bg-slate-900 text-left"
                            >
                              <img
                                src={photo.url}
                                alt={`${stageName} ${pIdx + 1}`}
                                className={`w-full object-cover ${
                                  photosWithMeta.length === 1
                                    ? "h-52 sm:h-60"
                                    : "h-36 sm:h-40"
                                }`}
                              />
                              <span className="absolute bottom-2 right-2 w-8 h-8 rounded-lg bg-slate-950/75 text-white flex items-center justify-center">
                                <ZoomIn className="w-4 h-4" aria-hidden="true" />
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Columna derecha: Desglose financiero + Ubicación + Contacto en Desktop */}
          <aside
            className={`${
              hasAccountCard || hasLocationCard ? "lg:col-span-5" : "lg:col-span-4"
            } space-y-4`}
          >
            {hasAccountCard && (
              <section className="order-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-900 inline-flex items-center gap-1.5">
                    <Receipt className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                    <span>Resumen de cuenta</span>
                  </h2>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      balance > 0
                        ? "bg-[#FEF3C7] text-[#B45309]"
                        : "bg-[#DCFCE7] text-[#15803D]"
                    }`}
                  >
                    {balance > 0 ? "Saldo pendiente" : "Liquidado"}
                  </span>
                </div>

                <div className="space-y-2 text-sm tabular-nums pt-1">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Presupuesto</span>
                    <span className="font-semibold text-slate-900">
                      {formatMXN(vehicle.total_amount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Anticipo</span>
                    <span className="font-semibold text-[#15803D]">
                      - {formatMXN(vehicle.deposit_amount)}
                    </span>
                  </div>
                  <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
                    <span className="font-bold text-slate-900">Saldo al recoger</span>
                    <span className="text-xl font-extrabold text-slate-900">
                      {formatMXN(balance)}
                    </span>
                  </div>
                </div>
              </section>
            )}

            {hasLocationCard && (
              <section className="order-card p-5 space-y-3">
                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="w-4 h-4 text-[#0284C7] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-900">
                      Ubicación del taller
                    </h2>
                    {workshop.address && (
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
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
                    className="tactile-btn w-full rounded-xl bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] py-2.5 px-3 text-xs font-semibold text-slate-800 inline-flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>Abrir en Google Maps</span>
                  </a>
                )}
              </section>
            )}

            {/* Botón de WhatsApp en Desktop */}
            <div className="hidden lg:block order-card p-4 space-y-2.5">
              <p className="text-xs text-slate-500">
                ¿Tienes alguna duda sobre tu vehículo?
              </p>
              <a
                href={workshopWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn w-full bg-[#16A34A] hover:bg-[#15803D] text-white rounded-xl py-3 px-4 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Escribir a {workshop.name} por WhatsApp
                </span>
              </a>
            </div>
          </aside>
        </div>

        <footer className="pt-4 text-center">
          <p className="text-xs text-slate-400 font-medium">
            Seguimiento en tiempo real · Tecnología Kualli Web
          </p>
        </footer>
      </main>

      {/* Barra inferior fija en Móvil */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#CBD5E1] safe-bottom">
        <div className="max-w-md mx-auto px-4 pt-2.5">
          <a
            href={workshopWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile-btn w-full bg-[#16A34A] hover:bg-[#15803D] text-white rounded-xl py-3.5 px-4 text-sm font-semibold flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              Escribir a {workshop.name} por WhatsApp
            </span>
          </a>
        </div>
      </div>

      {/* Lightbox pantalla completa con zoom */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col justify-between safe-top safe-bottom"
        >
          <div className="p-4 flex items-center justify-between text-white">
            <span className="text-xs text-slate-300 tabular-nums">
              {lightboxPhoto.date}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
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
                className="w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center"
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
              className={`transition-transform duration-200 rounded-xl ${
                zoomed
                  ? "scale-175 cursor-zoom-out max-w-none"
                  : "max-w-full max-h-[76dvh] object-contain"
              }`}
            />
          </div>

          <div className="p-4 text-center text-xs text-slate-300">
            <p>{lightboxPhoto.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
