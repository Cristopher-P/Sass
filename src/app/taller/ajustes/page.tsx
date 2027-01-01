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
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { refreshWorkshopSession, updateWorkshopSettings } from "@/lib/data-service";
import { ACCENT_COLOR_PRESETS, DEFAULT_STAGES_BY_GIRO } from "@/lib/constants";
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
      <main className="min-h-svh bg-[#ECEEF2] flex items-center justify-center text-sm font-semibold text-slate-600">
        Cargando configuración del taller...
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-[#ECEEF2] pb-12">
      <header className="bg-[#0B0E13] text-white sticky top-0 z-30 border-b border-white/12 safe-top">
        <div className="max-w-3xl mx-auto px-4 h-15 flex items-center justify-between">
          <Link
            href="/taller"
            className="tactile-btn min-h-[44px] inline-flex items-center gap-1.5 text-sm font-bold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Piso del taller</span>
          </Link>
          <span className="font-mono text-xs text-slate-400">{workshop.slug}</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {savedOk && (
            <div
              role="status"
              className="rounded-md bg-emerald-50 border border-emerald-300 px-4 py-3 text-sm font-bold text-emerald-900 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
              <span>Configuración del taller actualizada.</span>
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

          {/* MARCA E IDENTIDAD */}
          <section className="bay-slab rounded-md overflow-hidden">
            <div className="bg-[#0B0E13] text-white px-5 py-3">
              <h1 className="font-display font-extrabold uppercase tracking-wide text-xl">
                Identidad comercial y contacto
              </h1>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-4">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Logotipo del taller"
                    className="w-16 h-16 rounded-md object-cover border border-slate-300 bg-[#F8FAFC] shrink-0"
                  />
                ) : (
                  <div
                    style={{ backgroundColor: accentColor }}
                    className="w-16 h-16 rounded-md flex items-center justify-center text-white font-display font-extrabold text-3xl shrink-0"
                  >
                    {name.slice(0, 1).toUpperCase() || "T"}
                  </div>
                )}

                <div className="space-y-1.5">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleLogoChange(e.target.files)}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="tactile-btn inline-flex items-center gap-1.5 px-3.5 rounded-md bg-[#0B0E13] text-white text-xs font-bold min-h-[44px]"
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
                        className="tactile-btn inline-flex items-center gap-1 px-3.5 rounded-md border border-slate-300 text-slate-700 text-xs font-bold min-h-[44px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Quitar</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Visible en tu consola y en el expediente público de tus clientes.
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                    Nombre comercial del taller *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                    WhatsApp de atención (10 dígitos) *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] font-bold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#0B0E13] mb-2">
                  <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                  Color de emblema del taller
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
                      className={`tactile-btn w-11 h-11 rounded-md ${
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
                    className="w-11 h-11 rounded-md cursor-pointer border border-slate-300"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* UBICACIÓN */}
          <section className="bay-slab rounded-md overflow-hidden">
            <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <h2 className="font-display font-bold uppercase tracking-wider text-base text-[#0B0E13]">
                Ubicación para recepción y entrega
              </h2>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                  Dirección física
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ej. Av. Constituyentes 412, Querétaro"
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0B0E13] mb-1">
                  Enlace de Google Maps (opcional)
                </label>
                <input
                  type="url"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm"
                />
              </div>
            </div>
          </section>

          {/* ESTACIONES */}
          <section className="bay-slab rounded-md overflow-hidden">
            <div className="px-5 py-3 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between gap-2">
              <h2 className="font-display font-bold uppercase tracking-wider text-base text-[#0B0E13]">
                Nombres de tus 4 estaciones de servicio
              </h2>
              <button
                type="button"
                onClick={handleResetDefaultStages}
                className="min-h-[44px] px-2 inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restaurar giro</span>
              </button>
            </div>

            <div className="p-5 space-y-2.5">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-[4px] bg-[#0B0E13] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    0{idx + 1}
                  </span>
                  <input
                    type="text"
                    required
                    aria-label={`Nombre de estación ${idx + 1}`}
                    value={stages[idx]}
                    onChange={(e) => {
                      const copy = [...stages] as [string, string, string, string];
                      copy[idx] = e.target.value;
                      setStages(copy);
                    }}
                    className="flex-1 px-3.5 py-2.5 rounded-md border border-slate-300 bg-[#F8FAFC] text-sm font-semibold"
                  />
                </div>
              ))}
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="tactile-btn w-full bg-[#DC2626] hover:bg-red-700 text-white font-display font-bold uppercase tracking-wider text-lg py-4 rounded-md flex items-center justify-center gap-2 min-h-[52px]"
          >
            <Save className="w-5 h-5" aria-hidden="true" />
            <span>
              {saving ? "Guardando configuración..." : "Guardar ajustes del taller"}
            </span>
          </button>
        </form>
      </main>
    </div>
  );
}
