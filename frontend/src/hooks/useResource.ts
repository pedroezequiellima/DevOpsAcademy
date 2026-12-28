"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/services/api";

/**
 * Busca dados da API ao abrir a tela. `load` precisa ser estável
 * (função fora do componente ou useCallback).
 */
export function useResource<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setData(await load());
      setError("");
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [load]);

  useEffect(() => {
    let active = true;
    load().then(
      (result) => {
        if (!active) return;
        setData(result);
        setError("");
      },
      (e) => {
        if (active) setError(errorMessage(e));
      }
    );
    return () => {
      active = false;
    };
  }, [load]);

  return { data, error, reload };
}
