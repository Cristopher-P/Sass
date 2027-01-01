import Link from "next/link";
import { ArrowRight, Camera, Check, Clock, MessageCircle, Wrench } from "lucide-react";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";

export default function HomePage() {
  return (
    <div className="min-h-svh bg-[#090D16] text-white flex flex-col justify-between">
      {/* Header móvil en 1 sola línea sin romper subtítulo ni botón Entrar */}
      <header className="w-full border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white text-[#090D16] flex items-center justify-center font-extrabold text-sm shrink-0">
              K
            </div>
            <div className="flex items-baseline gap-2.5 min-w-0">
              <span className="font-extrabold tracking-tight text-sm sm:text-base text-white truncate">
                Kualli AutoTrack
              </span>
              <span className="hidden md:inline text-xs text-slate-400 truncate">
                Hojalatería · Detailing · Mecánica
              </span>
            </div>
          </div>

          <Link
            href="/login"
            className="text-xs sm:text-sm font-semibold text-slate-200 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 px-3.5 py-2 rounded-lg active:scale-[0.98] transition shrink-0 whitespace-nowrap"
          >
            <span className="sm:hidden">Entrar</span>
            <span className="hidden sm:inline">Entrar a mi taller</span>
          </Link>
        </div>
      </header>

      {/* Hero asimétrico de alto contraste */}
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-12 lg:py-14 space-y-14">
        <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Columna izquierda: Propuesta directa */}
          <div className="lg:col-span-7 space-y-6">
            <h1 className="text-3xl sm:text-4xl lg:text-[2.9rem] font-extrabold tracking-[-0.025em] leading-[1.08] text-white">
              Tu cliente sigue el avance y las fotos de su auto en vivo, sin llamar todo el día al taller.
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
              Diseñado para pisos de hojalatería y pintura, detailing y mecánica en México. Abre la orden desde tu celular en 15 segundos, documenta el proceso con fotos ligeras y notifica cada avance por WhatsApp en un toque.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                href="/probar"
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-[#090D16] font-extrabold text-base px-6 py-4 rounded-xl active:scale-[0.99] transition text-center"
              >
                <span>Probar 7 días gratis en mi taller</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 text-slate-100 font-semibold text-base px-5 py-4 rounded-xl active:scale-[0.99] transition text-center"
              >
                Ya tengo cuenta — Entrar
              </Link>
            </div>

            <p className="text-xs text-slate-400">
              Activación en 10 segundos · Sin tarjeta bancaria · Se instala como app en tu celular.
            </p>
          </div>

          {/* Columna derecha: Maqueta realista de teléfono con foto real y timeline conectado */}
          <div className="lg:col-span-5">
            <div className="max-w-[360px] mx-auto rounded-[2rem] bg-[#111726] border border-white/15 p-2.5 shadow-2xl">
              <div className="rounded-[1.55rem] overflow-hidden bg-[#F4F5F7] text-[#0F172A]">
                {/* Header del teléfono */}
                <div className="bg-[#090D16] px-4 py-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-[#2563EB] flex items-center justify-center text-white shrink-0">
                      <Wrench className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-white font-bold text-xs block truncate">
                         Atelier Automotriz Querétaro
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        Orden verificada
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    En vivo
                  </span>
                </div>

                {/* Cuerpo del rastreador dentro del teléfono */}
                <div className="p-3.5 space-y-3">
                  {/* Ficha del vehículo */}
                  <div className="bg-white rounded-xl p-3 border border-slate-200 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-extrabold text-sm text-[#0F172A] leading-tight">
                        Mazda CX-30 2023 · Gris Polimetal
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3 text-slate-400" />
                        Entrega est.: Jue 18:00 h
                      </p>
                    </div>
                    <LicensePlateBadge value="UKD-482-A" />
                  </div>

                  {/* Miniatura fotográfica real de cabina */}
                  <div className="bg-white rounded-xl overflow-hidden border border-slate-200">
                    <div className="relative h-32 w-full bg-slate-900">
                      <img
                        src="/images/bay-preview.jpg"
                        alt="Inspección de pintura y brillo en cabina"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 bg-[#090D16]/90 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                        AVANCE · Cabina LED
                      </span>
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-700 font-medium truncate">
                        Transparente curado y revisión de brillo completada.
                      </span>
                      <span className="text-slate-400 shrink-0 tabular-nums">16:40</span>
                    </div>
                  </div>

                  {/* Barra de progreso vertical conectada */}
                  <div className="bg-white rounded-xl p-3 border border-slate-200">
                    <div className="space-y-0">
                      {[
                        { label: "Recibido e inspección", state: "done" },
                        { label: "Hojalatería / Reparación", state: "done" },
                        { label: "Pintura y detallado", state: "current" },
                        { label: "Listo para entrega", state: "pending" },
                      ].map((step, i, arr) => {
                        const isLast = i === arr.length - 1;
                        return (
                          <div key={step.label} className="relative flex items-center gap-2.5 pb-2.5 last:pb-0">
                            {!isLast && (
                              <span
                                className={`absolute left-2.5 top-5 -bottom-0.5 w-0.5 -translate-x-1/2 ${
                                  step.state === "done" ? "bg-[#16A34A]" : "bg-slate-200"
                                }`}
                              />
                            )}
                            {step.state === "done" ? (
                              <span className="relative z-10 w-5 h-5 rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            ) : step.state === "current" ? (
                              <span className="relative z-10 w-5 h-5 rounded-full bg-[#2563EB] text-white text-[10px] font-bold flex items-center justify-center shrink-0 ring-3 ring-blue-100 tabular-nums">
                                {i + 1}
                              </span>
                            ) : (
                              <span className="relative z-10 w-5 h-5 rounded-full bg-slate-100 border border-slate-300 text-slate-400 text-[10px] font-semibold flex items-center justify-center shrink-0 tabular-nums">
                                {i + 1}
                              </span>
                            )}
                            <span
                              className={`text-xs flex-1 truncate ${
                                step.state === "current"
                                  ? "font-extrabold text-[#2563EB]"
                                  : step.state === "done"
                                    ? "font-medium text-slate-700"
                                    : "text-slate-400"
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Resumen financiero con Plus Jakarta Sans tabular-nums */}
                  <div className="bg-white rounded-xl px-3 py-2.5 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Saldo al recoger</span>
                      <span className="font-extrabold text-sm text-[#0F172A] tabular-nums">
                        $2,800 MXN
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-md tabular-nums">
                      Anticipo $2,000
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Flujo operativo real del taller en 3 pasos secuenciales */}
        <section className="pt-8 border-t border-white/10">
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight mb-6">
            Cómo funciona en el piso del taller
          </h2>

          <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.02]">
            <div className="p-5 sm:p-6 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 tabular-nums">Paso 1 · 15 seg</span>
                <Wrench className="w-4 h-4 text-slate-400" />
              </div>
              <h3 className="font-bold text-base text-white">Recepción rápida</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Captura auto, placa, WhatsApp del dueño, anticipo opcional y foto de recepción desde tu celular.
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 tabular-nums">Paso 2 · 1 toque</span>
                <Camera className="w-4 h-4 text-slate-400" />
              </div>
              <h3 className="font-bold text-base text-white">Evidencia ligera para 4G</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Cambia de etapa con notas predefinidas y sube fotos comprimidas automáticamente sin saturar datos.
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 tabular-nums">Paso 3 · Directo</span>
                <MessageCircle className="w-4 h-4 text-emerald-400" />
              </div>
              <h3 className="font-bold text-base text-white">Aviso por WhatsApp</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Envía al dueño su enlace único de seguimiento con la marca, ubicación y WhatsApp directo de tu taller.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Pie sobrio */}
      <footer className="w-full border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Kualli AutoTrack · Tecnología Kualli Web</span>
          <Link href="/admin" className="text-slate-500 hover:text-slate-300 transition">
            Super-Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
