"use client";

import { useState } from "react";

interface AuditItem {
  id: string;
  usuario: string;
  acao: "DEPLOY" | "ROLLBACK" | "ENV_UPDATE" | "APP_CREATED";
  detalhes: string;
  data_hora: string;
}

const AUDIT_LOGS: AuditItem[] = [
  {
    id: "1",
    usuario: "Jamilly",
    acao: "DEPLOY",
    detalhes: "Publicou terabits-api versão ghcr.io/terabits/api:a4f91c2",
    data_hora: "26/12/2026 21:40",
  },
  {
    id: "2",
    usuario: "Daniel",
    acao: "ROLLBACK",
    detalhes: "Reverteu worker-faturamento para a tag estável v1.4.2",
    data_hora: "26/12/2026 20:15",
  },
  {
    id: "3",
    usuario: "Jamilly",
    acao: "ENV_UPDATE",
    detalhes: "Atualizou variável criptografada DATABASE_URL em portal-clientes",
    data_hora: "26/12/2026 18:05",
  },
  {
    id: "4",
    usuario: "Fulano",
    acao: "APP_CREATED",
    detalhes: "Cadastrou a aplicação portal-clientes (branch production)",
    data_hora: "25/12/2026 15:30",
  },
];

const badgeStyles: Record<AuditItem["acao"], string> = {
  DEPLOY: "border-emerald-900 bg-emerald-950/40 text-emerald-400",
  ROLLBACK: "border-amber-900 bg-amber-950/40 text-amber-300",
  ENV_UPDATE: "border-blue-900 bg-blue-950/40 text-blue-400",
  APP_CREATED: "border-neutral-700 bg-neutral-900 text-neutral-300",
};

export default function AuditPage() {
  const [filtro, setFiltro] = useState<string>("TODOS");

  const logsFiltrados =
    filtro === "TODOS"
      ? AUDIT_LOGS
      : AUDIT_LOGS.filter((item) => item.acao === filtro);

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Auditoria
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Histórico de quem realizou deploys, rollbacks e alterações na plataforma.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["TODOS", "DEPLOY", "ROLLBACK", "ENV_UPDATE"].map((tipo) => (
            <button
              key={tipo}
              type="button"
              onClick={() => setFiltro(tipo)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                filtro === tipo
                  ? "border-white bg-white text-black"
                  : "border-neutral-800 bg-[#0A0A0A] text-neutral-400 hover:border-neutral-600 hover:text-white"
              }`}
            >
              {tipo}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-neutral-800 bg-[#0A0A0A]">
        <ul className="divide-y divide-neutral-800">
          {logsFiltrados.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-sm font-medium text-white">
                    {item.usuario}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[11px] ${badgeStyles[item.acao]}`}
                  >
                    {item.acao}
                  </span>
                </div>
                <p className="text-sm text-neutral-400">{item.detalhes}</p>
              </div>

              <span className="shrink-0 font-mono text-xs text-neutral-500">
                {item.data_hora}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}