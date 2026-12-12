"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import type { DashboardBar } from "@/lib/hr/dashboard";

function BarTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ value?: number | string }>;
  label?: string | number;
}) {
  const value = payload?.[0]?.value;
  if (!active || value === undefined || label === undefined) {
    return null;
  }

  return (
    <div className="rounded-sm border border-outline bg-surface px-2 py-1 text-xs leading-4 text-on-surface shadow-sm">
      {label}: {value}
    </div>
  );
}

export function DashboardBarChart({
  title,
  points,
  color,
  valueLabel,
  emptyLabel,
}: {
  title: string;
  points: DashboardBar[] | null;
  color: string;
  valueLabel: string;
  emptyLabel: string;
}) {
  if (!points) {
    return (
      <p className="flex h-[260px] items-center justify-center text-sm leading-5 text-on-surface-variant">
        {emptyLabel}
      </p>
    );
  }

  const config = {
    value: { label: valueLabel, color },
  } satisfies ChartConfig;

  return (
    <figure className="min-w-0">
      <ChartContainer
        config={config}
        initialDimension={{ width: 480, height: 260 }}
        className="aspect-auto h-[260px] w-full"
      >
        <BarChart
          accessibilityLayer
          data={points}
          margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--outline)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval={0}
            tickMargin={8}
            tick={{ fill: "var(--on-surface-variant)", fontSize: 12 }}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            width={36}
            tickMargin={4}
            tick={{ fill: "var(--on-surface-variant)", fontSize: 12 }}
          />
          <ChartTooltip content={<BarTooltip />} />
          <Bar
            dataKey="value"
            fill="var(--color-value)"
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
          />
        </BarChart>
      </ChartContainer>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">{valueLabel}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.label}>
              <th scope="row">{point.label}</th>
              <td>{point.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
