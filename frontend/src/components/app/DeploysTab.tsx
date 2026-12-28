"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorMessage } from "@/components/ui/Feedback";
import { errorMessage } from "@/services/api";
import { formatDate } from "@/services/format";
import { deployImage, rollbackTo } from "@/services/platform";
import type { Deployment, DeploymentStatus } from "@/types";

const statusStyle: Record<DeploymentStatus, { label: string; style: string }> = {
  SUCCESS: {
    label: "Sucesso",
    style: "bg-emerald-500/10 text-emerald-400 border-emerald-900",
  },
  FAILED: { label: "Falhou", style: "bg-red-500/10 text-red-400 border-red-900" },
  PENDING: { label: "Publicando", style: "bg-blue-500/10 text-blue-400 border-blue-900" },
};

interface DeploysTabProps {
  appId: string;
  deployments: Deployment[];
  onChange: () => Promise<void>;
}

export function DeploysTab({ appId, deployments, onChange }: DeploysTabProps) {
  const [imageTag, setImageTag] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function run(action: () => Promise<Deployment>, name: string) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await action();
      if (result.status === "FAILED") {
        setError(`${name} de ${result.imageTag} falhou. Veja a aba Logs.`);
      } else {
        setMessage(`${name} de ${result.imageTag} concluído.`);
      }
      await onChange();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleDeploy(e: FormEvent) {
    e.preventDefault();
    if (await run(() => deployImage(appId, imageTag.trim()), "Deploy")) {
      setImageTag("");
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-medium">Deploys</h2>

      <form onSubmit={handleDeploy} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          required
          aria-label="Imagem para publicar"
          placeholder="ghcr.io/terabits/minha-api:3f2a1bc"
          value={imageTag}
          onChange={(e) => setImageTag(e.target.value)}
          className="flex-1 rounded-md border border-neutral-700 bg-black px-3 py-2 font-mono text-sm text-white placeholder-neutral-500 focus:border-neutral-500 focus:outline-none"
        />
        <Button type="submit" disabled={busy}>
          Publicar imagem
        </Button>
      </form>

      {message && (
        <div
          role="status"
          className="rounded-md border border-emerald-900 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
        >
          {message}
        </div>
      )}
      <ErrorMessage>{error}</ErrorMessage>

      {deployments.length === 0 && <EmptyState>Nenhum deploy realizado ainda.</EmptyState>}

      <div className="space-y-3">
        {deployments.map((dep, index) => (
          <div key={dep.id} className="rounded-lg border border-neutral-800 bg-[#0A0A0A] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="break-all font-mono text-sm text-white">{dep.imageTag}</p>
                <p className="text-xs text-neutral-400">{formatDate(dep.createdAt)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs ${statusStyle[dep.status].style}`}
                >
                  {statusStyle[dep.status].label}
                </span>
                {/* Só dá para voltar a uma versão que funcionou; a mais recente já é a atual. */}
                {index > 0 && dep.status === "SUCCESS" && (
                  <Button
                    variant="secondary"
                    className="text-xs"
                    disabled={busy}
                    onClick={() => run(() => rollbackTo(appId, dep.id), "Rollback")}
                  >
                    Rollback
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
