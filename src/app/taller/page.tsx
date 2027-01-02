"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  Car,
  ChevronDown,
  ClipboardList,
  ImagePlus,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Settings,
  X,
} from "lucide-react";
import {
  clearSession,
  createOptionalDemoVehicle,
  createWorkshopVehicle,
  deleteWorkshopVehicle,
  listWorkshopVehicles,
  refreshWorkshopSession,
} from "@/lib/data-service";
import {
  buildKualliUpgradeWhatsAppUrl,
  formatMXN,
  formatRelativeTimeMX,
  getTrialStatus,
  GIRO_LABELS,
} from "@/lib/constants";
import { compressImageToWebP } from "@/lib/image-compressor";
import { isSupabaseConfigured, SUPABASE_CONFIG_ERROR } from "@/lib/supabase";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";
import { VehicleWithUpdates, Workshop } from "@/lib/types";

type FilterTab = "in_shop" | "ready" | "delivered";

interface PreviewPhoto {
  file: File;
  previewUrl: string;
  sizeKB: number;
}

export default function TallerDashboardPage() {
  const router = useRouter();
  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [vehicles, setVehicles] = useState<VehicleWithUpdates[]>([]);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<FilterTab>("in_shop");
  const [search, setSearch] = useState("");

  const [creatingDemo, setCreatingDemo] = useState(false);
  const [deletingDemoId, setDeletingDemoId] = useState<string | null>(null);
  const [dashError, setDashError] = useState<string | null>(null);

  const [showNewModal, setShowNewModal] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [showExpiredModal, setShowExpiredModal] = useState(false);

  // Campos de Nueva orden
  const [vehicleName, setVehicleName] = useState("");
  const [plateOrFolio, setPlateOrFolio] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [estimatedDelivery, setEstimatedDelivery] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [showBalance, setShowBalance] = useState(true);
  const [initialPhotos, setInitialPhotos] = useState<PreviewPhoto[]>([]);
  const [compressingPhoto, setCompressingPhoto] = useState(false);
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowNewModal(false);
        setShowExpiredModal(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!isSupabaseConfigured()) {
        if (active) {
          setConfigError(SUPABASE_CONFIG_ERROR);
          setLoading(false);
        }
        return;
      }
      try {
        const session = await refreshWorkshopSession();
        if (!active) return;
        if (!session) {
          router.replace("/login");
          return;
        }
        setWorkshop(session.workshop);
        const list = await listWorkshopVehicles();
        if (active) setVehicles(list);
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("Configuración")) {
          setConfigError(msg);
        } else {
          router.replace("/login");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  const trial = useMemo(
    () =>
      workshop
        ? getTrialStatus(workshop)
        : { daysLeft: 7, isPaidActive: false, isPaused: false, isTrialExpired: false },
    [workshop]
  );

  const metrics = useMemo(() => {
    const in_shop = vehicles.filter((v) => v.order_status === "in_shop").length;
    const ready = vehicles.filter((v) => v.order_status === "ready").length;
    const delivered = vehicles.filter((v) => v.order_status === "delivered").length;
    const receivableOnFloor = vehicles
      .filter((v) => v.order_status !== "delivered")
      .reduce(
        (sum, v) =>
          sum + Math.max(0, Number(v.total_amount || 0) - Number(v.deposit_amount || 0)),
        0
      );
    return { in_shop, ready, delivered, receivableOnFloor };
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (v.order_status !== activeTab) return false;
      if (!q) return true;
      return (
        v.vehicle_name.toLowerCase().includes(q) ||
        v.plate_or_folio.toLowerCase().includes(q) ||
        v.client_name.toLowerCase().includes(q) ||
        v.client_phone.includes(q)
      );
    });
  }, [vehicles, activeTab, search]);

  const pendingBalancePreview = useMemo(() => {
    const total = Math.max(0, Number(totalAmount) || 0);
    const deposit = Math.max(0, Number(depositAmount) || 0);
    return Math.max(0, total - deposit);
  }, [totalAmount, depositAmount]);

  function handleOpenNewVehicle() {
    if (trial.isTrialExpired) {
      setShowExpiredModal(true);
      return;
    }
    setFormError(null);
    setShowOptionalFields(false);
    setShowNewModal(true);
  }

  async function handleLoadOneDemoVehicle() {
    if (trial.isTrialExpired) {
      setShowExpiredModal(true);
      return;
    }
    setCreatingDemo(true);
    setDashError(null);
    try {
      const demo = await createOptionalDemoVehicle();
      setVehicles((prev) => [demo, ...prev]);
      setActiveTab("in_shop");
    } catch (err) {
      setDashError(
        err instanceof Error ? err.message : "No se pudo cargar el ejemplo."
      );
    } finally {
      setCreatingDemo(false);
    }
  }

  async function handleOneTapDeleteDemo(e: React.MouseEvent, vehicleId: string) {
    e.preventDefault();
    e.stopPropagation();
    setDeletingDemoId(vehicleId);
    setDashError(null);
    try {
      await deleteWorkshopVehicle(vehicleId);
      setVehicles((prev) => prev.filter((v) => v.id !== vehicleId));
    } catch (err) {
      setDashError(err instanceof Error ? err.message : "Error al quitar el ejemplo.");
    } finally {
      setDeletingDemoId(null);
    }
  }

  async function handleSelectFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setCompressingPhoto(true);
    setFormError(null);
    try {
      const next: PreviewPhoto[] = [];
      for (const rawFile of Array.from(files).slice(0, 4)) {
        const compressed = await compressImageToWebP(rawFile);
        const webpFile = new File(
          [compressed.blob],
          `${rawFile.name.replace(/\.[^.]+$/, "") || "recepcion"}.webp`,
          { type: "image/webp" }
        );
        next.push({
          file: webpFile,
          previewUrl: compressed.dataUrl,
          sizeKB: compressed.sizeKB,
        });
      }
      setInitialPhotos((prev) => [...prev, ...next].slice(0, 4));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No se pudo procesar la foto.");
    } finally {
      setCompressingPhoto(false);
    }
  }

  function removePreviewPhoto(index: number) {
    setInitialPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleCreateVehicle(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSavingVehicle(true);
    try {
      const created = await createWorkshopVehicle({
        vehicle_name: vehicleName,
        plate_or_folio: plateOrFolio,
        client_name: clientName,
        client_phone: clientPhone,
        estimated_delivery: estimatedDelivery || null,
        total_amount: Number(totalAmount) || 0,
        deposit_amount: Number(depositAmount) || 0,
        show_balance: showBalance,
        initial_photos: initialPhotos.map((p) => p.file),
      });

      setVehicleName("");
      setPlateOrFolio("");
      setClientName("");
      setClientPhone("");
      setEstimatedDelivery("");
      setTotalAmount("");
      setDepositAmount("");
      setShowBalance(true);
      setInitialPhotos([]);
      setShowOptionalFields(false);
      setShowNewModal(false);
      router.push(`/taller/auto/${created.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Error al guardar la orden.");
    } finally {
      setSavingVehicle(false);
    }
  }

  function handleLogout() {
    clearSession();
    router.replace("/login");
  }

  if (configError) {
    return (
      <main className="min-h-svh bg-[#0B1220] flex items-center justify-center p-5">
        <div className="order-card max-w-md w-full p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] text-[#B45309] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            Configuración de Supabase pendiente
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{configError}</p>
          <Link
            href="/"
            className="inline-block text-sm font-semibold text-[#0284C7] hover:underline pt-1"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  if (loading || !workshop) {
    return (
      <div className="min-h-svh bg-[#F1F5F9] lg:grid lg:grid-cols-[240px_1fr]">
        <div className="hidden lg:block bg-[#0B1220]" />
        <div className="p-6 space-y-5">
          <div className="h-10 w-64 rounded-xl bg-white border border-[#CBD5E1] animate-pulse" />
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-40 rounded-xl bg-white border border-[#CBD5E1] animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const upgradeWaUrl = buildKualliUpgradeWhatsAppUrl(workshop.name, workshop.phone);
  const workshopHasZeroVehicles = vehicles.length === 0;

  return (
    <div className="min-h-svh bg-[#F1F5F9] lg:grid lg:grid-cols-[240px_1fr]">
      {/* SIDEBAR IZQUIERDA FIJA EN DESKTOP (#0B1220) */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0B1220] text-white border-r border-white/10 p-4 sticky top-0 h-svh">
        <div className="space-y-6">
          {/* Identidad del taller */}
          <div className="flex items-center gap-3 px-1.5 pt-1">
            {workshop.logo_url ? (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-10 h-10 rounded-lg object-cover bg-white border border-white/15 shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: workshop.accent_color || "#0284C7" }}
                className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white text-base shrink-0"
              >
                {workshop.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold text-sm text-white truncate leading-snug">
                {workshop.name}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {GIRO_LABELS[workshop.giro]}
              </p>
            </div>
          </div>

          {/* Navegación principal */}
          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setActiveTab("in_shop")}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-[#162033] text-white border border-white/10 text-sm font-semibold text-left"
            >
              <ClipboardList className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span>Órdenes en piso</span>
            </button>

            <Link
              href="/taller/ajustes"
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#162033] text-sm font-medium transition-colors"
            >
              <Settings className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span>Ajustes del taller</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#162033] text-sm font-medium text-left transition-colors"
            >
              <LogOut className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </nav>
        </div>

        {/* Tarjeta inferior de licencia / prueba en #162033 */}
        <div className="rounded-xl bg-[#162033] border border-white/10 p-3.5 space-y-2.5">
          {trial.isPaidActive ? (
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                <span>Plan activo</span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                Kualli AutoTrack · {workshop.slug}
              </p>
            </div>
          ) : (
            <>
              <div>
                <p className="text-xs font-semibold text-white">
                  {trial.isTrialExpired
                    ? "Prueba finalizada"
                    : `Prueba gratuita · ${trial.daysLeft} ${
                        trial.daysLeft === 1 ? "día" : "días"
                      }`}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  Tus órdenes y fotos están respaldadas.
                </p>
              </div>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn w-full inline-flex items-center justify-center gap-1.5 bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold py-2 px-3 rounded-lg"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Activar plan</span>
              </a>
            </>
          )}
        </div>
      </aside>

      {/* ÁREA PRINCIPAL DERECHA (#F1F5F9) + HEADER MÓVIL */}
      <div className="flex flex-col min-h-svh min-w-0">
        {/* Header compacto en Móvil (< lg) */}
        <header className="lg:hidden bg-[#0B1220] text-white border-b border-white/10 sticky top-0 z-30 safe-top">
          <div className="px-4 h-15 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {workshop.logo_url ? (
                <img
                  src={workshop.logo_url}
                  alt={workshop.name}
                  className="w-8 h-8 rounded-lg object-cover bg-white border border-white/15 shrink-0"
                />
              ) : (
                <div
                  style={{ backgroundColor: workshop.accent_color || "#0284C7" }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-sm shrink-0"
                >
                  {workshop.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="font-bold text-base text-white truncate">
                {workshop.name}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                href="/taller/ajustes"
                aria-label="Ajustes del taller"
                className="tactile-btn w-9 h-9 rounded-lg bg-[#162033] border border-white/10 text-slate-200 flex items-center justify-center"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Cerrar sesión"
                className="tactile-btn w-9 h-9 rounded-lg bg-[#162033] border border-white/10 text-slate-300 flex items-center justify-center"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleOpenNewVehicle}
                className="tactile-btn inline-flex items-center gap-1 bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-lg px-3 py-2 text-xs font-semibold"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                <span>Nueva</span>
              </button>
            </div>
          </div>

          {!trial.isPaidActive && (
            <div className="bg-[#162033] border-t border-white/10 px-4 py-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-300 tabular-nums truncate">
                {trial.isTrialExpired
                  ? "Prueba finalizada"
                  : `Prueba gratis: ${trial.daysLeft} ${
                      trial.daysLeft === 1 ? "día restante" : "días restantes"
                    }`}
              </span>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 font-semibold shrink-0 hover:underline"
              >
                Activar plan
              </a>
            </div>
          )}
        </header>

        {/* Piso de trabajo */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-5">
          {/* Barra superior Desktop */}
          <div className="hidden lg:flex items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Órdenes de servicio
              </h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Control en vivo de unidades, etapas y avisos por WhatsApp
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenNewVehicle}
              className="tactile-btn inline-flex items-center gap-2 bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Nueva orden</span>
            </button>
          </div>

          {/* Tira compacta de 3 indicadores en línea */}
          <section
            aria-label="Resumen rápido del piso"
            className="flex flex-wrap items-center gap-2 sm:gap-3"
          >
            <div className="inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs sm:text-sm">
              <span className="w-2 h-2 rounded-full bg-[#0284C7]" />
              <span className="text-slate-600">En proceso</span>
              <strong className="font-bold text-slate-900 tabular-nums">
                {metrics.in_shop}
              </strong>
            </div>

            <div className="inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs sm:text-sm">
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
              <span className="text-slate-600">Listos para entrega</span>
              <strong className="font-bold text-[#15803D] tabular-nums">
                {metrics.ready}
              </strong>
            </div>

            <div className="inline-flex items-center gap-2 bg-white border border-[#CBD5E1] rounded-xl px-3.5 py-2 text-xs sm:text-sm">
              <span className="w-2 h-2 rounded-full bg-[#D97706]" />
              <span className="text-slate-600">Por cobrar</span>
              <strong className="font-bold text-slate-900 tabular-nums">
                {formatMXN(metrics.receivableOnFloor)}
              </strong>
            </div>
          </section>

          {dashError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-[#DC2626]"
            >
              {dashError}
            </div>
          )}

          {/* Estado vacío (0 órdenes) o Filtros + Grid de Órdenes de Servicio */}
          {workshopHasZeroVehicles && !search ? (
            <div className="order-card max-w-lg mx-auto p-8 text-center space-y-4 mt-4">
              <div className="w-12 h-12 rounded-xl bg-[#0B1220] text-[#38BDF8] flex items-center justify-center mx-auto">
                <Car className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-bold text-slate-900">
                  Registra tu primera orden de servicio
                </h2>
                <p className="text-sm text-slate-500 leading-relaxed max-w-sm mx-auto">
                  Da de alta el vehículo en 15 segundos para actualizar su checklist en un toque y enviar fotos por WhatsApp.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleOpenNewVehicle}
                  className="tactile-btn w-full sm:w-auto inline-flex items-center justify-center gap-1.5 bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-xl px-5 py-3 text-sm font-semibold"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>Nueva orden real</span>
                </button>
                <button
                  type="button"
                  disabled={creatingDemo}
                  onClick={handleLoadOneDemoVehicle}
                  className="tactile-btn w-full sm:w-auto inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-xl px-4 py-3 text-xs font-semibold disabled:opacity-50"
                >
                  {creatingDemo ? "Cargando ejemplo..." : "Cargar 1 auto de ejemplo"}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Fila de filtros + buscador amplio */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Filtrar órdenes por estado"
                  className="bg-white border border-[#CBD5E1] rounded-xl p-1 grid grid-cols-3 sm:inline-flex gap-1"
                >
                  {(
                    [
                      { id: "in_shop", label: "En taller", count: metrics.in_shop },
                      { id: "ready", label: "Listos", count: metrics.ready },
                      { id: "delivered", label: "Entregados", count: metrics.delivered },
                    ] as { id: FilterTab; label: string; count: number }[]
                  ).map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(tab.id)}
                        className={`tactile-btn px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          active
                            ? "bg-[#0B1220] text-white"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`text-xs px-1.5 py-0.5 rounded-md tabular-nums ${
                            active
                              ? "bg-white/15 text-white"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-auto sm:min-w-[280px] lg:min-w-[320px]">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Buscar placa o cliente"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar placa o cliente..."
                    className="w-full bg-white border border-[#CBD5E1] rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Grid de 2 a 3 columnas de Tarjetas "Orden de Servicio" */}
              {filteredVehicles.length === 0 ? (
                <div className="order-card p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-800">
                    {search
                      ? "Sin órdenes que coincidan con tu búsqueda"
                      : activeTab === "in_shop"
                        ? "No hay órdenes en proceso"
                        : activeTab === "ready"
                          ? "No hay vehículos listos para entrega"
                          : "Aún no hay vehículos entregados"}
                  </p>
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="text-xs font-semibold text-[#0284C7] hover:underline"
                    >
                      Limpiar búsqueda
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredVehicles.map((vehicle) => {
                    const stageLabel =
                      workshop.stages[vehicle.current_stage - 1] ||
                      `Etapa ${vehicle.current_stage}`;
                    const latestPhoto = vehicle.updates.find(
                      (u) => Array.isArray(u.photos) && u.photos.length > 0
                    )?.photos[0];
                    const balance = Math.max(
                      0,
                      Number(vehicle.total_amount) - Number(vehicle.deposit_amount)
                    );

                    const isDone =
                      vehicle.order_status === "delivered" ||
                      vehicle.order_status === "ready" ||
                      vehicle.current_stage === 4;

                    const statusBadgeClasses = isDone
                      ? "bg-[#DCFCE7] text-[#15803D]"
                      : vehicle.current_stage === 1
                        ? "bg-[#FEF3C7] text-[#B45309]"
                        : "bg-[#E0F2FE] text-[#0369A1]";

                    return (
                      <Link
                        key={vehicle.id}
                        href={`/taller/auto/${vehicle.id}`}
                        className="order-card p-4 hover:border-[#0284C7] transition-colors flex flex-col justify-between gap-3.5"
                      >
                        <div className="flex items-start gap-3.5">
                          {/* Miniatura 64x64 rounded-lg */}
                          {latestPhoto ? (
                            <img
                              src={latestPhoto}
                              alt={vehicle.vehicle_name}
                              className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                            />
                          ) : (
                            <div className="w-16 h-16 rounded-lg bg-[#0B1220] text-[#38BDF8] flex items-center justify-center shrink-0">
                              <Car className="w-6 h-6" aria-hidden="true" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <LicensePlateBadge code={vehicle.plate_or_folio} />
                              {vehicle.is_demo && (
                                <button
                                  type="button"
                                  disabled={deletingDemoId === vehicle.id}
                                  onClick={(e) => handleOneTapDeleteDemo(e, vehicle.id)}
                                  className="text-xs font-medium text-slate-500 hover:text-[#DC2626] bg-slate-100 hover:bg-red-50 px-2 py-0.5 rounded-md transition-colors"
                                >
                                  {deletingDemoId === vehicle.id
                                    ? "Quitando..."
                                    : "Quitar ejemplo"}
                                </button>
                              )}
                            </div>

                            <h2 className="font-bold text-[15px] text-slate-900 leading-snug mt-1.5 break-words">
                              {vehicle.vehicle_name}
                            </h2>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {vehicle.client_name} · {formatRelativeTimeMX(vehicle.updated_at)}
                            </p>
                          </div>
                        </div>

                        {/* Semáforo DVI + Barra segmentada de 4 pasos */}
                        <div className="pt-3 border-t border-slate-100 space-y-2.5">
                          <div className="grid grid-cols-4 gap-1.5">
                            {[1, 2, 3, 4].map((step) => {
                              const stepCompleted =
                                isDone || step < vehicle.current_stage;
                              const stepCurrent =
                                !isDone && step === vehicle.current_stage;
                              return (
                                <span
                                  key={step}
                                  className={`h-1.5 rounded-full ${
                                    stepCompleted
                                      ? "bg-[#16A34A]"
                                      : stepCurrent
                                        ? "bg-[#0284C7]"
                                        : "bg-[#E2E8F0]"
                                  }`}
                                />
                              );
                            })}
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full truncate ${statusBadgeClasses}`}
                            >
                              {vehicle.order_status === "delivered"
                                ? "Entregado"
                                : stageLabel}
                            </span>

                            {Number(vehicle.total_amount) > 0 && (
                              <span
                                className={`text-xs font-semibold px-2 py-0.5 rounded-md tabular-nums shrink-0 ${
                                  balance > 0
                                    ? "bg-[#FEF3C7] text-[#B45309]"
                                    : "bg-[#DCFCE7] text-[#15803D]"
                                }`}
                              >
                                {balance > 0
                                  ? `Saldo ${formatMXN(balance)}`
                                  : "Liquidado"}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Modal de prueba finalizada */}
      {showExpiredModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="expired-modal-title"
            className="order-card max-w-sm w-full overflow-hidden shadow-2xl"
          >
            <div className="bg-[#0B1220] text-white px-5 py-3.5 flex items-center justify-between">
              <h2 id="expired-modal-title" className="text-base font-bold">
                Activa tu licencia
              </h2>
              <button
                type="button"
                onClick={() => setShowExpiredModal(false)}
                aria-label="Cerrar"
                className="w-8 h-8 rounded-lg bg-[#162033] text-slate-300 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Tu prueba gratuita de 7 días concluyó. Tus órdenes siguen resguardadas; activa tu plan para recibir vehículos nuevos.
              </p>
              <div className="grid grid-cols-2 gap-2.5 text-sm">
                <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3">
                  <span className="text-xs text-slate-500 block">Plan mensual</span>
                  <span className="text-lg font-bold text-slate-900 tabular-nums">
                    $790
                  </span>
                </div>
                <div className="rounded-xl border-2 border-[#0284C7] bg-[#F0F9FF] p-3">
                  <span className="text-xs font-semibold text-[#0369A1] block">
                    Pago único
                  </span>
                  <span className="text-lg font-bold text-slate-900 tabular-nums">
                    $3,900
                  </span>
                </div>
              </div>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn w-full bg-[#16A34A] hover:bg-[#15803D] text-white rounded-xl py-3 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Activar por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Nueva orden con cabecera #0B1220 y acordeón opcional */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-order-title"
            className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-xl border border-[#CBD5E1] max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="bg-[#0B1220] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div>
                <h2 id="new-order-title" className="text-base font-bold">
                  Nueva orden de servicio
                </h2>
                <p className="text-xs text-slate-400">
                  Alta rápida en 15 segundos
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setShowNewModal(false)}
                className="w-8 h-8 rounded-lg bg-[#162033] text-slate-300 hover:text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleCreateVehicle}
              className="p-5 sheet-scroll space-y-3.5 flex-1"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm font-medium text-[#DC2626]"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="v-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Vehículo *
                </label>
                <input
                  id="v-name"
                  type="text"
                  required
                  value={vehicleName}
                  onChange={(e) => setVehicleName(e.target.value)}
                  placeholder="Ej. Mazda CX-30 2024 · Gris"
                  className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="v-plate"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Placa o folio *
                </label>
                <input
                  id="v-plate"
                  type="text"
                  required
                  value={plateOrFolio}
                  onChange={(e) => setPlateOrFolio(e.target.value.toUpperCase())}
                  placeholder="UKD-482-A"
                  className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold uppercase text-slate-900 placeholder:text-slate-400 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="v-client"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Nombre del cliente *
                  </label>
                  <input
                    id="v-client"
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Juan Pérez"
                    className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="v-phone"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    WhatsApp (10 dígitos) *
                  </label>
                  <input
                    id="v-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    value={clientPhone}
                    onChange={(e) =>
                      setClientPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="4421234567"
                    className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:bg-white"
                  />
                </div>
              </div>

              {/* Foto de recepción opcional */}
              <div>
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleSelectFiles(e.target.files)}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleSelectFiles(e.target.files)}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => cameraInputRef.current?.click()}
                    className="tactile-btn bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] text-slate-800 rounded-xl py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Camera className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                    <span>Foto recepción</span>
                  </button>
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className="tactile-btn bg-[#F1F5F9] hover:bg-slate-200/80 border border-[#CBD5E1] text-slate-800 rounded-xl py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <ImagePlus className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                    <span>Subir galería</span>
                  </button>
                </div>

                {compressingPhoto && (
                  <p className="text-xs font-medium text-[#0284C7] mt-2">
                    Comprimiendo foto a WebP ligero...
                  </p>
                )}

                {initialPhotos.length > 0 && (
                  <div className="flex items-center gap-2 pt-2.5 flex-wrap">
                    {initialPhotos.map((p, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={p.previewUrl}
                          alt={`Recepción ${idx + 1}`}
                          className="w-13 h-13 rounded-lg object-cover border border-[#CBD5E1]"
                        />
                        <button
                          type="button"
                          aria-label="Quitar foto"
                          onClick={() => removePreviewPhoto(idx)}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#DC2626] text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Acordeón plegable de presupuesto, anticipo o fecha estimada */}
              <div className="border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setShowOptionalFields((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] py-1"
                >
                  <span>Agregar presupuesto, anticipo o fecha estimada</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      showOptionalFields ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {showOptionalFields && (
                  <div className="pt-3 space-y-3">
                    <div>
                      <label
                        htmlFor="v-delivery"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Fecha estimada de entrega
                      </label>
                      <input
                        id="v-delivery"
                        type="datetime-local"
                        value={estimatedDelivery}
                        onChange={(e) => setEstimatedDelivery(e.target.value)}
                        className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 tabular-nums"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="v-total"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Presupuesto ($)
                        </label>
                        <input
                          id="v-total"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          value={totalAmount}
                          onChange={(e) => setTotalAmount(e.target.value)}
                          placeholder="0"
                          className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 tabular-nums"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="v-deposit"
                          className="block text-xs font-semibold text-slate-700 mb-1"
                        >
                          Anticipo ($)
                        </label>
                        <input
                          id="v-deposit"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          placeholder="0"
                          className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showBalance}
                          onChange={(e) => setShowBalance(e.target.checked)}
                          className="w-4 h-4 accent-[#0284C7] rounded"
                        />
                        <span>Mostrar saldo en el enlace del cliente</span>
                      </label>
                      {Number(totalAmount) > 0 && (
                        <span className="font-bold text-[#B45309] bg-[#FEF3C7] px-2 py-0.5 rounded-md tabular-nums">
                          Saldo: {formatMXN(pendingBalancePreview)}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 safe-bottom">
                <button
                  type="submit"
                  disabled={savingVehicle || compressingPhoto}
                  className="tactile-btn w-full bg-[#0284C7] hover:bg-[#0369A1] text-white rounded-xl py-3.5 text-sm font-semibold disabled:opacity-50"
                >
                  {savingVehicle ? "Creando orden..." : "Crear orden de servicio"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
