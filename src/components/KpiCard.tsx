import { Card } from "@/components/ui";

/**
 * KPI card. Values come exclusively from the dashboard API/service
 * (database-derived); rate === null renders as N/A.
 */
export function KpiCard({
  label,
  value,
  hint,
  sub,
}: {
  label: string;
  value: string;
  hint?: string;
  sub?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        {hint ? (
          <span
            title={hint}
            className="flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-slate-300 text-[10px] font-semibold text-slate-400"
          >
            ?
          </span>
        ) : null}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
      {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
    </Card>
  );
}
