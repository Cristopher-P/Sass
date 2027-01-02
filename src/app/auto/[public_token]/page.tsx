"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Check,
  MapPin,
  MessageCircle,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { getPublicVehicleByToken } from "@/lib/data-service";
import { formatMXN, normalizePhone } from "@/lib/constants";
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
            err instanceof Error ? err.message : "Error de conexión."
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
      <div className="min-h-svh bg-[#FFFFFF] max-w-md mx-auto px-6 pt-8 space-y-6">
        <div className="h-4 w-32 rounded-lg bg-[#F5F5F7] animate-pulse" />
        <div className="space-y-2">
          <div className="h-7 w-60 rounded-lg bg-[#F5F5F7] animate-pulse" />
          <div className="h-4 w-44 rounded-lg bg-[#F5F5F7] animate-pulse" />
        </div>
        <div className="space-y-4 pt-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 rounded-xl bg-[#F5F5F7]/70 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError || !tracking) {
    return (
      <main className="min-h-svh bg-[#FFFFFF] flex items-center justify-center px-6">
        <div className="w-full max-w-xs text-center space-y-2">
          <h1 className="text-lg font-semibold tracking-tight text-[#111111]">
            {loadError ? "No disponible" : "Enlace no encontrado"}
          </h1>
          <p className="text-sm text-[#6E6E73] leading-relaxed">
            {loadError ||
              "Verifica que el enlace enviado por tu taller esté completo."}
          </p>
        </div>
      </main>
    );
  }

  const { vehicle, workshop, updates } = tracking;
  const isDelivered = vehicle.order_status === "delivered";
  const completedUpTo = isDelivered ? 4 : vehicle.current_stage;
  const balance = Math.max(
    0,
    Number(vehicle.total_amount) - Number(vehicle.deposit_amount)
  );

  const workshopWaMessage = `Hola ${workshop.name}, consulto por el avance de mi ${vehicle.vehicle_name} (${vehicle.plate_or_folio}).`;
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

  const deliveryText = isDelivered
    ? "Entregado"
    : vehicle.estimated_delivery
      ? `Entrega estimada: ${formatShortDateTime(vehicle.estimated_delivery)}`
      : "En seguimiento";

  return (
    <div className="min-h-svh bg-[#FFFFFF] text-[#111111]">
      <main className="max-w-md mx-auto px-6 pt-7 pb-28 safe-top">
        {/* Identidad del taller y vehículo */}
        <header className="pb-6">
          <div className="flex items-center gap-2.5 mb-3">
            {workshop.logo_url && (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-7 h-7 rounded-lg object-cover bg-[#F5F5F7] shrink-0"
              />
            )}
            <span className="text-sm font-medium text-[#6E6E73] truncate">
              {workshop.name}
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[#111111] leading-snug">
            {vehicle.vehicle_name}
          </h1>
          <p className="text-sm text-[#6E6E73] mt-1 tabular-nums">
            {vehicle.plate_or_folio} · {deliveryText}
          </p>
        </header>

        {/* Lista vertical limpia de las 4 etapas */}
        <section aria-label="Avance del vehículo" className="border-t border-[#EFEFEF]">
          {workshop.stages.map((stageName, index) => {
            const stepNum = (index + 1) as 1 | 2 | 3 | 4;
            const isCompleted = stepNum <= completedUpTo;

            const stageUpdates = updates.filter((u) => u.stage_index === stepNum);
            const latestTime = stageUpdates[0]?.created_at;
            const notesForStage = stageUpdates
              .map((u) => u.note?.trim())
              .filter(Boolean);
            const latestNote = notesForStage[0];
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
                className="py-4 border-b border-[#EFEFEF] flex items-start gap-3.5"
              >
                {/* Indicador circular limpio */}
                <div
                  className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                    isCompleted
                      ? stepNum === 4
                        ? "bg-[#16A34A] text-white"
                        : "bg-[#111111] text-white"
                      : "border-[1.5px] border-[#D1D1D6] bg-[#FFFFFF]"
                  }`}
                >
                  {isCompleted && (
                    <Check
                      className="w-3.5 h-3.5 text-white stroke-[2.75]"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2
                      className={`text-[15px] leading-snug ${
                        isCompleted
                          ? "font-medium text-[#111111]"
                          : "font-normal text-[#6E6E73]"
                      }`}
                    >
                      {stageName}
                    </h2>
                    {isCompleted && latestTime && (
                      <span className="text-xs text-[#6E6E73] tabular-nums shrink-0">
                        {formatShortDateTime(latestTime)}
                      </span>
                    )}
                  </div>

                  {isCompleted && latestNote && (
                    <p className="text-sm text-[#6E6E73] mt-1.5 leading-relaxed">
                      {latestNote}
                    </p>
                  )}

                  {isCompleted && photosWithMeta.length > 0 && (
                    <div
                      className={`mt-3 grid gap-2 ${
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
                          className="tactile-btn relative block overflow-hidden rounded-xl bg-[#F5F5F7] text-left"
                        >
                          <img
                            src={photo.url}
                            alt={`${stageName} ${pIdx + 1}`}
                            className={`w-full object-cover ${
                              photosWithMeta.length === 1 ? "h-48" : "h-32"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Cuenta discreta (solo si show_balance está activo y hay monto) */}
        {vehicle.show_balance && Number(vehicle.total_amount) > 0 && (
          <section className="py-5 border-b border-[#EFEFEF] space-y-2 text-sm tabular-nums">
            <div className="flex items-center justify-between text-[#6E6E73]">
              <span>Total</span>
              <span className="text-[#111111]">{formatMXN(vehicle.total_amount)}</span>
            </div>
            <div className="flex items-center justify-between text-[#6E6E73]">
              <span>Anticipo</span>
              <span className="text-[#111111]">{formatMXN(vehicle.deposit_amount)}</span>
            </div>
            <div className="flex items-center justify-between pt-1 font-semibold text-[#111111]">
              <span>Restante</span>
              <span>{formatMXN(balance)}</span>
            </div>
          </section>
        )}

        {/* Ubicación discreta */}
        {(workshop.address || resolvedMapsUrl) && (
          <section className="py-5 flex items-start justify-between gap-4 text-sm">
            <div className="flex items-start gap-2 text-[#6E6E73] min-w-0">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="leading-relaxed">
                {workshop.address || workshop.name}
              </span>
            </div>
            {resolvedMapsUrl && (
              <a
                href={resolvedMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#111111] font-medium underline underline-offset-4 shrink-0"
              >
                Ver mapa
              </a>
            )}
          </section>
        )}

        <footer className="pt-6 text-center">
          <p className="text-xs text-[#6E6E73]">
            Seguimiento en vivo · Kualli AutoTrack
          </p>
        </footer>
      </main>

      {/* Barra fija inferior con fondo blanco translúcido */}
      <div className="frosted-bar fixed bottom-0 inset-x-0 z-30 backdrop-blur-md bg-white/90 border-t border-[#EFEFEF] safe-bottom">
        <div className="max-w-md mx-auto px-6 pt-3">
          <a
            href={workshopWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile-btn w-full bg-[#111111] text-white rounded-full py-3.5 px-5 text-sm font-medium flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
            <span className="truncate">Escribir a {workshop.name} por WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Lightbox pantalla completa con zoom */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between safe-top safe-bottom"
        >
          <div className="p-4 flex items-center justify-between text-white">
            <span className="text-xs text-white/70 tabular-nums">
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

          <div className="p-4 text-center text-xs text-white/80">
            <p>{lightboxPhoto.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
