"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
    <div className="min-h-svh bg-[#FFFFFF] text-[#111111] flex flex-col justify-between">
      <header className="max-w-sm w-full mx-auto px-5 pt-6 safe-top flex items-center justify-between">
        <Link
          href="/"
          className="tactile-btn -ml-2 px-2 py-1.5 rounded-full inline-flex items-center gap-1.5 text-sm text-[#6E6E73] hover:text-[#111111]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Inicio</span>
        </Link>
        <Link
          href="/probar"
          className="text-sm font-medium text-[#6E6E73] hover:text-[#111111]"
        >
          7 días gratis
        </Link>
      </header>

      <main className="w-full max-w-sm mx-auto px-5 py-8 flex-1 flex flex-col justify-center">
        <div className="space-y-1.5 mb-7">
          <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">
            Entrar a mi taller
          </h1>
          <p className="text-sm text-[#6E6E73]">
            Ingresa con tu número de WhatsApp y tu PIN.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#111111]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-phone"
              className="block text-xs font-medium text-[#6E6E73] mb-1"
            >
              WhatsApp del taller
            </label>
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
              placeholder="10 dígitos"
              className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73] tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="login-pin"
              className="block text-xs font-medium text-[#6E6E73] mb-1"
            >
              PIN de acceso
            </label>
            <input
              id="login-pin"
              type="password"
              autoComplete="current-password"
              required
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Tu PIN"
              className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="tactile-btn w-full bg-[#111111] text-white rounded-full py-3.5 text-sm font-medium disabled:opacity-50"
            >
              {loading ? "Entrando..." : "Continuar"}
            </button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-[#EFEFEF] flex items-center justify-between text-xs text-[#6E6E73]">
          <span>¿Olvidaste tu PIN?</span>
          <a
            href={`https://wa.me/52${KUALLI_SALES_WHATSAPP}?text=${encodeURIComponent(
              "Hola Kualli Web, necesito recuperar el PIN de mi taller en Kualli AutoTrack."
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#111111] font-medium underline underline-offset-4"
          >
            Recuperar por WhatsApp
          </a>
        </div>
      </main>

      <footer className="py-5 text-center text-xs text-[#6E6E73]">
        Kualli AutoTrack
      </footer>
    </div>
  );
}
