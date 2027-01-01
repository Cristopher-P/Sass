"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, KeyRound, Phone } from "lucide-react";
import { loginWorkshop } from "@/lib/data-service";
import { KUALLI_SALES_WHATSAPP } from "@/lib/constants";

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
    <div className="min-h-svh bg-[#090D16] text-white flex flex-col justify-between">
      <header className="w-full border-b border-white/10">
        <div className="max-w-md mx-auto px-4 h-15 flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-white transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Inicio</span>
          </Link>
          <Link
            href="/probar"
            className="text-xs font-semibold text-slate-200 bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 px-3 py-1.5 rounded-lg transition shrink-0"
          >
            Probar 7 días gratis
          </Link>
        </div>
      </header>

      <main className="w-full max-w-md mx-auto px-4 py-8">
        <div className="bg-white text-[#0F172A] rounded-2xl p-6 sm:p-7 border border-slate-200">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Entrar a mi taller
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Ingresa con el WhatsApp registrado de tu taller y tu PIN.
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
                PIN o contraseña
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Tu PIN de acceso"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-semibold focus:bg-white transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0F172A] hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-base py-3.5 rounded-xl active:scale-[0.99] transition flex items-center justify-center gap-2 mt-1"
            >
              <span>{loading ? "Verificando acceso..." : "Abrir panel del taller"}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>¿Olvidaste tu PIN?</span>
            <a
              href={`https://wa.me/52${KUALLI_SALES_WHATSAPP}?text=${encodeURIComponent(
                "Hola Kualli Web, necesito ayuda para recuperar el PIN de mi taller en Kualli AutoTrack."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0F172A] underline underline-offset-4"
            >
              Solicitar reseteo por WhatsApp
            </a>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-white/10 py-4 px-4 text-center text-xs text-slate-400">
        Kualli AutoTrack · Tecnología Kualli Web
      </footer>
    </div>
  );
}
