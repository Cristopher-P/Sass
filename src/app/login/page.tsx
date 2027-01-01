"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, KeyRound, Phone } from "lucide-react";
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
    <div className="min-h-svh bg-[#0B0E13] led-tunnel-grid text-white flex flex-col justify-between">
      <header className="w-full border-b border-white/12 bg-[#0B0E13]/95 safe-top">
        <div className="max-w-md mx-auto px-4 h-15 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="tactile-btn min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Inicio</span>
          </Link>
          <Link
            href="/probar"
            className="tactile-btn min-h-[44px] inline-flex items-center text-xs font-bold text-white bg-[#DC2626] hover:bg-red-700 px-3.5 rounded-md shrink-0"
          >
            Probar 7 días gratis
          </Link>
        </div>
      </header>

      <main className="w-full max-w-md mx-auto px-4 py-8">
        <div className="rounded-md overflow-hidden border border-white/15 bg-white text-[#0B0E13]">
          {/* Cabezal troquelado oscuro */}
          <div className="bg-[#131822] text-white px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white leading-none">
                Acceso a Piso de Taller
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Consola operativa aislada
              </p>
            </div>
            <LicensePlateBadge value="CONTROL" inverted />
          </div>

          <div className="p-6 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-md bg-red-50 border border-red-300 px-3.5 py-2.5 text-sm text-red-800 font-semibold"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-phone"
                  className="block text-xs font-bold text-[#0B0E13] mb-1.5"
                >
                  WhatsApp registrado (10 dígitos)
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
                    className="w-full pl-10 pr-3.5 py-3 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold tabular-nums focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-pin"
                  className="block text-xs font-bold text-[#0B0E13] mb-1.5"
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
                    className="w-full pl-10 pr-3.5 py-3 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold focus:bg-white transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="tactile-btn w-full bg-[#0B0E13] hover:bg-slate-800 disabled:opacity-60 text-white font-display font-bold uppercase tracking-wider text-lg py-3.5 rounded-md flex items-center justify-center gap-2 min-h-[48px]"
              >
                <span>{loading ? "Verificando..." : "Abrir piso de mi taller"}</span>
                {!loading && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-600">
              <span>¿Olvidaste tu PIN?</span>
              <a
                href={`https://wa.me/52${KUALLI_SALES_WHATSAPP}?text=${encodeURIComponent(
                  "Hola Kualli Web, necesito recuperar el PIN de mi taller en Kualli AutoTrack."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#0B0E13] underline underline-offset-4"
              >
                Soporte por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-white/12 py-4 px-4 text-center text-xs text-slate-400">
        Kualli AutoTrack · Ingeniería Kualli Web
      </footer>
    </div>
  );
}
