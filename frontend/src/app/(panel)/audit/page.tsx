"use client";

import { useState } from "react";
import { EmptyState, ErrorMessage } from "@/components/ui/Feedback";
import { useResource } from "@/hooks/useResource";
import { formatDate } from "@/services/format";
import { listAuditLogs } from "@/services/platform";
import type { AuditAction } from "@/types";

const GREEN = "border-emerald-900 bg-emerald-950/40 text-emerald-400";
const AMBER = "border-amber-900 bg-amber-950/40 text-amber-300";
const BLUE = "border-blue-900 bg-blue-950/40 text-blue-400";
const GRAY = "border-neutral-700 bg-neutral-900 text-neutral-300";

const acoes: Record<AuditAction, { label: string; style: string }> = {
  DEPLOY: { label: "Deploy", style: GREEN },
  ROLLBACK: { label: "Rollback", style: AMBER },
  ENV_VAR_SET: { label: "Variável salva", style: BLUE },
  ENV_VAR_DELETED: { label: "Variável removida", style: BLUE },
  APP_CREATED: { label: "App criado", style: GRAY },
  APP_UPDATED: { label: "App alterado", style: GRAY },
  APP_DELETED: { label: "App removido", style: GRAY },
};

const filtros: { label: string; acoes: AuditAction[] | null }[] = [
  { label: "Todos", acoes: null },
  { label: "Deploys", acoes: ["DEPLOY"] },
  { label: "Rollbacks", acoes: ["ROLLBACK"] },
  { label: "Variáveis", acoes: ["ENV_VAR_SET", "ENV_VAR_DELETED"] },
  { label: "Aplicações", acoes: ["APP_CREATED", "APP_UPDATED", "APP_DELETED"] },
];

export default function AuditPage() {
  const [filtro, setFiltro] = useState(filtros[0]);
  const { data: logs, error } = useResource(listAuditLogs);

  const logsFiltrados = (logs ?? []).filter(
    (log) => !filtro.acoes || filtro.acoes.includes(log.action)
  );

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
          {filtros.map((tipo) => (
            <button
              key={tipo.label}
              type="button"
              onClick={() => setFiltro(tipo)}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                filtro === tipo
                  ? "border-white bg-white text-black"
                  : "border-neutral-800 bg-[#0A0A0A] text-neutral-400 hover:border-neutral-600 hover:text-white"
              }`}
            >
              {tipo.label}
            </button>
          ))}
        </div>
      </div>

      <ErrorMessage>{error}</ErrorMessage>

      {!logs ? (
        !error && <p className="text-sm text-neutral-400">Carregando auditoria...</p>
      ) : logsFiltrados.length === 0 ? (
        <EmptyState>Nenhum registro encontrado.</EmptyState>
      ) : (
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
                      {item.user}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[11px] ${acoes[item.action].style}`}
                    >
                      {acoes[item.action].label}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-400">{item.details}</p>
                </div>

                <span className="shrink-0 font-mono text-xs text-neutral-500">
                  {formatDate(item.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
