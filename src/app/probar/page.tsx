"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  Lock,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Wrench,
} from "lucide-react";
import { DEFAULT_STAGES_BY_GIRO, GIRO_LABELS, normalizePhone } from "@/lib/constants";
import { registerWorkshopTrial } from "@/lib/data-service";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";
import { GiroType } from "@/lib/types";

const GIRO_OPTIONS: {
  id: GiroType;
  shortLabel: string;
  bayPlate: string;
  sampleUnit: string;
  icon: typeof Wrench;
}[] = [
  {
    id: "detallado",
    shortLabel: "Detailing / PPF",
    bayPlate: "PPF-911-K",
    sampleUnit: "Porsche 911 Carrera · Negro Jet",
    icon: Sparkles,
  },
  {
    id: "hojalateria",
    shortLabel: "Hojalatería",
    bayPlate: "UKD-482-A",
    sampleUnit: "Mazda CX-30 2024 · Gris Polimetal",
    icon: Camera,
  },
  {
    id: "mecanica",
    shortLabel: "Mecánica",
    bayPlate: "QRO-340-M",
    sampleUnit: "Audi S3 Quattro · Blanco Glaciar",
    icon: Wrench,
  },
];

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
  const previewTitle = name.trim() || paramName || "BAHÍA AUTOMOTRIZ";
  const activeStages = DEFAULT_STAGES_BY_GIRO[giro];
  const currentGiroMeta =
    GIRO_OPTIONS.find((item) => item.id === giro) || GIRO_OPTIONS[1];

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
    <div className="min-h-svh bg-[#0B0E13] led-tunnel-grid text-white flex flex-col justify-between overflow-x-clip">
      {/* Riel superior idéntico a src/app/page.tsx */}
      <header className="w-full border-b border-white/12 bg-[#0B0E13]/95 sticky top-0 z-30 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
            <span className="w-7 h-7 rounded-[4px] bg-[#DC2626] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0">
              K
            </span>
            <div className="flex items-baseline gap-3 min-w-0">
              <span className="font-display font-extrabold tracking-wider uppercase text-lg text-white truncate group-hover:text-slate-200">
                Kualli AutoTrack
              </span>
              <span className="hidden md:inline text-xs text-slate-400 truncate">
                Detailing · PPF · Hojalatería · Mecánica
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="tactile-btn min-h-[44px] inline-flex items-center text-xs sm:text-sm font-semibold text-slate-200 bg-[#131822] hover:bg-white/10 border border-white/15 px-3.5 rounded-md whitespace-nowrap"
            >
              <span className="sm:hidden">Ya tengo cuenta</span>
              <span className="hidden sm:inline">Entrar a mi taller</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Layout asimétrico 2 columnas en desktop (5 / 7) y compacto en móvil */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 lg:py-12 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* IZQUIERDA (5 cols): Expediente de Bahía en vivo (#131822) — visible en desktop y versión compacta en móvil */}
          <aside className="lg:col-span-5 min-w-0 order-2 lg:order-1">
            <div className="rounded-md border border-white/15 bg-[#131822] overflow-hidden">
              {/* Cabezal técnico del expediente */}
              <div className="bg-[#0B0E13] px-4 py-2.5 border-b border-white/12 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] sm:text-[11px] font-bold text-slate-300 tracking-wide truncate">
                  VISTA PREVIA EN VIVO · EXPEDIENTE DE BAHÍA
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-[4px] shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>RLS aislado</span>
                </span>
              </div>

              {/* Identidad del taller en tiempo real + matrícula */}
              <div className="p-4 sm:p-5 border-b border-white/12 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#DC2626] block">
                    {GIRO_LABELS[giro]}
                  </span>
                  <h2 className="font-display font-extrabold text-2xl sm:text-[1.7rem] tracking-wide uppercase text-white leading-tight truncate mt-0.5">
                    {previewTitle}
                  </h2>
                  <p className="text-xs text-slate-400 truncate mt-1">
                    Orden muestra: {currentGiroMeta.sampleUnit}
                  </p>
                </div>
                <LicensePlateBadge value={currentGiroMeta.bayPlate} inverted />
              </div>

              {/* Barra LED de 4 celdas */}
              <div className="px-4 sm:px-5 pt-4 pb-2">
                <div className="flex items-center justify-between text-[11px] mb-2">
                  <span className="font-mono font-bold text-slate-300 uppercase">
                    4 estaciones configuradas para tu piso
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">02/04</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 rounded-[2px] ${
                        idx === 0
                          ? "bg-[#16A34A]"
                          : idx === 1
                            ? "bg-[#DC2626]"
                            : "bg-white/15"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Estaciones reales del giro elegido: compacto 2x2 en móvil, riel vertical en desktop */}
              <div className="p-4 sm:p-5 pt-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 lg:gap-0">
                  {activeStages.map((stageName, idx) => {
                    const step = idx + 1;
                    const isDone = step === 1;
                    const isCurrent = step === 2;
                    const isLast = idx === activeStages.length - 1;

                    return (
                      <div
                        key={`${giro}-${step}`}
                        className="relative flex items-center lg:items-start gap-3 rounded-[4px] lg:rounded-none bg-[#0B0E13]/60 lg:bg-transparent border border-white/10 lg:border-0 px-3 py-2.5 lg:px-0 lg:py-0 lg:pb-4 lg:last:pb-0"
                      >
                        {!isLast && (
                          <span
                            className={`hidden lg:block absolute left-3 top-6 -bottom-0.5 w-[2px] -translate-x-1/2 ${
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
                            0{step}
                          </span>
                        ) : (
                          <span className="relative z-10 w-6 h-6 rounded-[4px] bg-[#0B0E13] border border-white/20 text-slate-400 font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                            0{step}
                          </span>
                        )}

                        <div className="min-w-0 flex-1 flex items-center justify-between gap-2 lg:pt-0.5">
                          <span
                            className={`text-xs sm:text-sm truncate ${
                              isCurrent
                                ? "font-bold text-white"
                                : isDone
                                  ? "font-medium text-slate-200"
                                  : "text-slate-400"
                            }`}
                          >
                            {stageName}
                          </span>
                          {isCurrent && (
                            <span className="font-mono text-[10px] font-bold text-red-300 bg-[#DC2626]/20 border border-[#DC2626]/40 px-1.5 py-0.5 rounded-[3px] shrink-0">
                              ACTIVA
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pie técnico de garantías */}
              <div className="grid grid-cols-2 divide-x divide-white/12 border-t border-white/12 bg-[#0B0E13] text-xs text-slate-300">
                <div className="px-3.5 py-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">Cero cruce entre talleres</span>
                </div>
                <div className="px-3.5 py-3 flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
                  <span className="truncate">Editable en Ajustes</span>
                </div>
              </div>
            </div>
          </aside>

          {/* DERECHA (7 cols): Formulario técnico de alta rápida en #131822 */}
          <section className="lg:col-span-7 min-w-0 order-1 lg:order-2 rounded-md border border-white/15 bg-[#131822] overflow-hidden">
            <div className="bg-[#0B0E13] px-5 sm:px-7 py-3 border-b border-white/12 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold text-[#DC2626] tracking-wider uppercase">
                ACTIVACIÓN INMEDIATA · 7 DÍAS GRATIS
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                SIN TARJETA · ARRANQUE LIMPIO
              </span>
            </div>

            <div className="p-5 sm:p-7 lg:p-8 space-y-6">
              <div className="space-y-2">
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white leading-[1.02]">
                  Activa la bahía digital de{" "}
                  <span className="text-red-400">{displayWorkshopName}</span> en 10 segundos
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Confirma tu especialidad, WhatsApp de atención y un PIN de acceso. Tu piso inicia limpio y 100% aislado para recibir autos reales hoy mismo.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-md bg-red-950/80 border border-red-500/50 px-4 py-3 text-sm text-red-200 font-semibold"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Selector de Giro nítido */}
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-200 mb-2">
                    01 · Especialidad principal del taller
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Especialidad de piso"
                    className="grid grid-cols-3 border border-white/20 rounded-md overflow-hidden divide-x divide-white/15 bg-[#0B0E13]"
                  >
                    {GIRO_OPTIONS.map((opt) => {
                      const active = giro === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setGiro(opt.id)}
                          className={`tactile-btn relative px-2 py-3 text-center min-h-[54px] flex flex-col items-center justify-center gap-1 transition ${
                            active
                              ? "bg-white text-[#0B0E13]"
                              : "text-slate-300 hover:bg-white/5"
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 ${
                              active ? "text-[#DC2626]" : "text-slate-400"
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-[11px] sm:text-xs font-bold leading-tight">
                            {opt.shortLabel}
                          </span>
                          {active && (
                            <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#DC2626]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Nombre comercial */}
                <div>
                  <label
                    htmlFor="onboard-name"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-200 mb-1.5"
                  >
                    02 · Nombre comercial del estudio o taller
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
                      className="w-full pl-10 pr-3.5 py-3 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 font-semibold focus:border-white transition min-h-[48px]"
                    />
                  </div>
                </div>

                {/* WhatsApp + PIN */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="onboard-phone"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-200 mb-1.5"
                    >
                      03 · WhatsApp del taller (10 dígitos)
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
                        className="w-full pl-10 pr-3.5 py-3 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 font-semibold tabular-nums focus:border-white transition min-h-[48px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="onboard-pin"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-200 mb-1.5"
                    >
                      04 · PIN de acceso (4 a 6 dígitos)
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
                        className="w-full pl-10 pr-3.5 py-3 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 font-semibold focus:border-white transition min-h-[48px]"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 text-white font-display font-bold uppercase tracking-wider text-lg py-4 rounded-md flex items-center justify-center gap-2 min-h-[54px]"
                >
                  <span>
                    {loading
                      ? "Habilitando bahía del taller..."
                      : "Activar mis 7 días gratis ahora"}
                  </span>
                  {!loading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full border-t border-white/12 bg-[#0B0E13]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>Kualli AutoTrack · Ingeniería Kualli Web</span>
          </span>
          <Link href="/login" className="text-slate-300 hover:text-white font-semibold">
            ¿Ya registraste tu taller? Entrar aquí
          </Link>
        </div>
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
