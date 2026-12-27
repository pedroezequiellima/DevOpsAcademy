"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [cargo, setCargo] = useState<"DEV" | "ADMIN">("DEV");
  const [erro, setErro] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !email.trim() || senha.length < 6) {
      setErro("Preencha nome, e-mail e uma senha com pelo menos 6 caracteres.");
      return;
    }

    setErro("");
    localStorage.setItem("terabits_token", "mock-jwt-token");
    router.push("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-4 text-neutral-100">
      <div className="w-full max-w-sm rounded-xl border border-neutral-800 bg-[#0A0A0A] p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-neutral-800 bg-black">
            <span className="inline-block h-0 w-0 border-x-[8px] border-b-[14px] border-x-transparent border-b-white" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Criar conta
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Cadastre seu acesso à plataforma Terabits
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="nome"
              className="mb-1.5 block text-xs font-medium text-neutral-300"
            >
              Nome completo
            </label>
            <input
              id="nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Jamilly Silva"
              className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
            />
          </div>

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
              placeholder="jamilly@terabits.com.br"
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
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-sm text-white placeholder-neutral-600 outline-none transition focus:border-neutral-500"
            />
          </div>

          <div>
            <label
              htmlFor="cargo"
              className="mb-1.5 block text-xs font-medium text-neutral-300"
            >
              Cargo
            </label>
            <select
              id="cargo"
              value={cargo}
              onChange={(e) => setCargo(e.target.value as "DEV" | "ADMIN")}
              className="w-full rounded-md border border-neutral-800 bg-black px-3 py-2 text-sm text-white outline-none transition focus:border-neutral-500"
            >
              <option value="DEV">DEV</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>

          {erro && (
            <p className="rounded-md border border-red-900 bg-red-950/40 px-3 py-2 text-xs text-red-400">
              {erro}
            </p>
          )}

          <button
            type="submit"
            className="w-full cursor-pointer rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-neutral-200"
          >
            Criar conta
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-neutral-400">
          Já possui cadastro?{" "}
          <Link href="/login" className="text-white underline hover:text-neutral-300">
            Fazer login
          </Link>
        </p>
      </div>
    </main>
  );
}