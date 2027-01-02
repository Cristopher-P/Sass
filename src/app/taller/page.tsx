"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  Car,
  ChevronDown,
  ImagePlus,
  LogOut,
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
  getTrialStatus,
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

  const [creatingDemo, setCreatingDemo] = useState(false);
  const [deletingDemoId, setDeletingDemoId] = useState<string | null>(null);
  const [dashError, setDashError] = useState<string | null>(null);

  const [showNewModal, setShowNewModal] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [showExpiredModal, setShowExpiredModal] = useState(false);

  // Campos de nuevo auto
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

  const counts = useMemo(() => {
    const in_shop = vehicles.filter((v) => v.order_status === "in_shop").length;
    const ready = vehicles.filter((v) => v.order_status === "ready").length;
    const delivered = vehicles.filter((v) => v.order_status === "delivered").length;
    return { in_shop, ready, delivered };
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
      <main className="min-h-svh bg-[#FFFFFF] flex items-center justify-center px-6">
        <div className="max-w-sm w-full space-y-3 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
            Configuración pendiente
          </h1>
          <p className="text-sm text-[#6E6E73] leading-relaxed">{configError}</p>
          <Link
            href="/"
            className="inline-block text-sm font-medium text-[#111111] underline underline-offset-4 pt-2"
          >
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  if (loading || !workshop) {
    return (
      <div className="min-h-svh bg-[#FFFFFF] max-w-2xl mx-auto px-5 pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-6 w-40 rounded-lg bg-[#F5F5F7] animate-pulse" />
          <div className="h-9 w-24 rounded-full bg-[#F5F5F7] animate-pulse" />
        </div>
        <div className="h-10 w-full rounded-xl bg-[#F5F5F7] animate-pulse" />
        <div className="space-y-4 pt-2">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-16 rounded-xl bg-[#F5F5F7]/70 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const upgradeWaUrl = buildKualliUpgradeWhatsAppUrl(workshop.name, workshop.phone);
  const workshopHasZeroVehicles = vehicles.length === 0;

  return (
    <div className="min-h-svh bg-[#FFFFFF] text-[#111111]">
      {/* Header blanco minimalista */}
      <header className="max-w-2xl mx-auto px-5 pt-5 pb-3 safe-top">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {workshop.logo_url && (
              <img
                src={workshop.logo_url}
                alt={workshop.name}
                className="w-8 h-8 rounded-lg object-cover bg-[#F5F5F7] shrink-0"
              />
            )}
            <h1 className="text-lg font-semibold tracking-tight text-[#111111] truncate">
              {workshop.name}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/taller/ajustes"
              aria-label="Ajustes del taller"
              title="Ajustes"
              className="tactile-btn w-9 h-9 rounded-full text-[#6E6E73] hover:text-[#111111] hover:bg-[#F5F5F7] flex items-center justify-center"
            >
              <Settings className="w-[18px] h-[18px]" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Salir"
              title="Salir"
              className="tactile-btn w-9 h-9 rounded-full text-[#6E6E73] hover:text-[#111111] hover:bg-[#F5F5F7] flex items-center justify-center"
            >
              <LogOut className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleOpenNewVehicle}
              className="tactile-btn ml-1 inline-flex items-center gap-1.5 bg-[#111111] text-white rounded-full px-4 py-2 text-sm font-medium"
            >
              <Plus className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
              <span>Nuevo</span>
            </button>
          </div>
        </div>

        {/* Línea discreta de estado de prueba (cero barras ruidosas) */}
        {!trial.isPaidActive && (
          <p className="mt-2 text-xs text-[#6E6E73] tabular-nums">
            {trial.isTrialExpired
              ? "Prueba gratuita finalizada — "
              : `Prueba gratuita · ${trial.daysLeft} ${
                  trial.daysLeft === 1 ? "día restante" : "días restantes"
                } — `}
            <a
              href={upgradeWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#111111] font-medium underline underline-offset-4"
            >
              Activar plan
            </a>
          </p>
        )}
      </header>

      <main className="max-w-2xl mx-auto px-5 pb-16">
        {dashError && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-[#F5F5F7] px-4 py-3 text-sm text-[#111111]"
          >
            {dashError}
          </div>
        )}

        {/* Estado vacío limpio (0 autos en el taller) */}
        {workshopHasZeroVehicles && !search ? (
          <div className="py-20 text-center space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#F5F5F7] text-[#6E6E73] flex items-center justify-center mx-auto">
              <Car className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight text-[#111111]">
                Sin autos en el taller
              </h2>
              <p className="text-sm text-[#6E6E73] max-w-xs mx-auto leading-relaxed">
                Registra un vehículo para llevar su avance en un toque y compartirlo por WhatsApp.
              </p>
            </div>
            <div className="flex flex-col items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleOpenNewVehicle}
                className="tactile-btn bg-[#111111] text-white rounded-full px-6 py-3 text-sm font-medium"
              >
                Agregar vehículo
              </button>
              <button
                type="button"
                disabled={creatingDemo}
                onClick={handleLoadOneDemoVehicle}
                className="text-xs text-[#6E6E73] hover:text-[#111111] underline underline-offset-4 disabled:opacity-50 py-1"
              >
                {creatingDemo ? "Cargando ejemplo..." : "Probar con un ejemplo"}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Filtro limpio en 1 línea + buscador sutil */}
            <div className="pt-1 pb-3 space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4 border-b border-[#EFEFEF]">
              <div
                role="tablist"
                aria-label="Filtrar vehículos"
                className="flex items-center gap-5 text-sm"
              >
                {(
                  [
                    { id: "in_shop", label: "Activos", count: counts.in_shop },
                    { id: "ready", label: "Listos", count: counts.ready },
                    { id: "delivered", label: "Entregados", count: counts.delivered },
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
                      className={`py-1.5 transition-colors inline-flex items-center gap-1.5 ${
                        active
                          ? "text-[#111111] font-semibold"
                          : "text-[#6E6E73] hover:text-[#111111] font-normal"
                      }`}
                    >
                      <span>{tab.label}</span>
                      {(tab.id !== "delivered" || tab.count > 0) && (
                        <span className="text-xs text-[#6E6E73] tabular-nums">
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="relative sm:w-56">
                <Search
                  className="w-4 h-4 text-[#6E6E73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Buscar auto, placa o cliente"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar placa o cliente"
                  className="w-full bg-[#F5F5F7] rounded-xl pl-9 pr-3.5 py-2 text-sm text-[#111111] placeholder:text-[#6E6E73]"
                />
              </div>
            </div>

            {/* Lista aireada estilo viajes de Uber */}
            {filteredVehicles.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <p className="text-sm font-medium text-[#111111]">
                  {search
                    ? "No encontramos coincidencias"
                    : activeTab === "in_shop"
                      ? "No hay autos activos en este momento"
                      : activeTab === "ready"
                        ? "No hay autos listos para entrega"
                        : "Aún no hay autos entregados"}
                </p>
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="text-xs text-[#6E6E73] underline underline-offset-4"
                  >
                    Limpiar búsqueda
                  </button>
                )}
              </div>
            ) : (
              <div>
                {filteredVehicles.map((vehicle) => {
                  const latestPhoto = vehicle.updates.find(
                    (u) => Array.isArray(u.photos) && u.photos.length > 0
                  )?.photos[0];
                  const completedSteps =
                    vehicle.order_status === "delivered" ? 4 : vehicle.current_stage;

                  return (
                    <Link
                      key={vehicle.id}
                      href={`/taller/auto/${vehicle.id}`}
                      className="flex items-center justify-between gap-3.5 py-4 border-b border-[#EFEFEF] hover:bg-[#F5F5F7]/50 -mx-2 px-2 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {latestPhoto ? (
                          <img
                            src={latestPhoto}
                            alt={vehicle.vehicle_name}
                            className="w-12 h-12 rounded-xl object-cover bg-[#F5F5F7] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#F5F5F7] text-[#6E6E73] flex items-center justify-center shrink-0">
                            <Car className="w-5 h-5" aria-hidden="true" />
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="text-[15px] font-medium text-[#111111] truncate">
                            {vehicle.vehicle_name}
                          </p>
                          <div className="flex items-center gap-2 text-sm text-[#6E6E73] truncate mt-0.5">
                            <span className="truncate">
                              {vehicle.plate_or_folio} · {vehicle.client_name}
                            </span>
                          </div>
                          {vehicle.is_demo && (
                            <button
                              type="button"
                              disabled={deletingDemoId === vehicle.id}
                              onClick={(e) => handleOneTapDeleteDemo(e, vehicle.id)}
                              className="mt-1 text-xs text-[#6E6E73] hover:text-[#111111] underline underline-offset-2"
                            >
                              {deletingDemoId === vehicle.id
                                ? "Quitando..."
                                : "Quitar ejemplo"}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Estado minimalista a la derecha: "2 de 4" + 4 puntitos */}
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className="text-xs text-[#6E6E73] tabular-nums">
                          {vehicle.order_status === "delivered"
                            ? "Entregado"
                            : `${completedSteps} de 4`}
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4].map((step) => (
                            <span
                              key={step}
                              className={`w-1.5 h-1.5 rounded-full ${
                                step <= completedSteps
                                  ? completedSteps === 4
                                    ? "bg-[#16A34A]"
                                    : "bg-[#111111]"
                                  : "bg-[#E5E5EA]"
                              }`}
                            />
                          ))}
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

      {/* Modal de prueba finalizada */}
      {showExpiredModal && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-center justify-center p-5">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="expired-modal-title"
            className="bg-[#FFFFFF] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="expired-modal-title"
                className="text-lg font-semibold tracking-tight text-[#111111]"
              >
                Activa tu plan
              </h2>
              <button
                type="button"
                onClick={() => setShowExpiredModal(false)}
                aria-label="Cerrar"
                className="w-8 h-8 rounded-full bg-[#F5F5F7] text-[#6E6E73] flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-sm text-[#6E6E73] leading-relaxed">
              Tu prueba gratuita de 7 días concluyó. Tus autos y fotos siguen guardados; activa tu cuenta por WhatsApp para registrar nuevos vehículos.
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-sm pt-1">
              <div className="rounded-xl bg-[#F5F5F7] p-3.5">
                <span className="text-xs text-[#6E6E73] block">Mensual</span>
                <span className="text-lg font-semibold text-[#111111] tabular-nums">
                  $790
                </span>
              </div>
              <div className="rounded-xl bg-[#F5F5F7] p-3.5">
                <span className="text-xs text-[#6E6E73] block">Pago único</span>
                <span className="text-lg font-semibold text-[#111111] tabular-nums">
                  $3,900
                </span>
              </div>
            </div>
            <a
              href={upgradeWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn w-full bg-[#111111] text-white rounded-full py-3 text-sm font-medium flex items-center justify-center"
            >
              Activar por WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* Modal / Sheet ultra simple de Nuevo auto */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-car-title"
            className="bg-[#FFFFFF] w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[92dvh] flex flex-col overflow-hidden shadow-xl"
          >
            <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-[#EFEFEF] shrink-0">
              <h2
                id="new-car-title"
                className="text-lg font-semibold tracking-tight text-[#111111]"
              >
                Nuevo auto
              </h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setShowNewModal(false)}
                className="w-8 h-8 rounded-full bg-[#F5F5F7] text-[#6E6E73] hover:text-[#111111] flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleCreateVehicle}
              className="px-5 py-4 sheet-scroll space-y-3.5 flex-1"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#F5F5F7] px-3.5 py-2.5 text-sm text-[#111111]"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="v-name"
                  className="block text-xs font-medium text-[#6E6E73] mb-1"
                >
                  Vehículo
                </label>
                <input
                  id="v-name"
                  type="text"
                  required
                  value={vehicleName}
                  onChange={(e) => setVehicleName(e.target.value)}
                  placeholder="Ej. Mazda CX-30 2024 Gris"
                  className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
                />
              </div>

              <div>
                <label
                  htmlFor="v-plate"
                  className="block text-xs font-medium text-[#6E6E73] mb-1"
                >
                  Placa o folio
                </label>
                <input
                  id="v-plate"
                  type="text"
                  required
                  value={plateOrFolio}
                  onChange={(e) => setPlateOrFolio(e.target.value.toUpperCase())}
                  placeholder="Ej. PBL-914-C"
                  className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="v-client"
                    className="block text-xs font-medium text-[#6E6E73] mb-1"
                  >
                    Nombre del cliente
                  </label>
                  <input
                    id="v-client"
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Juan Pérez"
                    className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="v-phone"
                    className="block text-xs font-medium text-[#6E6E73] mb-1"
                  >
                    WhatsApp del cliente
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
                    placeholder="10 dígitos"
                    className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73] tabular-nums"
                  />
                </div>
              </div>

              {/* Foto opcional discreta */}
              <div className="pt-0.5">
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => cameraInputRef.current?.click()}
                    className="tactile-btn flex-1 bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] rounded-xl py-2.5 px-3 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <Camera className="w-4 h-4 text-[#6E6E73]" aria-hidden="true" />
                    <span>Tomar foto (opcional)</span>
                  </button>
                  <button
                    type="button"
                    disabled={compressingPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    aria-label="Elegir foto de galería"
                    className="tactile-btn bg-[#F5F5F7] hover:bg-[#EFEFEF] text-[#111111] rounded-xl py-2.5 px-3 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <ImagePlus className="w-4 h-4 text-[#6E6E73]" aria-hidden="true" />
                    <span>Galería</span>
                  </button>
                </div>

                {compressingPhoto && (
                  <p className="text-xs text-[#6E6E73] mt-2">Optimizando foto...</p>
                )}

                {initialPhotos.length > 0 && (
                  <div className="flex items-center gap-2 pt-2.5 flex-wrap">
                    {initialPhotos.map((p, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={p.previewUrl}
                          alt={`Foto ${idx + 1}`}
                          className="w-12 h-12 rounded-lg object-cover bg-[#F5F5F7]"
                        />
                        <button
                          type="button"
                          aria-label="Quitar foto"
                          onClick={() => removePreviewPhoto(idx)}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#111111] text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Acordeón limpio para cuenta o fecha de entrega */}
              <div className="border-t border-[#EFEFEF] pt-3">
                <button
                  type="button"
                  onClick={() => setShowOptionalFields((v) => !v)}
                  className="w-full flex items-center justify-between text-xs font-medium text-[#6E6E73] hover:text-[#111111] py-1"
                >
                  <span>Agregar cuenta o fecha de entrega (opcional)</span>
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
                        className="block text-xs font-medium text-[#6E6E73] mb-1"
                      >
                        Fecha estimada de entrega
                      </label>
                      <input
                        id="v-delivery"
                        type="datetime-local"
                        value={estimatedDelivery}
                        onChange={(e) => setEstimatedDelivery(e.target.value)}
                        className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-2.5 text-sm text-[#111111] tabular-nums"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="v-total"
                          className="block text-xs font-medium text-[#6E6E73] mb-1"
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
                          className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-2.5 text-sm text-[#111111] tabular-nums"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="v-deposit"
                          className="block text-xs font-medium text-[#6E6E73] mb-1"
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
                          className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-2.5 text-sm text-[#111111] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#6E6E73] pt-0.5">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showBalance}
                          onChange={(e) => setShowBalance(e.target.checked)}
                          className="w-4 h-4 accent-[#111111] rounded"
                        />
                        <span>Mostrar saldo al cliente</span>
                      </label>
                      {Number(totalAmount) > 0 && (
                        <span className="font-medium text-[#111111] tabular-nums">
                          Restante: {formatMXN(pendingBalancePreview)}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 pb-1 safe-bottom">
                <button
                  type="submit"
                  disabled={savingVehicle || compressingPhoto}
                  className="tactile-btn w-full bg-[#111111] text-white rounded-full py-3.5 text-sm font-medium disabled:opacity-50"
                >
                  {savingVehicle ? "Guardando..." : "Agregar vehículo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
