"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, KeyRound, Phone, Wrench } from "lucide-react";
import { loginWorkshop } from "@/lib/data-service";
import { KUALLI_SALES_WHATSAPP } from "@/lib/constants";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await loginWorkshop(phone, pin);
      router.push("/taller");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-svh bg-[#0B1220] text-white flex flex-col justify-between">
      <header className="border-b border-white/10 safe-top">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="tactile-btn inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Inicio</span>
          </Link>

          <Link
            href="/probar"
            className="tactile-btn text-xs font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white px-3.5 py-2 rounded-lg"
          >
            Probar 7 días gratis
          </Link>
        </div>
      </header>

      <main className="w-full max-w-md mx-auto px-4 py-8 flex-1 flex items-center">
        {/* Tarjeta blanca enmarcada sobre fondo #0B1220 */}
        <div className="w-full rounded-2xl overflow-hidden bg-white text-slate-900 border border-white/15 shadow-2xl">
          <div className="bg-[#162033] text-white px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-[#0284C7] text-white flex items-center justify-center shrink-0">
                <Wrench className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h1 className="font-bold text-lg text-white leading-snug truncate">
                  Entrar a mi taller
                </h1>
                <p className="text-xs text-slate-400 truncate">
                  Kualli AutoTrack
                </p>
              </div>
            </div>
            <LicensePlateBadge code="ACCESO" />
          </div>

          <div className="p-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm font-medium text-[#DC2626]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  WhatsApp del taller (10 dígitos)
                </label>
                <div className="relative">
                  <Phone
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="login-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="username"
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
                  htmlFor="login-pin"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  PIN o contraseña
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="login-pin"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Tu PIN de acceso"
                    className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="tactile-btn w-full bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 text-white font-semibold text-sm sm:text-base py-3.5 rounded-xl flex items-center justify-center gap-2"
              >
                <span>{loading ? "Verificando..." : "Abrir panel del taller"}</span>
                {!loading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>¿Olvidaste tu PIN?</span>
              <a
                href={`https://wa.me/52${KUALLI_SALES_WHATSAPP}?text=${encodeURIComponent(
                  "Hola Kualli Web, necesito recuperar el PIN de mi taller en Kualli AutoTrack."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#0284C7] hover:underline"
              >
                Soporte por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        Kualli AutoTrack · Ingeniería Kualli Web
      </footer>
    </div>
  );
}
