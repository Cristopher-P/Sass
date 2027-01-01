"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  Clock,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";

const DEMO_STAGES = [
  {
    step: 1,
    name: "Recepción e inventario LED",
    tag: "ANTES / Recepción",
    time: "09:15",
    note: "Inspección de carrocería bajo hexágonos LED completada. Lectura de pintura registrada en bahía 01.",
    waPreview:
      "Hola Alejandro, recibimos tu Toyota GR86 (QRO-860-R) en Recepción e inventario LED. Sigue las fotos en vivo.",
  },
  {
    step: 2,
    name: "Descontaminado y corrección",
    tag: "AVANCE",
    time: "12:40",
    note: "Descontaminado férrico y corrección de brillo de dos pasos terminados sobre cofre, toldo y costados.",
    waPreview:
      "Hola Alejandro, actualizamos tu Toyota GR86 (QRO-860-R) a la etapa: Descontaminado y corrección.",
  },
  {
    step: 3,
    name: "Recubrimiento cerámico / PPF",
    tag: "AVANCE",
    time: "16:20",
    note: "Aplicando segunda capa de cerámico grafeno 9H sobre cofre y fascias en cabina libre de polvo.",
    waPreview:
      "Hola Alejandro, tu Toyota GR86 (QRO-860-R) entró a: Recubrimiento cerámico / PPF. Mira la evidencia en vivo.",
  },
  {
    step: 4,
    name: "Curado final y listo entrega",
    tag: "LISTO",
    time: "18:30",
    note: "Curado verificado e inspección final aprobada sin hologramas. Tu unidad está lista para entrega.",
    waPreview:
      "Hola Alejandro, tu Toyota GR86 (QRO-860-R) está LISTO para entrega en nuestra bahía.",
  },
] as const;

export default function HomePage() {
  const [activeStageIdx, setActiveStageIdx] = useState(2);
  const currentDemo = DEMO_STAGES[activeStageIdx];

  return (
    <div className="min-h-svh bg-[#0B0E13] text-white flex flex-col justify-between overflow-x-clip">
      {/* Riel superior de instrumentación en 1 sola línea con objetivos táctiles >=44px */}
      <header className="w-full border-b border-white/12 bg-[#0B0E13]/95 sticky top-0 z-30 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-[4px] bg-[#DC2626] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0">
              K
            </span>
            <div className="flex items-baseline gap-3 min-w-0">
              <span className="font-display font-extrabold tracking-wider uppercase text-lg text-white truncate">
                Kualli AutoTrack
              </span>
              <span className="hidden md:inline text-xs text-slate-400 truncate">
                Detailing · PPF · Hojalatería · Mecánica
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="tactile-btn min-h-[44px] inline-flex items-center text-xs sm:text-sm font-semibold text-slate-200 bg-[#131822] hover:bg-white/10 border border-white/15 px-3.5 rounded-md whitespace-nowrap"
            >
              <span className="sm:hidden">Entrar</span>
              <span className="hidden sm:inline">Entrar a mi taller</span>
            </Link>
            <Link
              href="/probar"
              className="tactile-btn hidden sm:inline-flex min-h-[44px] items-center gap-1.5 text-xs sm:text-sm font-display font-bold uppercase tracking-wider bg-[#DC2626] hover:bg-red-700 text-white px-4 rounded-md whitespace-nowrap"
            >
              <span>7 días gratis</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* PRIMER VIEWPORT: Bahía LED + Expediente de Custodia Interactivo */}
      <main className="w-full">
        <section className="led-tunnel-grid border-b border-white/12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Izquierda: Tesis y acción directa (min-w-0 evita desborde de CSS Grid en móvil) */}
            <div className="lg:col-span-6 min-w-0 space-y-6">
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.55rem] font-extrabold uppercase tracking-[-0.015em] leading-[0.98] text-white">
                Cada auto en tu bahía con su propia bitácora fotográfica en vivo.
              </h1>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
                Construido para estudios de Detailing, PPF y Cerámico, cabinas de Hojalatería y Pintura y talleres de Mecánica en México. Abre la orden en 15 segundos desde tu celular y comparte evidencia real por WhatsApp sin interrumpir al piso.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  href="/probar"
                  className="tactile-btn inline-flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-base sm:text-lg px-5 sm:px-6 py-3.5 rounded-md min-h-[52px] text-center"
                >
                  <span>Probar 7 días gratis en mi taller</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="tactile-btn inline-flex items-center justify-center gap-2 bg-[#131822] hover:bg-white/10 border border-white/15 text-slate-100 font-semibold text-base px-5 py-3.5 rounded-md min-h-[52px] text-center"
                >
                  Ya tengo cuenta
                </Link>
              </div>

              {/* Regla técnica de 3 métricas reales */}
              <div className="grid grid-cols-3 divide-x divide-white/12 border-t border-white/12 pt-5">
                <div className="pr-2.5 sm:pr-3">
                  <span className="font-display font-extrabold text-2xl sm:text-3xl text-white block leading-none tabular-nums">
                    15 SEG
                  </span>
                  <span className="text-xs text-slate-400 mt-1 block">
                    Alta en recepción
                  </span>
                </div>
                <div className="px-2.5 sm:px-3">
                  <span className="font-display font-extrabold text-2xl sm:text-3xl text-white block leading-none tabular-nums">
                    &lt;150 KB
                  </span>
                  <span className="text-xs text-slate-400 mt-1 block">
                    Compresión WebP 4G
                  </span>
                </div>
                <div className="pl-2.5 sm:pl-3">
                  <span className="font-display font-extrabold text-2xl sm:text-3xl text-emerald-400 block leading-none tabular-nums">
                    100% RLS
                  </span>
                  <span className="text-xs text-slate-400 mt-1 block">
                    Piso aislado por taller
                  </span>
                </div>
              </div>
            </div>

            {/* Derecha: Expediente de Custodia Interactivo (min-w-0 garantiza ajuste exacto a 390px) */}
            <div className="lg:col-span-6 min-w-0">
              <div className="rounded-md border border-white/20 bg-[#131822] overflow-hidden">
                <div className="bg-[#0B0E13] px-3.5 sm:px-4 py-2.5 border-b border-white/12 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] sm:text-[11px] font-bold text-slate-300 tracking-wide truncate">
                    DEMO INTERACTIVA · TOCA UNA ETAPA
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-[4px] shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Vista cliente</span>
                  </span>
                </div>

                {/* Selector interactivo de las 4 estaciones (>=44px) */}
                <div
                  role="tablist"
                  aria-label="Simulador de etapas del vehículo"
                  className="grid grid-cols-4 divide-x divide-white/12 border-b border-white/12 bg-[#131822]"
                >
                  {DEMO_STAGES.map((st, i) => {
                    const isSelected = i === activeStageIdx;
                    const isDone = i < activeStageIdx;
                    return (
                      <button
                        key={st.step}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveStageIdx(i)}
                        className={`tactile-btn relative py-2.5 px-1.5 text-center min-h-[48px] transition min-w-0 ${
                          isSelected
                            ? "bg-white text-[#0B0E13]"
                            : "text-slate-300 hover:bg-white/5"
                        }`}
                      >
                        <span className="font-mono text-[11px] font-bold inline-flex items-center justify-center gap-0.5 tabular-nums">
                          {isDone && (
                            <Check
                              className="w-3 h-3 text-[#16A34A] stroke-[3]"
                              aria-hidden="true"
                            />
                          )}
                          <span>0{st.step}</span>
                        </span>
                        <span className="text-[10px] font-bold block truncate">
                          {st.step === 1
                            ? "Recepción"
                            : st.step === 2
                              ? "Corrección"
                              : st.step === 3
                                ? "Cerámico"
                                : "Entrega"}
                        </span>
                        {isSelected && (
                          <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#DC2626]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Cuerpo del expediente que ve el dueño del auto */}
                <div className="bg-white text-[#0B0E13]">
                  <div className="px-3.5 sm:px-4 py-3.5 bg-[#0B0E13] text-white flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="font-display font-extrabold text-lg sm:text-xl uppercase tracking-wide leading-none truncate">
                        Toyota GR86 2024 · Gris Grafito
                      </p>
                      <p className="text-xs text-slate-400 mt-1 truncate">
                        BlackLabel Studio · Titular: Alejandro Mora
                      </p>
                    </div>
                    <LicensePlateBadge value="QRO-860-R" inverted />
                  </div>

                  {/* Fotografía real del estudio cerámico */}
                  <div className="relative h-46 sm:h-54 w-full bg-[#0B0E13] border-b border-slate-200">
                    <img
                      src="/images/ceramic-studio.jpg"
                      alt={`Toyota GR86 en etapa ${currentDemo.name}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span
                        className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-[3px] text-white ${
                          currentDemo.tag === "LISTO"
                            ? "bg-[#15803D]"
                            : currentDemo.tag === "AVANCE"
                              ? "bg-[#DC2626]"
                              : "bg-[#0B0E13]"
                        }`}
                      >
                        {currentDemo.tag}
                      </span>
                    </div>
                    <span className="absolute bottom-2.5 right-2.5 bg-[#0B0E13]/85 text-white font-mono text-[11px] px-2 py-0.5 rounded-[3px] inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {currentDemo.time} h
                    </span>
                  </div>

                  {/* Barra LED de 4 celdas + nota técnica */}
                  <div className="p-3.5 sm:p-4 space-y-3">
                    <div className="grid grid-cols-4 gap-1.5">
                      {DEMO_STAGES.map((st, i) => (
                        <div
                          key={st.step}
                          className={`h-1.5 rounded-[2px] ${
                            i < activeStageIdx
                              ? "bg-[#16A34A]"
                              : i === activeStageIdx
                                ? "bg-[#DC2626]"
                                : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-display font-extrabold uppercase text-base text-[#0B0E13]">
                        Etapa {currentDemo.step}/4 · {currentDemo.name}
                      </p>
                      <span className="text-xs font-bold text-[#0B0E13] tabular-nums shrink-0">
                        Saldo: $6,500 MXN
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {currentDemo.note}
                    </p>

                    {/* Vista previa del aviso automático de WhatsApp sin desbordar jamás en móvil */}
                    <div className="rounded-md bg-[#ECEEF2] border border-slate-300 px-3 py-2 flex items-start gap-2.5 text-xs min-w-0">
                      <MessageCircle
                        className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="text-slate-700 font-medium leading-snug line-clamp-2 break-words min-w-0">
                        {currentDemo.waPreview}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEGUNDA BANDA: Libro Mayor de Operación en Piso + Evidencia real de Cabina de Pintura */}
        <section className="bg-[#131822] border-b border-white/12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
            <div className="grid lg:grid-cols-12 gap-8 items-center pb-8 border-b border-white/12">
              <div className="lg:col-span-7 space-y-2">
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white leading-none">
                  Operación de piso en tres movimientos
                </h2>
                <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                  Pensado para operarse con una mano frente al vehículo en cabina de pintura, rampa mecánica o bahía de detallado, sin curvas de aprendizaje.
                </p>
              </div>
              <div className="lg:col-span-5">
                <div className="rounded-md overflow-hidden border border-white/15 bg-[#0B0E13] flex items-center gap-3.5 p-2.5">
                  <img
                    src="/images/bay-preview.jpg"
                    alt="Mazda CX-30 en inspección de pintura y brillo en cabina LED"
                    className="w-24 h-16 object-cover rounded-[3px] shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold text-emerald-400 block">
                      CABINA DE PINTURA · UKD-482-A
                    </span>
                    <span className="font-display font-bold uppercase text-base text-white block truncate">
                      Mazda CX-30 · Gris Polimetal
                    </span>
                    <span className="text-xs text-slate-400 block truncate">
                      Transparente curado y revisión LED lista
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="divide-y divide-white/12 border-b border-white/12">
              <div className="py-6 grid md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-2 font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                  01 / INGRESO
                </div>
                <div className="md:col-span-4 font-display text-2xl font-bold uppercase text-white">
                  Recepción con cámara directa
                </div>
                <p className="md:col-span-6 text-sm text-slate-300 leading-relaxed">
                  Registra unidad, placa o folio, WhatsApp del cliente, presupuesto/anticipo opcional y fotografía de ingreso para respaldar el estado exacto en que llegó el auto.
                </p>
              </div>

              <div className="py-6 grid md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-2 font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                  02 / BITÁCORA
                </div>
                <div className="md:col-span-4 font-display text-2xl font-bold uppercase text-white">
                  Avance de estación en 1 toque
                </div>
                <p className="md:col-span-6 text-sm text-slate-300 leading-relaxed">
                  Selecciona la estación actual, inserta notas rápidas de taller y sube evidencia comprimida automáticamente en navegador a WebP ligero (&lt;150 KB).
                </p>
              </div>

              <div className="py-6 grid md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-2 font-mono text-sm font-bold text-[#16A34A] tabular-nums">
                  03 / CUSTODIA
                </div>
                <div className="md:col-span-4 font-display text-2xl font-bold uppercase text-white">
                  Enlace único por WhatsApp
                </div>
                <p className="md:col-span-6 text-sm text-slate-300 leading-relaxed">
                  Cada vehículo genera un código privado de 10 caracteres sin login para el cliente, con el logotipo, color, ubicación Google Maps y saldo al recoger de tu taller.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* TERCERA BANDA: Arranque directo por especialidad */}
        <section className="bg-[#0B0E13]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-14 space-y-6">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-white">
              Elige tu línea de trabajo para iniciar 7 días gratis
            </h2>

            <div className="grid md:grid-cols-3 border border-white/15 rounded-md overflow-hidden divide-y md:divide-y-0 md:divide-x divide-white/12 bg-[#131822]">
              <Link
                href="/probar?giro=detallado"
                className="tactile-btn p-6 flex flex-col justify-between gap-5 hover:bg-white/[0.04] group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Sparkles className="w-5 h-5 text-[#DC2626]" aria-hidden="true" />
                    <span className="font-mono text-[11px] text-slate-400">
                      4 ESTACIONES
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-extrabold uppercase text-white">
                    Detailing · PPF · Cerámico
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Recibido → Lavado y descontaminado → Pulido / Cerámico → Listo para entrega.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white group-hover:text-red-400">
                  <span>Configurar estudio</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </Link>

              <Link
                href="/probar?giro=hojalateria"
                className="tactile-btn p-6 flex flex-col justify-between gap-5 hover:bg-white/[0.04] group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Camera className="w-5 h-5 text-[#DC2626]" aria-hidden="true" />
                    <span className="font-mono text-[11px] text-slate-400">
                      4 ESTACIONES
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-extrabold uppercase text-white">
                    Hojalatería y Pintura
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Recibido e inspección → Hojalatería / Reparación → Pintura y detallado → Listo para entrega.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white group-hover:text-red-400">
                  <span>Configurar cabina</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </Link>

              <Link
                href="/probar?giro=mecanica"
                className="tactile-btn p-6 flex flex-col justify-between gap-5 hover:bg-white/[0.04] group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Wrench className="w-5 h-5 text-[#DC2626]" aria-hidden="true" />
                    <span className="font-mono text-[11px] text-slate-400">
                      4 ESTACIONES
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-extrabold uppercase text-white">
                    Mecánica de Precisión
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Recibido → Diagnóstico → Reparación y refacciones → Listo para entrega.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white group-hover:text-red-400">
                  <span>Configurar taller</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Pie sobrio */}
      <footer className="w-full border-t border-white/12 bg-[#0B0E13]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            <span>Kualli AutoTrack · Ingeniería Kualli Web</span>
          </span>
          <Link href="/admin" className="py-2 text-slate-400 hover:text-white transition">
            Consola Super-Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
