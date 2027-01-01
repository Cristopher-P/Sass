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
  const [accentColor, setAccentColor] = useState("#1D4ED8");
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
      setAccentColor(w.accent_color || "#1D4ED8");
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
      <main className="min-h-svh bg-[#F4F5F7] flex items-center justify-center text-sm font-semibold text-slate-600">
        Cargando ajustes...
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-[#F4F5F7] pb-12">
      <header className="bg-[#090D16] text-white sticky top-0 z-30 border-b border-white/10">
        <div className="max-w-2xl mx-auto px-4 h-15 flex items-center justify-between">
          <Link
            href="/taller"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-200 hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Piso del taller</span>
          </Link>
          <span className="text-xs text-slate-400 font-mono">{workshop.slug}</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          {savedOk && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Ajustes de tu taller guardados correctamente.
            </div>
          )}
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* MARCA Y LOGO */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <h1 className="font-extrabold text-lg text-slate-900">
              Identidad y contacto del taller
            </h1>

            <div className="flex items-center gap-4">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Logo taller"
                  className="w-16 h-16 rounded-2xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                />
              ) : (
                <div
                  style={{ backgroundColor: accentColor }}
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-white font-extrabold text-2xl shrink-0"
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
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Subir logo propio
                  </button>
                  {logoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoPreview(null);
                        setLogoFile(null);
                        setRemoveLogo(true);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-bold"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Quitar
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Aparece en tu panel y en el link de seguimiento de tus clientes.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre comercial del taller *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] font-bold tabular-nums"
                />
              </div>
            </div>

            {/* Color de acento */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
                <Palette className="w-3.5 h-3.5" />
                Color de acento de tu marca
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setAccentColor(preset.hex)}
                    style={{ backgroundColor: preset.hex }}
                    title={preset.name}
                    className={`w-9 h-9 rounded-xl transition ${
                      accentColor.toLowerCase() === preset.hex.toLowerCase()
                        ? "ring-2 ring-offset-2 ring-slate-900 scale-105"
                        : "opacity-85"
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-9 h-9 rounded-xl cursor-pointer border border-slate-300"
                />
              </div>
            </div>
          </section>

          {/* UBICACIÓN DEL TALLER */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
            <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-500" />
              Ubicación para recoger vehículos
            </h2>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Dirección del taller
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej. Av. Constituyentes 412, Col. Centro, Querétaro"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Link de Google Maps (opcional)
              </label>
              <input
                type="url"
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm"
              />
            </div>
          </section>

          {/* NOMBRES PERSONALIZADOS DE LAS 4 ETAPAS */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-slate-900">
                Nombres de tus 4 etapas de servicio
              </h2>
              <button
                type="button"
                onClick={handleResetDefaultStages}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar giro
              </button>
            </div>

            <div className="space-y-2.5">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    required
                    value={stages[idx]}
                    onChange={(e) => {
                      const copy = [...stages] as [string, string, string, string];
                      copy[idx] = e.target.value;
                      setStages(copy);
                    }}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold"
                  />
                </div>
              ))}
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-[#0F172A] hover:bg-slate-800 text-white font-bold text-base py-4 rounded-xl flex items-center justify-center gap-2 active:scale-[0.99] transition"
          >
            <Save className="w-5 h-5" />
            <span>{saving ? "Guardando cambios..." : "Guardar ajustes del taller"}</span>
          </button>
        </form>
      </main>
    </div>
  );
}
