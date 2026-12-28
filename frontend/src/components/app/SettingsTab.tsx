"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppForm } from "@/components/app/AppForm";
import { Button } from "@/components/ui/Button";
import { ErrorMessage, SuccessMessage } from "@/components/ui/Feedback";
import { Field } from "@/components/ui/Field";
import { errorMessage } from "@/services/api";
import { deleteApplication, updateApplication } from "@/services/platform";
import type { Application, NewApplication } from "@/types";

interface SettingsTabProps {
  app: Application;
  onChange: () => Promise<void>;
}

export function SettingsTab({ app, onChange }: SettingsTabProps) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [confirmName, setConfirmName] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function handleUpdate(data: NewApplication) {
    setMessage("");
    // Envia só o que mudou, para a auditoria registrar apenas esses campos.
    const changes = Object.fromEntries(
      Object.entries(data).filter(
        ([field, value]) => value !== app[field as keyof NewApplication]
      )
    ) as Partial<NewApplication>;
    if (Object.keys(changes).length === 0) {
      setMessage("Nenhuma alteração para salvar.");
      return;
    }
    await updateApplication(app.id, changes);
    await onChange();
    setMessage("Alterações salvas. Elas valem a partir do próximo deploy.");
  }

  async function handleDelete(e: FormEvent) {
    e.preventDefault();
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteApplication(app.id);
      router.replace("/dashboard");
    } catch (error) {
      setDeleteError(errorMessage(error));
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h2 className="text-lg font-medium">Configurações</h2>

      <SuccessMessage>{message}</SuccessMessage>

      {/* A key recarrega o formulário com os dados que a API gravou. */}
      <AppForm
        key={app.updatedAt}
        initial={app}
        submitLabel="Salvar alterações"
        busyLabel="Salvando..."
        onSubmit={handleUpdate}
      />

      <form
        onSubmit={handleDelete}
        className="space-y-4 rounded-xl border border-red-900 bg-[#0A0A0A] p-6"
      >
        <div>
          <h3 className="text-sm font-medium text-red-400">Remover aplicação</h3>
          <p className="mt-1 text-xs text-neutral-400">
            Apaga também as variáveis de ambiente e o histórico de deploys. Não dá para
            desfazer.
          </p>
        </div>
        <Field
          id="confirmar"
          label={`Digite ${app.name} para confirmar`}
          autoComplete="off"
          value={confirmName}
          onChange={(e) => setConfirmName(e.target.value)}
          className="font-mono"
        />
        <ErrorMessage>{deleteError}</ErrorMessage>
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="danger"
            disabled={deleting || confirmName !== app.name}
          >
            {deleting ? "Removendo..." : "Remover aplicação"}
          </Button>
        </div>
      </form>
    </div>
  );
}
