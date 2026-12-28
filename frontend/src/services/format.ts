import type { DeploymentStatus } from "@/types";

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/** Situação da aplicação, tirada do deploy mais recente (undefined = nunca publicada). */
export const appStatus = (latest: DeploymentStatus | undefined) => {
  switch (latest) {
    case "SUCCESS":
      return { label: "Online", dot: "bg-emerald-500", text: "text-emerald-400" };
    case "FAILED":
      return { label: "Erro", dot: "bg-red-500", text: "text-red-400" };
    case "PENDING":
      return { label: "Publicando", dot: "bg-amber-400", text: "text-amber-300" };
    default:
      return { label: "Sem deploy", dot: "bg-neutral-600", text: "text-neutral-400" };
  }
};
