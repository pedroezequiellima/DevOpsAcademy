"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/Feedback";
import { useResource } from "@/hooks/useResource";
import { getLogs } from "@/services/platform";

export function LogsTab({ appId }: { appId: string }) {
  const load = useCallback(() => getLogs(appId), [appId]);
  const { data, error, reload } = useResource(load);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Logs</h2>
        <Button variant="secondary" className="text-xs" onClick={reload}>
          Atualizar
        </Button>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="max-h-96 overflow-y-auto rounded-lg border border-neutral-800 bg-black p-4 font-mono text-xs text-neutral-300">
        {data?.lines.map((line, index) => (
          <p key={index} className="whitespace-pre-wrap break-all py-0.5">
            {line}
          </p>
        ))}
        {data?.lines.length === 0 && <p className="text-neutral-500">Nenhum log disponível.</p>}
        {!data && !error && <p className="text-neutral-500">Carregando logs...</p>}
      </div>
    </div>
  );
}
