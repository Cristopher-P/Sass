"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  ClipboardCheck,
  MessageCircle,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";

const DEMO_CHECKLIST = [
  {
    step: 1,
    name: "Recibido e inspección",
    time: "09:15",
    note: "Recepción con inventario fotográfico inicial.",
  },
  {
    step: 2,
    name: "Lavado y descontaminado",
    time: "11:40",
    note: "Descontaminado férrico de carrocería terminado.",
  },
  {
    step: 3,
    name: "Pulido y cerámico",
    time: "15:20",
    note: "Aplicando protección cerámica 9H en cabina.",
  },
  {
    step: 4,
    name: "Listo para entrega",
    time: "17:45",
    note: "Revisión final aprobada. Vehículo listo para recoger.",
  },
] as const;

export default function HomePage() {
  const [activeStage, setActiveStage] = useState<number>(3);

  function handleToggleDemo(step: number) {
    if (step === activeStage && step > 1) {
      setActiveStage(step - 1);
    } else {
      setActiveStage(step);
    }
  }

  return (
    <div className="min-h-svh bg-[#F1F5F9] text-slate-900 flex flex-col justify-between">
      {/* HEADER EN CHASIS #0B1220 */}
      <header className="bg-[#0B1220] text-white border-b border-white/10 sticky top-0 z-30 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#0284C7] text-white flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex items-baseline gap-2.5 min-w-0">
              <span className="font-bold text-base sm:text-lg tracking-tight text-white truncate">
                Kualli AutoTrack
              </span>
              <span className="hidden md:inline text-xs text-slate-400 truncate">
                Hojalatería · Detailing · Mecánica
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="tactile-btn text-xs sm:text-sm font-semibold text-slate-200 hover:text-white bg-[#162033] hover:bg-white/10 border border-white/10 px-3.5 py-2 rounded-lg whitespace-nowrap"
            >
              <span className="sm:hidden">Entrar</span>
              <span className="hidden sm:inline">Entrar a mi taller</span>
            </Link>
            <Link
              href="/probar"
              className="tactile-btn hidden sm:inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white px-4 py-2 rounded-lg whitespace-nowrap"
            >
              <span>Probar 7 días gratis</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO OSCURO #0B1220: 2 COLUMNAS EN DESKTOP */}
        <section className="bg-[#0B1220] text-white border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Columna izquierda: propuesta comercial clara */}
            <div className="lg:col-span-6 space-y-6 min-w-0">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#38BDF8] bg-[#162033] border border-white/10 px-3 py-1 rounded-full">
                <span>Órdenes de servicio para talleres en México</span>
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-white leading-[1.12]">
                Controla tus autos en piso y envía avances con fotos por WhatsApp en un toque.
              </h1>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
                Diseñado para talleres de Hojalatería y Pintura, estudios de Detailing y talleres de Mecánica. Cada vehículo tiene su checklist en vivo y un enlace privado para su dueño, sin instalar nada.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link
                  href="/probar"
                  className="tactile-btn inline-flex items-center justify-center gap-2 bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-sm sm:text-base px-6 py-3.5 rounded-xl text-center"
                >
                  <span>Probar 7 días gratis en mi taller</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="tactile-btn inline-flex items-center justify-center bg-[#162033] hover:bg-white/10 border border-white/10 text-slate-100 font-semibold text-sm sm:text-base px-5 py-3.5 rounded-xl text-center"
                >
                  Entrar a mi taller
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 text-xs text-slate-400">
                <div>
                  <strong className="text-base sm:text-lg font-bold text-white block tabular-nums">
                    15 seg
                  </strong>
                  <span>Alta en recepción</span>
                </div>
                <div>
                  <strong className="text-base sm:text-lg font-bold text-white block tabular-nums">
                    1 toque
                  </strong>
                  <span>Checklist auto-guardado</span>
                </div>
                <div>
                  <strong className="text-base sm:text-lg font-bold text-emerald-400 block tabular-nums">
                    100% aislado
                  </strong>
                  <span>Espacio propio por taller</span>
                </div>
              </div>
            </div>

            {/* Columna derecha: Tarjeta interactiva real de Orden de Servicio */}
            <div className="lg:col-span-6 min-w-0">
              <div className="bg-white text-slate-900 rounded-xl border border-[#CBD5E1] shadow-2xl overflow-hidden">
                {/* Encabezado de la orden */}
                <div className="p-4 sm:p-5 border-b border-slate-100 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <img
                      src="/images/ceramic-studio.jpg"
                      alt="Toyota GR86 en bahía"
                      className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <LicensePlateBadge code="QRO-860-R" />
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            activeStage === 4
                              ? "bg-[#DCFCE7] text-[#15803D]"
                              : activeStage === 1
                                ? "bg-[#FEF3C7] text-[#B45309]"
                                : "bg-[#E0F2FE] text-[#0369A1]"
                          }`}
                        >
                          {activeStage === 4 ? "Listo para entrega" : "En proceso"}
                        </span>
                      </div>
                      <h2 className="font-bold text-base sm:text-lg text-slate-900 mt-1.5 truncate">
                        Toyota GR86 2024 · Gris Grafito
                      </h2>
                      <p className="text-xs text-slate-500 truncate">
                        Toca cualquier etapa abajo para probar el checklist
                      </p>
                    </div>
                  </div>

                  <span className="text-xs font-semibold text-[#15803D] bg-[#DCFCE7] px-2.5 py-1 rounded-full inline-flex items-center gap-1 shrink-0">
                    <span>Guardado</span>
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                  </span>
                </div>

                {/* Checklist interactivo de 4 etapas */}
                <div className="px-4 sm:px-5 divide-y divide-slate-100">
                  {DEMO_CHECKLIST.map((item) => {
                    const isCompleted =
                      (activeStage === 4 && item.step <= 4) ||
                      item.step < activeStage;
                    const isCurrent =
                      activeStage < 4 && item.step === activeStage;
                    const isChecked = isCompleted || isCurrent;

                    return (
                      <button
                        key={item.step}
                        type="button"
                        role="checkbox"
                        aria-checked={isChecked}
                        onClick={() => handleToggleDemo(item.step)}
                        className="w-full py-3.5 flex items-start justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                              isCompleted
                                ? "bg-[#16A34A] text-white"
                                : isCurrent
                                  ? "bg-[#0284C7] text-white ring-4 ring-[#E0F2FE]"
                                  : "border-2 border-slate-300 bg-white"
                            }`}
                          >
                            {isChecked && (
                              <Check
                                className="w-3.5 h-3.5 text-white stroke-[2.75]"
                                aria-hidden="true"
                              />
                            )}
                          </span>

                          <div className="min-w-0">
                            <span
                              className={`text-sm block ${
                                isChecked
                                  ? "font-semibold text-slate-900"
                                  : "font-medium text-slate-400"
                              }`}
                            >
                              {item.name}
                            </span>
                            {isCurrent && (
                              <span className="text-xs text-slate-500 block mt-0.5">
                                {item.note}
                              </span>
                            )}
                          </div>
                        </div>

                        {isChecked && (
                          <span className="text-xs text-slate-400 tabular-nums shrink-0 pt-0.5">
                            {item.time}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Pie de la orden simulada */}
                <div className="px-4 sm:px-5 py-3 bg-[#F8FAFC] border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                    <MessageCircle
                      className="w-4 h-4 text-[#16A34A] shrink-0"
                      aria-hidden="true"
                    />
                    <span>Enlace en vivo listo para enviar al cliente</span>
                  </span>
                  <span className="font-semibold text-[#B45309] bg-[#FEF3C7] px-2 py-0.5 rounded-md tabular-nums shrink-0">
                    Saldo $3,500
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FRANJA LIMPIA SOBRE #F1F5F9: 3 BLOQUES DE OPERACIÓN */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
          <div className="max-w-xl space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Diseñado para operarse con una mano desde el taller
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Sin menús complicados ni capacitación larga para tus técnicos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="order-card p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
                <Camera className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                1. Recepción en 15 segundos
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Registra vehículo, placa, WhatsApp del cliente y foto inicial comprimida automáticamente a WebP ligero para datos móviles.
              </p>
            </div>

            <div className="order-card p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
                <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                2. Checklist en un toque
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Marca cada etapa conforme avanza el auto. Se guarda al instante sin llenar formularios y puedes adjuntar evidencia cuando lo necesites.
              </p>
            </div>

            <div className="order-card p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                3. Portal del cliente por WhatsApp
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Tu cliente consulta un enlace único sin contraseña con el logo de tu taller, fotos con zoom y su saldo pendiente al recoger.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Pie discreto */}
      <footer className="border-t border-[#CBD5E1] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
            <span>Kualli AutoTrack · Ingeniería Kualli Web</span>
          </span>
          <Link
            href="/admin"
            className="text-slate-500 hover:text-slate-900 font-medium transition-colors"
          >
            Panel Super-Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
