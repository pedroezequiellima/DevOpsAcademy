import { ReactNode, Suspense } from "react";
import { Navbar } from "../../components/panel/Navbar";

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <Suspense fallback={<div className="h-16 border-b border-neutral-800" />}>
        <Navbar />
      </Suspense>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}