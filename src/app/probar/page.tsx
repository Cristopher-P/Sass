"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DEFAULT_STAGES_BY_GIRO, normalizePhone } from "@/lib/constants";
import { registerWorkshopTrial } from "@/lib/data-service";
import { GiroType } from "@/lib/types";

const GIRO_PILLS: { id: GiroType; label: string }[] = [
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

  const stages = DEFAULT_STAGES_BY_GIRO[giro];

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
          href="/login"
          className="text-sm font-medium text-[#6E6E73] hover:text-[#111111]"
        >
          Entrar
        </Link>
      </header>

      <main className="w-full max-w-sm mx-auto px-5 py-8 flex-1 flex flex-col justify-center">
        <div className="space-y-2 mb-7">
          <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">
            {paramName
              ? `Activa 7 días gratis para ${paramName}`
              : "Prueba 7 días gratis"}
          </h1>
          <p className="text-sm text-[#6E6E73]">
            Sin tarjeta. Tu espacio queda aislado y listo en segundos.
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
          {/* Selector de giro en 3 píldoras limpias */}
          <div>
            <span className="block text-xs font-medium text-[#6E6E73] mb-1.5">
              Giro del taller
            </span>
            <div
              role="radiogroup"
              aria-label="Giro del taller"
              className="grid grid-cols-3 gap-1.5 bg-[#F5F5F7] p-1 rounded-full"
            >
              {GIRO_PILLS.map((item) => {
                const active = giro === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setGiro(item.id)}
                    className={`py-2 px-2 rounded-full text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#111111] text-white"
                        : "text-[#6E6E73] hover:text-[#111111]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#6E6E73] mt-2 leading-relaxed">
              {stages.join(" · ")}
            </p>
          </div>

          <div>
            <label
              htmlFor="onboard-name"
              className="block text-xs font-medium text-[#6E6E73] mb-1"
            >
              Nombre del taller
            </label>
            <input
              id="onboard-name"
              type="text"
              required
              autoComplete="organization"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Taller Morales"
              className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
            />
          </div>

          <div>
            <label
              htmlFor="onboard-phone"
              className="block text-xs font-medium text-[#6E6E73] mb-1"
            >
              WhatsApp del taller
            </label>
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
              placeholder="10 dígitos"
              className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73] tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="onboard-pin"
              className="block text-xs font-medium text-[#6E6E73] mb-1"
            >
              PIN de acceso
            </label>
            <input
              id="onboard-pin"
              type="password"
              autoComplete="new-password"
              required
              minLength={4}
              maxLength={24}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="4 a 6 dígitos"
              className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="tactile-btn w-full bg-[#111111] text-white rounded-full py-3.5 text-sm font-medium disabled:opacity-50"
            >
              {loading ? "Creando cuenta..." : "Continuar"}
            </button>
          </div>
        </form>
      </main>

      <footer className="py-5 text-center text-xs text-[#6E6E73]">
        Kualli AutoTrack
      </footer>
    </div>
  );
}

export default function ProbarPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-svh bg-[#FFFFFF] text-[#6E6E73] flex items-center justify-center text-sm">
          Cargando...
        </div>
      }
    >
      <ProbarOnboardingForm />
    </Suspense>
  );
}
