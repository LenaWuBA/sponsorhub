"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CATEGORY_LABELS, formatQuantity } from "@/lib/format";

export interface CategoryChartRow {
  category: string;
  committedUnits: number;
  deliveredUnits: number;
}

/** Chart 2: Committed vs Delivered units by benefit category (quantity-based). */
export function CommittedVsDeliveredChart({ data }: { data: CategoryChartRow[] }) {
  const rows = data.map((d) => ({
    ...d,
    label: CATEGORY_LABELS[d.category] ?? d.category,
  }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={rows} margin={{ top: 8, right: 12, left: 8, bottom: 28 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fill: "#475569" }}
          interval={0}
          angle={-30}
          textAnchor="end"
          height={64}
        />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
        <Tooltip formatter={(value, name) => [formatQuantity(Number(value)), String(name)]} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar name="Committed units" dataKey="committedUnits" fill="#94a3b8" radius={[3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        <Bar name="Delivered units" dataKey="deliveredUnits" fill="#16a34a" radius={[3, 3, 0, 0]} maxBarSize={36} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
