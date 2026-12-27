import Link from "next/link";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-black text-neutral-100 selection:bg-white selection:text-black">
      {/* Grid sutil e glow de fundo no estilo Vercel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-white/[0.06] blur-[120px]"
      />

      {/* Header minimalista */}
      <header className="relative z-10 border-b border-neutral-900/80 bg-black/50 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5 fill-white"
            >
              <path d="M12 2L2 20h20L12 2z" />
            </svg>
            <span className="text-sm font-semibold tracking-tight text-white">
              Terabits
            </span>
          </div>

          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-md border border-neutral-800 bg-neutral-950 px-4 text-sm font-medium text-neutral-200 transition-colors hover:border-neutral-600 hover:bg-neutral-900 hover:text-white"
          >
            Entrar
          </Link>
        </div>
      </header>

      {/* Hero central */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-950/80 px-3.5 py-1 text-xs font-medium text-neutral-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Plataforma de Deploy Terabits
        </div>

        <h1 className="max-w-3xl bg-gradient-to-b from-white via-white to-neutral-500 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-6xl">
          Implante e gerencie suas aplicações em um só lugar.
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-neutral-400 sm:text-lg">
          Orquestre repositórios, variáveis de ambiente criptografadas, logs de
          execução e auditoria com a simplicidade de um único painel.
        </p>

        <div className="mt-10">
          <Link
            href="/login"
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-medium text-black transition-all hover:bg-neutral-200"
          >
            Acessar plataforma
            <span
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </Link>
        </div>

        {/* Mockup decorativo de status de deploy */}
        <div className="mt-20 w-full max-w-2xl overflow-hidden rounded-xl border border-neutral-800/90 bg-neutral-950/90 text-left shadow-2xl shadow-black">
          <div className="flex items-center justify-between border-b border-neutral-800/80 px-4 py-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-700" />
            </div>
            <span className="font-mono text-xs text-neutral-500">
              terabits / deploy-pipeline
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Ready
            </span>
          </div>

          <div className="space-y-2.5 p-5 font-mono text-xs leading-relaxed text-neutral-400">
            <div className="flex items-center justify-between">
              <span className="text-neutral-200">
                <span className="text-emerald-400">✓</span> Build container
                multi-stage
              </span>
              <span className="text-neutral-600">4.2s</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-200">
                <span className="text-emerald-400">✓</span> Prisma migrations
                &amp; env encryption
              </span>
              <span className="text-neutral-600">1.8s</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-200">
                <span className="text-emerald-400">✓</span> Health check &amp;
                audit log registered
              </span>
              <span className="text-neutral-600">0.4s</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer discreto */}
      <footer className="relative z-10 border-t border-neutral-900/80 py-6 text-center text-xs text-neutral-600">
        © 2026 Terabits. Todos os direitos reservados.
      </footer>
    </div>
  );
}