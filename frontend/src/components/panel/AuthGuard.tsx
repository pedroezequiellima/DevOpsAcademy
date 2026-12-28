"use client";

import { ReactNode, createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { errorMessage, getToken } from "@/services/api";
import { getMe } from "@/services/platform";
import type { User } from "@/types";
import { ErrorMessage } from "@/components/ui/Feedback";

const UserContext = createContext<User | null>(null);
export const useUser = () => useContext(UserContext);

/** Só mostra o painel depois que a API confirma quem está logado. */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    let active = true;
    getMe().then(
      (me) => {
        if (!active) return;
        setUser(me);
        setError("");
      },
      (e) => {
        if (active) setError(errorMessage(e));
      }
    );
    return () => {
      // O Next pode guardar esta tela ao sair dela (cacheComponents): esquece o
      // usuário para que outra pessoa não veja os dados da sessão anterior.
      active = false;
      setUser(null);
    };
  }, [router]);

  if (!user) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-8">
        {error ? (
          <ErrorMessage>{error}</ErrorMessage>
        ) : (
          <p className="text-sm text-neutral-400">Carregando...</p>
        )}
      </div>
    );
  }

  return <UserContext value={user}>{children}</UserContext>;
}
