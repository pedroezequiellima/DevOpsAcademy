"use client";

import { FormEvent, useCallback, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorMessage } from "@/components/ui/Feedback";
import { useResource } from "@/hooks/useResource";
import { errorMessage } from "@/services/api";
import { formatDate } from "@/services/format";
import { deleteEnvVar, listEnvVars, setEnvVar } from "@/services/platform";

const inputStyle =
  "rounded-md border border-neutral-700 bg-black px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-neutral-500 focus:outline-none";

export function EnvVarsTab({ appId }: { appId: string }) {
  const load = useCallback(() => listEnvVars(appId), [appId]);
  const { data: envVars, error: loadError, reload } = useResource(load);

  const [showForm, setShowForm] = useState(false);
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function openForm(initialKey = "") {
    setKey(initialKey);
    setValue("");
    setError("");
    setShowForm(true);
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await reload();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (await run(() => setEnvVar(appId, key.trim(), value))) {
      setValue("");
      setShowForm(false);
    }
  }

  function handleDelete(name: string) {
    if (window.confirm(`Apagar a variável ${name}?`)) {
      void run(() => deleteEnvVar(appId, name));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium">Variáveis de Ambiente</h2>
          <p className="text-xs text-neutral-500">
            Os valores são criptografados e não podem ser vistos depois de salvos. Mudanças
            valem a partir do próximo deploy.
          </p>
        </div>
        <Button onClick={() => openForm()}>Adicionar variável</Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-lg border border-neutral-800 bg-[#0A0A0A] p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              aria-label="Chave"
              placeholder="Chave (ex.: API_KEY)"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              className={inputStyle}
            />
            <input
              type="password"
              required
              autoComplete="new-password"
              aria-label="Valor"
              placeholder="Valor"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className={inputStyle}
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              Salvar
            </Button>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      <ErrorMessage>{error || loadError}</ErrorMessage>

      {envVars?.length === 0 && <EmptyState>Nenhuma variável cadastrada.</EmptyState>}

      <div className="space-y-2">
        {envVars?.map((env) => (
          <div
            key={env.id}
            className="flex items-center justify-between rounded-lg border border-neutral-800 bg-[#0A0A0A] px-4 py-3"
          >
            <div className="flex-1">
              <p className="font-mono text-sm text-neutral-300">{env.key}</p>
              <p className="text-xs text-neutral-500">
                •••••••• · atualizada em {formatDate(env.updatedAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                className="text-xs"
                disabled={busy}
                onClick={() => openForm(env.key)}
              >
                Alterar
              </Button>
              <Button
                variant="danger"
                className="text-xs"
                disabled={busy}
                onClick={() => handleDelete(env.key)}
              >
                Apagar
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
