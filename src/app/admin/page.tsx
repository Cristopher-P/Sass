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
      <main className="min-h-svh bg-[#0B0E13] text-slate-300 flex items-center justify-center text-sm">
        Verificando credenciales...
      </main>
    );
  }

  if (!authorized) {
    return (
      <main className="min-h-svh bg-[#0B0E13] led-tunnel-grid text-white flex items-center justify-center px-4">
        <div className="w-full max-w-sm rounded-md overflow-hidden border border-white/15 bg-white text-[#0B0E13]">
          <div className="bg-[#131822] text-white px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <h1 className="font-display font-extrabold uppercase text-xl tracking-wide leading-none">
                Super-Admin Kualli
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Control comercial de licencias
              </p>
            </div>
            <Lock className="w-5 h-5 text-[#DC2626]" aria-hidden="true" />
          </div>

          <div className="p-6 space-y-4">
            {!adminConfigured && (
              <div className="rounded-md bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs font-bold text-amber-900 leading-relaxed">
                Acceso bloqueado: Define la variable{" "}
                <code className="font-mono">ADMIN_PASSWORD</code> en el servidor.
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="rounded-md bg-red-50 border border-red-300 px-3 py-2 text-xs font-bold text-red-800"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label
                  htmlFor="admin-pwd"
                  className="block text-xs font-bold text-[#0B0E13] mb-1"
                >
                  Contraseña maestra (ADMIN_PASSWORD)
                </label>
                <input
                  id="admin-pwd"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-3 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold"
                />
              </div>
              <button
                type="submit"
                disabled={!adminConfigured}
                className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 disabled:opacity-50 text-white font-display font-bold uppercase tracking-wider text-lg py-3.5 rounded-md min-h-[48px]"
              >
                Entrar a Super-Admin
              </button>
            </form>

            <Link
              href="/"
              className="block text-center text-xs font-semibold text-slate-500 hover:text-[#0B0E13]"
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-[#ECEEF2] pb-14">
      <header className="bg-[#0B0E13] text-white sticky top-0 z-30 border-b border-white/12 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-[4px] bg-[#DC2626] text-white font-display font-extrabold text-base flex items-center justify-center">
              K
            </span>
            <div>
              <h1 className="font-display font-extrabold uppercase tracking-wide text-lg leading-none">
                Kualli AutoTrack · Super-Admin
              </h1>
              <span className="text-xs text-slate-400">
                Telemetría comercial y activación de talleres
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadWorkshops}
              className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#131822] border border-white/15 text-xs font-bold text-slate-200 min-h-[38px]"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingList ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Actualizar</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="tactile-btn inline-flex items-center gap-1 px-3 py-2 rounded-md bg-[#131822] border border-white/15 text-xs font-bold text-slate-300 min-h-[38px]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      {/* Regla continua de 5 KPIs comerciales */}
      <section className="bg-white border-b border-slate-300">
        <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="px-4 py-3.5">
            <span className="text-[11px] font-bold uppercase text-slate-500 block">
              Talleres
            </span>
            <p className="font-display text-3xl font-extrabold text-[#0B0E13] tabular-nums leading-none mt-1">
              {metrics.total}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <span className="text-[11px] font-bold uppercase text-amber-700 block">
              En prueba
            </span>
            <p className="font-display text-3xl font-extrabold text-amber-700 tabular-nums leading-none mt-1">
              {metrics.inTrial}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <span className="text-[11px] font-bold uppercase text-[#15803D] block">
              Licencias activas
            </span>
            <p className="font-display text-3xl font-extrabold text-[#15803D] tabular-nums leading-none mt-1">
              {metrics.paid}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <span className="text-[11px] font-bold uppercase text-slate-500 block">
              Autos creados
            </span>
            <p className="font-display text-3xl font-extrabold text-[#0B0E13] tabular-nums leading-none mt-1">
              {metrics.totalCars}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 px-4 py-3.5">
            <span className="text-[11px] font-bold uppercase text-slate-500 block">
              Fotos WebP
            </span>
            <p className="font-display text-3xl font-extrabold text-[#1D4ED8] tabular-nums leading-none mt-1">
              {metrics.totalPhotos}
            </p>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {actionMsg && (
          <div
            role="status"
            className="rounded-md bg-emerald-50 border border-emerald-300 px-4 py-3 text-sm font-bold text-emerald-900 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
            <span>{actionMsg}</span>
          </div>
        )}

        {/* GENERADOR DE LINKS DE PROSPECCIÓN */}
        <section className="bay-slab rounded-md overflow-hidden">
          <div className="bg-[#0B0E13] text-white px-4 py-2.5 flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
            <h2 className="font-display font-bold uppercase tracking-wider text-sm">
              Generador de enlace personalizado de prueba 7 días (/probar)
            </h2>
          </div>

          <div className="p-4 space-y-3">
            <div className="grid sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                aria-label="Nombre del taller prospecto"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Nombre del taller prospecto"
                className="px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm font-semibold"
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
                className="px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm font-semibold tabular-nums"
              />
              <select
                aria-label="Giro del taller prospecto"
                value={leadGiro}
                onChange={(e) => setLeadGiro(e.target.value as GiroType)}
                className="px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm font-bold"
              >
                <option value="hojalateria">Hojalatería y Pintura</option>
                <option value="detallado">Detailing y Estética</option>
                <option value="mecanica">Mecánica Automotriz</option>
              </select>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="tactile-btn bg-[#DC2626] hover:bg-red-700 text-white font-bold text-xs px-4 py-2.5 rounded-md flex items-center justify-center gap-1.5 min-h-[44px]"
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
            <p className="text-xs font-mono text-slate-600 bg-[#ECEEF2] border border-slate-300 rounded-[4px] px-3 py-1.5 truncate">
              {generatedInviteUrl}
            </p>
          </div>
        </section>

        {/* EXPEDIENTES DE TALLERES REGISTRADOS */}
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-extrabold uppercase text-[#0B0E13]">
            Talleres en plataforma ({workshops.length})
          </h2>

          {workshops.length === 0 ? (
            <div className="bay-slab rounded-md p-8 text-center text-sm text-slate-600">
              Aún no hay talleres registrados en Supabase.
            </div>
          ) : (
            <div className="space-y-3">
              {workshops.map((w) => {
                const trial = getTrialStatus(w);
                const isHotProspect =
                  !trial.isPaidActive && (w.vehicles_count > 0 || w.photos_count > 0);
                const ownerWaUrl = `https://wa.me/52${w.phone}?text=${encodeURIComponent(
                  `Hola, te escribimos de Kualli Web sobre tu prueba de Kualli AutoTrack en ${w.name}. ¿Cómo te ha funcionado con tus clientes?`
                )}`;

                return (
                  <div
                    key={w.id}
                    className="bay-slab rounded-md overflow-hidden"
                  >
                    <div className="bg-[#0B0E13] text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <h3 className="font-display font-extrabold uppercase text-xl tracking-wide">
                          {w.name}
                        </h3>
                        <span className="font-mono text-[11px] bg-white/10 text-slate-200 px-2 py-0.5 rounded-[3px]">
                          {GIRO_LABELS[w.giro]}
                        </span>
                        {isHotProspect && (
                          <span className="font-mono text-[11px] font-bold bg-[#DC2626] text-white px-2 py-0.5 rounded-[3px]">
                            USO EN VIVO
                          </span>
                        )}
                      </div>

                      <LicensePlateBadge value={w.phone} inverted />
                    </div>

                    <div className="p-4 space-y-3.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 text-xs text-slate-600">
                          <div className="flex items-center gap-2 flex-wrap">
                            {trial.isPaidActive ? (
                              <span className="font-bold bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-[4px]">
                                Plan Pagado ({w.plan_type === "unico_3900" ? "$3,900 único" : "$790/mes"})
                              </span>
                            ) : trial.isPaused ? (
                              <span className="font-bold bg-red-100 text-red-800 px-2.5 py-0.5 rounded-[4px]">
                                Taller Pausado
                              </span>
                            ) : trial.isTrialExpired ? (
                              <span className="font-bold bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-[4px]">
                                Prueba vencida (0 días)
                              </span>
                            ) : (
                              <span className="font-bold bg-blue-50 text-[#1D4ED8] border border-blue-200 px-2.5 py-0.5 rounded-[4px] tabular-nums">
                                Prueba activa: {trial.daysLeft}{" "}
                                {trial.daysLeft === 1 ? "día" : "días"}
                              </span>
                            )}
                            <span>
                              Alta: <strong>{formatDateTimeMX(w.created_at)}</strong>
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-slate-400">
                            slug: {w.slug}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#ECEEF2] border border-slate-300 text-[#0B0E13] text-xs font-bold tabular-nums">
                            <Car className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                            {w.vehicles_count} autos
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#ECEEF2] border border-slate-300 text-[#0B0E13] text-xs font-bold tabular-nums">
                            <ImageIcon className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                            {w.photos_count} fotos
                          </span>
                          <a
                            href={ownerWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#15803D] hover:bg-emerald-800 text-white text-xs font-bold min-h-[36px]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>WhatsApp dueño</span>
                          </a>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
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
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0B0E13] text-white text-xs font-bold min-h-[38px]"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                          <span>Activar $3,900 único</span>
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
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#1D4ED8] text-white text-xs font-bold min-h-[38px]"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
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
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#ECEEF2] hover:bg-slate-300/70 text-[#0B0E13] border border-slate-300 text-xs font-bold min-h-[38px]"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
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
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold min-h-[38px]"
                        >
                          <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pausar taller</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setPinTarget(w);
                            setNewPinValue("");
                          }}
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold min-h-[38px]"
                        >
                          <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Resetear PIN</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {pinTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B0E13]/80 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white rounded-md max-w-sm w-full p-5 space-y-4 border border-slate-300"
          >
            <h3 className="font-display text-xl font-extrabold uppercase text-[#0B0E13]">
              Resetear PIN de {pinTarget.name}
            </h3>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Nuevo PIN"
              value={newPinValue}
              onChange={(e) => setNewPinValue(e.target.value)}
              placeholder="Nuevo PIN (mínimo 4 dígitos)"
              className="w-full px-3.5 py-3 rounded-md border border-slate-300 font-semibold tabular-nums"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinTarget(null)}
                className="px-4 py-2 rounded-md border border-slate-300 text-xs font-bold text-slate-700 min-h-[40px]"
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
                className="px-4 py-2 rounded-md bg-[#0B0E13] text-white text-xs font-bold min-h-[40px]"
              >
                Guardar PIN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
