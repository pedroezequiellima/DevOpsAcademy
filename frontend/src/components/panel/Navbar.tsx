"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { clearToken } from "@/services/api";
import { useUser } from "./AuthGuard";

const navLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/new", label: "Novo App" },
  { href: "/audit", label: "Auditoria" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useUser();
  const links =
    user?.role === "ADMIN" ? [...navLinks, { href: "/users", label: "Nova conta" }] : navLinks;

  function handleLogout() {
    clearToken();
    router.replace("/login");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-800 bg-black/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Logo className="h-4 w-4" />
            <span className="text-sm font-semibold tracking-tight text-white">
              Terabits
            </span>
          </Link>

          <span className="text-neutral-700">/</span>

          <nav className="flex items-center gap-1">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-md px-3 py-1.5 text-sm transition ${
                    active
                      ? "bg-neutral-900 font-medium text-white"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-neutral-400 sm:inline-block">
            {user?.name}
          </span>
          <span className="hidden rounded-full border border-neutral-800 bg-[#0A0A0A] px-2.5 py-0.5 font-mono text-xs text-neutral-300 sm:inline-block">
            {user?.role}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer rounded-md border border-neutral-800 bg-[#0A0A0A] px-3 py-1.5 text-xs font-medium text-neutral-300 transition hover:border-neutral-600 hover:text-white"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  );
}
