import { GiroType } from "./types";

export const KUALLI_SALES_WHATSAPP = "2381943301";

export const GIRO_LABELS: Record<GiroType, string> = {
  hojalateria: "Hojalatería y Pintura",
  detallado: "Detailing y Estética",
  mecanica: "Mecánica Automotriz",
};

export const DEFAULT_STAGES_BY_GIRO: Record<GiroType, [string, string, string, string]> = {
  hojalateria: [
    "Recibido e inspección",
    "Hojalatería / Reparación",
    "Pintura y detallado",
    "Listo para entrega",
  ],
  detallado: [
    "Recibido",
    "Lavado y descontaminado",
    "Pulido / Cerámico",
    "Listo para entrega",
  ],
  mecanica: [
    "Recibido",
    "Diagnóstico",
    "Reparación y refacciones",
    "Listo para entrega",
  ],
};

export const QUICK_NOTE_TEMPLATES: Record<GiroType, Record<1 | 2 | 3 | 4, string[]>> = {
  hojalateria: {
    1: [
      "Vehículo recibido en taller. Se tomó evidencia fotográfica inicial.",
      "Inspección completada y orden ingresada a bahía de trabajo.",
    ],
    2: [
      "Piezas en proceso de enderezado, ajuste y preparación de superficie.",
      "Reparación de lámina terminada; aplicando primer de relleno.",
    ],
    3: [
      "Vehículo en cabina aplicando color igualado y transparente.",
      "Pintura curada; realizando asentado y pulido espejo final.",
    ],
    4: [
      "Trabajo terminado, lavado de cortesía listo. Ya puedes pasar a recoger tu auto.",
      "Control de calidad aprobado. Tu vehículo está listo para entrega.",
    ],
  },
  detallado: {
    1: [
      "Auto recibido. Revisión bajo lámpara de inspección completada.",
      "Ingreso registrado y preparación de bahía de detallado.",
    ],
    2: [
      "Lavado profundo de carrocería, tolvas y descontaminado férrico terminado.",
      "Descontaminado con clay bar completado; pintura libre de impurezas.",
    ],
    3: [
      "Corrección de pintura en proceso para eliminar micro-rayones.",
      "Aplicando recubrimiento cerámico y sellado de cristales/rines.",
    ],
    4: [
      "Detallado terminado al 100%. Tu auto ya está listo para entrega.",
      "Curado final revisado. Puedes pasar por tu vehículo en horario de taller.",
    ],
  },
  mecanica: {
    1: [
      "Vehículo recibido en taller e ingreso a rampa de revisión.",
      "Recepción registrada; iniciamos inspección de puntos de seguridad.",
    ],
    2: [
      "Diagnóstico con escáner y revisión física completados.",
      "Falla identificada; confirmando refacciones para instalación.",
    ],
    3: [
      "Instalando refacciones nuevas y realizando ajustes de torque.",
      "Servicio mecánico realizado; efectuando pruebas de ruta y niveles.",
    ],
    4: [
      "Pruebas superadas sin códigos de falla. Vehículo listo para entrega.",
      "Servicio mecánico concluido y niveles verificados. Listo para recoger.",
    ],
  },
};

export const DEMO_VEHICLE_BY_GIRO: Record<
  GiroType,
  { vehicle_name: string; plate: string; note: string }
> = {
  hojalateria: {
    vehicle_name: "Mazda CX-30 2023 · Gris Polimetal",
    plate: "UKD-482-A",
    note: "Auto de ejemplo: Fascia trasera alineada y preparada para cabina de pintura. Puedes editar o borrar este ejemplo.",
  },
  detallado: {
    vehicle_name: "CUPRA Formentor 2024 · Negro",
    plate: "PBL-914-C",
    note: "Auto de ejemplo: Lavado profundo y descontaminado férrico terminados. Puedes editar o borrar este ejemplo.",
  },
  mecanica: {
    vehicle_name: "VW Tiguan 2022 · Blanco",
    plate: "JMN-305-B",
    note: "Auto de ejemplo: Diagnóstico por escáner completado, iniciando afinación y frenos. Puedes editar o borrar este ejemplo.",
  },
};

export const ACCENT_COLOR_PRESETS = [
  { name: "Azul Mecánico", hex: "#1D4ED8" },
  { name: "Rojo Racing", hex: "#DC2626" },
  { name: "Esmeralda Pro", hex: "#059669" },
  { name: "Naranja Taller", hex: "#EA580C" },
  { name: "Grafito Oscuro", hex: "#0F172A" },
  { name: "Cian Detailing", hex: "#0284C7" },
];

export function normalizePhone(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  return digits.length > 10 && digits.startsWith("52") ? digits.slice(2, 12) : digits.slice(0, 10);
}

export function generatePublicToken(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const values = new Uint8Array(10);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(values);
  } else {
    for (let i = 0; i < 10; i++) values[i] = Math.floor(Math.random() * 256);
  }
  let token = "";
  for (let i = 0; i < 10; i++) {
    token += alphabet[values[i] % alphabet.length];
  }
  return token;
}

export function generateSlug(name: string): string {
  const base = (name || "taller")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28) || "taller";
  const suffix = generatePublicToken().slice(0, 4);
  return `${base}-${suffix}`;
}

export function getTrialStatus(workshop: { status: string; trial_ends_at: string }) {
  const now = Date.now();
  const ends = new Date(workshop.trial_ends_at).getTime();
  const diffMs = ends - now;
  const daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  const isPaidActive = workshop.status === "active";
  const isPaused = workshop.status === "paused";
  const isTrialExpired = !isPaidActive && (isPaused || diffMs <= 0);
  return {
    daysLeft,
    isPaidActive,
    isPaused,
    isTrialExpired,
  };
}

export function formatMXN(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function formatDateTimeMX(isoOrLocal: string | null | undefined): string {
  if (!isoOrLocal) return "Por confirmar";
  const d = new Date(isoOrLocal);
  if (Number.isNaN(d.getTime())) return isoOrLocal;
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatRelativeTimeMX(iso: string | null | undefined): string {
  if (!iso) return "Reciente";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "Reciente";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Hace instantes";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Ayer";
  if (diffDays < 30) return `Hace ${diffDays} días`;
  return formatDateTimeMX(iso);
}

export function buildClientWhatsAppUrl(params: {
  clientPhone: string;
  clientName: string;
  workshopName: string;
  vehicleName: string;
  plateOrFolio: string;
  stageLabel: string;
  publicUrl: string;
}): string {
  const cleanPhone = normalizePhone(params.clientPhone);
  const message = `Hola ${params.clientName}, en ${params.workshopName} actualizamos el avance de tu ${params.vehicleName} (${params.plateOrFolio}) a la etapa: ${params.stageLabel}. Puedes ver las fotos y seguimiento en vivo aquí: ${params.publicUrl}`;
  return `https://wa.me/52${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildKualliUpgradeWhatsAppUrl(workshopName: string, workshopPhone: string): string {
  const msg = `Hola Kualli Web, quiero activar la versión definitiva de Kualli AutoTrack para mi taller "${workshopName}" (WhatsApp ${workshopPhone}).`;
  return `https://wa.me/52${KUALLI_SALES_WHATSAPP}?text=${encodeURIComponent(msg)}`;
}
