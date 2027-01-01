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
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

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
      <main className="min-h-svh bg-[#0B0E13] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white text-[#0B0E13] rounded-md p-6 space-y-3 border border-slate-300">
          <div className="w-11 h-11 rounded-md bg-amber-100 text-amber-800 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-extrabold uppercase text-[#0B0E13]">
            Configuración de Supabase pendiente
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{configError}</p>
          <Link
            href="/"
            className="inline-block text-xs font-bold text-[#0B0E13] underline underline-offset-4 pt-1"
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
        <div className="h-16 bg-[#0B0E13]" />
        <div className="h-20 bg-white border-b border-slate-300" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 rounded-md bg-white border border-slate-300 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const upgradeWaUrl = buildKualliUpgradeWhatsAppUrl(workshop.name, workshop.phone);
  const workshopHasZeroVehicles = vehicles.length === 0;

  return (
    <div className="min-h-svh bg-[#ECEEF2] flex flex-col pb-24 sm:pb-12">
      {/* CABEZAL DE INSTRUMENTACIÓN DEL TALLER (#0B0E13) */}
      <header className="bg-[#0B0E13] text-white sticky top-0 z-30 border-b border-white/15 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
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
              <h1 className="font-display font-extrabold uppercase tracking-wide text-lg sm:text-xl leading-none truncate">
                {workshop.name}
              </h1>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {GIRO_LABELS[workshop.giro]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* CTA primario en Desktop (en móvil vive en el dock nativo inferior) */}
            <button
              type="button"
              onClick={handleOpenNewVehicle}
              className="tactile-btn hidden sm:inline-flex items-center gap-1.5 bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-sm px-4 py-2.5 rounded-md min-h-[42px]"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              <span>Nueva recepción</span>
            </button>

            <Link
              href="/taller/ajustes"
              aria-label="Ajustes del taller"
              className="tactile-btn w-11 h-11 rounded-md bg-[#131822] hover:bg-white/10 text-slate-200 border border-white/15 flex items-center justify-center"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              className="tactile-btn w-11 h-11 rounded-md bg-[#131822] hover:bg-white/10 text-slate-300 border border-white/15 flex items-center justify-center"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Cinta de estado de licencia / prueba */}
        {trial.isPaidActive ? (
          <div className="bg-[#131822] border-t border-white/10 px-4 sm:px-6 py-1.5">
            <div className="max-w-6xl mx-auto flex items-center justify-between text-xs text-emerald-300">
              <span className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Licencia Activa · Bahía aislada
              </span>
              <span className="font-mono text-[11px] text-slate-400">{workshop.slug}</span>
            </div>
          </div>
        ) : trial.isTrialExpired ? (
          <div className="bg-amber-600 text-white px-4 sm:px-6 py-2">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Prueba finalizada · Tus órdenes siguen intactas
              </span>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#0B0E13] text-white font-bold px-3 py-1 rounded-[4px]"
              >
                Activar versión definitiva por WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="bg-[#131822] border-t border-white/10 px-4 sm:px-6 py-1.5">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-300 font-semibold tabular-nums">
                Prueba gratis: quedan {trial.daysLeft}{" "}
                {trial.daysLeft === 1 ? "día" : "días"}
              </span>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-300 font-bold hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Activar versión definitiva por WhatsApp
              </a>
            </div>
          </div>
        )}
      </header>

      {/* REGLA DE TELEMETRÍA DE PISO (Plancha continua sin tarjetas burbuja) */}
      <section className="bg-white border-b border-slate-300">
        <div className="max-w-6xl mx-auto grid grid-cols-3 divide-x divide-slate-200">
          <div className="px-4 sm:px-6 py-3 sm:py-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              En bahía
            </span>
            <span className="font-display font-extrabold text-2xl sm:text-3xl text-[#0B0E13] tabular-nums leading-none mt-1 block">
              {metrics.in_shop}
            </span>
          </div>

          <div className="px-4 sm:px-6 py-3 sm:py-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block truncate">
              Listos entrega
            </span>
            <span className="font-display font-extrabold text-2xl sm:text-3xl text-[#15803D] tabular-nums leading-none mt-1 block">
              {metrics.ready}
            </span>
          </div>

          <div className="px-4 sm:px-6 py-3 sm:py-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block truncate">
              Por cobrar
            </span>
            <span className="font-display font-extrabold text-xl sm:text-3xl text-[#0B0E13] tabular-nums leading-none mt-1.5 sm:mt-1 block truncate">
              {formatMXN(metrics.receivableOnFloor)}
            </span>
          </div>
        </div>
      </section>

      {/* CONTENIDO DE PISO */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 space-y-5 flex-1">
        {dashError && (
          <div
            role="alert"
            className="rounded-md bg-red-50 border border-red-300 px-4 py-3 text-sm font-semibold text-red-800"
          >
            {dashError}
          </div>
        )}

        {trial.isTrialExpired && (
          <div className="bay-slab rounded-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold uppercase text-[#0B0E13]">
                  Activa tu plan definitivo para recibir autos nuevos
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Todas tus órdenes y fotografías están resguardadas en {workshop.name}.
                </p>
              </div>
            </div>
            <a
              href={upgradeWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn inline-flex items-center justify-center gap-2 bg-[#15803D] hover:bg-emerald-800 text-white font-bold text-sm px-4 py-3 rounded-md shrink-0 min-h-[44px]"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Activar por WhatsApp</span>
            </a>
          </div>
        )}

        {/* BUSCADOR Y CONMUTADOR ARQUITECTÓNICO DE ESTADOS */}
        <section className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Buscar vehículo por placa, modelo o cliente"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar placa o cliente..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-md bg-white border border-slate-300 text-[#0B0E13] text-sm font-semibold focus:bg-white transition min-h-[44px]"
            />
          </div>

          <div
            role="tablist"
            aria-label="Estado de órdenes en piso"
            className="grid grid-cols-3 border border-slate-300 rounded-md overflow-hidden divide-x divide-slate-300 bg-white sm:min-w-[350px]"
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
                  className={`tactile-btn relative py-2.5 px-2 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 min-h-[44px] ${
                    active
                      ? "bg-[#0B0E13] text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.2 rounded-[3px] tabular-nums ${
                      active
                        ? "bg-white/15 text-white"
                        : "bg-slate-200 text-slate-700"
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
        </section>

        {/* ESTACIÓN BAHÍA-00 (0 AUTOS) O EXPEDIENTES TROQUELADOS DE BAHÍA */}
        {workshopHasZeroVehicles && !search ? (
          <div className="rounded-md overflow-hidden border border-slate-300 bg-white max-w-xl mx-auto">
            <div className="bg-[#0B0E13] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-mono text-xs font-bold tracking-wider text-slate-300">
                BAHÍA 01 · DISPONIBLE
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Piso listo</span>
              </span>
            </div>

            <div className="p-6 sm:p-8 text-center space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#0B0E13] leading-tight">
                Registra tu primera unidad en {workshop.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
                Abre una orden real en 15 segundos para capturar fotos de recepción y generar el enlace de custodia por WhatsApp.
              </p>

              <div className="max-w-sm mx-auto flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleOpenNewVehicle}
                  className="tactile-btn w-full inline-flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-lg px-5 py-3.5 rounded-md min-h-[50px]"
                >
                  <Plus className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
                  <span>Registrar mi primer vehículo real</span>
                </button>

                <button
                  type="button"
                  disabled={creatingDemo}
                  onClick={handleLoadOneDemoVehicle}
                  className="tactile-btn w-full inline-flex items-center justify-center gap-1.5 text-slate-700 hover:text-[#0B0E13] bg-[#ECEEF2] hover:bg-slate-300/60 border border-slate-300 font-semibold text-xs px-4 py-3 rounded-md min-h-[44px] disabled:opacity-60"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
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
          <div className="bay-slab rounded-md p-8 text-center max-w-lg mx-auto space-y-2">
            <Car className="w-6 h-6 text-slate-500 mx-auto" aria-hidden="true" />
            <p className="font-display text-xl font-extrabold uppercase text-[#0B0E13] pt-1">
              {search
                ? "Sin coincidencias en piso"
                : activeTab === "in_shop"
                  ? "Sin unidades activas en bahía"
                  : activeTab === "ready"
                    ? "Sin unidades listas para entrega"
                    : "Historial de entregados vacío"}
            </p>
            <p className="text-xs text-slate-500">
              Cambia de pestaña o abre una nueva recepción.
            </p>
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
              const latestPhoto = vehicle.updates.find((u) => u.photos?.length > 0)
                ?.photos[0];
              const balance = Math.max(
                0,
                Number(vehicle.total_amount) - Number(vehicle.deposit_amount)
              );

              return (
                <Link
                  key={vehicle.id}
                  href={`/taller/auto/${vehicle.id}`}
                  className="tactile-btn bay-dossier-hover rounded-md overflow-hidden border border-slate-300 bg-white flex flex-col justify-between"
                >
                  {/* Cabezal troquelado de expediente */}
                  <div className="bg-[#0B0E13] text-white px-3.5 py-2 flex items-center justify-between gap-2">
                    <LicensePlateBadge value={vehicle.plate_or_folio} inverted />

                    <div className="flex items-center gap-2">
                      {vehicle.is_demo && (
                        <button
                          type="button"
                          disabled={deletingDemoId === vehicle.id}
                          onClick={(e) => handleOneTapDeleteDemo(e, vehicle.id)}
                          className="tactile-btn inline-flex items-center gap-1 text-[11px] font-bold bg-amber-400 hover:bg-red-500 text-[#0B0E13] hover:text-white px-2 py-1 rounded-[3px] min-h-[28px]"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          <span>
                            {deletingDemoId === vehicle.id
                              ? "Borrando..."
                              : "Demo · Borrar"}
                          </span>
                        </button>
                      )}
                      <span className="font-mono text-[11px] font-bold text-slate-300 tabular-nums">
                        0{vehicle.current_stage}/04
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    </div>
                  </div>

                  {/* Cuerpo del expediente */}
                  <div className="p-3.5 flex items-start gap-3.5">
                    {latestPhoto ? (
                      <div className="relative w-20 h-20 rounded-[4px] overflow-hidden border border-slate-300 bg-[#0B0E13] shrink-0">
                        <img
                          src={latestPhoto}
                          alt={vehicle.vehicle_name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 right-1 bg-[#0B0E13]/85 text-white font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] tabular-nums">
                          {totalPhotos}
                        </span>
                      </div>
                    ) : (
                      <div className="w-20 h-20 rounded-[4px] bg-[#131822] text-slate-300 flex flex-col items-center justify-center shrink-0">
                        <Camera className="w-4 h-4 text-slate-400" aria-hidden="true" />
                        <span className="font-mono text-[10px] font-bold text-slate-400 mt-1 tabular-nums">
                          {totalPhotos} FOTOS
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <h2 className="font-display font-extrabold text-xl uppercase tracking-tight text-[#0B0E13] leading-[1.05] break-words">
                        {vehicle.vehicle_name}
                      </h2>
                      <p className="text-xs font-semibold text-slate-600 truncate mt-1">
                        {vehicle.client_name}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1 inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {formatRelativeTimeMX(vehicle.updated_at)}
                      </p>
                    </div>
                  </div>

                  {/* Medidor inferior de 4 celdas LED */}
                  <div className="px-3.5 py-2.5 bg-[#F8FAFC] border-t border-slate-200 space-y-2">
                    <div className="grid grid-cols-4 gap-1">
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

                      {vehicle.total_amount > 0 && (
                        <span className="font-bold text-[#0B0E13] tabular-nums shrink-0">
                          {balance > 0 ? `Saldo ${formatMXN(balance)}` : "Liquidado"}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      {/* DOCK INFERIOR NATIVO EN MÓVIL (siempre evidente en pulgar cuando hay órdenes o búsqueda activa) */}
      {!(workshopHasZeroVehicles && !search) && (
        <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-[#0B0E13] border-t border-white/15 px-4 pt-2.5 safe-bottom">
          <button
            type="button"
            onClick={handleOpenNewVehicle}
            className="tactile-btn w-full py-3.5 rounded-md bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-lg flex items-center justify-center gap-2 min-h-[48px]"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
            <span>Nueva recepción</span>
          </button>
        </div>
      )}

      {/* MODAL DE LICENCIA VENCIDA */}
      {showExpiredModal && (
        <div className="fixed inset-0 z-50 bg-[#0B0E13]/80 flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="expired-title"
            className="bg-white rounded-md max-w-md w-full overflow-hidden border border-slate-300"
          >
            <div className="bg-[#0B0E13] text-white px-5 py-3.5 flex items-center justify-between">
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
                className="font-display text-2xl font-extrabold uppercase text-[#0B0E13]"
              >
                Activa Kualli AutoTrack en {workshop.name}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Tus órdenes registradas y fotos están resguardadas. Elige tu modalidad con Kualli Web para desbloquear recepciones ilimitadas:
              </p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-md border border-slate-300 p-3 bg-[#F8FAFC]">
                  <span className="text-slate-500 block font-semibold">Plan Mensual</span>
                  <span className="font-display font-extrabold text-2xl text-[#0B0E13] tabular-nums">
                    $790
                  </span>
                  <span className="text-slate-500 block">MXN / mes</span>
                </div>
                <div className="rounded-md border-2 border-[#0B0E13] p-3 bg-[#F8FAFC]">
                  <span className="text-[#0B0E13] font-bold block">Licencia Anual/Única</span>
                  <span className="font-display font-extrabold text-2xl text-[#0B0E13] tabular-nums">
                    $3,900
                  </span>
                  <span className="text-slate-600 block">Pago único</span>
                </div>
              </div>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn w-full bg-[#15803D] hover:bg-emerald-800 text-white font-bold py-3.5 rounded-md flex items-center justify-center gap-2 min-h-[48px]"
              >
                <MessageCircle className="w-5 h-5" aria-hidden="true" />
                <span>Activar ahora por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* SHEET NATIVO DE ALTA RÁPIDA DE VEHÍCULO (15 SEG) */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-[#0B0E13]/80 flex items-end sm:items-center justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="intake-title"
            className="bg-white w-full sm:max-w-lg sm:rounded-md rounded-t-lg max-h-[94dvh] flex flex-col border border-slate-300 overflow-hidden"
          >
            <div className="bg-[#0B0E13] text-white px-5 py-3.5 flex items-center justify-between shrink-0">
              <div>
                <h2
                  id="intake-title"
                  className="font-display font-extrabold uppercase tracking-wide text-xl leading-none"
                >
                  Nueva recepción en bahía
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Genera código único de custodia al guardar
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar formulario"
                onClick={() => setShowNewModal(false)}
                className="w-10 h-10 rounded-md bg-[#131822] text-slate-300 hover:text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleCreateVehicle}
              className="p-5 sheet-scroll space-y-4 flex-1"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-md bg-red-50 border border-red-300 px-3.5 py-2.5 text-sm text-red-800 font-semibold"
                >
                  {formError}
                </div>
              )}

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
                    placeholder="Ej. CUPRA Formentor 2024 · Gris"
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold focus:bg-white"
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
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-mono font-bold uppercase focus:bg-white"
                  />
                </div>
              </div>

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
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="v-phone"
                    className="block text-xs font-bold text-[#0B0E13] mb-1"
                  >
                    WhatsApp cliente (10 dígitos) *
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
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold tabular-nums focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="v-delivery"
                  className="block text-xs font-bold text-[#0B0E13] mb-1"
                >
                  Fecha y hora estimada de entrega
                </label>
                <input
                  id="v-delivery"
                  type="datetime-local"
                  value={estimatedDelivery}
                  onChange={(e) => setEstimatedDelivery(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold tabular-nums focus:bg-white"
                />
              </div>

              {/* EVIDENCIA DE INGRESO */}
              <div className="rounded-md border border-slate-300 bg-[#F8FAFC] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0B0E13]">
                    Evidencia de recepción (ANTES)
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
                    <span>Abrir cámara</span>
                  </button>
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className="tactile-btn py-2.5 px-3 rounded-md bg-white border border-slate-300 text-[#0B0E13] font-bold text-xs flex items-center justify-center gap-1.5 min-h-[44px]"
                  >
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>Subir galería</span>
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
                  placeholder="Observación de ingreso (ej. rayón previo en fascia derecha)"
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-sm text-[#0B0E13]"
                />
              </div>

              {/* CONTROL FINANCIERO */}
              <div className="rounded-md border border-slate-300 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0B0E13]">
                    Presupuesto y anticipo (opcional)
                  </span>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBalance}
                      onChange={(e) => setShowBalance(e.target.checked)}
                      className="w-4 h-4 accent-[#0B0E13] rounded"
                    />
                    <span className="text-xs font-semibold text-slate-700">
                      Visible al cliente
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      htmlFor="v-total"
                      className="block text-[11px] font-bold text-slate-500 mb-1"
                    >
                      Total ($)
                    </label>
                    <input
                      id="v-total"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={totalAmount}
                      onChange={(e) => setTotalAmount(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-2 rounded-md border border-slate-300 font-semibold tabular-nums"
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
                      className="w-full px-2.5 py-2 rounded-md border border-slate-300 font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-bold text-slate-500 mb-1">
                      Saldo entrega
                    </span>
                    <div className="px-2.5 py-2 rounded-md bg-[#ECEEF2] border border-slate-300 font-bold text-base text-[#0B0E13] tabular-nums truncate">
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
