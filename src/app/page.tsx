"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";

const SAMPLE_STAGES = [
  {
    step: 1,
    name: "Recibido e inspección",
    time: "09:15",
    note: "Recepción registrada con fotos iniciales.",
    hasPhoto: true,
  },
  {
    step: 2,
    name: "Lavado y descontaminado",
    time: "11:40",
    note: "",
    hasPhoto: false,
  },
  {
    step: 3,
    name: "Pulido y cerámico",
    time: "15:20",
    note: "Aplicación de recubrimiento cerámico terminada.",
    hasPhoto: false,
  },
  {
    step: 4,
    name: "Listo para entrega",
    time: "17:45",
    note: "",
    hasPhoto: false,
  },
] as const;

export default function HomePage() {
  const [completedUpTo, setCompletedUpTo] = useState<number>(2);

  function handleToggleDemo(step: number) {
    if (step === completedUpTo && step > 1) {
      setCompletedUpTo(step - 1);
    } else {
      setCompletedUpTo(step);
    }
  }

  return (
    <div className="min-h-svh bg-[#FFFFFF] text-[#111111] flex flex-col justify-between">
      {/* Header minimalista */}
      <header className="w-full safe-top">
        <div className="max-w-xl mx-auto px-6 pt-6 pb-2 flex items-center justify-between">
          <span className="text-base font-semibold tracking-tight text-[#111111]">
            Kualli AutoTrack
          </span>
          <Link
            href="/login"
            className="text-sm font-medium text-[#6E6E73] hover:text-[#111111] py-1.5 px-2 -mr-2"
          >
            Entrar
          </Link>
        </div>
      </header>

      {/* Contenido centrado con aire */}
      <main className="w-full max-w-xl mx-auto px-6 py-10 sm:py-14 space-y-10">
        <section className="space-y-4">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] leading-[1.15]">
            El avance de cada auto en tu taller, en un solo toque.
          </h1>
          <p className="text-base text-[#6E6E73] leading-relaxed">
            Marca la etapa desde tu celular y comparte el seguimiento con fotos por WhatsApp a tu cliente, sin llamadas ni formularios largos.
          </p>
          <div className="pt-2">
            <Link
              href="/probar"
              className="tactile-btn inline-flex items-center justify-center bg-[#111111] text-white rounded-full px-6 py-3.5 text-sm font-medium"
            >
              Probar 7 días gratis
            </Link>
          </div>
        </section>

        {/* Mini-lista interactiva de 4 etapas */}
        <section aria-label="Ejemplo interactivo" className="pt-2">
          <div className="flex items-baseline justify-between pb-3">
            <div>
              <p className="text-base font-semibold tracking-tight text-[#111111]">
                Toyota GR86 · Gris
              </p>
              <p className="text-xs text-[#6E6E73] mt-0.5">
                QRO-860-R · Toca una etapa para probar
              </p>
            </div>
            <span className="text-xs text-[#16A34A] font-medium inline-flex items-center gap-1">
              <span>Guardado</span>
              <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
            </span>
          </div>

          <div className="border-t border-[#EFEFEF]">
            {SAMPLE_STAGES.map((st) => {
              const isChecked = st.step <= completedUpTo;
              return (
                <button
                  key={st.step}
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => handleToggleDemo(st.step)}
                  className="w-full py-3.5 border-b border-[#EFEFEF] flex items-start gap-3.5 text-left"
                >
                  <span
                    className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isChecked
                        ? st.step === 4
                          ? "bg-[#16A34A] text-white"
                          : "bg-[#111111] text-white"
                        : "border-[1.5px] border-[#D1D1D6] bg-[#FFFFFF]"
                    }`}
                  >
                    {isChecked && (
                      <Check
                        className="w-3.5 h-3.5 text-white stroke-[2.75]"
                        aria-hidden="true"
                      />
                    )}
                  </span>

                  <span className="flex-1 min-w-0">
                    <span className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-[15px] ${
                          isChecked
                            ? "font-medium text-[#111111]"
                            : "font-normal text-[#6E6E73]"
                        }`}
                      >
                        {st.name}
                      </span>
                      {isChecked && (
                        <span className="text-xs text-[#6E6E73] tabular-nums">
                          {st.time}
                        </span>
                      )}
                    </span>

                    {isChecked && st.note && (
                      <span className="block text-sm text-[#6E6E73] mt-1">
                        {st.note}
                      </span>
                    )}

                    {isChecked && st.hasPhoto && (
                      <span className="mt-2 inline-flex items-center gap-2">
                        <img
                          src="/images/ceramic-studio.jpg"
                          alt="Evidencia del vehículo"
                          className="w-11 h-11 rounded-lg object-cover bg-[#F5F5F7]"
                        />
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 flex items-center justify-between text-xs text-[#6E6E73]">
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
              <span>Tu cliente ve este mismo avance desde su enlace</span>
            </span>
            <span className="tabular-nums">{completedUpTo} de 4</span>
          </div>
        </section>
      </main>

      <footer className="w-full">
        <div className="max-w-xl mx-auto px-6 py-6 flex items-center justify-between text-xs text-[#6E6E73] border-t border-[#EFEFEF]">
          <span>Kualli AutoTrack</span>
          <Link href="/admin" className="hover:text-[#111111] transition-colors">
            Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
