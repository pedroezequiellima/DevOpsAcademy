"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppForm } from "@/components/app/AppForm";
import { createApplication } from "@/services/platform";
import type { NewApplication } from "@/types";

export default function NewAppPage() {
  const router = useRouter();
  // O Next pode guardar esta tela: trocar a key limpa o formulário após cadastrar.
  const [formKey, setFormKey] = useState(0);

  async function handleCreate(data: NewApplication) {
    const app = await createApplication(data);
    setFormKey((key) => key + 1);
    router.push(`/apps/${app.id}`);
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="text-xs text-neutral-400 transition hover:text-white"
        >
          ← Voltar para o Dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
          Cadastrar Novo App
        </h1>
        <p className="mt-1 text-sm text-neutral-400">
          Conecte um repositório GitHub para habilitar build Docker e deploy automático.
        </p>
      </div>

      <AppForm
        key={formKey}
        submitLabel="Criar Aplicação"
        busyLabel="Criando..."
        onSubmit={handleCreate}
      >
        <Link
          href="/dashboard"
          className="rounded-md border border-neutral-800 bg-black px-4 py-2 text-sm text-neutral-300 transition hover:border-neutral-600 hover:text-white"
        >
          Cancelar
        </Link>
      </AppForm>
    </section>
  );
}
