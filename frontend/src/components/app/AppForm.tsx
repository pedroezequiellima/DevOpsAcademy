"use client";

import { FormEvent, ReactNode, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/Feedback";
import { Field } from "@/components/ui/Field";
import { errorMessage } from "@/services/api";
import type { NewApplication } from "@/types";

interface AppFormProps {
  initial?: NewApplication;
  submitLabel: string;
  busyLabel: string;
  onSubmit: (data: NewApplication) => Promise<void>;
  /** Conteúdo ao lado do botão de enviar (ex.: Cancelar). */
  children?: ReactNode;
}

/** Formulário usado para cadastrar e para editar uma aplicação. */
export function AppForm({
  initial,
  submitLabel,
  busyLabel,
  onSubmit,
  children,
}: AppFormProps) {
  const [nome, setNome] = useState(initial?.name ?? "");
  const [repoUrl, setRepoUrl] = useState(initial?.repoUrl ?? "");
  const [branch, setBranch] = useState(initial?.branch ?? "main");
  const [porta, setPorta] = useState(String(initial?.port ?? 3000));
  const [dominio, setDominio] = useState(initial?.domain ?? "");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !repoUrl.trim() || !branch.trim()) {
      setErro("Preencha nome, repositório e branch.");
      return;
    }
    const portaNumero = Number(porta);
    if (!Number.isInteger(portaNumero) || portaNumero < 1 || portaNumero > 65535) {
      setErro("Informe uma porta válida entre 1 e 65535.");
      return;
    }

    setErro("");
    setEnviando(true);
    try {
      await onSubmit({
        name: nome.trim(),
        repoUrl: repoUrl.trim(),
        branch: branch.trim(),
        port: portaNumero,
        domain: dominio.trim() || null,
      });
    } catch (error) {
      setErro(errorMessage(error));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-neutral-800 bg-[#0A0A0A] p-6"
    >
      <Field
        id="nome"
        label="Nome da aplicação"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        placeholder="ex: sistema-vendas"
      />
      <Field
        id="repoUrl"
        type="url"
        label="Link do repositório GitHub"
        value={repoUrl}
        onChange={(e) => setRepoUrl(e.target.value)}
        placeholder="https://github.com/terabits/sistema-vendas"
        className="font-mono"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          id="branch"
          label="Branch"
          value={branch}
          onChange={(e) => setBranch(e.target.value)}
          placeholder="main"
          className="font-mono"
        />
        <Field
          id="porta"
          type="number"
          label="Porta do container"
          value={porta}
          onChange={(e) => setPorta(e.target.value)}
          placeholder="3000"
          className="font-mono"
        />
      </div>
      <Field
        id="dominio"
        label="Domínio desejado (opcional)"
        value={dominio}
        onChange={(e) => setDominio(e.target.value)}
        placeholder="vendas.terabits.com.br"
        className="font-mono"
      />

      <ErrorMessage>{erro}</ErrorMessage>

      <div className="flex items-center justify-end gap-3 border-t border-neutral-900 pt-4">
        {children}
        <Button type="submit" disabled={enviando}>
          {enviando ? busyLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
