"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { mockMetrics } from "@/mocks/metrics.mock";

export function MetricsTab() {
  return (
    <div className="space-y-6">
      <h2 className="text-lg font-medium">Métricas</h2>

      <p className="rounded-md border border-amber-900 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
        Dados de exemplo: o monitoramento (Prometheus/Grafana) ainda não está conectado.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-neutral-800 bg-[#0A0A0A] p-4">
          <p className="text-xs text-neutral-400">CPU</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {mockMetrics.currentCpu}%
          </p>
          <p className="text-xs text-neutral-500">
            Limite: {mockMetrics.cpuLimit}%
          </p>
        </div>
        <div className="rounded-lg border border-neutral-800 bg-[#0A0A0A] p-4">
          <p className="text-xs text-neutral-400">Memória</p>
          <p className="mt-1 text-2xl font-semibold text-white">
            {mockMetrics.currentMemory} MB
          </p>
          <p className="text-xs text-neutral-500">
            Limite: {mockMetrics.memoryLimit} MB
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-neutral-800 bg-[#0A0A0A] p-4">
        <p className="mb-3 text-sm text-neutral-400">CPU ao longo do tempo (%)</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={mockMetrics.history}>
            <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
            <XAxis dataKey="time" stroke="#737373" fontSize={12} />
            <YAxis stroke="#737373" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0a0a0a",
                border: "1px solid #404040",
                borderRadius: "8px",
                color: "#fff",
              }}
            />
            <Line
              type="monotone"
              dataKey="cpu"
              stroke="#ffffff"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-lg border border-neutral-800 bg-[#0A0A0A] p-4">
        <p className="mb-3 text-sm text-neutral-400">Memória ao longo do tempo (MB)</p>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={mockMetrics.history}>
            <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
            <XAxis dataKey="time" stroke="#737373" fontSize={12} />
            <YAxis stroke="#737373" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0a0a0a",
                border: "1px solid #404040",
                borderRadius: "8px",
                color: "#fff",
              }}
            />
            <Line
              type="monotone"
              dataKey="memory"
              stroke="#34d399"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
