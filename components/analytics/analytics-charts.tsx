"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsData } from "@/lib/repositories/analytics-repository";
import { ru } from "@/locales/ru";
export function FunnelChart({
  data,
}: {
  data: AnalyticsData["funnel"];
}): React.ReactElement {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" />
          <YAxis dataKey="label" type="category" width={100} />
          <Tooltip formatter={(value) => [String(value), ru.common.quantity]} />
          <Bar
            dataKey="value"
            radius={[0, 8, 8, 0]}
            fill="hsl(var(--primary))"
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
  return (
    <div className="h-[420px] w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ left: 25 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            domain={[-0.5, 0.6]}
            tickFormatter={(value) => `${Math.round(Number(value) * 100)}%`}
          />
          <YAxis
            dataKey="skill"
            type="category"
            width={160}
            tick={{ fontSize: 11 }}
          />
          <Tooltip
            formatter={(value) => `${Math.round(Number(value) * 100)}%`}
          />
          <Bar dataKey="deficit" radius={[0, 6, 6, 0]}>
            {data.map((item) => (
              <Cell
                key={item.skill}
                fill={
                  item.deficit > 0.3
                    ? "hsl(var(--destructive))"
                    : item.deficit >= 0.1
                      ? "hsl(var(--warning))"
                      : "hsl(var(--success))"
                }
              />
            ))}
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
    <div className="h-80 w-full">
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="applications"
            name={ru.charts.applications}
            stroke="hsl(var(--primary))"
            strokeWidth={3}
          />
          <Line
            type="monotone"
            dataKey="invitations"
            name={ru.charts.invitations}
            stroke="hsl(var(--accent))"
            strokeWidth={3}
          />
          <Line
            type="monotone"
            dataKey="internships"
            name={ru.charts.internships}
            stroke="hsl(var(--success))"
            strokeWidth={3}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
