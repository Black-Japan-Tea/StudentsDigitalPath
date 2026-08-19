"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsData } from "@/lib/repositories/analytics-repository";
import { ru } from "@/locales/ru";

interface SkillTickProps {
  payload?: { value: string };
  x?: number;
  y?: number;
}

function splitSkillLabel(label: string): readonly string[] {
  const words = label.split(" ");
  const lines: string[] = [];
  for (const word of words) {
    const current = lines.at(-1);
    if (!current || current.length + word.length + 1 > 23) lines.push(word);
    else lines[lines.length - 1] = `${current} ${word}`;
  }
  return lines.slice(0, 2);
}

function SkillTick({
  payload,
  x = 0,
  y = 0,
}: SkillTickProps): React.ReactElement | null {
  if (!payload) return null;
  const lines = splitSkillLabel(payload.value);
  return (
    <text
      fill="hsl(var(--muted-foreground))"
      fontSize={11}
      textAnchor="end"
      x={x - 10}
      y={y - (lines.length - 1) * 7}
    >
      {lines.map((line, index) => (
        <tspan dy={index === 0 ? 4 : 14} key={line} x={x - 10}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function deficitDomain(
  data: AnalyticsData["deficits"],
): readonly [number, number] {
  const minimum = Math.min(0, ...data.map((item) => item.deficit));
  const maximum = Math.max(0, ...data.map((item) => item.deficit));
  const lower = minimum < 0 ? Math.floor(minimum * 20) / 20 : 0;
  const upper = maximum > 0 ? Math.max(0.1, Math.ceil(maximum * 20) / 20) : 0;
  return [lower, upper];
}

function formatPercent(value: string | number): string {
  return `${Math.round(Number(value) * 100)}%`;
}

export function FunnelChart({
  data,
}: {
  data: AnalyticsData["funnel"];
}): React.ReactElement {
  return (
    <div
      aria-label={ru.analytics.funnel}
      className="h-80 w-full"
      role="img"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          accessibilityLayer
          data={data}
          layout="vertical"
          margin={{ left: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" />
          <YAxis dataKey="label" type="category" width={100} />
          <Tooltip formatter={(value) => [String(value), ru.common.quantity]} />
          <Bar
            dataKey="value"
            fill="hsl(var(--primary))"
            isAnimationActive={false}
            radius={[0, 8, 8, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DeficitChart({
  data,
}: {
  data: AnalyticsData["deficits"];
}): React.ReactElement {
  const domain = deficitDomain(data);
  const chartHeight = Math.max(420, data.length * 38 + 36);
  return (
    <div
      aria-label={ru.analytics.deficit}
      className="w-full"
      role="img"
      style={{ height: chartHeight }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          accessibilityLayer
          data={data}
          layout="vertical"
          margin={{ bottom: 4, left: 4, right: 46, top: 4 }}
        >
          <XAxis domain={domain} hide type="number" />
          <YAxis
            axisLine={false}
            dataKey="skill"
            interval={0}
            tick={<SkillTick />}
            tickLine={false}
            type="category"
            width={172}
          />
          <ReferenceLine stroke="hsl(var(--border))" x={0} />
          <Tooltip
            cursor={{ fill: "hsl(var(--primary) / 0.04)" }}
            formatter={(value) => [
              formatPercent(String(value)),
              ru.analytics.deficitValue,
            ]}
          />
          <Bar
            dataKey="deficit"
            isAnimationActive={false}
            radius={[0, 6, 6, 0]}
          >
            {data.map((item) => (
              <Cell
                fill={
                  item.deficit > 0.3
                    ? "hsl(var(--destructive))"
                    : item.deficit >= 0.1
                      ? "hsl(var(--warning))"
                      : "hsl(var(--success))"
                }
                key={item.skill}
              />
            ))}
            <LabelList
              dataKey="deficit"
              fill="hsl(var(--muted-foreground))"
              fontSize={11}
              formatter={(value) => formatPercent(String(value ?? 0))}
              position="right"
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendChart({
  data,
}: {
  data: AnalyticsData["trend"];
}): React.ReactElement {
  return (
    <div
      aria-label={ru.analytics.trend}
      className="h-[22rem] w-full"
      role="img"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart accessibilityLayer data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line
            dataKey="applications"
            dot={false}
            isAnimationActive={false}
            name={ru.charts.applications}
            stroke="hsl(var(--primary))"
            strokeWidth={3}
            type="monotone"
          />
          <Line
            dataKey="invitations"
            dot={false}
            isAnimationActive={false}
            name={ru.charts.invitations}
            stroke="hsl(var(--accent))"
            strokeWidth={3}
            type="monotone"
          />
          <Line
            dataKey="internships"
            dot={false}
            isAnimationActive={false}
            name={ru.charts.internships}
            stroke="hsl(var(--success))"
            strokeWidth={3}
            type="monotone"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
