"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, formatCurrencyCompact } from "@/lib/format";

export interface ChartRow {
  sponsorName: string;
  amount: number;
}

/** Chart 1: Sponsorship Amount by Sponsor (confirmed agreements). */
export function AmountBySponsorChart({ data }: { data: ChartRow[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 8, bottom: 28 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="sponsorName"
          tick={{ fontSize: 11, fill: "#475569" }}
          interval={0}
          angle={-30}
          textAnchor="end"
          height={64}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "#475569" }}
          tickFormatter={(v: number) => formatCurrencyCompact(v)}
        />
        <Tooltip
          formatter={(value) => [formatCurrency(Number(value)), "Committed amount"]}
          cursor={{ fill: "rgba(37, 99, 235, 0.06)" }}
        />
        <Bar dataKey="amount" fill="#1d4ed8" radius={[3, 3, 0, 0]} maxBarSize={48} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
