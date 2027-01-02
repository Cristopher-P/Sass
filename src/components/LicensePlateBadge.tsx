interface LicensePlateBadgeProps {
  code?: string;
  value?: string;
  className?: string;
}

/**
 * Matrícula automotriz compacta estilo pastilla metálica con micro-franja superior #0B1220.
 */
export function LicensePlateBadge({
  code,
  value,
  className = "",
}: LicensePlateBadgeProps) {
  const display = (code ?? value ?? "").trim() || "SIN-FOLIO";
  return (
    <span
      className={`inline-flex flex-col overflow-hidden rounded-md border border-slate-300 bg-[#F8FAFC] select-all shrink-0 shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${className}`}
    >
      <span className="h-1 w-full bg-[#0B1220] flex items-center justify-between px-1.5">
        <span className="w-0.5 h-0.5 rounded-full bg-slate-400" />
        <span className="w-0.5 h-0.5 rounded-full bg-slate-400" />
      </span>
      <span className="px-2 py-0.5 font-mono font-bold text-xs tracking-wider uppercase text-slate-900 leading-tight">
        {display}
      </span>
    </span>
  );
}
