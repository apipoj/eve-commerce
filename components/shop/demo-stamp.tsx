import { cn } from "@/lib/class-names";

export function DemoStamp({
  label = "โหมดทดลอง ไม่มีค่าใช้จ่ายจริง",
  shortLabel,
  statusLabel,
  tone = "demo",
  compact = false,
  className,
}: {
  label?: string;
  shortLabel?: string;
  statusLabel?: string;
  tone?: "demo" | "paid";
  compact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center gap-1.5 border border-ink bg-marker px-2 py-1 text-sm leading-none font-semibold text-ink",
          className,
        )}
      >
        <span className="font-mono text-xs font-bold tracking-wider uppercase">DEMO</span>
        {shortLabel ? (
          <>
            <span className="sm:hidden">{shortLabel}</span>
            <span className="hidden sm:inline">{label}</span>
          </>
        ) : (
          <span>{label}</span>
        )}
      </span>
    );
  }

  const isPaid = tone === "paid";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6",
        isPaid ? "border-blueprint bg-blueprint text-paper" : "border-ink/20 bg-paper text-ink",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className={cn(
            "inline-flex items-center border px-2 py-0.5 font-mono text-xs font-bold tracking-wider uppercase bg-marker text-ink",
            isPaid ? "border-paper/40" : "border-ink",
          )}
        >
          DEMO
        </span>
        <p className={cn("text-sm font-medium", isPaid ? "text-paper" : "text-ink")}>{label}</p>
      </div>
      {statusLabel ? (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 text-sm font-semibold",
            isPaid ? "text-marker" : "text-soot",
          )}
        >
          {statusLabel}
        </span>
      ) : null}
    </div>
  );
}
