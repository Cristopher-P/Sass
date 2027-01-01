"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Lock,
  Phone,
  ShieldCheck,
  Smartphone,
  Store,
} from "lucide-react";
import { DEFAULT_STAGES_BY_GIRO, GIRO_LABELS, normalizePhone } from "@/lib/constants";
import { registerWorkshopTrial } from "@/lib/data-service";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";
import { GiroType } from "@/lib/types";

function ProbarOnboardingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const paramName = (searchParams.get("n") || "").trim();
  const paramTel = normalizePhone(searchParams.get("tel") || "");
  const rawGiro = (searchParams.get("giro") || "").toLowerCase().trim();
  const initialGiro: GiroType =
    rawGiro === "detallado" || rawGiro === "mecanica" || rawGiro === "hojalateria"
      ? rawGiro
      : "hojalateria";

  const [name, setName] = useState(paramName);
  const [phone, setPhone] = useState(paramTel);
  const [giro, setGiro] = useState<GiroType>(initialGiro);
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayWorkshopName = name.trim() || paramName || "tu taller";
  const previewTitle = name.trim() || paramName || "ESTUDIO AUTOMOTRIZ";
  const activeStages = DEFAULT_STAGES_BY_GIRO[giro];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await registerWorkshopTrial({
        name,
        phone,
        pin,
        giro,
      });
      router.push("/taller");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al activar tu prueba.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-svh bg-[#0B0E13] led-tunnel-grid text-white flex flex-col justify-between">
      {/* Riel superior de navegación */}
      <header className="w-full border-b border-white/12 bg-[#0B0E13]/95 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="tactile-btn min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="font-display tracking-wide text-base uppercase">
              Kualli AutoTrack
            </span>
          </Link>
          <Link
            href="/login"
            className="tactile-btn min-h-[44px] inline-flex items-center text-xs sm:text-sm font-semibold text-white bg-[#131822] hover:bg-white/10 border border-white/15 px-3.5 rounded-md shrink-0"
          >
            Ya tengo cuenta
          </Link>
        </div>
      </header>

      {/* Consola arquitectónica dividida (cero tarjetas flotantes genéricas) */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 lg:py-12">
        <div className="grid lg:grid-cols-12 border border-white/15 rounded-md overflow-hidden bg-[#131822]">
          {/* BAHÍA IZQUIERDA (Desktop): Ficha técnica viva de las 4 etapas del taller */}
          <aside className="hidden lg:flex lg:col-span-5 bg-[#0B0E13] border-r border-white/12 flex-col justify-between">
            <div className="p-7 space-y-6">
              <div className="flex items-start justify-between gap-3 pb-5 border-b border-white/12">
                <div className="min-w-0">
                  <h2 className="font-display font-extrabold text-2xl tracking-wide uppercase text-white truncate">
                    {previewTitle}
                  </h2>
                  <p className="text-xs font-semibold text-slate-400 mt-0.5">
                    {GIRO_LABELS[giro]}
                  </p>
                </div>
                <LicensePlateBadge value="BAHÍA-01" inverted />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs border-b border-white/10 pb-2">
                  <span className="font-semibold text-slate-300">
                    Línea de custodia configurada
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    04 ETAPAS
                  </span>
                </div>

                {/* Riel continuo de custodia que se actualiza al cambiar giro */}
                <div className="relative pl-1 pt-1">
                  {activeStages.map((stageName, idx) => {
                    const step = idx + 1;
                    const isDone = step === 1;
                    const isCurrent = step === 2;
                    const isLast = idx === activeStages.length - 1;

                    return (
                      <div
                        key={`${giro}-${step}`}
                        className="relative flex items-start gap-3.5 pb-5 last:pb-0"
                      >
                        {!isLast && (
                          <span
                            className={`absolute left-3 top-6 -bottom-0.5 w-[2px] -translate-x-1/2 ${
                              isDone ? "bg-[#16A34A]" : "bg-white/15"
                            }`}
                          />
                        )}
                        {isDone ? (
                          <span className="relative z-10 w-6 h-6 rounded-[4px] bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
                          </span>
                        ) : isCurrent ? (
                          <span className="relative z-10 w-6 h-6 rounded-[4px] bg-[#DC2626] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {step}
                          </span>
                        ) : (
                          <span className="relative z-10 w-6 h-6 rounded-[4px] bg-[#131822] border border-white/20 text-slate-400 font-mono text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                            {step}
                          </span>
                        )}

                        <div className="pt-0.5 min-w-0 flex-1 flex items-center justify-between gap-2">
                          <span
                            className={`text-sm ${
                              isCurrent
                                ? "font-bold text-white"
                                : isDone
                                  ? "font-medium text-slate-300"
                                  : "text-slate-400"
                            }`}
                          >
                            {stageName}
                          </span>
                          {isCurrent && (
                            <span className="font-mono text-[10px] font-bold text-red-300 bg-[#DC2626]/20 border border-[#DC2626]/40 px-2 py-0.5 rounded-[4px]">
                              EN BAHÍA
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tira de especificaciones técnicas al pie de la bahía */}
            <div className="grid grid-cols-2 divide-x divide-white/12 border-t border-white/12 bg-[#131822] text-xs text-slate-300">
              <div className="px-4 py-3.5 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Base aislada RLS</span>
              </div>
              <div className="px-4 py-3.5 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
                <span>PWA nativa móvil</span>
              </div>
            </div>
          </aside>

          {/* PLANCHA DERECHA: Formulario industrial limpio */}
          <section className="lg:col-span-7 bg-white text-[#0B0E13] p-5 sm:p-8 lg:p-10">
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.1rem] font-extrabold tracking-tight text-[#0B0E13] leading-[1.1]">
              Activa la prueba gratuita de 7 días para {displayWorkshopName} en 10 segundos (sin tarjeta)
            </h1>

            <p className="text-sm text-slate-600 mt-2.5 leading-relaxed max-w-xl">
              Tu taller obtiene su propio piso digital aislado, sin órdenes prefabricadas, listo para recibir vehículos reales y enviar custodia fotográfica por WhatsApp.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-md bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-800 font-semibold"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="onboard-name"
                  className="block text-xs font-bold text-[#0B0E13] mb-1.5"
                >
                  Nombre comercial del estudio o taller
                </label>
                <div className="relative">
                  <Store
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="onboard-name"
                    type="text"
                    required
                    autoComplete="organization"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. BlackLabel Detailing & PPF"
                    className="w-full pl-10 pr-3.5 py-3 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-[#0B0E13] mb-1.5">
                  Especialidad de piso
                </span>
                <div
                  role="radiogroup"
                  aria-label="Especialidad de piso"
                  className="grid grid-cols-3 border border-slate-300 rounded-md overflow-hidden divide-x divide-slate-300 bg-[#F8FAFC]"
                >
                  {(["hojalateria", "detallado", "mecanica"] as GiroType[]).map((g) => {
                    const active = giro === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setGiro(g)}
                        className={`tactile-btn relative px-2 py-3 text-xs font-bold text-center leading-tight min-h-[46px] flex items-center justify-center ${
                          active
                            ? "bg-[#0B0E13] text-white"
                            : "text-slate-700 hover:bg-slate-200/60"
                        }`}
                      >
                        <span>{GIRO_LABELS[g]}</span>
                        {active && (
                          <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#DC2626]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Tira móvil con las 4 etapas exactas sin truncamiento */}
                <div className="lg:hidden mt-2.5 rounded-md bg-[#ECEEF2] border border-slate-300 px-3.5 py-2.5">
                  <p className="text-[11px] font-bold text-slate-600 mb-1.5">
                    Tus 4 estaciones de servicio (personalizables en Ajustes):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {activeStages.map((st, idx) => (
                      <div
                        key={`${giro}-m-${idx}`}
                        className="flex items-center gap-2 text-xs text-[#0B0E13] font-semibold"
                      >
                        <span className="w-4 h-4 rounded-[3px] bg-[#0B0E13] text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{st}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="onboard-phone"
                    className="block text-xs font-bold text-[#0B0E13] mb-1.5"
                  >
                    WhatsApp del taller (10 dígitos)
                  </label>
                  <div className="relative">
                    <Phone
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="onboard-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) =>
                        setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                      }
                      placeholder="4421234567"
                      className="w-full pl-10 pr-3.5 py-3 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold tabular-nums focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="onboard-pin"
                    className="block text-xs font-bold text-[#0B0E13] mb-1.5"
                  >
                    PIN de acceso (4 a 6 dígitos)
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="onboard-pin"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={4}
                      maxLength={24}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Mínimo 4 dígitos"
                      className="w-full pl-10 pr-3.5 py-3 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold focus:bg-white transition"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 text-white font-display font-bold uppercase tracking-wider text-lg py-4 rounded-md flex items-center justify-center gap-2 min-h-[52px]"
              >
                <span>
                  {loading
                    ? "Habilitando bahía del taller..."
                    : "Activar mis 7 días gratis ahora"}
                </span>
                {!loading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              </button>
            </form>
          </section>
        </div>
      </main>

      <footer className="w-full border-t border-white/12 py-4 px-4 text-center text-xs text-slate-400">
        Kualli AutoTrack · Ingeniería Kualli Web
      </footer>
    </div>
  );
}

export default function ProbarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-svh bg-[#0B0E13] text-slate-300 flex items-center justify-center text-sm">
          Cargando consola de activación...
        </div>
      }
    >
      <ProbarOnboardingForm />
    </Suspense>
  );
}
