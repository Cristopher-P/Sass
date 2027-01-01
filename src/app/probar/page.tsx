"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Lock, Phone, Shield, Sparkles, Store } from "lucide-react";
import { GIRO_LABELS, normalizePhone } from "@/lib/constants";
import { registerWorkshopTrial } from "@/lib/data-service";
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
    <main className="min-h-svh bg-[#0F172A] text-white flex flex-col justify-between px-4 py-5">
      <div className="w-full max-w-md mx-auto">
        <div className="flex items-center justify-between mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white py-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Inicio
          </Link>
          <Link
            href="/login"
            className="text-xs font-semibold text-blue-300 bg-blue-950/60 border border-blue-800/60 px-3 py-1.5 rounded-lg"
          >
            Ya tengo cuenta
          </Link>
        </div>

        <div className="bg-white text-[#0F172A] rounded-2xl p-5 sm:p-6 shadow-2xl border border-slate-200">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Prueba real 100% privada
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-snug">
            Activa la prueba gratuita de 7 días para{" "}
            <span className="text-[#1D4ED8]">{displayWorkshopName}</span> en 10 segundos (sin tarjeta)
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 mt-2">
            Tu espacio queda 100% aislado para tu taller, sin datos de relleno, listo para registrar tus órdenes reales y mandar avances por WhatsApp.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Nombre comercial de tu taller
              </label>
              <div className="relative">
                <Store className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Taller Automotriz Mendoza"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Giro principal (configura tus 4 etapas automáticas)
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
                          ? "bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-sm"
                          : "bg-slate-50 text-slate-700 border-slate-200"
                      }`}
                    >
                      {GIRO_LABELS[g]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                WhatsApp del taller (10 dígitos, será tu usuario)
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
                  placeholder="Ej. 4421234567"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Elige tu PIN de acceso (4 a 6 dígitos o contraseña)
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
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#16A34A] disabled:opacity-60 text-white font-bold text-base py-4 rounded-xl shadow-md active:scale-[0.99] transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5" />
              {loading ? "Creando espacio de tu taller..." : "Iniciar mis 7 días gratis ahora"}
            </button>
          </form>

          <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
            <Shield className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Tus órdenes y clientes nunca se cruzan con otros talleres.</span>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 mt-6">
        Kualli AutoTrack · Tecnología Kualli Web
      </p>
    </main>
  );
}

export default function ProbarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-svh bg-[#0F172A] text-white flex items-center justify-center text-sm">
          Cargando activación...
        </div>
      }
    >
      <ProbarOnboardingForm />
    </Suspense>
  );
}
