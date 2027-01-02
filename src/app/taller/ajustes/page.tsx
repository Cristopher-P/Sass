"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";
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
  const [accentColor, setAccentColor] = useState("#111111");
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
      setAccentColor(w.accent_color || "#111111");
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
      <main className="min-h-svh bg-[#FFFFFF] flex items-center justify-center text-sm text-[#6E6E73]">
        Cargando ajustes...
      </main>
    );
  }

  return (
    <div className="min-h-svh bg-[#FFFFFF] text-[#111111] pb-16">
      <header className="max-w-lg mx-auto px-5 pt-5 pb-4 safe-top">
        <div className="flex items-center justify-between mb-3">
          <Link
            href="/taller"
            className="tactile-btn -ml-2 px-2 py-1.5 rounded-full inline-flex items-center gap-1.5 text-sm text-[#6E6E73] hover:text-[#111111]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Autos</span>
          </Link>
          {savedOk && (
            <span className="text-xs text-[#16A34A] font-medium inline-flex items-center gap-1">
              <span>Guardado</span>
              <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
            </span>
          )}
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-[#111111]">
          Ajustes del taller
        </h1>
        <p className="text-sm text-[#6E6E73] mt-0.5">
          {GIRO_LABELS[workshop.giro]}
        </p>
      </header>

      <main className="max-w-lg mx-auto px-5">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#F5F5F7] px-4 py-3 text-sm text-[#111111]"
            >
              {error}
            </div>
          )}

          {/* Logo e identidad */}
          <section className="pt-4 border-t border-[#EFEFEF] space-y-4">
            <div className="flex items-center gap-4">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Logotipo del taller"
                  className="w-14 h-14 rounded-2xl object-cover bg-[#F5F5F7] shrink-0"
                />
              ) : (
                <div
                  style={{ backgroundColor: accentColor }}
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-semibold text-xl shrink-0"
                >
                  {name.slice(0, 1).toUpperCase() || "T"}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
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
                  className="tactile-btn rounded-full bg-[#F5F5F7] hover:bg-[#EFEFEF] px-4 py-2 text-xs font-medium text-[#111111]"
                >
                  Subir logo
                </button>
                {logoPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setLogoPreview(null);
                      setLogoFile(null);
                      setRemoveLogo(true);
                    }}
                    className="rounded-full px-3 py-2 text-xs text-[#6E6E73] hover:text-[#111111]"
                  >
                    Quitar
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="cfg-name"
                className="block text-xs font-medium text-[#6E6E73] mb-1"
              >
                Nombre del taller
              </label>
              <input
                id="cfg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111]"
              />
            </div>

            <div>
              <label
                htmlFor="cfg-phone"
                className="block text-xs font-medium text-[#6E6E73] mb-1"
              >
                WhatsApp de atención (10 dígitos)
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
                className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] tabular-nums"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-[#6E6E73] mb-2">
                Color de acento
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
                    className={`w-8 h-8 rounded-full transition-transform ${
                      accentColor.toLowerCase() === preset.hex.toLowerCase()
                        ? "ring-2 ring-offset-2 ring-[#111111] scale-105"
                        : ""
                    }`}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Color personalizado"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-8 h-8 rounded-full cursor-pointer bg-transparent"
                />
              </div>
            </div>
          </section>

          {/* Ubicación */}
          <section className="pt-5 border-t border-[#EFEFEF] space-y-3.5">
            <h2 className="text-sm font-semibold text-[#111111]">
              Ubicación
            </h2>
            <div>
              <label
                htmlFor="cfg-address"
                className="block text-xs font-medium text-[#6E6E73] mb-1"
              >
                Dirección
              </label>
              <input
                id="cfg-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Ej. Av. Constituyentes 412, Querétaro"
                className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
              />
            </div>
            <div>
              <label
                htmlFor="cfg-maps"
                className="block text-xs font-medium text-[#6E6E73] mb-1"
              >
                Enlace de Google Maps (opcional)
              </label>
              <input
                id="cfg-maps"
                type="url"
                value={mapsUrl}
                onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full bg-[#F5F5F7] rounded-xl px-3.5 py-3 text-sm text-[#111111] placeholder:text-[#6E6E73]"
              />
            </div>
          </section>

          {/* Etapas */}
          <section className="pt-5 border-t border-[#EFEFEF] space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111111]">
                Etapas del taller
              </h2>
              <button
                type="button"
                onClick={handleResetDefaultStages}
                className="inline-flex items-center gap-1 text-xs text-[#6E6E73] hover:text-[#111111]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restaurar</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#F5F5F7] text-[#6E6E73] text-xs font-medium flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    required
                    aria-label={`Etapa ${idx + 1}`}
                    value={stages[idx]}
                    onChange={(e) => {
                      const copy = [...stages] as [string, string, string, string];
                      copy[idx] = e.target.value;
                      setStages(copy);
                    }}
                    className="flex-1 bg-[#F5F5F7] rounded-xl px-3.5 py-2.5 text-sm text-[#111111]"
                  />
                </div>
              ))}
            </div>
          </section>

          <div className="pt-3">
            <button
              type="submit"
              disabled={saving}
              className="tactile-btn w-full bg-[#111111] text-white rounded-full py-3.5 text-sm font-medium disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
