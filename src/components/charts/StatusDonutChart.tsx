"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { FULFILLMENT_STATUS_LABELS } from "@/lib/format";

export interface StatusSlice {
  status: string;
  count: number;
}

const STATUS_COLORS: Record<string, string> = {
  NOT_STARTED: "#94a3b8", // gray: not started
  IN_PROGRESS: "#2563eb", // blue: in progress
  COMPLETED: "#16a34a", // green: completed
};

/** Chart 3: Benefit Fulfillment Status donut (overdue is NOT a status slice). */
export function StatusDonutChart({ data }: { data: StatusSlice[] }) {
  const rows = data
    .filter((d) => d.count > 0)
    .map((d) => ({
      ...d,
      label: FULFILLMENT_STATUS_LABELS[d.status] ?? d.status,
      color: STATUS_COLORS[d.status] ?? "#64748b",
    }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={rows}
          dataKey="count"
          nameKey="label"
          innerRadius={60}
          outerRadius={95}
          paddingAngle={2}
          stroke="#fff"
          isAnimationActive={false}
        >
          {rows.map((row) => (
            <Cell key={row.status} fill={row.color} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value, name) => [`${value} benefit(s)`, String(name)]}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
