import Link from "next/link";
import { Camera, CheckCircle2, MessageCircle, ShieldCheck, Wrench } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-svh bg-[#0F172A] text-white flex flex-col justify-between">
      {/* Barra superior */}
      <header className="w-full max-w-5xl mx-auto px-5 pt-5 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#1D4ED8] flex items-center justify-center font-bold text-white shadow-sm">
            K
          </div>
          <div>
            <span className="font-bold tracking-tight text-base block leading-none">
              Kualli AutoTrack
            </span>
            <span className="text-xs text-slate-400">
              Hojalatería · Detailing · Mecánica
            </span>
          </div>
        </div>
        <Link
          href="/login"
          className="text-sm font-semibold text-slate-200 bg-slate-800/90 border border-slate-700 px-3.5 py-2 rounded-lg active:scale-[0.98] transition"
        >
          Entrar a mi taller
        </Link>
      </header>

      {/* Hero en 1 sola pantalla */}
      <section className="w-full max-w-5xl mx-auto px-5 py-6 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            App Web Instalable para Talleres en México
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight leading-[1.12] text-white">
            Tus clientes ven el avance y fotos de su auto en un link privado, sin llamarte todo el día.
          </h1>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
            Registra cualquier orden desde tu celular en 15 segundos, sube fotos de recepción y manda el avance por WhatsApp en un solo toque con la imagen de tu taller.
          </p>

          <div className="grid sm:grid-cols-3 gap-2.5 pt-1 text-sm text-slate-200">
            <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/80 rounded-lg px-3 py-2.5">
              <Camera className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Evidencia antes y avance</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/80 rounded-lg px-3 py-2.5">
              <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Aviso WhatsApp 1 toque</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/80 rounded-lg px-3 py-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Espacio 100% aislado</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/probar"
              className="inline-flex items-center justify-center gap-2 bg-[#16A34A] text-white font-bold text-base px-6 py-4 rounded-xl shadow-lg shadow-emerald-950/50 active:scale-[0.98] transition text-center"
            >
              Probar 7 días gratis en mi taller
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-base px-5 py-4 rounded-xl active:scale-[0.98] transition text-center"
            >
              Ya tengo cuenta — Entrar a mi taller
            </Link>
          </div>

          <p className="text-xs text-slate-400">
            Activación en 10 segundos · Sin tarjeta · Se instala en la pantalla de inicio de tu celular.
          </p>
        </div>

        {/* Vista previa real del rastreador que recibe el dueño del auto */}
        <div className="lg:col-span-5">
          <div className="bg-[#F1F5F9] text-[#0F172A] rounded-2xl overflow-hidden border border-slate-700 shadow-2xl max-w-sm mx-auto">
            <div className="bg-[#0F172A] px-4 py-3.5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center text-white">
                  <Wrench className="w-3.5 h-3.5" />
                </div>
                <span className="text-white font-bold text-sm">Tu Taller Automotriz</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/15 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Seguimiento en vivo
              </span>
            </div>

            <div className="p-4 space-y-3.5">
              <div className="bg-white rounded-xl p-3.5 border border-slate-200">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-slate-900">
                      Mazda CX-30 2023 · Gris
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Entrega est.: Jue 18:00 hrs
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold bg-slate-100 border border-slate-300 px-2 py-1 rounded text-slate-800">
                    UKD-482-A
                  </span>
                </div>

                <div className="mt-3.5 space-y-2">
                  {[
                    { label: "Recibido e inspección", done: true, active: false },
                    { label: "Hojalatería / Reparación", done: true, active: false },
                    { label: "Pintura y detallado", done: false, active: true },
                    { label: "Listo para entrega", done: false, active: false },
                  ].map((step, i) => (
                    <div key={step.label} className="flex items-center gap-2.5 text-xs">
                      {step.done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : step.active ? (
                        <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px] font-bold animate-pulse shrink-0">
                          {i + 1}
                        </span>
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-slate-300 text-slate-400 flex items-center justify-center text-[10px] shrink-0">
                          {i + 1}
                        </span>
                      )}
                      <span
                        className={
                          step.active
                            ? "font-bold text-blue-700"
                            : step.done
                              ? "text-slate-700 font-medium"
                              : "text-slate-400"
                        }
                      >
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl p-3 border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-500 block">Saldo al recoger</span>
                  <span className="font-mono font-bold text-sm text-slate-900">$2,800 MXN</span>
                </div>
                <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md">
                  Anticipo: $2,000
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pie sobrio */}
      <footer className="w-full max-w-5xl mx-auto px-5 py-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Kualli AutoTrack · Tecnología Kualli Web</span>
        <Link href="/admin" className="text-slate-500 hover:text-slate-300 transition">
          Acceso Super-Admin
        </Link>
      </footer>
    </main>
  );
}
