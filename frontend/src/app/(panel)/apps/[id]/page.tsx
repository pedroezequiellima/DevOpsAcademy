"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { mockDeployments, type MockDeployment } from "@/mocks/deployments.mock";
import { mockEnvVars, type MockEnvVar } from "@/mocks/envVars.mock";
import { mockLogs } from "@/mocks/logs.mock";
import { mockMetrics } from "@/mocks/metrics.mock";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type Tab = "deploys" | "env" | "logs" | "metrics";

export default function AppDetailsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("deploys");
  const [showValues, setShowValues] = useState<Record<string, boolean>>({});

  // Estado local dos deploys (para o Rollback funcionar)
  const [deployments, setDeployments] = useState<MockDeployment[]>(mockDeployments);
  const [rollbackMsg, setRollbackMsg] = useState<string | null>(null);

  // Estado local das variáveis (para Adicionar/Apagar funcionar)
  const [envVars, setEnvVars] = useState<MockEnvVar[]>(mockEnvVars);
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const tabs: { id: Tab; label: string }[] = [
    { id: "deploys", label: "Deploys" },
    { id: "env", label: "Variáveis de Ambiente" },
    { id: "logs", label: "Logs" },
    { id: "metrics", label: "Métricas" },
  ];

  const toggleValue = (id: string) => {
    setShowValues((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Rollback: muda o status do deploy para "rollback" e mostra aviso
  const handleRollback = (dep: MockDeployment) => {
    setDeployments((prev) =>
      prev.map((d) =>
        d.id === dep.id
          ? { ...d, status: "rollback", message: `Rollback solicitado para ${d.version}` }
          : d
      )
    );
    setRollbackMsg(`Rollback solicitado para ${dep.version}`);
  };

  // Adicionar variável
  const handleAddEnvVar = () => {
    if (!newKey.trim() || !newValue.trim()) return;
    const newEnv: MockEnvVar = {
      id: `env-${Date.now()}`,
      key: newKey.trim(),
      value: newValue.trim(),
    };
    setEnvVars((prev) => [...prev, newEnv]);
    setNewKey("");
    setNewValue("");
    setShowAddForm(false);
  };

  // Apagar variável
  const handleDeleteEnvVar = (id: string) => {
    setEnvVars((prev) => prev.filter((env) => env.id !== id));
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "success":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-900";
      case "failed":
        return "bg-red-500/10 text-red-400 border-red-900";
      case "blocked":
        return "bg-amber-500/10 text-amber-400 border-amber-900";
      case "rollback":
        return "bg-zinc-500/10 text-zinc-400 border-zinc-700";
      case "building":
        return "bg-blue-500/10 text-blue-400 border-blue-900";
      default:
        return "bg-zinc-500/10 text-zinc-400 border-zinc-700";
    }
  };

  const levelColor = (level: string) => {
    switch (level) {
      case "ERROR":
        return "text-red-400";
      case "WARN":
        return "text-amber-400";
      default:
        return "text-zinc-300";
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-6">
      {/* Cabeçalho */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">terabits-api</h1>
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400 border border-emerald-900">
            Online
          </span>
        </div>
        <p className="text-sm text-zinc-400">https://terabits-api.terabits.com.br</p>
      </div>

      {/* Abas */}
      <div className="border-b border-zinc-800 mb-6">
        <div className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-medium transition border-b-2 ${
                activeTab === tab.id
                  ? "border-white text-white"
                  : "border-transparent text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conteúdo da aba ativa */}
      <div>
        {/* ABA 1 — DEPLOYS */}
        {activeTab === "deploys" && (
          <div className="space-y-4">
            <h2 className="text-lg font-medium">Deploys</h2>

            {rollbackMsg && (
              <div className="rounded-md border border-amber-900 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                {rollbackMsg}
              </div>
            )}

            <div className="space-y-3">
              {deployments.map((dep) => (
                <div
                  key={dep.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-mono text-sm text-white">{dep.version}</p>
                      <p className="text-xs text-zinc-400">
                        {dep.createdAt} · {dep.author}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs ${statusColor(dep.status)}`}
                      >
                        {dep.status}
                      </span>
                      <Button
                        variant="secondary"
                        className="text-xs"
                        onClick={() => handleRollback(dep)}
                      >
                        Rollback
                      </Button>
                    </div>
                  </div>
                  {dep.message && (
                    <div
                      className={`mt-3 rounded-md border px-3 py-2 text-xs ${
                        dep.status === "blocked"
                          ? "border-amber-900 bg-amber-500/10 text-amber-300"
                          : dep.status === "rollback"
                          ? "border-zinc-700 bg-zinc-800 text-zinc-300"
                          : "border-red-900 bg-red-500/10 text-red-300"
                      }`}
                    >
                      {dep.message}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA 2 — VARIÁVEIS DE AMBIENTE */}
        {activeTab === "env" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Variáveis de Ambiente</h2>
              <Button variant="primary" onClick={() => setShowAddForm((v) => !v)}>
                Adicionar variável
              </Button>
            </div>

            {showAddForm && (
              <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Chave (ex.: API_KEY)"
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value)}
                    className="rounded-md border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-zinc-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Valor"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    className="rounded-md border border-zinc-700 bg-black px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-zinc-500 focus:outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <Button variant="primary" onClick={handleAddEnvVar}>
                    Salvar
                  </Button>
                  <Button variant="secondary" onClick={() => setShowAddForm(false)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {envVars.map((env) => (
                <div
                  key={env.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3"
                >
                  <div className="flex-1">
                    <p className="font-mono text-sm text-zinc-300">{env.key}</p>
                    <p className="font-mono text-xs text-zinc-500">
                      {showValues[env.id] ? env.value : "••••••••"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      className="text-xs"
                      onClick={() => toggleValue(env.id)}
                    >
                      {showValues[env.id] ? "Ocultar" : "Mostrar"}
                    </Button>
                    <Button
                      variant="danger"
                      className="text-xs"
                      onClick={() => handleDeleteEnvVar(env.id)}
                    >
                      Apagar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA 3 — LOGS */}
        {activeTab === "logs" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Logs</h2>
              <Button variant="secondary" className="text-xs">
                Atualizar
              </Button>
            </div>
            <div className="rounded-lg border border-zinc-800 bg-black p-4 font-mono text-xs max-h-96 overflow-y-auto">
              {mockLogs.map((log) => (
                <div key={log.id} className="flex gap-3 py-0.5">
                  <span className="text-zinc-600">{log.timestamp}</span>
                  <span className={`font-semibold ${levelColor(log.level)}`}>
                    [{log.level}]
                  </span>
                  <span className="text-zinc-300">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ABA 4 — MÉTRICAS */}
        {activeTab === "metrics" && (
          <div className="space-y-6">
            <h2 className="text-lg font-medium">Métricas</h2>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
                <p className="text-xs text-zinc-400">CPU</p>
                <p className="mt-1 text-2xl font-semibold text-white">
                  {mockMetrics.currentCpu}%
                </p>
                <p className="text-xs text-zinc-500">
                  Limite: {mockMetrics.cpuLimit}%
                </p>
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
                <p className="text-xs text-zinc-400">Memória</p>
                <p className="mt-1 text-2xl font-semibold text-white">
                  {mockMetrics.currentMemory} MB
                </p>
                <p className="text-xs text-zinc-500">
                  Limite: {mockMetrics.memoryLimit} MB
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
              <p className="mb-3 text-sm text-zinc-400">CPU ao longo do tempo (%)</p>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={mockMetrics.history}>
                  <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
                  <XAxis dataKey="time" stroke="#71717a" fontSize={12} />
                  <YAxis stroke="#71717a" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #3f3f46",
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

            <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
              <p className="mb-3 text-sm text-zinc-400">Memória ao longo do tempo (MB)</p>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={mockMetrics.history}>
                  <CartesianGrid stroke="#27272a" strokeDasharray="3 3" />
                  <XAxis dataKey="time" stroke="#71717a" fontSize={12} />
                  <YAxis stroke="#71717a" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#18181b",
                      border: "1px solid #3f3f46",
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
        )}
      </div>
    </div>
  );
}