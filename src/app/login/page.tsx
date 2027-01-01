"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, KeyRound, MessageCircle, Phone, ShieldCheck } from "lucide-react";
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
    <div className="min-h-svh bg-[#0B0E13] led-tunnel-grid text-white flex flex-col justify-between overflow-x-clip">
      {/* Header idéntico a page.tsx */}
      <header className="w-full border-b border-white/12 bg-[#0B0E13]/95 sticky top-0 z-30 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
            <span className="w-7 h-7 rounded-[4px] bg-[#DC2626] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0">
              K
            </span>
            <span className="font-display font-extrabold tracking-wider uppercase text-lg text-white truncate group-hover:text-slate-200">
              Kualli AutoTrack
            </span>
          </Link>

          <Link
            href="/probar"
            className="tactile-btn min-h-[44px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-display font-bold uppercase tracking-wider bg-[#DC2626] hover:bg-red-700 text-white px-3.5 sm:px-4 rounded-md whitespace-nowrap shrink-0"
          >
            <span>Probar 7 días gratis</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="w-full max-w-md mx-auto px-4 py-8 sm:py-12 flex-1 flex items-center">
        <div className="w-full rounded-md overflow-hidden border border-white/15 bg-[#131822]">
          {/* Cabezal troquelado oscuro con insignia roja K */}
          <div className="bg-[#0B0E13] px-5 sm:px-6 py-4 border-b border-white/12 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-[4px] bg-[#DC2626] text-white font-display font-extrabold text-lg flex items-center justify-center shrink-0">
                K
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white leading-none truncate">
                  Acceso al Taller
                </h1>
                <p className="text-xs text-slate-400 mt-1 truncate">
                  Piso operativo aislado por taller
                </p>
              </div>
            </div>
            <LicensePlateBadge value="CONTROL" inverted />
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-md bg-red-950/80 border border-red-500/50 px-3.5 py-2.5 text-sm text-red-200 font-semibold"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-phone"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-200 mb-1.5"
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
                    className="w-full pl-10 pr-3.5 py-3 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 font-semibold tabular-nums focus:border-white transition min-h-[48px]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-pin"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-200 mb-1.5"
                >
                  PIN o contraseña de acceso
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
                    placeholder="Tu PIN de 4 a 6 dígitos"
                    className="w-full pl-10 pr-3.5 py-3 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 font-semibold focus:border-white transition min-h-[48px]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 text-white font-display font-bold uppercase tracking-wider text-lg py-3.5 rounded-md flex items-center justify-center gap-2 min-h-[50px]"
              >
                <span>{loading ? "Verificando credenciales..." : "Entrar al piso del taller"}</span>
                {!loading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              </button>
            </form>

            {/* Accesos directos a prueba 7 días y recuperación de PIN */}
            <div className="pt-4 border-t border-white/12 space-y-3">
              <Link
                href="/probar"
                className="tactile-btn w-full min-h-[44px] rounded-md bg-[#0B0E13] hover:bg-white/5 border border-white/15 px-4 py-2.5 text-xs font-bold text-white flex items-center justify-between"
              >
                <span>¿Taller nuevo? Activa 7 días gratis</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#DC2626]" aria-hidden="true" />
              </Link>

              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span>¿Olvidaste tu PIN?</span>
                <a
                  href={`https://wa.me/52${KUALLI_SALES_WHATSAPP}?text=${encodeURIComponent(
                    "Hola Kualli Web, necesito recuperar el PIN de mi taller en Kualli AutoTrack."
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-emerald-400 hover:text-emerald-300"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Recuperar por WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-white/12 bg-[#0B0E13]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
          <span>Kualli AutoTrack · Ingeniería Kualli Web</span>
        </div>
      </footer>
    </div>
  );
}
