/** Losango da Terabits. Tamanho e cor vêm de `className`. */
export function Logo({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`fill-white ${className}`}>
      <path d="M12 2l10 10-10 10L2 12z" />
    </svg>
  );
}
