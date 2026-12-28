export function ErrorMessage({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-md border border-red-900 bg-red-950/40 px-3 py-2 text-xs text-red-400"
    >
      {children}
    </p>
  );
}

export function SuccessMessage({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p
      role="status"
      className="rounded-md border border-emerald-900 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
    >
      {children}
    </p>
  );
}

export function EmptyState({ children }: { children: string }) {
  return (
    <div className="rounded-xl border border-neutral-800 bg-[#0A0A0A] p-10 text-center">
      <p className="text-sm text-neutral-400">{children}</p>
    </div>
  );
}
