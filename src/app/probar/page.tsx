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
import {
  DEFAULT_STAGES_BY_GIRO,
  GIRO_LABELS,
  normalizePhone,
} from "@/lib/constants";
import { registerWorkshopTrial } from "@/lib/data-service";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";
import { GiroType } from "@/lib/types";

const GIRO_TABS: { id: GiroType; label: string }[] = [
  { id: "hojalateria", label: "Hojalatería" },
  { id: "detallado", label: "Detailing" },
  { id: "mecanica", label: "Mecánica" },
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
  const previewTitle = name.trim() || paramName || "Tu taller automotriz";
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
    <div className="min-h-svh bg-[#F1F5F9] text-slate-900 flex flex-col justify-between">
      {/* Header oscuro #0B1220 */}
      <header className="bg-[#0B1220] text-white border-b border-white/10 safe-top">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="tactile-btn inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kualli AutoTrack</span>
          </Link>

          <Link
            href="/login"
            className="tactile-btn text-xs sm:text-sm font-semibold text-slate-200 hover:text-white bg-[#162033] border border-white/10 px-3.5 py-2 rounded-lg"
          >
            Ya tengo cuenta
          </Link>
        </div>
      </header>

      {/* Split Layout en Desktop: Panel izquierdo #0B1220 + Tarjeta blanca derecha */}
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-[#CBD5E1] shadow-lg bg-white">
          {/* Panel izquierdo #0B1220: Vista previa viva del taller y sus 4 etapas */}
          <aside className="hidden lg:flex lg:col-span-5 bg-[#0B1220] text-white p-7 flex-col justify-between border-r border-white/10">
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-3 pb-5 border-b border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[#0284C7] text-white flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-bold text-lg text-white truncate">
                      {previewTitle}
                    </h2>
                    <p className="text-xs text-slate-400 truncate">
                      {GIRO_LABELS[giro]}
                    </p>
                  </div>
                </div>
                <LicensePlateBadge code="ORD-001" />
              </div>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    Checklist configurado para tu giro
                  </span>
                  <span className="text-[#38BDF8] font-semibold">4 etapas</span>
                </div>

                <div className="rounded-xl bg-[#162033] border border-white/10 p-4 space-y-3.5">
                  {activeStages.map((stageName, idx) => {
                    const step = idx + 1;
                    const isDone = step === 1;
                    const isCurrent = step === 2;
                    return (
                      <div key={`${giro}-${step}`} className="flex items-center gap-3">
                        {isDone ? (
                          <span className="w-6 h-6 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5 stroke-[2.75]" aria-hidden="true" />
                          </span>
                        ) : isCurrent ? (
                          <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {step}
                          </span>
                        ) : (
                          <span className="w-6 h-6 rounded-full bg-[#0B1220] border border-white/15 text-slate-400 text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                            {step}
                          </span>
                        )}

                        <span
                          className={`text-sm flex-1 truncate ${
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
                          <span className="text-[11px] font-semibold bg-[#0284C7]/20 text-[#38BDF8] border border-[#0284C7]/40 px-2 py-0.5 rounded-full shrink-0">
                            En proceso
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-5 border-t border-white/10 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
                <span>Espacio 100% aislado</span>
              </div>
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span>Instalable en celular</span>
              </div>
            </div>
          </aside>

          {/* Tarjeta blanca estructurada de registro a la derecha */}
          <section className="lg:col-span-7 p-6 sm:p-8 lg:p-10">
            <div className="space-y-1.5">
              <span className="inline-block text-xs font-semibold text-[#0369A1] bg-[#E0F2FE] px-2.5 py-1 rounded-full">
                Prueba gratuita de 7 días · Sin tarjeta
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 pt-1">
                Activa la cuenta de {displayWorkshopName} en 10 segundos
              </h1>
              <p className="text-sm text-slate-500 leading-relaxed">
                Tu taller arranca limpio, aislado y listo para registrar órdenes reales desde el celular o la computadora.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-[#DC2626]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Selector de giro */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Especialidad de tu taller
                </span>
                <div
                  role="radiogroup"
                  aria-label="Especialidad de tu taller"
                  className="grid grid-cols-3 gap-1.5 bg-[#F1F5F9] border border-[#CBD5E1] p-1 rounded-xl"
                >
                  {GIRO_TABS.map((item) => {
                    const active = giro === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setGiro(item.id)}
                        className={`tactile-btn py-2.5 px-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                          active
                            ? "bg-[#0B1220] text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tira compacta de etapas en móvil */}
                <div className="lg:hidden mt-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                    Etapas configuradas (personalizables después):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {activeStages.map((st, idx) => (
                      <div
                        key={`${giro}-m-${idx}`}
                        className="flex items-center gap-2 text-xs font-medium text-slate-800"
                      >
                        <span className="w-4 h-4 rounded-full bg-[#0284C7] text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{st}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="onboard-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nombre comercial del taller *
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
                    placeholder="Ej. Taller Automotriz Morales"
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="onboard-phone"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    WhatsApp del taller (10 dígitos) *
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
                      className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="onboard-pin"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    PIN de acceso (4 a 6 dígitos) *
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
                      className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="tactile-btn w-full bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 text-white font-semibold text-sm sm:text-base py-3.5 rounded-xl flex items-center justify-center gap-2"
                >
                  <span>
                    {loading
                      ? "Configurando tu taller..."
                      : "Activar mis 7 días gratis"}
                  </span>
                  {!loading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-slate-500">
        Kualli AutoTrack · Ingeniería Kualli Web
      </footer>
    </div>
  );
}

export default function ProbarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-svh bg-[#0B1220] text-slate-300 flex items-center justify-center text-sm">
          Cargando registro...
        </div>
      }
    >
      <ProbarOnboardingForm />
    </Suspense>
  );
}
