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
  Wrench,
  X,
} from "lucide-react";
import { adminExecuteAction, adminFetchWorkshops } from "@/lib/data-service";
import { formatDateTimeMX, getTrialStatus, GIRO_LABELS } from "@/lib/constants";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";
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

  const [leadName, setLeadName] = useState("");
  const [leadTel, setLeadTel] = useState("");
  const [leadGiro, setLeadGiro] = useState<GiroType>("hojalateria");
  const [copiedLeadLink, setCopiedLeadLink] = useState(false);

  const [pinTarget, setPinTarget] = useState<AdminWorkshopSummary | null>(null);
  const [newPinValue, setNewPinValue] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setPinTarget(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const loadWorkshops = useCallback(async () => {
    setLoadingList(true);
    try {
      const list = await adminFetchWorkshops();
      setWorkshops(list);
    } catch (err) {
      setActionMsg(
        err instanceof Error ? err.message : "Error al consultar talleres."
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
    const origin = typeof window !== "undefined" ? window.location.origin : "";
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
      <main className="min-h-svh bg-[#0B1220] text-slate-300 flex items-center justify-center text-sm">
        Verificando credenciales...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="min-h-svh bg-[#0B1220] text-white flex items-center justify-center px-4">
        <div className="w-full max-w-sm rounded-2xl overflow-hidden bg-white text-slate-900 border border-white/15 shadow-2xl">
          <div className="bg-[#162033] text-white px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#0284C7] text-white flex items-center justify-center">
                <Lock className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-bold text-base text-white">
                  Super-Admin Kualli
                </h1>
                <p className="text-xs text-slate-400">
                  Control comercial de talleres
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {!adminConfigured && (
              <div className="rounded-xl bg-[#FEF3C7] border border-amber-300 px-3.5 py-2.5 text-xs font-semibold text-[#B45309] leading-relaxed">
                Define la variable <code className="font-mono">ADMIN_PASSWORD</code> en el servidor para iniciar sesión.
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-semibold text-[#DC2626]"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label
                  htmlFor="admin-pwd"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Contraseña maestra
                </label>
                <input
                  id="admin-pwd"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={!adminConfigured}
                className="tactile-btn w-full bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-50 text-white font-semibold text-sm py-3.5 rounded-xl"
              >
                Entrar al panel
              </button>
            </form>

            <Link
              href="/"
              className="block text-center text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-[#F1F5F9] text-slate-900 pb-14">
      <header className="bg-[#0B1220] text-white sticky top-0 z-30 border-b border-white/10 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#0284C7] text-white flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="font-bold text-base sm:text-lg text-white truncate">
                Kualli AutoTrack · Super-Admin
              </h1>
              <p className="text-xs text-slate-400 truncate">
                Gestión comercial de talleres y licencias
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadWorkshops}
              className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#162033] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingList ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#162033] hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-5">
        {actionMsg && (
          <div
            role="status"
            className="rounded-xl bg-[#DCFCE7] border border-emerald-300 px-4 py-3 text-sm font-semibold text-[#15803D] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{actionMsg}</span>
          </div>
        )}

        {/* Tira compacta de indicadores globales */}
        <section className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs sm:text-sm">
            <span className="text-slate-500">Talleres</span>
            <strong className="font-bold text-slate-900 tabular-nums">
              {metrics.total}
            </strong>
          </div>
          <div className="inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs sm:text-sm">
            <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
            <span className="text-slate-500">Planes activos</span>
            <strong className="font-bold text-[#15803D] tabular-nums">
              {metrics.paid}
            </strong>
          </div>
          <div className="inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs sm:text-sm">
            <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
            <span className="text-slate-500">En prueba</span>
            <strong className="font-bold text-[#0369A1] tabular-nums">
              {metrics.inTrial}
            </strong>
          </div>
          <div className="inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs sm:text-sm">
            <span className="text-slate-500">Autos creados</span>
            <strong className="font-bold text-slate-900 tabular-nums">
              {metrics.totalCars}
            </strong>
          </div>
          <div className="inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs sm:text-sm">
            <span className="text-slate-500">Fotos WebP</span>
            <strong className="font-bold text-[#0284C7] tabular-nums">
              {metrics.totalPhotos}
            </strong>
          </div>
        </section>

        {/* Generador de links de prueba /probar */}
        <section className="order-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900">
              Generador de enlace personalizado de prueba 7 días
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              aria-label="Nombre del taller prospecto"
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              placeholder="Nombre del taller prospecto"
              className="px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-slate-900 focus:bg-white"
            />
            <input
              type="tel"
              aria-label="WhatsApp del prospecto"
              inputMode="numeric"
              maxLength={10}
              value={leadTel}
              onChange={(e) =>
                setLeadTel(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="WhatsApp (10 dígitos)"
              className="px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm text-slate-900 tabular-nums focus:bg-white"
            />
            <select
              aria-label="Giro del taller prospecto"
              value={leadGiro}
              onChange={(e) => setLeadGiro(e.target.value as GiroType)}
              className="px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm font-medium text-slate-900 focus:bg-white"
            >
              <option value="hojalateria">Hojalatería y pintura</option>
              <option value="detallado">Detailing y estética</option>
              <option value="mecanica">Mecánica automotriz</option>
            </select>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="tactile-btn bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold text-xs px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5"
            >
              {copiedLeadLink ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Enlace copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copiar enlace</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs font-mono text-slate-600 bg-[#F8FAFC] border border-slate-200 rounded-lg px-3 py-1.5 truncate">
            {generatedInviteUrl}
          </p>
        </section>

        {/* Lista de talleres */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            Talleres registrados ({workshops.length})
          </h2>

          {workshops.length === 0 ? (
            <div className="order-card p-10 text-center text-sm text-slate-500">
              Aún no hay talleres registrados en Supabase.
            </div>
          ) : (
            <div className="space-y-3.5">
              {workshops.map((w) => {
                const trial = getTrialStatus(w);
                const isHotProspect =
                  !trial.isPaidActive &&
                  (w.vehicles_count > 0 || w.photos_count > 0);
                const ownerWaUrl = `https://wa.me/52${w.phone}?text=${encodeURIComponent(
                  `Hola, te escribimos de Kualli Web sobre tu prueba de Kualli AutoTrack en ${w.name}. ¿Cómo te ha funcionado con tus clientes?`
                )}`;

                return (
                  <div key={w.id} className="order-card p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900">
                            {w.name}
                          </h3>
                          <LicensePlateBadge code={w.phone} />
                          <span className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                            {GIRO_LABELS[w.giro]}
                          </span>
                          {isHotProspect && (
                            <span className="text-xs font-semibold bg-[#E0F2FE] text-[#0369A1] px-2.5 py-0.5 rounded-full">
                              Uso activo en piso
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap text-xs text-slate-500 pt-0.5">
                          {trial.isPaidActive ? (
                            <span className="font-semibold bg-[#DCFCE7] text-[#15803D] px-2.5 py-0.5 rounded-full">
                              Plan activo (
                              {w.plan_type === "unico_3900"
                                ? "$3,900 único"
                                : "$790/mes"}
                              )
                            </span>
                          ) : trial.isPaused ? (
                            <span className="font-semibold bg-red-50 text-[#DC2626] px-2.5 py-0.5 rounded-full">
                              Pausado
                            </span>
                          ) : trial.isTrialExpired ? (
                            <span className="font-semibold bg-[#FEF3C7] text-[#B45309] px-2.5 py-0.5 rounded-full">
                              Prueba vencida
                            </span>
                          ) : (
                            <span className="font-semibold bg-[#E0F2FE] text-[#0369A1] px-2.5 py-0.5 rounded-full tabular-nums">
                              Prueba: {trial.daysLeft}{" "}
                              {trial.daysLeft === 1 ? "día" : "días"}
                            </span>
                          )}
                          <span>Alta: {formatDateTimeMX(w.created_at)}</span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {w.slug}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-slate-800 text-xs font-semibold tabular-nums">
                          <Car className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                          {w.vehicles_count} autos
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] border border-slate-200 text-slate-800 text-xs font-semibold tabular-nums">
                          <ImageIcon
                            className="w-3.5 h-3.5 text-[#0284C7]"
                            aria-hidden="true"
                          />
                          {w.photos_count} fotos
                        </span>
                        <a
                          href={ownerWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>WhatsApp dueño</span>
                        </a>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            w.id,
                            "activate_paid",
                            "unico_3900",
                            `Plan ($3,900 único) activado para ${w.name}.`
                          )
                        }
                        className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Activar $3,900 único</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            w.id,
                            "activate_paid",
                            "mensual_790",
                            `Plan mensual ($790/mes) activado para ${w.name}.`
                          )
                        }
                        className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B1220] hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                        <span>Activar $790/mes</span>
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
                        className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] text-slate-800 text-xs font-semibold"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                        <span>+7 días prueba</span>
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
                        className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FEF3C7] hover:bg-amber-200/70 text-[#B45309] text-xs font-semibold"
                      >
                        <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pausar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPinTarget(w);
                          setNewPinValue("");
                        }}
                        className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-slate-50 border border-[#CBD5E1] text-slate-700 text-xs font-semibold"
                      >
                        <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Resetear PIN</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {pinTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="order-card max-w-sm w-full overflow-hidden shadow-2xl"
          >
            <div className="bg-[#0B1220] text-white px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-bold truncate">
                Resetear PIN · {pinTarget.name}
              </h3>
              <button
                type="button"
                onClick={() => setPinTarget(null)}
                aria-label="Cerrar"
                className="w-7 h-7 rounded-lg bg-[#162033] text-slate-300 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <input
                type="text"
                inputMode="numeric"
                aria-label="Nuevo PIN"
                value={newPinValue}
                onChange={(e) => setNewPinValue(e.target.value)}
                placeholder="Nuevo PIN (mínimo 4 dígitos)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm tabular-nums"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPinTarget(null)}
                  className="px-4 py-2 rounded-xl border border-[#CBD5E1] text-xs font-semibold text-slate-700"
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
                  className="tactile-btn px-4 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold"
                >
                  Guardar PIN
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
