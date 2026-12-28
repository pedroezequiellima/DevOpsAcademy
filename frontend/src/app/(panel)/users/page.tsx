"use client";

import { FormEvent, useState } from "react";
import { useUser } from "@/components/panel/AuthGuard";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorMessage, SuccessMessage } from "@/components/ui/Feedback";
import { Field } from "@/components/ui/Field";
import { errorMessage } from "@/services/api";
import { createUser } from "@/services/platform";

export default function NewUserPage() {
  const user = useUser();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (user?.role !== "ADMIN") {
    return <EmptyState>Só um ADMIN pode criar contas para outras pessoas.</EmptyState>;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMensagem("");
    setErro("");
    setEnviando(true);
    try {
      const created = await createUser(nome.trim(), email.trim(), senha);
      setMensagem(`Conta de ${created.name} (${created.email}) criada como ${created.role}.`);
      setNome("");
      setEmail("");
      setSenha("");
    } catch (error) {
      setErro(errorMessage(error));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Nova conta</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Crie o acesso de alguém da equipe. A conta entra como DEV e só vê as próprias
          aplicações.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-neutral-800 bg-[#0A0A0A] p-6"
      >
        <Field
          id="nome"
          label="Nome completo"
          required
          minLength={2}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <Field
          id="email"
          type="email"
          label="E-mail"
          required
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          id="senha"
          type="password"
          label="Senha inicial"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />

        <SuccessMessage>{mensagem}</SuccessMessage>
        <ErrorMessage>{erro}</ErrorMessage>

        <div className="flex justify-end border-t border-neutral-900 pt-4">
          <Button type="submit" disabled={enviando}>
            {enviando ? "Criando..." : "Criar conta"}
          </Button>
        </div>
      </form>
    </section>
  );
}
