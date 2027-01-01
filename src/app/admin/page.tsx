"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarPlus,
  Car,
  Check,
  CheckCircle2,
  Copy,
  Image as ImageIcon,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  MessageCircle,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { adminExecuteAction, adminFetchWorkshops } from "@/lib/data-service";
import { formatDateTimeMX, getTrialStatus, GIRO_LABELS } from "@/lib/constants";
import { AdminWorkshopSummary, GiroType } from "@/lib/types";

export default function SuperAdminPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [workshops, setWorkshops] = useState<AdminWorkshopSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Generador rápido de links personalizados /probar para prospección
  const [leadName, setLeadName] = useState("");
  const [leadTel, setLeadTel] = useState("");
  const [leadGiro, setLeadGiro] = useState<GiroType>("hojalateria");
  const [copiedLeadLink, setCopiedLeadLink] = useState(false);

  // Modal Reset PIN
  const [pinTarget, setPinTarget] = useState<AdminWorkshopSummary | null>(null);
  const [newPinValue, setNewPinValue] = useState("");

  const loadWorkshops = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = await adminFetchWorkshops();
      setWorkshops(list);
    } catch (err) {
      setActionMsg(
        err instanceof Error ? err.message : "Error al consultar talleres en Supabase."
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((data) => {
        setAdminConfigured(Boolean(data.configured));
        if (data.authenticated) {
          setAuthorized(true);
          loadWorkshops();
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadWorkshops]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || "Contraseña incorrecta.");
      return;
    }
    setPassword("");
    setAuthorized(true);
    loadWorkshops();
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logout: true }),
    });
    setAuthorized(false);
    setWorkshops([]);
  }

  async function runAction(
    workshopId: string,
    action: "activate_paid" | "extend_trial" | "pause" | "reset_pin",
    value?: string,
    label?: string
  ) {
    try {
      await adminExecuteAction({ workshopId, action, value });
      await loadWorkshops();
      setActionMsg(label || "Acción aplicada correctamente.");
      setTimeout(() => setActionMsg(null), 3500);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Error en acción.");
    }
  }

  const metrics = useMemo(() => {
    const total = workshops.length;
    const paid = workshops.filter((w) => w.status === "active").length;
    const inTrial = workshops.filter(
      (w) => w.status === "trial" && !getTrialStatus(w).isTrialExpired
    ).length;
    const totalCars = workshops.reduce((acc, w) => acc + w.vehicles_count, 0);
    const totalPhotos = workshops.reduce((acc, w) => acc + w.photos_count, 0);
    return { total, paid, inTrial, totalCars, totalPhotos };
  }, [workshops]);

  const generatedInviteUrl = useMemo(() => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const qs = new URLSearchParams();
    if (leadName.trim()) qs.set("n", leadName.trim());
    if (leadTel.trim()) qs.set("tel", leadTel.replace(/\D/g, "").slice(0, 10));
    qs.set("giro", leadGiro);
    return `${origin}/probar?${qs.toString()}`;
  }, [leadName, leadTel, leadGiro]);

  async function handleCopyInvite() {
    await navigator.clipboard.writeText(generatedInviteUrl);
    setCopiedLeadLink(true);
    setTimeout(() => setCopiedLeadLink(false), 2500);
  }

  if (checkingAuth) {
    return (
      <main className="min-h-svh bg-[#090D16] text-slate-300 flex items-center justify-center text-sm">
        Verificando credenciales...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="min-h-svh bg-[#090D16] text-white flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white text-[#0F172A] rounded-2xl p-6 border border-slate-200 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-lg leading-tight">
                Super-Admin Kualli Web
              </h1>
              <p className="text-xs text-slate-500">
                Control comercial de talleres
              </p>
            </div>
          </div>

          {!adminConfigured && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs font-bold text-amber-900 leading-relaxed">
              Acceso bloqueado por seguridad: La variable de entorno{" "}
              <code className="font-mono">ADMIN_PASSWORD</code> no está definida en el servidor.
            </div>
          )}

          {authError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Contraseña maestra (ADMIN_PASSWORD)
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-3 rounded-xl border border-slate-300 bg-[#F8FAFC] font-semibold"
              />
            </div>
            <button
              type="submit"
              disabled={!adminConfigured}
              className="w-full bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition"
            >
              Entrar a Super-Admin
            </button>
          </form>

          <Link
            href="/"
            className="block text-center text-xs text-slate-500 hover:text-slate-800"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-[#F4F5F7] pb-14">
      <header className="bg-[#090D16] text-white sticky top-0 z-30 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white text-[#090D16] flex items-center justify-center font-extrabold text-sm">
              K
            </div>
            <div>
              <h1 className="font-extrabold text-base leading-none">
                Kualli AutoTrack · Super-Admin
              </h1>
              <span className="text-xs text-slate-400">
                Cierre de ventas y control de licencias
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadWorkshops}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? "animate-spin" : ""}`} />
              Actualizar
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300"
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-5 space-y-5">
        {actionMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionMsg}</span>
          </div>
        )}

        {/* KPIs COMERCIALES */}
        <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-semibold text-slate-500">Talleres registrados</span>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {metrics.total}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-semibold text-amber-600">En prueba activa</span>
            <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
              {metrics.inTrial}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-semibold text-emerald-700">Planes pagados</span>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {metrics.paid}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-semibold text-slate-500">Autos creados</span>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
              {metrics.totalCars}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-semibold text-slate-500">Fotos subidas</span>
            <p className="text-2xl font-extrabold text-blue-700 mt-1 tabular-nums">
              {metrics.totalPhotos}
            </p>
          </div>
        </section>

        {/* GENERADOR DE LINKS PERSONALIZADOS /PROBAR PARA BOT / HARVEY */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-blue-600" />
            <h2 className="font-extrabold text-sm text-slate-900">
              Generador de link personalizado de Prueba 7 Días (/probar)
            </h2>
          </div>
          <div className="grid sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              placeholder="Nombre del taller prospecto"
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm"
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={leadTel}
              onChange={(e) => setLeadTel(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="WhatsApp (10 dígitos)"
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] text-sm font-semibold tabular-nums"
            />
            <select
              value={leadGiro}
              onChange={(e) => setLeadGiro(e.target.value as GiroType)}
              className="px-3 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold"
            >
              <option value="hojalateria">Hojalatería y Pintura</option>
              <option value="detallado">Detailing y Estética</option>
              <option value="mecanica">Mecánica Automotriz</option>
            </select>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="bg-slate-900 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5"
            >
              {copiedLeadLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  ¡Link copiado!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copiar link de prueba
                </>
              )}
            </button>
          </div>
          <p className="text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 truncate">
            {generatedInviteUrl}
          </p>
        </section>

        {/* LISTADO DE TALLERES REGISTRADOS */}
        <section className="space-y-3">
          <h2 className="font-extrabold text-base text-slate-900">
            Talleres registrados ({workshops.length})
          </h2>

          {workshops.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Aún no hay talleres registrados en este entorno.
            </div>
          ) : (
            <div className="space-y-3">
              {workshops.map((w) => {
                const trial = getTrialStatus(w);
                const isHotProspect = !trial.isPaidActive && (w.vehicles_count > 1 || w.photos_count > 0);
                const ownerWaUrl = `https://wa.me/52${w.phone}?text=${encodeURIComponent(
                  `Hola, te escribimos de Kualli Web sobre tu prueba de Kualli AutoTrack en ${w.name}. ¿Cómo te ha funcionado con tus clientes?`
                )}`;

                return (
                  <div
                    key={w.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-extrabold text-lg text-slate-900">
                            {w.name}
                          </h3>
                          <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                            {GIRO_LABELS[w.giro]}
                          </span>
                          {trial.isPaidActive ? (
                            <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                              Plan Pagado ({w.plan_type === "unico_3900" ? "$3,900 único" : "$790/mes"})
                            </span>
                          ) : trial.isPaused ? (
                            <span className="text-xs font-bold bg-red-100 text-red-700 px-2.5 py-0.5 rounded-full">
                              Taller Pausado
                            </span>
                          ) : trial.isTrialExpired ? (
                            <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                              Prueba vencida (0 días)
                            </span>
                          ) : (
                            <span className="text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full">
                              Prueba: quedan {trial.daysLeft}{" "}
                              {trial.daysLeft === 1 ? "día" : "días"}
                            </span>
                          )}
                          {isHotProspect && (
                            <span className="text-xs font-extrabold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
                              Prospecto activo en vivo
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-500">
                          Registro: <strong>{formatDateTimeMX(w.created_at)}</strong> · Slug:{" "}
                          <span className="font-mono">{w.slug}</span>
                        </p>
                      </div>

                      {/* Métricas de uso real + WhatsApp directo al dueño */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold tabular-nums">
                          <Car className="w-3.5 h-3.5 text-slate-500" />
                          {w.vehicles_count} autos
                        </div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold tabular-nums">
                          <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                          {w.photos_count} fotos
                        </div>
                        <a
                          href={ownerWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#16A34A] text-white text-xs font-extrabold shadow-xs"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {w.phone}
                        </a>
                      </div>
                    </div>

                    {/* BOTONES DE 1 CLIC */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            w.id,
                            "activate_paid",
                            "unico_3900",
                            `Plan Pagado ($3,900 único) activado para ${w.name}.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold active:scale-[0.98]"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Activar Plan ($3,900 único)
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            w.id,
                            "activate_paid",
                            "mensual_790",
                            `Plan Mensual ($790/mes) activado para ${w.name}.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold active:scale-[0.98]"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Activar Plan ($790 mes)
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            w.id,
                            "extend_trial",
                            undefined,
                            `Prueba extendida +7 días para ${w.name}.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold active:scale-[0.98]"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Extender prueba +7 días
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            w.id,
                            "pause",
                            undefined,
                            `Taller ${w.name} pausado.`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold active:scale-[0.98]"
                      >
                        <PauseCircle className="w-3.5 h-3.5" />
                        Pausar taller vencido
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPinTarget(w);
                          setNewPinValue("");
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold active:scale-[0.98]"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        Resetear PIN
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* MODAL RESETEAR PIN */}
      {pinTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <h3 className="font-extrabold text-base text-slate-900">
              Resetear PIN de {pinTarget.name}
            </h3>
            <input
              type="text"
              inputMode="numeric"
              value={newPinValue}
              onChange={(e) => setNewPinValue(e.target.value)}
              placeholder="Nuevo PIN (mínimo 4 dígitos)"
              className="w-full px-3.5 py-3 rounded-xl border border-slate-300 font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (newPinValue.trim().length < 4) return;
                  await runAction(
                    pinTarget.id,
                    "reset_pin",
                    newPinValue.trim(),
                    `PIN actualizado para ${pinTarget.name}.`
                  );
                  setPinTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Guardar nuevo PIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
