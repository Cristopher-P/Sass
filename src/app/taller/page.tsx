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
  formatDateTimeMX,
  formatMXN,
  getTrialStatus,
  GIRO_LABELS,
} from "@/lib/constants";
import { compressImageToWebP } from "@/lib/image-compressor";
import { isSupabaseConfigured, SUPABASE_CONFIG_ERROR } from "@/lib/supabase";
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

  // Estado para creación opcional de 1 vehículo de prueba borrable en 1 toque
  const [creatingDemo, setCreatingDemo] = useState(false);
  const [deletingDemoId, setDeletingDemoId] = useState<string | null>(null);
  const [dashError, setDashError] = useState<string | null>(null);

  // Modal de Alta Rápida (15 seg) o Pantalla de Plan Vencido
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

  const counts = useMemo(() => {
    return {
      in_shop: vehicles.filter((v) => v.order_status === "in_shop").length,
      ready: vehicles.filter((v) => v.order_status === "ready").length,
      delivered: vehicles.filter((v) => v.order_status === "delivered").length,
    };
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
      setDashError(err instanceof Error ? err.message : "No se pudo cargar el vehículo de prueba.");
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
      setDashError(err instanceof Error ? err.message : "Error al borrar vehículo de prueba.");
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
      <main className="min-h-svh bg-[#0F172A] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white text-[#0F172A] rounded-2xl p-6 space-y-3 shadow-2xl">
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900">
            Falta conectar Supabase en variables de entorno
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{configError}</p>
          <Link
            href="/"
            className="inline-block text-xs font-bold text-blue-700 hover:underline pt-1"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  if (loading || !workshop) {
    return (
      <main className="min-h-svh bg-[#F1F5F9] flex items-center justify-center">
        <div className="text-sm font-semibold text-slate-600">
          Cargando panel de tu taller...
        </div>
      </main>
    );
  }

  const accentColor = workshop.accent_color || "#1D4ED8";
  const upgradeWaUrl = buildKualliUpgradeWhatsAppUrl(workshop.name, workshop.phone);
  const workshopHasZeroVehicles = vehicles.length === 0;

  return (
    <div className="min-h-svh bg-[#F1F5F9] flex flex-col pb-24">
      {/* BARRA SUPERIOR DEL TALLER */}
      <header className="bg-[#0F172A] text-white sticky top-0 z-30 shadow-md">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {workshop.logo_url ? (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-10 h-10 rounded-xl object-cover bg-white border border-slate-700 shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: accentColor }}
                className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-white text-base shrink-0"
              >
                {workshop.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-extrabold text-base leading-tight truncate">
                {workshop.name}
              </h1>
              <p className="text-xs text-slate-400 truncate">
                {GIRO_LABELS[workshop.giro]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/taller/ajustes"
              aria-label="Ajustes del taller"
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition"
            >
              <Settings className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 active:scale-95 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cinta de estado de Prueba 7 Días / Plan Activo */}
        {trial.isPaidActive ? (
          <div className="bg-emerald-950/90 border-t border-emerald-800/60 px-4 py-1.5">
            <div className="max-w-3xl mx-auto flex items-center justify-between text-xs text-emerald-300">
              <span className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Licencia Activa · Kualli AutoTrack
              </span>
              <span className="text-emerald-400/80">Espacio aislado</span>
            </div>
          </div>
        ) : trial.isTrialExpired ? (
          <div className="bg-amber-600 text-white px-4 py-2">
            <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Prueba finalizada · Tus órdenes siguen intactas
              </span>
              <a
                href={upgradeWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-slate-950 text-white font-bold px-3 py-1 rounded-lg"
              >
                Activar versión definitiva por WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="bg-slate-900 border-t border-slate-800 px-4 py-2">
            <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-300 font-semibold">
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

      {/* CONTENIDO PRINCIPAL */}
      <main className="max-w-3xl w-full mx-auto px-4 pt-4 space-y-4 flex-1">
        {dashError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700">
            {dashError}
          </div>
        )}

        {/* Pantalla limpia de activación cuando la prueba venció (sin borrar datos) */}
        {trial.isTrialExpired && (
          <div className="bg-white rounded-2xl border-2 border-amber-400 p-4 sm:p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div className="space-y-2 flex-1">
                <h2 className="font-extrabold text-base text-slate-900">
                  Activa tu plan definitivo para seguir recibiendo autos nuevos
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Ninguno de tus autos ni fotos se ha borrado. Activa tu cuenta con Kualli Web para desbloquear órdenes ilimitadas en {workshop.name}.
                </p>
                <div className="pt-1 flex flex-wrap gap-2">
                  <a
                    href={upgradeWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#16A34A] text-white font-bold text-sm px-4 py-2.5 rounded-xl shadow-sm active:scale-[0.98]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Activar por WhatsApp con Kualli Web
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Buscador y Botón + Nuevo Auto */}
        <div className="flex gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar placa, auto o cliente..."
              className="w-full pl-10 pr-3 py-3 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm font-medium shadow-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="button"
            onClick={handleOpenNewVehicle}
            style={{ backgroundColor: trial.isTrialExpired ? "#64748B" : accentColor }}
            className="inline-flex items-center gap-1.5 text-white font-bold text-xs sm:text-sm px-3.5 sm:px-4 py-3 rounded-xl shadow-sm active:scale-[0.98] transition shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Auto</span>
          </button>
        </div>

        {/* Filtros rápidos (Tabs) */}
        <div className="grid grid-cols-3 gap-1.5 bg-slate-200/80 p-1 rounded-xl">
          {(
            [
              { id: "in_shop", label: "En taller", count: counts.in_shop },
              { id: "ready", label: "Listos", count: counts.ready },
              { id: "delivered", label: "Entregados", count: counts.delivered },
            ] as { id: FilterTab; label: string; count: number }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2.5 px-2 rounded-lg text-xs sm:text-sm font-bold transition flex items-center justify-center gap-1.5 ${
                  active
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-300/80 text-slate-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Estado vacío limpio cuando el taller tiene 0 vehículos */}
        {workshopHasZeroVehicles && !search ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-7 sm:p-9 text-center space-y-4 shadow-xs">
            <div className="w-13 h-13 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mx-auto">
              <Car className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1.5">
              <h2 className="font-extrabold text-slate-900 text-lg">
                Tu panel de {workshop.name} está listo y limpio
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                Registra tu primer vehículo real en 15 segundos para generar su enlace de seguimiento fotográfico por WhatsApp.
              </p>
            </div>

            <div className="max-w-sm mx-auto flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleOpenNewVehicle}
                style={{ backgroundColor: accentColor }}
                className="w-full inline-flex items-center justify-center gap-2 text-white font-extrabold text-sm sm:text-base px-5 py-3.5 rounded-xl shadow-sm active:scale-[0.98] transition"
              >
                <Plus className="w-5 h-5" />
                + Registrar mi primer vehículo real
              </button>

              <button
                type="button"
                disabled={creatingDemo}
                onClick={handleLoadOneDemoVehicle}
                className="w-full inline-flex items-center justify-center gap-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 font-semibold text-xs px-4 py-2.5 rounded-xl active:scale-[0.99] transition disabled:opacity-60"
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
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold text-slate-800 text-base">
                {search
                  ? "No encontramos vehículos con esa búsqueda"
                  : activeTab === "in_shop"
                    ? "No tienes autos activos en bahía"
                    : activeTab === "ready"
                      ? "Aún no hay autos marcados como listos"
                      : "Aún no hay autos en el historial de entregados"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Cambia de pestaña o registra una nueva recepción con &ldquo;+ Nuevo Auto&rdquo;.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredVehicles.map((vehicle) => {
              const stageLabel =
                workshop.stages[vehicle.current_stage - 1] ||
                `Etapa ${vehicle.current_stage}`;
              const latestPhoto = vehicle.updates.find((u) => u.photos.length > 0)
                ?.photos[0];
              const balance = Math.max(
                0,
                Number(vehicle.total_amount) - Number(vehicle.deposit_amount)
              );

              return (
                <Link
                  key={vehicle.id}
                  href={`/taller/auto/${vehicle.id}`}
                  className="block bg-white rounded-2xl border border-slate-200 p-4 shadow-xs active:scale-[0.99] transition hover:border-slate-300"
                >
                  <div className="flex items-start gap-3.5">
                    {latestPhoto ? (
                      <img
                        src={latestPhoto}
                        alt={vehicle.vehicle_name}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center text-slate-400 shrink-0">
                        <Car className="w-5 h-5" />
                        <span className="text-[10px] font-semibold mt-0.5">
                          {vehicle.current_stage}/4
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-bold bg-slate-100 border border-slate-300 px-2 py-0.5 rounded text-slate-800">
                              {vehicle.plate_or_folio}
                            </span>
                            {vehicle.is_demo && (
                              <button
                                type="button"
                                disabled={deletingDemoId === vehicle.id}
                                onClick={(e) => handleOneTapDeleteDemo(e, vehicle.id)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold bg-amber-50 hover:bg-red-50 text-amber-800 hover:text-red-700 border border-amber-300 hover:border-red-300 px-2 py-0.5 rounded-full transition"
                              >
                                <Trash2 className="w-3 h-3" />
                                {deletingDemoId === vehicle.id
                                  ? "Borrando..."
                                  : "Borrar prueba (1 toque)"}
                              </button>
                            )}
                          </div>
                          <h2 className="font-extrabold text-slate-900 text-base mt-1 leading-snug break-words">
                            {vehicle.vehicle_name}
                          </h2>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
                      </div>

                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        Cliente:{" "}
                        <span className="font-semibold text-slate-700">
                          {vehicle.client_name}
                        </span>
                      </p>

                      {/* Barra mini de 4 etapas */}
                      <div className="grid grid-cols-4 gap-1.5 mt-3">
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
                              style={
                                current ? { backgroundColor: accentColor } : undefined
                              }
                              className={`h-1.5 rounded-full ${
                                completed
                                  ? "bg-emerald-500"
                                  : current
                                    ? ""
                                    : "bg-slate-200"
                              }`}
                            />
                          );
                        })}
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span
                          style={
                            vehicle.order_status === "in_shop"
                              ? { color: accentColor }
                              : undefined
                          }
                          className={`font-bold ${
                            vehicle.order_status === "ready" ||
                            vehicle.order_status === "delivered"
                              ? "text-emerald-700"
                              : ""
                          }`}
                        >
                          {vehicle.current_stage}/4 · {stageLabel}
                        </span>

                        <div className="flex items-center gap-2.5 text-slate-500">
                          {vehicle.total_amount > 0 && (
                            <span className="font-mono font-bold text-slate-700">
                              Saldo: {formatMXN(balance)}
                            </span>
                          )}
                          {vehicle.estimated_delivery && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {formatDateTimeMX(vehicle.estimated_delivery)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      {/* BOTÓN FLOTANTE MÓVIL "+ NUEVO AUTO" (USO CON UNA MANO) */}
      <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-gradient-to-t from-[#F1F5F9] via-[#F1F5F9]/95 to-transparent px-4 pt-2 pb-4 safe-bottom">
        <button
          type="button"
          onClick={handleOpenNewVehicle}
          style={{ backgroundColor: trial.isTrialExpired ? "#475569" : accentColor }}
          className="w-full py-4 rounded-2xl text-white font-extrabold text-base shadow-xl flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Plus className="w-5 h-5" />
          <span>+ Nuevo Auto</span>
        </button>
      </div>

      {/* MODAL LIMPIO CUANDO LA PRUEBA VENCIÓ */}
      {showExpiredModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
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
            <h3 className="text-xl font-extrabold text-slate-900">
              Activa Kualli AutoTrack en {workshop.name}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Tus órdenes registradas y fotos están resguardadas. Elige tu modalidad con Kualli Web para desbloquear recepciones ilimitadas:
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50">
                <span className="text-slate-500 block">Plan Mensual</span>
                <span className="font-mono font-extrabold text-lg text-slate-900">$790</span>
                <span className="text-slate-500 block">MXN / mes</span>
              </div>
              <div className="rounded-xl border-2 border-emerald-500 p-3 bg-emerald-50/50">
                <span className="text-emerald-800 font-bold block">Pago Único</span>
                <span className="font-mono font-extrabold text-lg text-slate-900">$3,900</span>
                <span className="text-emerald-700 block">Licencia anual/única</span>
              </div>
            </div>
            <a
              href={upgradeWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-[#16A34A] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-md"
            >
              <MessageCircle className="w-5 h-5" />
              Activar ahora por WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* MODAL / SHEET DE ALTA RÁPIDA DE AUTO ("+ NUEVO AUTO" EN 15 SEG) */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-end sm:items-center justify-center sm:p-4">
          <div className="bg-white w-full sm:max-w-lg sm:rounded-2xl rounded-t-2xl max-h-[94dvh] flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h2 className="font-extrabold text-lg text-slate-900">
                  Nueva recepción de vehículo
                </h2>
                <p className="text-xs text-slate-500">
                  Se genera link único de seguimiento al guardar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-600"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              {/* FOTO INICIAL DE RECEPCIÓN (ANTES / RECEPCIÓN) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Foto inicial de recepción (ANTES / Recepción)
                  </span>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    Compresión WebP &lt;150 KB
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
                    className="py-2.5 px-3 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
                  >
                    <Camera className="w-4 h-4" />
                    Abrir cámara
                  </button>
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className="py-2.5 px-3 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98]"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Subir de galería
                  </button>
                </div>

                {compressingPhoto && (
                  <p className="text-xs text-blue-700 font-semibold">
                    Comprimiendo imagen a WebP ligero...
                  </p>
                )}

                {initialPhotos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {initialPhotos.map((p, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={p.previewUrl}
                          alt={`Recepción ${idx + 1}`}
                          className="w-full h-16 object-cover rounded-lg border border-slate-300"
                        />
                        <span className="absolute bottom-1 left-1 bg-slate-950/80 text-white text-[9px] font-mono px-1 rounded">
                          {p.sizeKB}KB
                        </span>
                        <button
                          type="button"
                          onClick={() => removePreviewPhoto(idx)}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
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
                  placeholder="Nota opcional de ingreso (ej. golpe en fascia derecha)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                />
              </div>

              {/* CONTROL FINANCIERO OPCIONAL */}
              <div className="rounded-xl border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800">
                    Control de presupuesto y anticipo (opcional)
                  </span>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBalance}
                      onChange={(e) => setShowBalance(e.target.checked)}
                      className="w-4 h-4 accent-blue-600 rounded"
                    />
                    <span className="text-xs font-semibold text-slate-600">
                      Mostrar en link cliente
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
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-sm"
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
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Saldo al entregar
                    </span>
                    <div className="px-2.5 py-2 rounded-lg bg-slate-100 border border-slate-200 font-mono font-bold text-sm text-slate-900 truncate">
                      {formatMXN(pendingBalancePreview)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-1 pb-2">
                <button
                  type="submit"
                  disabled={savingVehicle || compressingPhoto}
                  style={{ backgroundColor: accentColor }}
                  className="w-full text-white font-extrabold text-base py-4 rounded-xl shadow-md disabled:opacity-60 active:scale-[0.99] transition"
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
