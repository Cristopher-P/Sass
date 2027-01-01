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
  Wrench,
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
  const previewTitle = name.trim() || paramName || "Tu Taller Automotriz";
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
    <div className="min-h-svh bg-[#090D16] text-white flex flex-col justify-between">
      {/* Barra superior compacta en 1 sola línea */}
      <header className="w-full border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-white transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kualli AutoTrack</span>
          </Link>
          <Link
            href="/login"
            className="text-xs sm:text-sm font-semibold text-slate-200 bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 px-3.5 py-1.5 rounded-lg transition shrink-0"
          >
            Ya tengo cuenta
          </Link>
        </div>
      </header>

      {/* Split Layout en Desktop (lg:grid-cols-12) */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 lg:py-10 grid lg:grid-cols-12 gap-8 items-start">
        {/* COLUMNA IZQUIERDA (Desktop): Vista previa viva de configuración del taller */}
        <aside className="hidden lg:flex lg:col-span-5 flex-col gap-5 sticky top-10">
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-6 space-y-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-base text-white truncate">
                    {previewTitle}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {GIRO_LABELS[giro]}
                  </p>
                </div>
              </div>
              <LicensePlateBadge value="ORD-001" darkSurface />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="font-semibold">Flujo configurado para tus clientes</span>
                <span className="text-slate-400 tabular-nums">4 etapas</span>
              </div>

              {/* Timeline vertical conectado que cambia en vivo según el giro */}
              <div className="relative pl-1 pt-1 space-y-0">
                {activeStages.map((stageName, idx) => {
                  const step = idx + 1;
                  const isDone = step === 1;
                  const isCurrent = step === 2;
                  const isLast = idx === activeStages.length - 1;

                  return (
                    <div key={`${giro}-${step}`} className="relative flex items-start gap-3.5 pb-4 last:pb-0">
                      {!isLast && (
                        <span
                          className={`absolute left-3.5 top-7 -bottom-0.5 w-0.5 -translate-x-1/2 ${
                            isDone ? "bg-[#16A34A]" : "bg-white/12"
                          }`}
                        />
                      )}
                      {isDone ? (
                        <span className="relative z-10 w-7 h-7 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                        </span>
                      ) : isCurrent ? (
                        <span className="relative z-10 w-7 h-7 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center shrink-0 ring-4 ring-[#2563EB]/20 tabular-nums">
                          {step}
                        </span>
                      ) : (
                        <span className="relative z-10 w-7 h-7 rounded-full bg-white/[0.05] border border-white/15 text-slate-400 text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                          {step}
                        </span>
                      )}

                      <div className="pt-1 min-w-0 flex-1 flex items-center justify-between gap-2">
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
                          <span className="text-[11px] font-semibold text-blue-300 bg-[#2563EB]/20 border border-[#2563EB]/40 px-2 py-0.5 rounded-full">
                            En curso
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Base aislada por taller</span>
              </div>
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Instalable en celular</span>
              </div>
            </div>
          </div>
        </aside>

        {/* COLUMNA DERECHA: Formulario limpio de activación */}
        <section className="lg:col-span-7">
          <div className="bg-white text-[#0F172A] rounded-2xl p-5 sm:p-7 border border-slate-200">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A] leading-snug">
              Activa la prueba gratuita de 7 días para {displayWorkshopName} en 10 segundos (sin tarjeta)
            </h1>

            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Tu panel arranca limpio y privado para tu taller, listo para registrar órdenes reales y compartir avances por WhatsApp.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nombre comercial del taller
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Taller Automotriz Mendoza"
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-medium focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Especialidad principal
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["hojalateria", "detallado", "mecanica"] as GiroType[]).map((g) => {
                    const active = giro === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGiro(g)}
                        className={`px-2.5 py-2.5 rounded-xl border text-xs font-bold transition text-center leading-tight ${
                          active
                            ? "bg-[#2563EB] text-white border-[#2563EB]"
                            : "bg-[#F8FAFC] text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        {GIRO_LABELS[g]}
                      </button>
                    );
                  })}
                </div>

                {/* Tira compacta móvil con las 4 etapas resultantes (100% legible sin truncar) */}
                <div className="lg:hidden mt-2.5 rounded-xl bg-[#F4F5F7] border border-slate-200 px-3 py-2.5">
                  <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                    Tus 4 etapas configuradas (editables después):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {activeStages.map((st, idx) => (
                      <div
                        key={`${giro}-m-${idx}`}
                        className="flex items-center gap-2 text-xs text-slate-800 font-medium"
                      >
                        <span className="w-4 h-4 rounded-full bg-[#0F172A] text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{st}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    WhatsApp del taller (10 dígitos)
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="4421234567"
                      className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-semibold tabular-nums focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    PIN de acceso (4 a 6 dígitos)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={4}
                      maxLength={24}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="Mínimo 4 dígitos"
                      className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-semibold focus:bg-white transition"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-base py-4 rounded-xl active:scale-[0.99] transition flex items-center justify-center gap-2 mt-2"
              >
                <span>
                  {loading ? "Creando espacio del taller..." : "Iniciar mis 7 días gratis ahora"}
                </span>
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="w-full border-t border-white/10 py-4 px-4 text-center text-xs text-slate-400">
        Kualli AutoTrack · Tecnología Kualli Web
      </footer>
    </div>
  );
}

export default function ProbarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-svh bg-[#090D16] text-slate-300 flex items-center justify-center text-sm">
          Cargando configuración...
        </div>
      }
    >
      <ProbarOnboardingForm />
    </Suspense>
  );
}
