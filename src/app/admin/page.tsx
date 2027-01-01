"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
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
        Verificando credenciales Super-Admin...
      </main>
    );
  }

  /* PANTALLA DE LOGIN SUPER-ADMIN COHERENTE CON PAGE.TSX / LOGIN */
  if (!authorized) {
    return (
      <div className="min-h-svh bg-[#0B0E13] led-tunnel-grid text-white flex flex-col justify-between overflow-x-clip">
        <header className="w-full border-b border-white/12 bg-[#0B0E13]/95 safe-top">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-[4px] bg-[#DC2626] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0">
                K
              </span>
              <span className="font-display font-extrabold tracking-wider uppercase text-lg text-white truncate">
                Kualli AutoTrack · Super-Admin
              </span>
            </Link>
            <Link
              href="/"
              className="tactile-btn min-h-[42px] inline-flex items-center gap-1.5 text-xs font-bold text-slate-200 bg-[#131822] hover:bg-white/10 border border-white/15 px-3.5 rounded-md"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Inicio</span>
            </Link>
          </div>
        </header>

        <main className="w-full max-w-md mx-auto px-4 py-8 flex-1 flex items-center">
          <div className="w-full rounded-md overflow-hidden border border-white/15 bg-[#131822]">
            <div className="bg-[#0B0E13] px-5 py-4 border-b border-white/12 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock className="w-5 h-5 text-[#DC2626] shrink-0" aria-hidden="true" />
                <div>
                  <h1 className="font-display font-extrabold uppercase text-xl tracking-wide text-white leading-none">
                    Consola Super-Admin
                  </h1>
                  <p className="text-xs text-slate-400 mt-1">
                    Control comercial de licencias Kualli Web
                  </p>
                </div>
              </div>
              <LicensePlateBadge value="ROOT-KW" inverted />
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {!adminConfigured && (
                <div className="rounded-md bg-amber-950/70 border border-amber-500/40 px-3.5 py-2.5 text-xs font-bold text-amber-200 leading-relaxed">
                  Acceso bloqueado: Define la variable{" "}
                  <code className="font-mono text-white">ADMIN_PASSWORD</code> en el servidor.
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="rounded-md bg-red-950/80 border border-red-500/50 px-3.5 py-2.5 text-xs font-bold text-red-200"
                >
                  {authError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-pwd"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-200 mb-1.5"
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
                    className="w-full px-3.5 py-3 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 font-semibold focus:border-white min-h-[48px]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!adminConfigured}
                  className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 disabled:opacity-50 text-white font-display font-bold uppercase tracking-wider text-lg py-3.5 rounded-md min-h-[50px]"
                >
                  Abrir consola comercial
                </button>
              </form>
            </div>
          </div>
        </main>

        <footer className="w-full border-t border-white/12 py-4 px-4 text-center text-xs text-slate-400">
          Kualli AutoTrack · Ingeniería Kualli Web
        </footer>
      </div>
    );
  }

  /* CONSOLA SUPER-ADMIN AUTENTICADA (#0B0E13 / #131822) */
  return (
    <div className="min-h-svh bg-[#0B0E13] led-tunnel-grid text-white pb-14 overflow-x-clip">
      <header className="bg-[#0B0E13]/95 sticky top-0 z-30 border-b border-white/12 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-[4px] bg-[#DC2626] text-white font-display font-extrabold text-base flex items-center justify-center shrink-0">
              K
            </span>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold uppercase tracking-wide text-lg sm:text-xl leading-none truncate">
                Kualli AutoTrack · Super-Admin
              </h1>
              <span className="text-[11px] text-slate-400 block truncate mt-0.5">
                Telemetría comercial, prospectos calientes y licencias
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadWorkshops}
              className="tactile-btn inline-flex items-center gap-1.5 px-3 rounded-md bg-[#131822] hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 min-h-[40px]"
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
              className="tactile-btn inline-flex items-center gap-1.5 px-3 rounded-md bg-[#131822] hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-300 min-h-[40px]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {actionMsg && (
          <div
            role="status"
            className="rounded-md bg-emerald-950/80 border border-emerald-500/40 px-4 py-3 text-sm font-bold text-emerald-200 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{actionMsg}</span>
          </div>
        )}

        {/* KPIS GLOBALES */}
        <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-md bg-[#131822] border border-white/15 border-l-4 border-l-white px-4 py-3.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Talleres Totales
            </span>
            <p className="font-display text-3xl font-extrabold text-white tabular-nums leading-none mt-1.5">
              {metrics.total}
            </p>
          </div>

          <div className="rounded-md bg-[#131822] border border-white/15 border-l-4 border-l-[#15803D] px-4 py-3.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
              Activos (Pagados)
            </span>
            <p className="font-display text-3xl font-extrabold text-emerald-400 tabular-nums leading-none mt-1.5">
              {metrics.paid}
            </p>
          </div>

          <div className="rounded-md bg-[#131822] border border-white/15 border-l-4 border-l-amber-400 px-4 py-3.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 block">
              En Prueba 7d
            </span>
            <p className="font-display text-3xl font-extrabold text-amber-300 tabular-nums leading-none mt-1.5">
              {metrics.inTrial}
            </p>
          </div>

          <div className="rounded-md bg-[#131822] border border-white/15 border-l-4 border-l-[#DC2626] px-4 py-3.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Autos Totales
            </span>
            <p className="font-display text-3xl font-extrabold text-white tabular-nums leading-none mt-1.5">
              {metrics.totalCars}
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-md bg-[#131822] border border-white/15 border-l-4 border-l-[#1D4ED8] px-4 py-3.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Fotos WebP
            </span>
            <p className="font-display text-3xl font-extrabold text-blue-400 tabular-nums leading-none mt-1.5">
              {metrics.totalPhotos}
            </p>
          </div>
        </section>

        {/* GENERADOR RÁPIDO DE LINKS /probar?... */}
        <section className="rounded-md border border-white/15 bg-[#131822] overflow-hidden">
          <div className="bg-[#0B0E13] px-4 sm:px-5 py-3 border-b border-white/12 flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#DC2626] shrink-0" aria-hidden="true" />
            <h2 className="font-display font-bold uppercase tracking-wider text-sm sm:text-base text-white">
              Generador rápido de links de prueba 7 días (/probar)
            </h2>
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                aria-label="Nombre del taller prospecto"
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Nombre del taller prospecto"
                className="px-3.5 py-2.5 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 text-sm font-semibold focus:border-white min-h-[44px]"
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
                className="px-3.5 py-2.5 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 text-sm font-semibold tabular-nums focus:border-white min-h-[44px]"
              />
              <select
                aria-label="Giro del taller prospecto"
                value={leadGiro}
                onChange={(e) => setLeadGiro(e.target.value as GiroType)}
                className="px-3.5 py-2.5 rounded-md border border-white/20 bg-[#0B0E13] text-white text-sm font-bold focus:border-white min-h-[44px]"
              >
                <option value="hojalateria">Hojalatería y Pintura</option>
                <option value="detallado">Detailing y Estética</option>
                <option value="mecanica">Mecánica Automotriz</option>
              </select>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="tactile-btn bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-sm px-4 py-2.5 rounded-md flex items-center justify-center gap-1.5 min-h-[44px]"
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
            <p className="text-xs font-mono text-slate-300 bg-[#0B0E13] border border-white/12 rounded-[4px] px-3 py-2 truncate">
              {generatedInviteUrl}
            </p>
          </div>
        </section>

        {/* LISTA DE TALLERES REGISTRADOS */}
        <section className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide text-white">
              Talleres en plataforma ({workshops.length})
            </h2>
            <span className="font-mono text-xs text-slate-400">
              SUPABASE POSTGRES EN VIVO
            </span>
          </div>

          {workshops.length === 0 ? (
            <div className="rounded-md border border-white/15 bg-[#131822] p-8 text-center text-sm text-slate-400">
              Aún no hay talleres registrados en Supabase.
            </div>
          ) : (
            <div className="space-y-3.5">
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
                    className={`rounded-md border border-white/15 bg-[#131822] overflow-hidden ${
                      isHotProspect ? "border-l-4 border-l-[#DC2626]" : ""
                    }`}
                  >
                    <div className="bg-[#0B0E13] px-4 sm:px-5 py-3 border-b border-white/12 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                        <h3 className="font-display font-extrabold uppercase text-xl tracking-wide text-white">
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

                    <div className="p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="space-y-1.5 text-xs text-slate-300">
                          <div className="flex items-center gap-2 flex-wrap">
                            {trial.isPaidActive ? (
                              <span className="font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 px-2.5 py-0.5 rounded-[4px]">
                                Plan Pagado (
                                {w.plan_type === "unico_3900"
                                  ? "$3,900 único"
                                  : "$790/mes"}
                                )
                              </span>
                            ) : trial.isPaused ? (
                              <span className="font-bold bg-red-500/15 border border-red-500/30 text-red-300 px-2.5 py-0.5 rounded-[4px]">
                                Taller Pausado
                              </span>
                            ) : trial.isTrialExpired ? (
                              <span className="font-bold bg-amber-500/15 border border-amber-500/30 text-amber-300 px-2.5 py-0.5 rounded-[4px]">
                                Prueba vencida (0 días)
                              </span>
                            ) : (
                              <span className="font-bold bg-blue-500/15 border border-blue-500/30 text-blue-300 px-2.5 py-0.5 rounded-[4px] tabular-nums">
                                Prueba activa: {trial.daysLeft}{" "}
                                {trial.daysLeft === 1 ? "día" : "días"}
                              </span>
                            )}
                            <span className="text-slate-400 tabular-nums">
                              Registro:{" "}
                              <strong className="text-slate-200">
                                {formatDateTimeMX(w.created_at)}
                              </strong>
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-slate-500">
                            slug: {w.slug}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B0E13] border border-white/15 text-white text-xs font-bold tabular-nums">
                            <Car className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            {w.vehicles_count} autos
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B0E13] border border-white/15 text-white text-xs font-bold tabular-nums">
                            <ImageIcon
                              className="w-3.5 h-3.5 text-blue-400"
                              aria-hidden="true"
                            />
                            {w.photos_count} fotos
                          </span>
                          <a
                            href={ownerWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#15803D] hover:bg-emerald-700 text-white text-xs font-bold min-h-[38px]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>WhatsApp dueño</span>
                          </a>
                        </div>
                      </div>

                      {/* BOTONES DE ACCIÓN COMERCIAL EN 1 CLIC */}
                      <div className="pt-3.5 border-t border-white/10 flex flex-wrap gap-2">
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
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#15803D] hover:bg-emerald-700 text-white text-xs font-bold min-h-[38px]"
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
                              `Plan Mensual ($790/mes) activado para ${w.name}.`
                            )
                          }
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#1D4ED8] hover:bg-blue-600 text-white text-xs font-bold min-h-[38px]"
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
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0B0E13] hover:bg-white/10 text-slate-100 border border-white/15 text-xs font-bold min-h-[38px]"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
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
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/30 text-xs font-bold min-h-[38px]"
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
                          className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0B0E13] hover:bg-white/10 text-slate-300 border border-white/15 text-xs font-bold min-h-[38px]"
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

      {/* MODAL RESETEAR PIN */}
      {pinTarget && (
        <div className="fixed inset-0 z-50 bg-[#0B0E13]/85 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-[#131822] text-white rounded-md max-w-sm w-full overflow-hidden border border-white/15"
          >
            <div className="bg-[#0B0E13] px-5 py-3.5 border-b border-white/12 flex items-center justify-between">
              <h3 className="font-display text-xl font-extrabold uppercase text-white truncate">
                Resetear PIN · {pinTarget.name}
              </h3>
              <button
                type="button"
                aria-label="Cerrar modal"
                onClick={() => setPinTarget(null)}
                className="p-1 text-slate-400 hover:text-white"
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
                className="w-full px-3.5 py-3 rounded-md border border-white/20 bg-[#0B0E13] text-white placeholder:text-slate-500 font-semibold tabular-nums focus:border-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPinTarget(null)}
                  className="tactile-btn px-4 py-2 rounded-md bg-[#0B0E13] border border-white/15 text-xs font-bold text-slate-300 min-h-[42px]"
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
                  className="tactile-btn px-4 py-2 rounded-md bg-[#DC2626] hover:bg-red-700 text-white font-display uppercase tracking-wider text-sm font-bold min-h-[42px]"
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
