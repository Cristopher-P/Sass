"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Camera,
  Car,
  CheckCircle2,
  ChevronRight,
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

  // Campos de Alta Rápida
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
      <main className="min-h-svh bg-[#090D16] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white text-[#0F172A] rounded-2xl p-6 space-y-3 border border-slate-200">
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-[#0F172A]">
            Falta conectar Supabase en variables de entorno
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{configError}</p>
          <Link
            href="/"
            className="inline-block text-xs font-bold text-[#0F172A] underline underline-offset-4 pt-1"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  if (loading || !workshop) {
    return (
      <div className="min-h-svh bg-[#F4F5F7]">
        <div className="h-16 bg-[#090D16]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const upgradeWaUrl = buildKualliUpgradeWhatsAppUrl(workshop.name, workshop.phone);
  const workshopHasZeroVehicles = vehicles.length === 0;

  return (
    <div className="min-h-svh bg-[#F4F5F7] flex flex-col pb-24 sm:pb-12">
      {/* BARRA SUPERIOR DEL TALLER (#090D16) */}
      <header className="bg-[#090D16] text-white sticky top-0 z-30 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {workshop.logo_url ? (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-9 h-9 rounded-xl object-cover bg-white border border-white/15 shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: workshop.accent_color || "#2563EB" }}
                className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-white text-sm shrink-0"
              >
                {workshop.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-extrabold text-sm sm:text-base leading-tight truncate">
                {workshop.name}
              </h1>
              <p className="text-xs text-slate-400 truncate">
                {GIRO_LABELS[workshop.giro]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* CTA primario único en Desktop (cero duplicación en móvil) */}
            <button
              type="button"
              onClick={handleOpenNewVehicle}
              className="hidden sm:inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#090D16] font-bold text-xs sm:text-sm px-4 py-2 rounded-xl active:scale-[0.98] transition"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Nuevo auto</span>
            </button>

            <Link
              href="/taller/ajustes"
              aria-label="Ajustes del taller"
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/10 active:scale-95 transition"
            >
              <Settings className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 border border-white/10 active:scale-95 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cinta de estado de Prueba 7 Días / Licencia Activa */}
        {trial.isPaidActive ? (
          <div className="bg-white/[0.03] border-t border-white/10 px-4 sm:px-6 py-1.5">
            <div className="max-w-6xl mx-auto flex items-center justify-between text-xs text-emerald-300">
              <span className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Licencia Activa · Kualli AutoTrack
              </span>
              <span className="text-slate-400">Espacio aislado</span>
            </div>
          </div>
        ) : trial.isTrialExpired ? (
          <div className="bg-amber-600 text-white px-4 sm:px-6 py-2">
            <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Prueba finalizada · Tus órdenes siguen intactas
              </span>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#090D16] text-white font-bold px-3 py-1 rounded-lg"
              >
                Activar versión definitiva por WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="bg-white/[0.03] border-t border-white/10 px-4 sm:px-6 py-1.5">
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
                <MessageCircle className="w-3.5 h-3.5" />
                Activar versión definitiva por WhatsApp
              </a>
            </div>
          </div>
        )}
      </header>

      {/* CONTENIDO OPERATIVO (max-w-6xl en desktop) */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 space-y-5 flex-1">
        {dashError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700">
            {dashError}
          </div>
        )}

        {/* Aviso limpio cuando la prueba venció (sin borrar datos) */}
        {trial.isTrialExpired && (
          <div className="card-elevated rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-extrabold text-base text-[#0F172A]">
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
              className="inline-flex items-center justify-center gap-2 bg-[#16A34A] hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 rounded-xl shrink-0 active:scale-[0.98] transition"
            >
              <MessageCircle className="w-4 h-4" />
              Activar por WhatsApp
            </a>
          </div>
        )}

        {/* FILA DE 3 TARJETAS KPI */}
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <div className="card-elevated rounded-2xl px-3.5 py-3 sm:p-4">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 block">
              En taller
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tabular-nums mt-0.5 block">
              {metrics.in_shop}
            </span>
          </div>

          <div className="card-elevated rounded-2xl px-3.5 py-3 sm:p-4">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 block truncate">
              Listos entrega
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-[#16A34A] tabular-nums mt-0.5 block">
              {metrics.ready}
            </span>
          </div>

          <div className="card-elevated rounded-2xl px-3.5 py-3 sm:p-4">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 block truncate">
              Por cobrar
            </span>
            <span className="text-base sm:text-2xl font-extrabold text-[#0F172A] tabular-nums mt-1 sm:mt-0.5 block truncate">
              {formatMXN(metrics.receivableOnFloor)}
            </span>
          </div>
        </section>

        {/* BARRA DE BÚSQUEDA Y FILTROS RÁPIDOS */}
        <section className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar placa o cliente..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-[#0F172A] text-sm font-medium focus:bg-white transition"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 bg-slate-200/75 p-1 rounded-xl sm:w-auto sm:min-w-[340px]">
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
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 px-2.5 rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 ${
                    active
                      ? "bg-white text-[#0F172A] shadow-2xs"
                      : "text-slate-600 hover:text-[#0F172A]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                      active
                        ? "bg-[#0F172A] text-white"
                        : "bg-slate-300/80 text-slate-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ESTADO VACÍO LIMPIO (0 VEHÍCULOS) O GRID MULTI-COLUMNA DE TARJETAS PRO */}
        {workshopHasZeroVehicles && !search ? (
          <div className="card-elevated rounded-2xl p-7 sm:p-10 text-center max-w-xl mx-auto space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F4F5F7] border border-slate-200 text-[#0F172A] flex items-center justify-center mx-auto">
              <Car className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-extrabold text-[#0F172A] text-lg">
                Tu piso en {workshop.name} está listo
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto">
                Registra tu primer vehículo real en 15 segundos para activar su seguimiento fotográfico por WhatsApp.
              </p>
            </div>

            <div className="max-w-sm mx-auto flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleOpenNewVehicle}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-sm sm:text-base px-5 py-3.5 rounded-xl active:scale-[0.99] transition"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Registrar mi primer vehículo real</span>
              </button>

              <button
                type="button"
                disabled={creatingDemo}
                onClick={handleLoadOneDemoVehicle}
                className="w-full inline-flex items-center justify-center gap-1.5 text-slate-600 hover:text-[#0F172A] bg-[#F4F5F7] hover:bg-slate-200/70 border border-slate-200 font-semibold text-xs px-4 py-2.5 rounded-xl active:scale-[0.99] transition disabled:opacity-60"
              >
                <FlaskConical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>
                  {creatingDemo
                    ? "Cargando vehículo de prueba..."
                    : "Cargar 1 vehículo de prueba (se borra en 1 toque)"}
                </span>
              </button>
            </div>
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div className="card-elevated rounded-2xl p-8 text-center max-w-lg mx-auto space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-[#F4F5F7] text-slate-500 flex items-center justify-center mx-auto">
              <Car className="w-5 h-5" />
            </div>
            <p className="font-bold text-[#0F172A] text-base pt-1">
              {search
                ? "Sin coincidencias para tu búsqueda"
                : activeTab === "in_shop"
                  ? "No hay vehículos activos en taller"
                  : activeTab === "ready"
                    ? "No hay vehículos listos para entrega"
                    : "Aún no hay vehículos entregados"}
            </p>
            <p className="text-xs text-slate-500">
              Cambia de filtro o registra una nueva recepción.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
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
                  className="card-elevated rounded-2xl p-4 flex flex-col justify-between gap-3.5 hover:border-slate-300 active:scale-[0.995] transition"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Miniatura real o placeholder limpio con contador de fotos */}
                    {latestPhoto ? (
                      <div className="relative w-18 h-18 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                        <img
                          src={latestPhoto}
                          alt={vehicle.vehicle_name}
                          className="w-full h-full object-cover"
                        />
                        {totalPhotos > 1 && (
                          <span className="absolute bottom-1 right-1 bg-[#090D16]/85 text-white text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums">
                            {totalPhotos}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="w-18 h-18 rounded-xl bg-[#F4F5F7] border border-slate-200 flex flex-col items-center justify-center text-slate-400 shrink-0">
                        <Camera className="w-4 h-4 text-slate-400" />
                        <span className="text-[10px] font-semibold text-slate-500 mt-1 tabular-nums">
                          {totalPhotos} fotos
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <LicensePlateBadge value={vehicle.plate_or_folio} />
                          {vehicle.is_demo && (
                            <button
                              type="button"
                              disabled={deletingDemoId === vehicle.id}
                              onClick={(e) => handleOneTapDeleteDemo(e, vehicle.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-50 hover:bg-red-50 text-amber-900 hover:text-red-700 border border-amber-200 hover:border-red-300 px-2 py-0.5 rounded-md transition"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>
                                {deletingDemoId === vehicle.id
                                  ? "Borrando..."
                                  : "Demo · Borrar"}
                              </span>
                            </button>
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </div>

                      <h2 className="font-extrabold text-[#0F172A] text-base mt-1.5 leading-snug break-words">
                        {vehicle.vehicle_name}
                      </h2>

                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {vehicle.client_name}
                      </p>
                    </div>
                  </div>

                  {/* Barra segmentada de 4 pasos + etapa actual + tiempo relativo */}
                  <div className="space-y-2 pt-1 border-t border-slate-100">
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
                            className={`h-1.5 rounded-full ${
                              completed
                                ? "bg-[#16A34A]"
                                : current
                                  ? "bg-[#2563EB]"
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
                            ? "text-[#16A34A]"
                            : "text-[#2563EB]"
                        }`}
                      >
                        <span className="tabular-nums">{vehicle.current_stage}/4</span> ·{" "}
                        {stageLabel}
                      </span>

                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        {vehicle.total_amount > 0 && balance > 0 && (
                          <span className="font-bold text-[#0F172A]">
                            {formatMXN(balance)}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTimeMX(vehicle.updated_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      {/* CTA PRIMARIO FLOTANTE MÓVIL (1 solo botón en móvil; oculto si el estado vacío ya muestra su CTA primario) */}
      {!(workshopHasZeroVehicles && !search) && (
        <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-gradient-to-t from-[#F4F5F7] via-[#F4F5F7]/95 to-transparent px-4 pt-2 pb-4 safe-bottom">
          <button
            type="button"
            onClick={handleOpenNewVehicle}
            className="w-full py-3.5 rounded-xl bg-[#0F172A] text-white font-bold text-base shadow-lg flex items-center justify-center gap-2 active:scale-[0.99] transition"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>Nuevo auto</span>
          </button>
        </div>
      )}

      {/* MODAL LIMPIO CUANDO LA PRUEBA VENCIÓ */}
      {showExpiredModal && (
        <div className="fixed inset-0 z-50 bg-[#090D16]/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full">
                <Lock className="w-3.5 h-3.5" />
                Periodo de prueba concluido
              </span>
              <button
                type="button"
                onClick={() => setShowExpiredModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="text-xl font-extrabold text-[#0F172A]">
              Activa Kualli AutoTrack en {workshop.name}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tus órdenes registradas y fotos están resguardadas. Elige tu modalidad con Kualli Web para desbloquear recepciones ilimitadas:
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-slate-200 p-3 bg-[#F8FAFC]">
                <span className="text-slate-500 block">Plan Mensual</span>
                <span className="font-extrabold text-lg text-[#0F172A] tabular-nums">
                  $790
                </span>
                <span className="text-slate-500 block">MXN / mes</span>
              </div>
              <div className="rounded-xl border-2 border-[#0F172A] p-3 bg-[#F8FAFC]">
                <span className="text-[#0F172A] font-bold block">Pago Único</span>
                <span className="font-extrabold text-lg text-[#0F172A] tabular-nums">
                  $3,900
                </span>
                <span className="text-slate-600 block">Licencia anual/única</span>
              </div>
            </div>
            <a
              href={upgradeWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-[#16A34A] hover:bg-emerald-700 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <MessageCircle className="w-5 h-5" />
              Activar ahora por WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* MODAL / SHEET DE ALTA RÁPIDA DE AUTO (15 SEG) */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-[#090D16]/75 flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[94dvh] flex flex-col border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-extrabold text-lg text-[#0F172A]">
                  Nueva recepción de vehículo
                </h2>
                <p className="text-xs text-slate-500">
                  Genera enlace privado de seguimiento al guardar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-2 rounded-xl bg-[#F4F5F7] text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateVehicle}
              className="p-5 overflow-y-auto space-y-4 flex-1"
            >
              {formError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Vehículo (marca, modelo, color) *
                  </label>
                  <input
                    type="text"
                    required
                    value={vehicleName}
                    onChange={(e) => setVehicleName(e.target.value)}
                    placeholder="Ej. Mazda CX-30 2023 · Gris"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-medium focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Placa o Folio *
                  </label>
                  <input
                    type="text"
                    required
                    value={plateOrFolio}
                    onChange={(e) => setPlateOrFolio(e.target.value.toUpperCase())}
                    placeholder="UKD-482-A"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-mono font-bold uppercase focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nombre del cliente *
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ej. Roberto Sánchez"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-medium focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp cliente (10 dígitos) *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    maxLength={10}
                    value={clientPhone}
                    onChange={(e) =>
                      setClientPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="4429876543"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-semibold tabular-nums focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Fecha y hora estimada de entrega
                </label>
                <input
                  type="datetime-local"
                  value={estimatedDelivery}
                  onChange={(e) => setEstimatedDelivery(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] text-[#0F172A] font-medium tabular-nums focus:bg-white"
                />
              </div>

              {/* FOTO INICIAL DE RECEPCIÓN */}
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A]">
                    Foto de recepción (ANTES / Recepción)
                  </span>
                  <span className="text-[11px] text-slate-500 font-semibold tabular-nums">
                    WebP &lt;150 KB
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
                    className="py-2.5 px-3 rounded-xl bg-[#0F172A] text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
                  >
                    <Camera className="w-4 h-4" />
                    Abrir cámara
                  </button>
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className="py-2.5 px-3 rounded-xl bg-white border border-slate-300 text-[#0F172A] font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Subir de galería
                  </button>
                </div>

                {compressingPhoto && (
                  <p className="text-xs text-[#2563EB] font-semibold">
                    Comprimiendo imagen a WebP ligero...
                  </p>
                )}

                {initialPhotos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {initialPhotos.map((p, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={p.previewUrl}
                          alt={`Recepción ${idx + 1}`}
                          className="w-full h-16 object-cover rounded-lg border border-slate-300"
                        />
                        <span className="absolute bottom-1 left-1 bg-[#090D16]/85 text-white text-[9px] font-semibold tabular-nums px-1 rounded">
                          {p.sizeKB} KB
                        </span>
                        <button
                          type="button"
                          onClick={() => removePreviewPhoto(idx)}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  value={initialNote}
                  onChange={(e) => setInitialNote(e.target.value)}
                  placeholder="Nota opcional de ingreso (ej. detalle en fascia derecha)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A]"
                />
              </div>

              {/* CONTROL FINANCIERO OPCIONAL */}
              <div className="rounded-xl border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A]">
                    Presupuesto y anticipo (opcional)
                  </span>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBalance}
                      onChange={(e) => setShowBalance(e.target.checked)}
                      className="w-4 h-4 accent-[#2563EB] rounded"
                    />
                    <span className="text-xs font-semibold text-slate-600">
                      Mostrar al cliente
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Total ($)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={totalAmount}
                      onChange={(e) => setTotalAmount(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Anticipo ($)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Saldo al entregar
                    </span>
                    <div className="px-2.5 py-2 rounded-lg bg-[#F4F5F7] border border-slate-200 font-bold text-sm text-[#0F172A] tabular-nums truncate">
                      {formatMXN(pendingBalancePreview)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-1 pb-2">
                <button
                  type="submit"
                  disabled={savingVehicle || compressingPhoto}
                  className="w-full bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-base py-4 rounded-xl disabled:opacity-60 active:scale-[0.99] transition"
                >
                  {savingVehicle
                    ? "Guardando orden..."
                    : "Guardar y abrir seguimiento del auto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
