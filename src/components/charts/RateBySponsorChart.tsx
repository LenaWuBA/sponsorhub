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
import { formatPercent } from "@/lib/format";

export interface RateRow {
  sponsorName: string;
  rate: number;
}

/** Chart 4: Fulfillment Rate by Sponsor (quantity-based, 0-100% scale). */
export function RateBySponsorChart({ data }: { data: RateRow[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 8, right: 24, left: 8, bottom: 8 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
        <XAxis
          type="number"
          domain={[0, 1]}
          tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
          tick={{ fontSize: 11, fill: "#475569" }}
        />
        <YAxis
          type="category"
          dataKey="sponsorName"
          width={120}
          tick={{ fontSize: 11, fill: "#475569" }}
        />
        <Tooltip formatter={(value) => [formatPercent(Number(value)), "Fulfillment rate"]} />
        <Bar dataKey="rate" fill="#2563eb" radius={[0, 3, 3, 0]} maxBarSize={18} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}
