"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import ChartCard from "@/components/cargo-analytics/ChartCard";
import { CHART_INK, SERIES } from "@/components/cargo-analytics/palette";
import { formatValue } from "./reportFormat";

/*
 * Generic chart for a report's `chart` block. Series take the validated
 * categorical palette in fixed order (never status red/green — that pair fails
 * colour-blind separation). Identity is carried by the legend and the
 * chart↔table toggle, which is also the relief for the low-contrast slot.
 */

const axis = { tick: { fontSize: 11, fill: CHART_INK.text, fontWeight: 600 }, axisLine: { stroke: CHART_INK.grid }, tickLine: false };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-06" → "Jun 26", "2026-06-14" → "14 Jun"; anything else unchanged. */
function tickLabel(label) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(label));
  if (!m) return String(label).length > 18 ? `${String(label).slice(0, 17)}…` : label;
  const mon = MONTHS[Number(m[2]) - 1];
  return m[3] ? `${Number(m[3])} ${mon}` : `${mon} ${m[1].slice(2)}`;
}

function TooltipBox({ active, payload, label, series }) {
  if (!active || !payload?.length) return null;
  const byKey = Object.fromEntries(series.map((s) => [s.key, s]));
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-xl dark:border-slate-700 dark:bg-slate-900/95">
      <p className="mb-1 font-black text-slate-800 dark:text-slate-100">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center justify-between gap-4 font-semibold text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: p.color || p.fill }} />
            {p.name}
          </span>
          <span className="tabular-nums text-slate-900 dark:text-white">{formatValue(p.value, byKey[p.dataKey]?.format)}</span>
        </p>
      ))}
    </div>
  );
}

export default function ReportChart({ chart, loading }) {
  if (!chart && !loading) return null;
  const series = chart?.series || [];
  const data = chart?.data || [];
  const colors = series.map((_, i) => SERIES.light[i % SERIES.light.length]);
  const isLine = chart?.type === "line";
  const fmt = (v) => formatValue(v, series[0]?.format);
  const empty = !loading && (!data.length || data.every((d) => series.every((s) => !d[s.key])));
  const horizontal = !isLine && data.length > 0 && data.length <= 15 && !/^\d{4}-\d{2}/.test(String(data[0]?.label));

  return (
    <ChartCard
      title={chart?.title || "Chart"}
      subtitle={chart?.xLabel ? `By ${chart.xLabel.toLowerCase()} · current filters` : "Current filters"}
      icon={BarChart3}
      loading={loading && !chart}
      empty={empty}
      legend={series.length > 1 ? series.map((s, i) => ({ label: s.label, color: colors[i] })) : undefined}
      table={{
        columns: [
          { key: "label", label: chart?.xLabel || "Label" },
          ...series.map((s) => ({ key: s.key, label: s.label, format: (v) => formatValue(v, s.format) })),
        ],
        rows: data,
      }}
      height={horizontal ? Math.max(200, data.length * 34) : 260}
    >
      <ResponsiveContainer width="100%" height={horizontal ? Math.max(200, data.length * 34) : 260}>
        {isLine ? (
          <LineChart data={data} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
            <CartesianGrid stroke={CHART_INK.grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="label" {...axis} tickFormatter={tickLabel} interval="preserveStartEnd" minTickGap={24} />
            <YAxis {...axis} width={64} tickFormatter={fmt} />
            <Tooltip content={<TooltipBox series={series} />} cursor={{ stroke: CHART_INK.axis, strokeDasharray: "3 3" }} />
            {series.map((s, i) => (
              <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={colors[i]} strokeWidth={2}
                dot={data.length <= 12 ? { r: 4, strokeWidth: 2, stroke: "#fff" } : false} activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} />
            ))}
          </LineChart>
        ) : horizontal ? (
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid stroke={CHART_INK.grid} strokeDasharray="2 4" horizontal={false} />
            <XAxis type="number" {...axis} tickFormatter={fmt} />
            <YAxis type="category" dataKey="label" width={150} {...axis} tickFormatter={tickLabel} />
            <Tooltip content={<TooltipBox series={series} />} cursor={{ fill: "rgba(15,23,42,0.04)" }} />
            {series.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} stackId={chart.stacked ? "a" : undefined} fill={colors[i]}
                stroke="#fff" strokeWidth={chart.stacked ? 2 : 0}
                radius={!chart.stacked || i === series.length - 1 ? [0, 4, 4, 0] : 0} />
            ))}
          </BarChart>
        ) : (
          <BarChart data={data} margin={{ top: 8, right: 16, left: 4, bottom: 0 }} barCategoryGap="24%">
            <CartesianGrid stroke={CHART_INK.grid} strokeDasharray="2 4" vertical={false} />
            <XAxis dataKey="label" {...axis} tickFormatter={tickLabel} interval="preserveStartEnd" minTickGap={16} />
            <YAxis {...axis} width={64} tickFormatter={fmt} allowDecimals={false} />
            <Tooltip content={<TooltipBox series={series} />} cursor={{ fill: "rgba(15,23,42,0.04)" }} />
            {series.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} stackId={chart.stacked ? "a" : undefined} fill={colors[i]}
                stroke="#fff" strokeWidth={chart.stacked ? 2 : 0}
                radius={!chart.stacked || i === series.length - 1 ? [4, 4, 0, 0] : 0} />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </ChartCard>
  );
}
