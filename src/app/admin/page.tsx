"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  LogOut,
  MessageCircle,
  RefreshCw,
  X,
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
      setActionMsg(label || "Acción aplicada.");
      setTimeout(() => setActionMsg(null), 3200);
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
    setTimeout(() => setCopiedLeadLink(false), 2200);
  }

  if (checkingAuth) {
    return (
      <main className="min-h-svh bg-[#FFFFFF] text-[#6E6E73] flex items-center justify-center text-sm">
        Verificando...
      </main>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-svh bg-[#FFFFFF] text-[#111111] flex flex-col justify-between">
        <header className="max-w-sm w-full mx-auto px-5 pt-6 safe-top">
          <Link
            href="/"
            className="tactile-btn -ml-2 px-2 py-1.5 rounded-full inline-flex items-center gap-1.5 text-sm text-[#6E6E73] hover:text-[#111111]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Inicio</span>
          </Link>
        </header>

        <main className="w-full max-w-sm mx-auto px-5 py-8 flex-1 flex flex-col justify-center">
          <div className="space-y-1.5 mb-7">
            <h1 className="text-2xl font-semibold tracking-tight text-[#111111]">
              Administración
            </h1>
            <p className="text-sm text-[#6E6E73]">
              Control de talleres y licencias de Kualli AutoTrack.
            </p>
          </div>

          {!adminConfigured && (
            <div className="mb-4 rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-xs text-[#111111]">
              Define la variable ADMIN_PASSWORD en el servidor para habilitar el acceso.
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="mb-4 rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#111111]"
            >
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-pwd"
                className="block text-xs font-medium text-[#6E6E73] mb-1"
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
                placeholder="Contraseña"
                className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
              />
            </div>
            <button
              type="submit"
              disabled={!adminConfigured}
              className="tactile-btn w-full bg-[#111111] text-white rounded-full py-3.5 text-sm font-medium disabled:opacity-50"
            >
              Continuar
            </button>
          </form>
        </main>

        <footer className="py-5 text-center text-xs text-[#6E6E73]">
          Kualli AutoTrack
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-[#FFFFFF] text-[#111111] pb-16">
      <header className="max-w-3xl mx-auto px-5 pt-6 pb-4 safe-top flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
            Talleres registrados
          </h1>
          <p className="text-xs text-[#6E6E73] mt-1 tabular-nums">
            {metrics.total} talleres · {metrics.paid} activos · {metrics.inTrial} en prueba ·{" "}
            {metrics.totalCars} autos · {metrics.totalPhotos} fotos
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={loadWorkshops}
            aria-label="Actualizar lista"
            className="tactile-btn w-9 h-9 rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] flex items-center justify-center"
          >
            <RefreshCw
              className={`w-4 h-4 ${loadingList ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Cerrar sesión"
            className="tactile-btn w-9 h-9 rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] flex items-center justify-center"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 space-y-8">
        {actionMsg && (
          <div
            role="status"
            className="rounded-xl bg-[#F5F5F7] px-4 py-3 text-sm text-[#111111]"
          >
            {actionMsg}
          </div>
        )}

        {/* Generador limpio de enlace de prueba */}
        <section className="pt-4 border-t border-[#EFEFEF] space-y-3">
          <h2 className="text-sm font-semibold text-[#111111]">
            Enlace personalizado de prueba (7 días)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <input
              type="text"
              aria-label="Nombre del taller"
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              placeholder="Nombre del taller"
              className="bg-[#F5F5F7] rounded-xl px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#6E6E73]"
            />
            <input
              type="tel"
              aria-label="WhatsApp"
              inputMode="numeric"
              maxLength={10}
              value={leadTel}
              onChange={(e) =>
                setLeadTel(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="WhatsApp (10 dígitos)"
              className="bg-[#F5F5F7] rounded-xl px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-[#6E6E73] tabular-nums"
            />
            <select
              aria-label="Giro"
              value={leadGiro}
              onChange={(e) => setLeadGiro(e.target.value as GiroType)}
              className="bg-[#F5F5F7] rounded-xl px-3.5 py-2.5 text-sm text-[#111111]"
            >
              <option value="hojalateria">Hojalatería</option>
              <option value="detallado">Detailing</option>
              <option value="mecanica">Mecánica</option>
            </select>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="tactile-btn bg-[#111111] text-white rounded-full py-2.5 px-4 text-xs font-medium inline-flex items-center justify-center gap-1.5"
            >
              {copiedLeadLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copiar enlace</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-[#6E6E73] truncate">{generatedInviteUrl}</p>
        </section>

        {/* Lista limpia de talleres */}
        <section className="border-t border-[#EFEFEF]">
          {workshops.length === 0 ? (
            <p className="py-14 text-center text-sm text-[#6E6E73]">
              Aún no hay talleres registrados.
            </p>
          ) : (
            workshops.map((w) => {
              const trial = getTrialStatus(w);
              const ownerWaUrl = `https://wa.me/52${w.phone}?text=${encodeURIComponent(
                `Hola, te escribimos de Kualli Web sobre tu cuenta de Kualli AutoTrack en ${w.name}. ¿Cómo te ha funcionado con tus clientes?`
              )}`;

              const statusText = trial.isPaidActive
                ? `Plan activo (${w.plan_type === "unico_3900" ? "$3,900 único" : "$790/mes"})`
                : trial.isPaused
                  ? "Pausado"
                  : trial.isTrialExpired
                    ? "Prueba vencida"
                    : `Prueba: ${trial.daysLeft} ${trial.daysLeft === 1 ? "día" : "días"}`;

              return (
                <div key={w.id} className="py-5 border-b border-[#EFEFEF] space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-[#111111]">
                          {w.name}
                        </h3>
                        <span className="text-xs text-[#6E6E73]">
                          · {GIRO_LABELS[w.giro]}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E6E73] mt-0.5 tabular-nums">
                        {w.phone} · {statusText} · Alta {formatDateTimeMX(w.created_at)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#6E6E73] tabular-nums">
                      <span>
                        <strong className="text-[#111111] font-medium">
                          {w.vehicles_count}
                        </strong>{" "}
                        autos
                      </span>
                      <span>
                        <strong className="text-[#111111] font-medium">
                          {w.photos_count}
                        </strong>{" "}
                        fotos
                      </span>
                      <a
                        href={ownerWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tactile-btn inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] px-3 py-1.5 text-xs font-medium text-[#111111]"
                      >
                        <MessageCircle
                          className="w-3.5 h-3.5 text-[#16A34A]"
                          aria-hidden="true"
                        />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          w.id,
                          "activate_paid",
                          "unico_3900",
                          `Plan $3,900 único activado para ${w.name}.`
                        )
                      }
                      className="tactile-btn rounded-full bg-[#111111] text-white px-3.5 py-1.5 text-xs font-medium"
                    >
                      Activar $3,900
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        runAction(
                          w.id,
                          "activate_paid",
                          "mensual_790",
                          `Plan $790/mes activado para ${w.name}.`
                        )
                      }
                      className="tactile-btn rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] px-3.5 py-1.5 text-xs font-medium"
                    >
                      Activar $790/mes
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
                      className="tactile-btn rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] px-3.5 py-1.5 text-xs font-medium"
                    >
                      +7 días
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        runAction(w.id, "pause", undefined, `Taller ${w.name} pausado.`)
                      }
                      className="tactile-btn rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#6E6E73] hover:text-[#111111] px-3.5 py-1.5 text-xs font-medium"
                    >
                      Pausar
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPinTarget(w);
                        setNewPinValue("");
                      }}
                      className="tactile-btn rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#6E6E73] hover:text-[#111111] px-3.5 py-1.5 text-xs font-medium"
                    >
                      Cambiar PIN
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>
      </main>

      {/* Modal limpio para resetear PIN */}
      {pinTarget && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-5">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-[#FFFFFF] rounded-2xl max-w-xs w-full p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#111111] truncate">
                Nuevo PIN · {pinTarget.name}
              </h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setPinTarget(null)}
                className="w-7 h-7 rounded-full bg-[#F5F5F7] text-[#6E6E73] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <input
              type="text"
              inputMode="numeric"
              aria-label="Nuevo PIN"
              value={newPinValue}
              onChange={(e) => setNewPinValue(e.target.value)}
              placeholder="Mínimo 4 dígitos"
              className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] tabular-nums"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinTarget(null)}
                className="rounded-full px-4 py-2 text-xs font-medium text-[#6E6E73] hover:text-[#111111]"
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
                className="tactile-btn rounded-full bg-[#111111] text-white px-4 py-2 text-xs font-medium"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
