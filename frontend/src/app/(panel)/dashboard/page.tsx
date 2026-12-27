"use client";

import { useState } from "react";
import Link from "next/link";

interface AppItem {
  id: string;
  nome: string;
  repo_url: string;
  branch: string;
  porta: number;
  dominio: string;
  status: "ONLINE" | "BUILDING" | "ERROR";
}

const INITIAL_APPS: AppItem[] = [
  {
    id: "1",
    nome: "terabits-api",
    repo_url: "github.com/terabits/terabits-api",
    branch: "main",
    porta: 3001,
    dominio: "api.terabits.com.br",
    status: "ONLINE",
  },
  {
    id: "2",
    nome: "portal-clientes",
    repo_url: "github.com/terabits/portal-clientes",
    branch: "production",
    porta: 3000,
    dominio: "portal.terabits.com.br",
    status: "ONLINE",
  },
  {
    id: "3",
    nome: "worker-faturamento",
    repo_url: "github.com/terabits/worker-faturamento",
    branch: "main",
    porta: 8080,
    dominio: "billing.terabits.com.br",
    status: "ERROR",
  },
];

const statusConfig = {
  ONLINE: {
    label: "Online",
    dot: "bg-emerald-500",
    text: "text-emerald-400",
  },
  BUILDING: {
    label: "Building",
    dot: "bg-amber-400",
    text: "text-amber-300",
  },
  ERROR: {
    label: "Erro",
    dot: "bg-red-500",
    text: "text-red-400",
  },
};

export default function DashboardPage() {
  const [busca, setBusca] = useState("");

  const appsFiltrados = INITIAL_APPS.filter((app) => {
    const termo = busca.toLowerCase();
    return (
      app.nome.toLowerCase().includes(termo) ||
      app.dominio.toLowerCase().includes(termo) ||
      app.repo_url.toLowerCase().includes(termo)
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

      {appsFiltrados.length === 0 ? (
        <div className="rounded-xl border border-neutral-800 bg-[#0A0A0A] p-10 text-center">
          <p className="text-sm text-neutral-400">
            Nenhuma aplicação encontrada para essa busca.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {appsFiltrados.map((app) => {
            const st = statusConfig[app.status];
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
                      {app.nome}
                    </Link>

                    <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-800 bg-black px-2.5 py-0.5 text-xs">
                      <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                      <span className={st.text}>{st.label}</span>
                    </span>
                  </div>

                  <a
                    href={`https://${app.dominio}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block font-mono text-xs text-neutral-400 hover:text-white hover:underline"
                  >
                    https://{app.dominio}
                  </a>

                  <div className="mt-4 space-y-1.5 border-t border-neutral-900 pt-3 font-mono text-xs text-neutral-400">
                    <p className="truncate">{app.repo_url}</p>
                    <p>
                      branch: <span className="text-neutral-200">{app.branch}</span>{" "}
                      • porta: <span className="text-neutral-200">{app.porta}</span>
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