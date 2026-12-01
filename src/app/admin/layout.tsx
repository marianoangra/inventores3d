import type { Metadata } from "next";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import { listQueue, listWaOrders, requireOwner } from "@/lib/admin/data";

export const metadata: Metadata = {
  title: { default: "Sala de vendas", template: "%s | Sala de vendas" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

// mesmo tema claro/escuro escolhido no Lab
const themeScript = `try{var t=localStorage.getItem("lab-theme");if(t)document.documentElement.dataset.labTheme=t}catch(e){}`;

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireOwner();
  const [open, queue] = await Promise.all([listWaOrders("aberto"), listQueue()]);
  return (
    <div className="min-h-dvh bg-lab-bg text-lab-text">
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      <header className="sticky top-0 z-30 border-b border-lab-line bg-lab-bg/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 pt-3">
            <Link href="/admin" className="flex items-center gap-2.5" title="Sala de vendas, início">
              <span aria-hidden className="grid h-9 w-9 place-items-center rounded-[11px] bg-ink font-display text-[15px] font-extrabold text-lime">
                i3
              </span>
              <span className="font-display text-[18px] font-bold tracking-tight">Sala de vendas</span>
            </Link>
            <div className="flex items-center gap-4 text-sm font-medium text-lab-muted">
              <Link href="/lab" className="hover:text-lab-text">
                Lab
              </Link>
              <Link href="/" className="hover:text-lab-text">
                Loja
              </Link>
            </div>
          </div>
          <div className="mt-2">
            <AdminNav badges={{ "/admin/vendas": open.length, "/admin/fila": queue.filter((j) => j.status !== "entregue").length }} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">{children}</main>
    </div>
  );
}
