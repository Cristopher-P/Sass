"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  Car,
  CheckCircle2,
  Clock,
  FlaskConical,
  ImagePlus,
  Lock,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Trash2,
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
  const [showExpiredModal, setShowExpiredModal] = useState(false);

  // Campos de Alta Rápida (15 seg)
  const [vehicleName, setVehicleName] = useState("");
  const [plateOrFolio, setPlateOrFolio] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [estimatedDelivery, setEstimatedDelivery] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [showBalance, setShowBalance] = useState(true);
  const [initialNote, setInitialNote] = useState("");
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
      const matchesTab = v.order_status === activeTab;
      if (!matchesTab) return false;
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
        err instanceof Error ? err.message : "No se pudo cargar el vehículo de prueba."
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
      setDashError(
        err instanceof Error ? err.message : "Error al borrar vehículo de prueba."
      );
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
        initial_note: initialNote,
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
      setInitialNote("");
      setInitialPhotos([]);
      setShowNewModal(false);
      router.push(`/taller/auto/${created.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Error al guardar el auto.");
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
      <main className="min-h-svh bg-[#0B0E13] led-tunnel-grid text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#131822] text-white rounded-md p-6 space-y-3 border border-white/15">
          <div className="w-11 h-11 rounded-[4px] bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-extrabold uppercase text-white">
            Configuración de Supabase pendiente
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">{configError}</p>
          <Link
            href="/"
            className="inline-block text-xs font-bold text-red-400 hover:text-red-300 underline underline-offset-4 pt-1"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  if (loading || !workshop) {
    return (
      <div className="min-h-svh bg-[#ECEEF2]">
        <div className="h-24 bg-[#0B0E13]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="h-20 rounded-md bg-white border border-slate-300 animate-pulse" />
            <div className="h-20 rounded-md bg-white border border-slate-300 animate-pulse" />
            <div className="col-span-2 sm:col-span-1 h-20 rounded-md bg-white border border-slate-300 animate-pulse" />
          </div>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 rounded-md bg-white border border-slate-300 animate-pulse"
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
    <div
      className={`min-h-svh bg-[#ECEEF2] flex flex-col overflow-x-clip ${
        vehicles.length > 0 ? "pb-24 md:pb-12" : "pb-12"
      }`}
    >
      {/* RIEL SUPERIOR #0B0E13 + CINTA DE LICENCIA */}
      <header className="bg-[#0B0E13] text-white sticky top-0 z-30 border-b border-white/15 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {workshop.logo_url ? (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-9 h-9 rounded-[4px] object-cover bg-white border border-white/20 shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: workshop.accent_color || "#DC2626" }}
                className="w-9 h-9 rounded-[4px] flex items-center justify-center font-display font-extrabold text-white text-lg shrink-0"
              >
                {workshop.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display font-extrabold uppercase tracking-wide text-lg sm:text-xl leading-none truncate">
                  {workshop.name}
                </h1>
                <span className="hidden md:inline-block font-mono text-[10px] font-bold uppercase bg-white/10 text-slate-300 px-2 py-0.5 rounded-[3px] shrink-0">
                  {GIRO_LABELS[workshop.giro]}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5 md:hidden">
                {GIRO_LABELS[workshop.giro]}
              </p>
              <p className="hidden md:block font-mono text-[11px] text-slate-400 truncate mt-0.5">
                PISO OPERATIVO · {workshop.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenNewVehicle}
              className="tactile-btn inline-flex items-center gap-1.5 bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-xs sm:text-sm px-3 sm:px-4 rounded-md min-h-[42px]"
            >
              <Plus className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
              <span>Nueva Orden</span>
            </button>

            <Link
              href="/taller/ajustes"
              aria-label="Ajustes del taller"
              title="Ajustes del taller"
              className="tactile-btn w-10 h-10 sm:w-11 sm:h-11 rounded-md bg-[#131822] hover:bg-white/10 text-slate-200 border border-white/15 flex items-center justify-center"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="tactile-btn w-10 h-10 sm:w-11 sm:h-11 rounded-md bg-[#131822] hover:bg-white/10 text-slate-300 border border-white/15 flex items-center justify-center"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Cinta compacta de estado de licencia / prueba */}
        {trial.isPaidActive ? (
          <div className="bg-[#131822] border-t border-white/10 px-4 sm:px-6 py-1.5">
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 text-xs text-emerald-300">
              <span className="font-semibold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Licencia Activa · Bahía 100% aislada</span>
              </span>
              <span className="font-mono text-[11px] text-slate-400 truncate">
                Kualli AutoTrack
              </span>
            </div>
          </div>
        ) : trial.isTrialExpired ? (
          <div className="bg-[#131822] border-t border-amber-500/40 px-4 sm:px-6 py-2">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-amber-300 inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Prueba de 7 días vencida · Tus órdenes siguen intactas</span>
              </span>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn inline-flex items-center gap-1.5 bg-[#15803D] hover:bg-emerald-700 text-white font-bold px-3 py-1 rounded-[4px]"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Activar plan por WhatsApp</span>
              </a>
            </div>
          </div>
        ) : (
          <div className="bg-[#131822] border-t border-white/10 px-4 sm:px-6 py-1.5">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-200 font-semibold tabular-nums">
                Prueba gratis:{" "}
                <strong className="text-amber-300">
                  quedan {trial.daysLeft} {trial.daysLeft === 1 ? "día" : "días"}
                </strong>
              </span>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn inline-flex items-center gap-1.5 bg-[#15803D] hover:bg-emerald-700 text-white font-bold px-2.5 py-1 rounded-[4px]"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Activar versión definitiva</span>
              </a>
            </div>
          </div>
        )}
      </header>

      {/* CONTENIDO PRINCIPAL DEL PISO OPERATIVO */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 space-y-5 flex-1">
        {dashError && (
          <div
            role="alert"
            className="rounded-md bg-red-50 border border-red-300 px-4 py-3 text-sm font-semibold text-red-800"
          >
            {dashError}
          </div>
        )}

        {/* TABLERO SUPERIOR DE INSTRUMENTACIÓN: 3 bloques .bay-slab con acento lateral */}
        <section
          aria-label="Indicadores de piso"
          className="grid grid-cols-2 sm:grid-cols-3 gap-3"
        >
          <div className="bay-slab rounded-md border-l-4 border-l-[#0B0E13] px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                En Bahía (Activos)
              </span>
              <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
            </div>
            <p className="font-display font-extrabold text-3xl sm:text-4xl text-[#0B0E13] tabular-nums leading-none mt-1.5">
              {metrics.in_shop}
            </p>
          </div>

          <div className="bay-slab rounded-md border-l-4 border-l-[#15803D] px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Listos Entrega
              </span>
              <span className="w-2 h-2 rounded-full bg-[#15803D]" />
            </div>
            <p className="font-display font-extrabold text-3xl sm:text-4xl text-[#15803D] tabular-nums leading-none mt-1.5">
              {metrics.ready}
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 bay-slab rounded-md border-l-4 border-l-[#DC2626] px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Saldo por Cobrar
              </span>
              <span className="font-mono text-[10px] font-bold text-slate-400">
                MXN
              </span>
            </div>
            <p className="font-display font-extrabold text-3xl sm:text-4xl text-[#0B0E13] tabular-nums leading-none mt-1.5 truncate">
              {formatMXN(metrics.receivableOnFloor)}
            </p>
          </div>
        </section>

        {trial.isTrialExpired && (
          <div className="rounded-md bg-[#131822] text-white border border-amber-500/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[4px] bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold uppercase text-white">
                  Activa tu licencia definitiva para recibir unidades nuevas
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  Todas tus órdenes y fotografías están resguardadas en {workshop.name}.
                </p>
              </div>
            </div>
            <a
              href={upgradeWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-emerald-700 text-white font-bold text-sm px-4 py-3 rounded-md shrink-0 min-h-[44px]"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Activar por WhatsApp</span>
            </a>
          </div>
        )}

        {/* BARRA DE CONTROL EN 1 FILA LIMPIA: Pestañas segmentadas + Buscador rápido */}
        <section className="bay-slab rounded-md p-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div
            role="tablist"
            aria-label="Estado de órdenes en piso"
            className="grid grid-cols-3 border border-slate-300 rounded-[4px] overflow-hidden divide-x divide-slate-300 bg-[#F8FAFC] md:min-w-[380px]"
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
                  className={`tactile-btn relative py-2.5 px-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 min-h-[42px] ${
                    active
                      ? "bg-[#0B0E13] text-white"
                      : "text-slate-700 hover:bg-slate-200/60"
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.5 rounded-[3px] tabular-nums shrink-0 ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-slate-200 text-slate-800"
                    }`}
                  >
                    {tab.count}
                  </span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[3px] bg-[#DC2626]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 md:max-w-xs min-w-0">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Buscar vehículo por placa, modelo o cliente"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar placa, auto o cliente..."
              className="w-full pl-10 pr-3.5 py-2 rounded-[4px] bg-[#F8FAFC] border border-slate-300 text-[#0B0E13] text-sm font-semibold focus:bg-white transition min-h-[42px]"
            />
          </div>
        </section>

        {/* ESTADO CERO ÓRDENES O GRID DE ÓRDENES DE BAHÍA (2-3 COLS EN DESKTOP, 1 EN MÓVIL) */}
        {workshopHasZeroVehicles && !search ? (
          <div className="rounded-md overflow-hidden border border-white/15 bg-[#131822] text-white max-w-xl mx-auto">
            <div className="bg-[#0B0E13] px-5 py-3 border-b border-white/12 flex items-center justify-between">
              <span className="font-mono text-xs font-bold tracking-wider text-slate-300">
                BAHÍA 01 · LISTA PARA RECEPCIÓN
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-[4px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Piso limpio</span>
              </span>
            </div>

            <div className="p-6 sm:p-8 text-center space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white leading-tight">
                Registra tu primera orden en {workshop.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md mx-auto">
                Abre una orden real en 15 segundos para tomar fotografías de recepción y enviar seguimiento en vivo por WhatsApp a tu cliente.
              </p>

              <div className="max-w-sm mx-auto flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleOpenNewVehicle}
                  className="tactile-btn w-full inline-flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-lg px-5 py-3.5 rounded-md min-h-[52px]"
                >
                  <Plus className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                  <span>Registrar mi primer vehículo real</span>
                </button>

                <button
                  type="button"
                  disabled={creatingDemo}
                  onClick={handleLoadOneDemoVehicle}
                  className="tactile-btn w-full inline-flex items-center justify-center gap-1.5 text-slate-200 hover:text-white bg-[#0B0E13] hover:bg-white/10 border border-white/15 font-semibold text-xs px-4 py-3 rounded-md min-h-[44px] disabled:opacity-60"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>
                    {creatingDemo
                      ? "Cargando unidad de prueba..."
                      : "Cargar 1 vehículo de prueba (se borra en 1 toque)"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="bay-slab rounded-md p-8 text-center max-w-lg mx-auto space-y-3">
            <Car className="w-6 h-6 text-slate-500 mx-auto" aria-hidden="true" />
            <p className="font-display text-xl font-extrabold uppercase text-[#0B0E13]">
              {search
                ? "Sin coincidencias en piso"
                : activeTab === "in_shop"
                  ? "Sin unidades activas en bahía"
                  : activeTab === "ready"
                    ? "Sin unidades listas para entrega"
                    : "Historial de entregados vacío"}
            </p>
            <button
              type="button"
              onClick={handleOpenNewVehicle}
              className="tactile-btn inline-flex items-center gap-1.5 bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-sm px-4 py-2.5 rounded-md min-h-[42px]"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Abrir Nueva Orden</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredVehicles.map((vehicle) => {
              const stageLabel =
                workshop.stages[vehicle.current_stage - 1] ||
                `Etapa ${vehicle.current_stage}`;
              const totalPhotos = vehicle.updates.reduce(
                (acc, u) => acc + (Array.isArray(u.photos) ? u.photos.length : 0),
                0
              );
              const latestPhotoUpdate = vehicle.updates.find(
                (u) => Array.isArray(u.photos) && u.photos.length > 0
              );
              const latestPhoto = latestPhotoUpdate?.photos[0];
              const balance = Math.max(
                0,
                Number(vehicle.total_amount) - Number(vehicle.deposit_amount)
              );

              return (
                <Link
                  key={vehicle.id}
                  href={`/taller/auto/${vehicle.id}`}
                  className="tactile-btn bay-dossier-hover rounded-md overflow-hidden border border-slate-300 bg-white flex flex-col justify-between group"
                >
                  {/* CABEZAL OSCURO DE ORDEN DE BAHÍA */}
                  <div className="bg-[#0B0E13] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <LicensePlateBadge value={vehicle.plate_or_folio} inverted />

                    <div className="flex items-center gap-1.5">
                      {vehicle.is_demo && (
                        <button
                          type="button"
                          disabled={deletingDemoId === vehicle.id}
                          onClick={(e) => handleOneTapDeleteDemo(e, vehicle.id)}
                          className="tactile-btn inline-flex items-center gap-1 text-[11px] font-bold bg-amber-400 hover:bg-red-600 text-[#0B0E13] hover:text-white px-2 py-1 rounded-[3px] min-h-[28px]"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {deletingDemoId === vehicle.id
                              ? "Borrando..."
                              : "Demo · Borrar"}
                          </span>
                        </button>
                      )}
                      <span className="font-mono text-[11px] font-bold bg-[#131822] border border-white/15 text-slate-200 px-2 py-0.5 rounded-[3px] tabular-nums">
                        0{vehicle.current_stage}/04
                      </span>
                      <ArrowUpRight
                        className="w-4 h-4 text-slate-400 group-hover:text-white transition"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  {/* VENTANA FOTOGRÁFICA 16:10 LIMPIA */}
                  <div className="relative aspect-[16/10] w-full bg-[#131822] border-b border-slate-200 overflow-hidden">
                    {latestPhoto ? (
                      <>
                        <img
                          src={latestPhoto}
                          alt={vehicle.vehicle_name}
                          className="w-full h-full object-cover"
                        />
                        {latestPhotoUpdate && (
                          <span
                            className={`absolute top-2.5 left-2.5 font-mono text-[10px] font-bold px-2 py-0.5 rounded-[3px] text-white ${
                              latestPhotoUpdate.photo_tag === "LISTO"
                                ? "bg-[#15803D]"
                                : latestPhotoUpdate.photo_tag === "AVANCE"
                                  ? "bg-[#DC2626]"
                                  : "bg-[#0B0E13]"
                            }`}
                          >
                            {latestPhotoUpdate.photo_tag}
                          </span>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full led-tunnel-grid flex flex-col items-center justify-center text-slate-400 px-4 text-center">
                        <Camera className="w-6 h-6 text-slate-500 mb-1.5" aria-hidden="true" />
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-300">
                          Sin foto aún · Toca para capturar
                        </span>
                      </div>
                    )}

                    <span className="absolute bottom-2 right-2 bg-[#0B0E13]/85 border border-white/15 text-white font-mono text-[10px] font-bold px-2 py-0.5 rounded-[3px] tabular-nums">
                      {totalPhotos} {totalPhotos === 1 ? "FOTO" : "FOTOS"}
                    </span>
                  </div>

                  {/* DATOS DE UNIDAD + RIEL SEGMENTADO DE 4 ETAPAS */}
                  <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <h2 className="font-display font-extrabold text-xl uppercase tracking-tight text-[#0B0E13] leading-[1.05] break-words">
                        {vehicle.vehicle_name}
                      </h2>
                      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-600">
                        <span className="font-semibold truncate">
                          {vehicle.client_name}
                        </span>
                        <span className="text-[11px] text-slate-400 inline-flex items-center gap-1 tabular-nums shrink-0">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {formatRelativeTimeMX(vehicle.updated_at)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200 space-y-2">
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((step) => {
                          const completed =
                            step < vehicle.current_stage ||
                            vehicle.order_status === "delivered";
                          const current =
                            step === vehicle.current_stage &&
                            vehicle.order_status !== "delivered";
                          return (
                            <div
                              key={step}
                              className={`h-1.5 rounded-[2px] ${
                                completed
                                  ? "bg-[#16A34A]"
                                  : current
                                    ? "bg-[#DC2626]"
                                    : "bg-slate-200"
                              }`}
                            />
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-bold truncate ${
                            vehicle.order_status === "ready" ||
                            vehicle.order_status === "delivered"
                              ? "text-[#15803D]"
                              : "text-[#0B0E13]"
                          }`}
                        >
                          {stageLabel}
                        </span>

                        {Number(vehicle.total_amount) > 0 ? (
                          <span
                            className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-[3px] tabular-nums shrink-0 ${
                              balance > 0
                                ? "bg-[#ECEEF2] text-[#0B0E13]"
                                : "bg-emerald-50 text-[#15803D]"
                            }`}
                          >
                            {balance > 0 ? `Saldo ${formatMXN(balance)}` : "Liquidado"}
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-slate-400 uppercase shrink-0">
                            Abrir orden
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      {/* DOCK FIJO INFERIOR EN MÓVIL (visible cuando ya existen órdenes en bahía) */}
      {vehicles.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#0B0E13] border-t border-white/15 px-4 pt-2.5 safe-bottom">
          <button
            type="button"
            onClick={handleOpenNewVehicle}
            className="tactile-btn w-full py-3 rounded-md bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-lg flex items-center justify-center gap-2 min-h-[48px]"
          >
            <Plus className="w-5 h-5 stroke-[2.75]" aria-hidden="true" />
            <span>Nueva Orden en Bahía</span>
          </button>
        </div>
      )}

      {/* MODAL DE LICENCIA VENCIDA */}
      {showExpiredModal && (
        <div className="fixed inset-0 z-50 bg-[#0B0E13]/85 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="expired-title"
            className="bg-[#131822] text-white rounded-md max-w-md w-full overflow-hidden border border-white/15"
          >
            <div className="bg-[#0B0E13] px-5 py-3.5 border-b border-white/12 flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-amber-300">
                PRUEBA DE 7 DÍAS FINALIZADA
              </span>
              <button
                type="button"
                aria-label="Cerrar aviso"
                onClick={() => setShowExpiredModal(false)}
                className="p-1.5 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <h3
                id="expired-title"
                className="font-display text-2xl font-extrabold uppercase text-white"
              >
                Activa Kualli AutoTrack en {workshop.name}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Tus órdenes registradas y fotos están resguardadas. Elige tu plan con Kualli Web para desbloquear órdenes ilimitadas:
              </p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-md border border-white/15 p-3 bg-[#0B0E13]">
                  <span className="text-slate-400 block font-semibold">Plan Mensual</span>
                  <span className="font-display font-extrabold text-2xl text-white tabular-nums">
                    $790
                  </span>
                  <span className="text-slate-400 block">MXN / mes</span>
                </div>
                <div className="rounded-md border-2 border-[#DC2626] p-3 bg-[#0B0E13]">
                  <span className="text-red-400 font-bold block">Licencia Única</span>
                  <span className="font-display font-extrabold text-2xl text-white tabular-nums">
                    $3,900
                  </span>
                  <span className="text-slate-300 block">Pago único</span>
                </div>
              </div>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn w-full bg-[#15803D] hover:bg-emerald-700 text-white font-bold py-3.5 rounded-md flex items-center justify-center gap-2 min-h-[48px]"
              >
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
                <span>Activar ahora por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE ALTA RÁPIDA (SECCIONES CLARAS: UNIDAD + CLIENTE + FOTO RECEPCIÓN + COBRO OPCIONAL) */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-[#0B0E13]/85 flex items-end sm:items-center justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="intake-title"
            className="bg-white w-full sm:max-w-xl sm:rounded-md rounded-t-md max-h-[94dvh] flex flex-col border border-slate-300 overflow-hidden"
          >
            <div className="bg-[#0B0E13] text-white px-5 py-3.5 border-b border-white/12 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-[4px] bg-[#DC2626] text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0">
                  +
                </span>
                <div>
                  <h2
                    id="intake-title"
                    className="font-display font-extrabold uppercase tracking-wide text-xl leading-none"
                  >
                    Nueva Orden de Bahía
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Recepción rápida en 15 segundos · Enlace único automático
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Cerrar formulario"
                onClick={() => setShowNewModal(false)}
                className="w-10 h-10 rounded-md bg-[#131822] border border-white/15 text-slate-300 hover:text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleCreateVehicle}
              className="p-4 sm:p-5 sheet-scroll space-y-4 flex-1 bg-[#ECEEF2]"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-md bg-red-50 border border-red-300 px-3.5 py-2.5 text-sm text-red-800 font-semibold"
                >
                  {formError}
                </div>
              )}

              {/* SECCIÓN 01: UNIDAD */}
              <div className="bay-slab rounded-md p-3.5 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#DC2626]">
                    01 · Unidad en recepción
                  </span>
                  {plateOrFolio.trim() && (
                    <LicensePlateBadge value={plateOrFolio.trim()} />
                  )}
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="v-name"
                      className="block text-xs font-bold text-[#0B0E13] mb-1"
                    >
                      Vehículo (marca, modelo, color) *
                    </label>
                    <input
                      id="v-name"
                      type="text"
                      required
                      value={vehicleName}
                      onChange={(e) => setVehicleName(e.target.value)}
                      placeholder="Ej. Mazda CX-30 2024 · Gris"
                      className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold focus:bg-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="v-plate"
                      className="block text-xs font-bold text-[#0B0E13] mb-1"
                    >
                      Placa o Folio *
                    </label>
                    <input
                      id="v-plate"
                      type="text"
                      required
                      value={plateOrFolio}
                      onChange={(e) => setPlateOrFolio(e.target.value.toUpperCase())}
                      placeholder="UKD-482-A"
                      className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-mono font-bold uppercase focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* SECCIÓN 02: CLIENTE Y ENTREGA */}
              <div className="bay-slab rounded-md p-3.5 space-y-3">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0B0E13] block border-b border-slate-200 pb-2">
                  02 · Titular y fecha compromiso
                </span>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="v-client"
                      className="block text-xs font-bold text-[#0B0E13] mb-1"
                    >
                      Nombre del cliente *
                    </label>
                    <input
                      id="v-client"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Ej. Roberto Sánchez"
                      className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold focus:bg-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="v-phone"
                      className="block text-xs font-bold text-[#0B0E13] mb-1"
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
                      placeholder="4429876543"
                      className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold tabular-nums focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="v-delivery"
                    className="block text-xs font-bold text-[#0B0E13] mb-1"
                  >
                    Entrega estimada (opcional)
                  </label>
                  <input
                    id="v-delivery"
                    type="datetime-local"
                    value={estimatedDelivery}
                    onChange={(e) => setEstimatedDelivery(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold tabular-nums focus:bg-white"
                  />
                </div>
              </div>

              {/* SECCIÓN 03: FOTO RECEPCIÓN */}
              <div className="bay-slab rounded-md p-3.5 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0B0E13]">
                    03 · Evidencia de recepción (ANTES)
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 font-bold tabular-nums">
                    WEBP &lt;150 KB
                  </span>
                </div>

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
                    className="tactile-btn py-2.5 px-3 rounded-md bg-[#0B0E13] text-white font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px]"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>Tomar foto</span>
                  </button>
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className="tactile-btn py-2.5 px-3 rounded-md bg-[#F8FAFC] border border-slate-300 text-[#0B0E13] font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px]"
                  >
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>Elegir galería</span>
                  </button>
                </div>

                {compressingPhoto && (
                  <p className="text-xs text-[#1D4ED8] font-semibold">
                    Comprimiendo evidencia a WebP ligero...
                  </p>
                )}

                {initialPhotos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {initialPhotos.map((p, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={p.previewUrl}
                          alt={`Recepción ${idx + 1}`}
                          className="w-full h-16 object-cover rounded-[4px] border border-slate-300"
                        />
                        <span className="absolute bottom-1 left-1 bg-[#0B0E13]/85 text-white font-mono text-[9px] font-bold tabular-nums px-1 rounded-[2px]">
                          {p.sizeKB} KB
                        </span>
                        <button
                          type="button"
                          aria-label={`Quitar foto ${idx + 1}`}
                          onClick={() => removePreviewPhoto(idx)}
                          className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#DC2626] text-white flex items-center justify-center"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  aria-label="Nota opcional de recepción"
                  value={initialNote}
                  onChange={(e) => setInitialNote(e.target.value)}
                  placeholder="Nota de ingreso (ej. detalle previo en fascia derecha)"
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm text-[#0B0E13] focus:bg-white"
                />
              </div>

              {/* SECCIÓN 04: COBRO OPCIONAL */}
              <div className="bay-slab rounded-md p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0B0E13]">
                    04 · Cobro opcional
                  </span>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBalance}
                      onChange={(e) => setShowBalance(e.target.checked)}
                      className="w-4 h-4 accent-[#DC2626] rounded"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      Mostrar saldo al cliente
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor="v-total"
                      className="block text-[11px] font-bold text-slate-500 mb-1"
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
                      className="w-full px-2.5 py-2 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="v-deposit"
                      className="block text-[11px] font-bold text-slate-500 mb-1"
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
                      className="w-full px-2.5 py-2 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold text-slate-500 mb-1">
                      Saldo entrega
                    </span>
                    <div className="px-2.5 py-2 rounded-md bg-[#0B0E13] text-white font-display font-extrabold text-lg tabular-nums leading-tight truncate">
                      {formatMXN(pendingBalancePreview)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-1 pb-2 safe-bottom">
                <button
                  type="submit"
                  disabled={savingVehicle || compressingPhoto}
                  className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-lg py-4 rounded-md disabled:opacity-60 min-h-[52px]"
                >
                  {savingVehicle
                    ? "Registrando en bahía..."
                    : "Guardar y abrir expediente del auto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
