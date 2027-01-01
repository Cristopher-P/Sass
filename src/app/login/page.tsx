"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, KeyRound, LogIn, Phone } from "lucide-react";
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
    <main className="min-h-svh bg-[#0F172A] text-white flex flex-col justify-between px-4 py-5">
      <div className="w-full max-w-md mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-300 hover:text-white py-1"
          >
            <ArrowLeft className="w-4 h-4" />
            Inicio
          </Link>
          <Link
            href="/probar"
            className="text-xs font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded-lg"
          >
            Probar 7 días gratis
          </Link>
        </div>

        <div className="bg-white text-[#0F172A] rounded-2xl p-5 sm:p-6 shadow-2xl border border-slate-200">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] text-white font-bold flex items-center justify-center">
              K
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 leading-tight">
                Entrar a mi taller
              </h1>
              <p className="text-xs text-slate-500">Panel privado Kualli AutoTrack</p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                WhatsApp registrado (10 dígitos)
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
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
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
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1D4ED8] disabled:opacity-60 text-white font-bold text-base py-3.5 rounded-xl shadow-md active:scale-[0.99] transition flex items-center justify-center gap-2"
            >
              <LogIn className="w-5 h-5" />
              {loading ? "Verificando acceso..." : "Abrir panel de mi taller"}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <span>¿Olvidaste tu PIN?</span>
            <a
              href={`https://wa.me/52${KUALLI_SALES_WHATSAPP}?text=${encodeURIComponent(
                "Hola Kualli Web, necesito ayuda para recuperar el PIN de mi taller en Kualli AutoTrack."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 hover:underline"
            >
              Solicitar reseteo por WhatsApp
            </a>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500 mt-6">
        Kualli AutoTrack · Tecnología Kualli Web
      </p>
    </main>
  );
}
