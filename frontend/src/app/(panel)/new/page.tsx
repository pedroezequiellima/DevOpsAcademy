"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function NewAppPage() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [porta, setPorta] = useState("3000");
  const [dominio, setDominio] = useState("");
  const [erro, setErro] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !repoUrl.trim() || !branch.trim() || !dominio.trim()) {
      setErro("Preencha todos os campos obrigatórios para cadastrar o app.");
      return;
    }

    const portaNumero = Number(porta);
    if (!Number.isInteger(portaNumero) || portaNumero < 1 || portaNumero > 65535) {
      setErro("Informe uma porta válida entre 1 e 65535.");
      return;
    }

    setErro("");
    router.push("/dashboard");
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

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-neutral-800 bg-[#0A0A0A] p-6"
      >
        <div>
          <label
            htmlFor="nome"
            className="mb-1.5 block text-xs font-medium text-neutral-300"
          >
            Nome da aplicação
          </label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="ex: sistema-vendas"
            className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
          />
        </div>

        <div>
          <label
            htmlFor="repoUrl"
            className="mb-1.5 block text-xs font-medium text-neutral-300"
          >
            Link do repositório GitHub
          </label>
          <input
            id="repoUrl"
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/terabits/sistema-vendas"
            className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 font-mono text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="branch"
              className="mb-1.5 block text-xs font-medium text-neutral-300"
            >
              Branch
            </label>
            <input
              id="branch"
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              placeholder="main"
              className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 font-mono text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
            />
          </div>

          <div>
            <label
              htmlFor="porta"
              className="mb-1.5 block text-xs font-medium text-neutral-300"
            >
              Porta do container
            </label>
            <input
              id="porta"
              type="number"
              value={porta}
              onChange={(e) => setPorta(e.target.value)}
              placeholder="3000"
              className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 font-mono text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="dominio"
            className="mb-1.5 block text-xs font-medium text-neutral-300"
          >
            Domínio desejado (HTTPS automático via Traefik)
          </label>
          <input
            id="dominio"
            type="text"
            value={dominio}
            onChange={(e) => setDominio(e.target.value)}
            placeholder="vendas.terabits.com.br"
            className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 font-mono text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
          />
        </div>

        {erro && (
          <p className="rounded-md border border-red-900 bg-red-950/40 px-3 py-2 text-xs text-red-400">
            {erro}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-neutral-900 pt-4">
          <Link
            href="/dashboard"
            className="rounded-md border border-neutral-800 bg-black px-4 py-2 text-sm text-neutral-300 transition hover:border-neutral-600 hover:text-white"
          >
            Cancelar
          </Link>
          <button
            type="submit"
            className="cursor-pointer rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-neutral-200"
          >
            Criar Aplicação
          </button>
        </div>
      </form>
    </section>
  );
}