interface LicensePlateBadgeProps {
  value: string;
  size?: "sm" | "md";
  inverted?: boolean;
}

/**
 * Matrícula automotriz mexicana troquelada: cabezal superior negro obsidiana con
 * muescas de tornillo, banda cromática inferior roja y tipografía Fira Code.
 */
export function LicensePlateBadge({
  value,
  size = "sm",
  inverted = false,
}: LicensePlateBadgeProps) {
  const isMd = size === "md";
  return (
    <span
      className={`inline-flex flex-col overflow-hidden rounded-[4px] border select-all shrink-0 ${
        inverted
          ? "border-white/30 bg-[#F8FAFC] text-[#0B0E13]"
          : "border-slate-400 bg-[#F8FAFC] text-[#0B0E13]"
      }`}
    >
      <span className="h-1.5 w-full bg-[#0B0E13] flex items-center justify-between px-1.5">
        <span className="w-1 h-0.5 bg-slate-400" />
        <span className="text-[6px] font-mono tracking-widest text-slate-300 leading-none">
          MEX
        </span>
        <span className="w-1 h-0.5 bg-slate-400" />
      </span>
      <span
        className={`font-mono font-bold tracking-wider uppercase leading-none ${
          isMd ? "px-2.5 py-1 text-xs" : "px-2 py-1 text-[11px]"
        }`}
      >
        {value}
      </span>
      <span className="h-0.5 w-full bg-[#DC2626]" />
    </span>
  );
}
