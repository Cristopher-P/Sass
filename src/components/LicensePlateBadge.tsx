interface LicensePlateBadgeProps {
  value: string;
  size?: "sm" | "md";
  darkSurface?: boolean;
}

/**
 * Mini matrícula automotriz estilo placa mexicana con cabezal superior oscuro #090D16
 * y tipografía monoespaciada exclusiva para placas/folios.
 */
export function LicensePlateBadge({
  value,
  size = "sm",
  darkSurface = false,
}: LicensePlateBadgeProps) {
  const isMd = size === "md";
  return (
    <span
      className={`inline-flex flex-col overflow-hidden rounded-md border select-all shrink-0 ${
        darkSurface
          ? "border-slate-600 bg-slate-100 text-[#090D16]"
          : "border-slate-300 bg-[#F8FAFC] text-[#090D16]"
      }`}
    >
      <span className="h-1.5 w-full bg-[#090D16] flex items-center justify-between px-1.5">
        <span className="w-0.5 h-0.5 rounded-full bg-slate-400" />
        <span className="w-0.5 h-0.5 rounded-full bg-slate-400" />
      </span>
      <span
        className={`font-mono font-bold tracking-wider uppercase leading-none ${
          isMd ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[11px]"
        }`}
      >
        {value}
      </span>
    </span>
  );
}
