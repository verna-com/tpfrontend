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
import { useMoney } from "@/hooks/use-locale-settings";
import { messages } from "@/lib/messages";
import type { DashboardSnapshot } from "@/types/domain";

/** Monthly income against expenses, in paise. */
export function IncomeExpenseChart({
  data,
}: {
  data: DashboardSnapshot["chart"];
}) {
  const money = useMoney();
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        margin={{ top: 12, right: 8, left: 4, bottom: 0 }}
        barGap={7}
      >
        <CartesianGrid
          vertical={false}
          stroke="var(--border)"
          strokeDasharray="4 4"
        />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tickMargin={12}
          tick={{ fill: "var(--foreground)", fontSize: 12 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          width={60}
          tick={{ fill: "var(--foreground)", fontSize: 12 }}
          tickFormatter={(value: number) => money(value, true)}
        />
        <Tooltip
          formatter={(value) => money(Number(value))}
          contentStyle={{
            borderRadius: 16,
            border: "1px solid var(--border)",
            background: "var(--card)",
            color: "var(--foreground)",
          }}
        />
        <Legend
          iconType="circle"
          formatter={(value) => (
            <span style={{ color: "var(--foreground)" }}>{value}</span>
          )}
        />
        <Bar
          dataKey="income"
          name={messages.dashboard.income}
          fill="var(--accent)"
          radius={[7, 7, 0, 0]}
          maxBarSize={28}
        />
        <Bar
          dataKey="expense"
          name={messages.dashboard.expenses}
          fill="var(--brand)"
          radius={[7, 7, 0, 0]}
          maxBarSize={28}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
