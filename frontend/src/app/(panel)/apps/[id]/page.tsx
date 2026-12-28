"use client";

import { useCallback, useState } from "react";
import { useParams } from "next/navigation";
import { DeploysTab } from "@/components/app/DeploysTab";
import { EnvVarsTab } from "@/components/app/EnvVarsTab";
import { LogsTab } from "@/components/app/LogsTab";
import { MetricsTab } from "@/components/app/MetricsTab";
import { SettingsTab } from "@/components/app/SettingsTab";
import { ErrorMessage } from "@/components/ui/Feedback";
import { useResource } from "@/hooks/useResource";
import { appStatus } from "@/services/format";
import { getApplication, listDeployments } from "@/services/platform";

type Tab = "deploys" | "env" | "logs" | "metrics" | "settings";

const tabs: { id: Tab; label: string }[] = [
  { id: "deploys", label: "Deploys" },
  { id: "env", label: "Variáveis de Ambiente" },
  { id: "logs", label: "Logs" },
  { id: "metrics", label: "Métricas" },
  { id: "settings", label: "Configurações" },
];

export default function AppDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<Tab>("deploys");

  const load = useCallback(async () => {
    const [app, deployments] = await Promise.all([getApplication(id), listDeployments(id)]);
    return { app, deployments };
  }, [id]);
  const { data, error, reload } = useResource(load);

  if (!data) {
    return error ? (
      <ErrorMessage>{error}</ErrorMessage>
    ) : (
      <p className="text-sm text-neutral-400">Carregando aplicação...</p>
    );
  }

  const { app, deployments } = data;
  const status = appStatus(deployments[0]?.status);

  return (
    <div className="text-white">
      {/* Cabeçalho */}
      <div className="mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{app.name}</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-black px-2.5 py-0.5 text-xs">
            <span className={`h-2 w-2 rounded-full ${status.dot}`} />
            <span className={status.text}>{status.label}</span>
          </span>
        </div>
        {app.domain && (
          <a
            href={`https://${app.domain}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-neutral-400 hover:text-white hover:underline"
          >
            https://{app.domain}
          </a>
        )}
        <p className="mt-1 font-mono text-xs text-neutral-500">
          {app.repoUrl.replace("https://", "")} · branch {app.branch} · porta {app.port}
        </p>
      </div>

      {/* Abas */}
      <div className="mb-6 border-b border-neutral-800">
        <div className="flex gap-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`cursor-pointer whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "border-white text-white"
                  : "border-transparent text-neutral-400 hover:text-neutral-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <ErrorMessage>{error}</ErrorMessage>

      {activeTab === "deploys" && (
        <DeploysTab appId={id} deployments={deployments} onChange={reload} />
      )}
      {activeTab === "env" && <EnvVarsTab appId={id} />}
      {activeTab === "logs" && <LogsTab appId={id} />}
      {activeTab === "metrics" && <MetricsTab />}
      {activeTab === "settings" && <SettingsTab app={app} onChange={reload} />}
    </div>
  );
}
