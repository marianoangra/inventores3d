import type { Metadata } from "next";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import { listQueue, listWaOrders, requireOwner } from "@/lib/admin/data";

export const metadata: Metadata = {
  title: { default: "Sala de vendas", template: "%s | Sala de vendas" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireOwner();
  const [open, queue] = await Promise.all([listWaOrders("aberto"), listQueue()]);
  return (
    <div className="admin-ml min-h-dvh bg-lab-bg text-lab-text">
      {/* visual do Mercado Livre: faixa amarela, fundo cinza-claro, cartões brancos (sempre claro) */}
      <header className="sticky top-0 z-30 bg-[#fff159] shadow-[0_1px_0_rgba(0,0,0,0.1)]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 pt-3">
            <Link href="/admin" className="flex items-center gap-2.5" title="Sala de vendas, início">
              <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-[#2d3277] font-display text-[15px] font-extrabold text-[#fff159]">
                i3
              </span>
              <span className="font-display text-[18px] font-bold tracking-tight">Sala de vendas</span>
            </Link>
            <div className="flex items-center gap-4 text-sm font-medium text-black/60">
              <Link href="/lab" className="hover:text-black">
                Lab
              </Link>
              <Link href="/" className="hover:text-black">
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
