"use client";

import { useState } from "react";
import Link from "next/link";
import { EmptyState, ErrorMessage } from "@/components/ui/Feedback";
import { useResource } from "@/hooks/useResource";
import { appStatus } from "@/services/format";
import { listApplications, listDeployments } from "@/services/platform";

/** Lista as aplicações com a situação do deploy mais recente de cada uma. */
async function loadApps() {
  const apps = await listApplications();
  return Promise.all(
    apps.map(async (app) => ({
      ...app,
      latest: (await listDeployments(app.id))[0]?.status,
    }))
  );
}

export default function DashboardPage() {
  const [busca, setBusca] = useState("");
  const { data: apps, error } = useResource(loadApps);

  const appsFiltrados = (apps ?? []).filter((app) => {
    const termo = busca.toLowerCase();
    return (
      app.name.toLowerCase().includes(termo) ||
      (app.domain ?? "").includes(termo) ||
      app.repoUrl.toLowerCase().includes(termo)
    );
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Aplicações
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Gerencie deploys, status e domínios hospedados na Terabits.
          </p>
        </div>

        <Link
          href="/new"
          className="inline-flex items-center justify-center rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-neutral-200"
        >
          + Novo App
        </Link>
      </div>

      <div>
        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, domínio ou repositório..."
          className="w-full rounded-md border border-neutral-800 bg-[#0A0A0A] px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-neutral-500"
        />
      </div>

      <ErrorMessage>{error}</ErrorMessage>

      {!apps ? (
        !error && <p className="text-sm text-neutral-400">Carregando aplicações...</p>
      ) : appsFiltrados.length === 0 ? (
        <EmptyState>
          {apps.length === 0
            ? "Nenhuma aplicação cadastrada ainda. Clique em “+ Novo App” para começar."
            : "Nenhuma aplicação encontrada para essa busca."}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {appsFiltrados.map((app) => {
            const st = appStatus(app.latest);
            return (
              <div
                key={app.id}
                className="flex flex-col justify-between rounded-xl border border-neutral-800 bg-[#0A0A0A] p-5 transition hover:border-neutral-600"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/apps/${app.id}`}
                      className="text-base font-semibold text-white hover:underline"
                    >
                      {app.name}
                    </Link>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-black px-2.5 py-0.5 text-xs">
                      <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                      <span className={st.text}>{st.label}</span>
                    </span>
                  </div>

                  {app.domain ? (
                    <a
                      href={`https://${app.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block font-mono text-xs text-neutral-400 hover:text-white hover:underline"
                    >
                      https://{app.domain}
                    </a>
                  ) : (
                    <p className="mt-1 text-xs text-neutral-500">Sem domínio</p>
                  )}

                  <div className="mt-4 space-y-1.5 border-t border-neutral-900 pt-3 font-mono text-xs text-neutral-400">
                    <p className="truncate">{app.repoUrl.replace("https://", "")}</p>
                    <p>
                      branch: <span className="text-neutral-200">{app.branch}</span>{" "}
                      • porta: <span className="text-neutral-200">{app.port}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <Link
                    href={`/apps/${app.id}`}
                    className="rounded-md border border-neutral-800 bg-black px-3 py-1.5 text-xs font-medium text-neutral-200 transition hover:border-neutral-600 hover:text-white"
                  >
                    Abrir detalhes →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
