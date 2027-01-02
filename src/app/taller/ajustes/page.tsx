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
import {
  ACCENT_COLOR_PRESETS,
  DEFAULT_STAGES_BY_GIRO,
  GIRO_LABELS,
} from "@/lib/constants";
import { Workshop } from "@/lib/types";

export default function TallerAjustesPage() {
  const router = useRouter();
  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [accentColor, setAccentColor] = useState("#0284C7");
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
      setAccentColor(w.accent_color || "#0284C7");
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
      <main className="min-h-svh bg-[#F1F5F9] flex items-center justify-center text-sm text-slate-500">
        Cargando ajustes del taller...
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-[#F1F5F9] text-slate-900 pb-16">
      <header className="bg-[#0B1220] text-white border-b border-white/10 sticky top-0 z-30 safe-top">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/taller"
              className="tactile-btn inline-flex items-center gap-1.5 text-sm font-semibold text-slate-200 hover:text-white bg-[#162033] border border-white/10 px-3 py-1.5 rounded-lg shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Órdenes</span>
            </Link>
            <div className="min-w-0">
              <h1 className="font-bold text-base sm:text-lg text-white truncate">
                Ajustes del taller
              </h1>
              <p className="text-xs text-slate-400 truncate">
                {GIRO_LABELS[workshop.giro]} · {workshop.slug}
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {savedOk && (
            <div
              role="status"
              className="rounded-xl bg-[#DCFCE7] border border-emerald-300 px-4 py-3 text-sm font-semibold text-[#15803D] flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ajustes del taller actualizados correctamente.</span>
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-[#DC2626]"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Columna izquierda: Identidad + Ubicación */}
            <div className="lg:col-span-7 space-y-5">
              <section className="order-card p-5 space-y-4">
                <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                  Identidad y contacto
                </h2>

                <div className="flex items-center gap-4">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Logotipo del taller"
                      className="w-16 h-16 rounded-xl object-cover border border-[#CBD5E1] bg-slate-50 shrink-0"
                    />
                  ) : (
                    <div
                      style={{ backgroundColor: accentColor }}
                      className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-2xl shrink-0"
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
                        className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold"
                      >
                        <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Subir logo</span>
                      </button>
                      {logoPreview && (
                        <button
                          type="button"
                          onClick={() => {
                            setLogoPreview(null);
                            setLogoFile(null);
                            setRemoveLogo(true);
                          }}
                          className="tactile-btn inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#CBD5E1] text-slate-600 hover:text-[#DC2626] text-xs font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Quitar</span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Visible en tu panel y en el portal de seguimiento del cliente.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="cfg-name"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Nombre comercial *
                    </label>
                    <input
                      id="cfg-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="cfg-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      WhatsApp de atención (10 dígitos) *
                    </label>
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
                      className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 tabular-nums focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                    <Palette className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                    <span>Color distintivo del taller</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {ACCENT_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        type="button"
                        aria-label={`Color ${preset.name}`}
                        onClick={() => setAccentColor(preset.hex)}
                        style={{ backgroundColor: preset.hex }}
                        title={preset.name}
                        className={`tactile-btn w-9 h-9 rounded-lg ${
                          accentColor.toLowerCase() === preset.hex.toLowerCase()
                            ? "ring-2 ring-offset-2 ring-[#0284C7]"
                            : "opacity-85"
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Color personalizado"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-9 h-9 rounded-lg cursor-pointer border border-[#CBD5E1]"
                    />
                  </div>
                </div>
              </section>

              <section className="order-card p-5 space-y-3.5">
                <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                  <span>Ubicación y Google Maps</span>
                </h2>

                <div>
                  <label
                    htmlFor="cfg-address"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Dirección del taller
                  </label>
                  <input
                    id="cfg-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Ej. Av. Constituyentes 412, Querétaro"
                    className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cfg-maps"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Enlace de Google Maps (opcional)
                  </label>
                  <input
                    id="cfg-maps"
                    type="url"
                    value={mapsUrl}
                    onChange={(e) => setMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white"
                  />
                </div>
              </section>
            </div>

            {/* Columna derecha: 4 etapas + guardar */}
            <div className="lg:col-span-5 space-y-5">
              <section className="order-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">
                    Las 4 etapas del taller
                  </h2>
                  <button
                    type="button"
                    onClick={handleResetDefaultStages}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:underline"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Restaurar</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {[0, 1, 2, 3].map((idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <span
                        className={`w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                          idx === 3 ? "bg-[#16A34A]" : "bg-[#0B1220]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        required
                        aria-label={`Etapa ${idx + 1}`}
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
                        className="flex-1 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:bg-white"
                      />
                    </div>
                  ))}
                </div>
              </section>

              <button
                type="submit"
                disabled={saving}
                className="tactile-btn w-full bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 text-white font-semibold text-sm sm:text-base py-3.5 rounded-xl flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>
                  {saving ? "Guardando cambios..." : "Guardar configuración"}
                </span>
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
