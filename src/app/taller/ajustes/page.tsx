"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  MapPin,
  Palette,
  Phone,
  RotateCcw,
  Save,
  Store,
  Trash2,
} from "lucide-react";
import { refreshWorkshopSession, updateWorkshopSettings } from "@/lib/data-service";
import {
  ACCENT_COLOR_PRESETS,
  DEFAULT_STAGES_BY_GIRO,
  GIRO_LABELS,
} from "@/lib/constants";
import { LicensePlateBadge } from "@/components/LicensePlateBadge";
import { Workshop } from "@/lib/types";

export default function TallerAjustesPage() {
  const router = useRouter();
  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [accentColor, setAccentColor] = useState("#DC2626");
  const [address, setAddress] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [stages, setStages] = useState<[string, string, string, string]>([
    "",
    "",
    "",
    "",
  ]);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    refreshWorkshopSession().then((session) => {
      if (!session) {
        router.replace("/login");
        return;
      }
      const w = session.workshop;
      setWorkshop(w);
      setName(w.name);
      setPhone(w.phone);
      setAccentColor(w.accent_color || "#DC2626");
      setAddress(w.address || "");
      setMapsUrl(w.maps_url || "");
      setStages([...w.stages] as [string, string, string, string]);
      setLogoPreview(w.logo_url);
      setLoading(false);
    });
  }, [router]);

  function handleLogoChange(files: FileList | null) {
    if (!files || !files[0]) return;
    const file = files[0];
    setLogoFile(file);
    setRemoveLogo(false);
    setLogoPreview(URL.createObjectURL(file));
  }

  function handleResetDefaultStages() {
    if (!workshop) return;
    setStages([...DEFAULT_STAGES_BY_GIRO[workshop.giro]]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedOk(false);
    try {
      const updated = await updateWorkshopSettings({
        name,
        phone,
        accent_color: accentColor,
        address: address || null,
        maps_url: mapsUrl || null,
        stages,
        logo_file: logoFile,
        remove_logo: removeLogo,
      });
      setWorkshop(updated);
      setLogoFile(null);
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar ajustes.");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !workshop) {
    return (
      <div className="min-h-svh bg-[#ECEEF2]">
        <div className="h-16 bg-[#0B0E13]" />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 h-80 rounded-md bg-white border border-slate-300 animate-pulse" />
          <div className="lg:col-span-5 h-80 rounded-md bg-white border border-slate-300 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-[#ECEEF2] pb-14 overflow-x-clip">
      {/* Header #0B0E13 con regreso al piso */}
      <header className="bg-[#0B0E13] text-white sticky top-0 z-30 border-b border-white/15 safe-top">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/taller"
              className="tactile-btn min-h-[42px] px-3 rounded-md bg-[#131822] hover:bg-white/10 border border-white/15 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-200 hover:text-white shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Volver al piso</span>
            </Link>
            <div className="min-w-0">
              <h1 className="font-display font-extrabold uppercase tracking-wide text-lg sm:text-xl leading-none truncate">
                Configuración de Bahía
              </h1>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {GIRO_LABELS[workshop.giro]} · {workshop.slug}
              </p>
            </div>
          </div>

          <LicensePlateBadge value="AJUSTES" inverted />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {savedOk && (
            <div
              role="status"
              className="rounded-md bg-emerald-50 border border-emerald-300 px-4 py-3 text-sm font-bold text-emerald-900 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
              <span>Configuración del taller guardada correctamente.</span>
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-md bg-red-50 border border-red-300 px-4 py-3 text-sm font-semibold text-red-800"
            >
              {error}
            </div>
          )}

          {/* BLOQUES .bay-slab EN 2 COLUMNAS EN DESKTOP */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* COLUMNA IZQUIERDA (7 cols): Identidad + Contacto y Ubicación */}
            <div className="lg:col-span-7 space-y-5 min-w-0">
              {/* BLOQUE 01: IDENTIDAD Y LOGO */}
              <section className="bay-slab rounded-md overflow-hidden">
                <div className="bg-[#0B0E13] text-white px-5 py-3 flex items-center justify-between gap-2">
                  <h2 className="font-display font-extrabold uppercase tracking-wider text-base">
                    01 · Identidad y Logotipo del Taller
                  </h2>
                  <span className="font-mono text-[11px] text-slate-400">
                    VISTA CLIENTE
                  </span>
                </div>

                <div className="p-5 space-y-5">
                  {/* Vista previa viva del cabezal público */}
                  <div className="rounded-md bg-[#131822] text-white p-3.5 border border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {logoPreview ? (
                        <img
                          src={logoPreview}
                          alt="Logotipo del taller"
                          className="w-12 h-12 rounded-[4px] object-cover border border-white/20 bg-white shrink-0"
                        />
                      ) : (
                        <div
                          style={{ backgroundColor: accentColor }}
                          className="w-12 h-12 rounded-[4px] flex items-center justify-center text-white font-display font-extrabold text-2xl shrink-0"
                        >
                          {name.slice(0, 1).toUpperCase() || "T"}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-display font-extrabold uppercase text-lg leading-none truncate">
                          {name.trim() || "Nombre de tu taller"}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Así aparece tu marca en el link público del cliente
                        </p>
                      </div>
                    </div>

                    <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-[4px] shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span>En vivo</span>
                    </span>
                  </div>

                  {/* Acciones de logotipo */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleLogoChange(e.target.files)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="tactile-btn inline-flex items-center gap-1.5 px-4 rounded-md bg-[#0B0E13] hover:bg-slate-800 text-white text-xs font-bold min-h-[42px]"
                    >
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Subir logotipo</span>
                    </button>
                    {logoPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setLogoPreview(null);
                          setLogoFile(null);
                          setRemoveLogo(true);
                        }}
                        className="tactile-btn inline-flex items-center gap-1.5 px-3.5 rounded-md border border-slate-300 bg-[#F8FAFC] hover:bg-slate-200/70 text-slate-700 text-xs font-bold min-h-[42px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Quitar logo</span>
                      </button>
                    )}
                  </div>

                  {/* Nombre comercial */}
                  <div>
                    <label
                      htmlFor="cfg-name"
                      className="block text-xs font-bold text-[#0B0E13] mb-1.5"
                    >
                      Nombre comercial del taller *
                    </label>
                    <div className="relative">
                      <Store
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="cfg-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-semibold focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Color de emblema */}
                  <div>
                    <span className="flex items-center gap-1.5 text-xs font-bold text-[#0B0E13] mb-2">
                      <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Color de emblema del taller</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {ACCENT_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          aria-label={`Color ${preset.name}`}
                          onClick={() => setAccentColor(preset.hex)}
                          style={{ backgroundColor: preset.hex }}
                          title={preset.name}
                          className={`tactile-btn w-10 h-10 rounded-[4px] ${
                            accentColor.toLowerCase() === preset.hex.toLowerCase()
                              ? "ring-2 ring-offset-2 ring-[#0B0E13]"
                              : "opacity-85"
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Selector de color personalizado"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        className="w-10 h-10 rounded-[4px] cursor-pointer border border-slate-300 bg-white"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* BLOQUE 02: CONTACTO Y UBICACIÓN MAPS */}
              <section className="bay-slab rounded-md overflow-hidden">
                <div className="bg-[#0B0E13] text-white px-5 py-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                  <h2 className="font-display font-extrabold uppercase tracking-wider text-base">
                    02 · Contacto WhatsApp y Ubicación Maps
                  </h2>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <label
                      htmlFor="cfg-phone"
                      className="block text-xs font-bold text-[#0B0E13] mb-1.5"
                    >
                      WhatsApp de atención a clientes (10 dígitos) *
                    </label>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="cfg-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={phone}
                        onChange={(e) =>
                          setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                        }
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-[#0B0E13] font-bold tabular-nums focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="cfg-address"
                      className="block text-xs font-bold text-[#0B0E13] mb-1.5"
                    >
                      Dirección física para recepción y entrega
                    </label>
                    <input
                      id="cfg-address"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Ej. Av. Constituyentes 412, Querétaro"
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm font-medium focus:bg-white"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cfg-maps"
                      className="block text-xs font-bold text-[#0B0E13] mb-1.5"
                    >
                      Enlace directo de Google Maps (opcional)
                    </label>
                    <input
                      id="cfg-maps"
                      type="url"
                      value={mapsUrl}
                      onChange={(e) => setMapsUrl(e.target.value)}
                      placeholder="https://maps.google.com/..."
                      className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm focus:bg-white"
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* COLUMNA DERECHA (5 cols): Personalización de las 4 Etapas + Guardado #DC2626 */}
            <div className="lg:col-span-5 space-y-5 min-w-0">
              <section className="bay-slab rounded-md overflow-hidden">
                <div className="bg-[#0B0E13] text-white px-5 py-3 flex items-center justify-between gap-2">
                  <h2 className="font-display font-extrabold uppercase tracking-wider text-base">
                    03 · Las 4 Etapas del Giro
                  </h2>
                  <button
                    type="button"
                    onClick={handleResetDefaultStages}
                    className="tactile-btn inline-flex items-center gap-1 text-xs font-bold text-red-400 hover:text-red-300"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restaurar giro</span>
                  </button>
                </div>

                <div className="p-5 space-y-3.5">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Personaliza los nombres exactos de las 4 estaciones que verán tus técnicos en piso y tus clientes en su enlace de seguimiento:
                  </p>

                  <div className="space-y-2.5">
                    {[0, 1, 2, 3].map((idx) => (
                      <div key={idx} className="flex items-center gap-2.5">
                        <span
                          className={`w-9 h-10 rounded-[4px] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums text-white ${
                            idx === 3 ? "bg-[#15803D]" : "bg-[#0B0E13]"
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <input
                          type="text"
                          required
                          aria-label={`Nombre de estación ${idx + 1}`}
                          value={stages[idx]}
                          onChange={(e) => {
                            const copy = [...stages] as [
                              string,
                              string,
                              string,
                              string,
                            ];
                            copy[idx] = e.target.value;
                            setStages(copy);
                          }}
                          className="flex-1 px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm font-semibold text-[#0B0E13] focus:bg-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <button
                type="submit"
                disabled={saving}
                className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 text-white font-display font-bold uppercase tracking-wider text-lg py-4 rounded-md flex items-center justify-center gap-2 min-h-[54px]"
              >
                <Save className="w-5 h-5" aria-hidden="true" />
                <span>
                  {saving ? "Guardando configuración..." : "Guardar ajustes del taller"}
                </span>
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
