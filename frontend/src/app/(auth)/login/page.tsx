"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ErrorMessage } from "@/components/ui/Feedback";
import { errorMessage } from "@/services/api";
import { login } from "@/services/platform";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !senha.trim()) {
      setErro("Preencha seu e-mail e sua senha para continuar.");
      return;
    }

    setErro("");
    setEnviando(true);
    try {
      await login(email.trim(), senha);
      setSenha("");
      router.replace("/dashboard");
    } catch (error) {
      setErro(errorMessage(error));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4 text-neutral-100">
      <div className="w-full max-w-sm rounded-xl border border-neutral-800 bg-[#0A0A0A] p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-800 bg-black">
            <span className="inline-block h-0 w-0 border-x-[8px] border-b-[14px] border-x-transparent border-b-white" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Entrar na Terabits
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Acesse o painel de deploy e monitoramento
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium text-neutral-300"
            >
              E-mail
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dev@terabits.com.br"
              className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
            />
          </div>

          <div>
            <label
              htmlFor="senha"
              className="mb-1.5 block text-xs font-medium text-neutral-300"
            >
              Senha
            </label>
            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
            />
          </div>

          <ErrorMessage>{erro}</ErrorMessage>

          <button
            type="submit"
            disabled={enviando}
            className="w-full cursor-pointer disabled:opacity-50 rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-neutral-200"
          >
            {enviando ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-neutral-400">
          Ainda não tem conta?{" "}
          <Link href="/register" className="text-white underline hover:text-neutral-300">
            Criar cadastro
          </Link>
        </p>
      </div>
    </main>
  );
}
