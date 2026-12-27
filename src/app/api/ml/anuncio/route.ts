import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/lab/data";
import { isMlAdmin, mlFetch } from "@/lib/ml/client";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Publicar/editar anúncios do ML pela API (só o dono da loja, logado no site).
// POST { method, path, body } → repassa ao ML com o token salvo. Só caminhos de anúncio:
// /items, /items/validate, /items/<id>, /items/<id>/description, /users/me, /categories/<id>(/attributes),
// /sites/MLB/domain_discovery/search, /items/<id>/shipping_options
const PERMITIDO = [
  /^\/items(\/validate)?$/,
  /^\/items\/MLB\d+(\/description)?$/,
  /^\/items\/MLB\d+\/shipping_options/,
  /^\/users\/me$/,
  /^\/users\/\d+\/shipping_preferences$/,
  /^\/categories\/MLB\d+(\/attributes)?$/,
  /^\/sites\/MLB\/domain_discovery\/search\?/,
  // promoções da loja: pôr um anúncio numa campanha (POST) — só com OK do dono
  /^\/seller-promotions\/items\/MLB\d+\?app_version=v2$/,
];

// Só leitura (GET): lista de anúncios da conta, multiget de até 20 anúncios e visitas.
const SO_LEITURA = [
  /^\/users\/\d+\/items\/search\?/,
  /^\/items\?ids=MLB\d+(,MLB\d+){0,19}(&attributes=[\w,.]+)?$/,
  /^\/users\/\d+\/items_visits(\/time_window)?\?/,
  /^\/items\/MLB\d+\/visits\/time_window\?/,
  /^\/items\/visits\?/,
  /^\/visits\/items\?ids=/,
  /^\/seller-promotions\/(users|promotions)\/[\w-]+(\/items)?\?/,
  /^\/advertising\/[\w\/.-]+(\?.*)?$/,
  /^\/users\/\d+$/,
];

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!isMlAdmin(user?.email)) return NextResponse.json({ erro: "Sem permissão." }, { status: 403 });
  const { method = "GET", path, body } = (await req.json().catch(() => ({}))) as { method?: string; path?: string; body?: unknown };
  const soLeitura = !!path && SO_LEITURA.some((r) => r.test(path));
  if (!path || !(soLeitura || PERMITIDO.some((r) => r.test(path)))) return NextResponse.json({ erro: "Caminho não permitido." }, { status: 400 });
  if (soLeitura && method !== "GET") return NextResponse.json({ erro: "Esse caminho é só de leitura." }, { status: 400 });
  if (!["GET", "POST", "PUT"].includes(method)) return NextResponse.json({ erro: "Método não permitido." }, { status: 400 });
  try {
    const r = await mlFetch(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
    return NextResponse.json({ ok: true, r });
  } catch (e) {
    return NextResponse.json({ ok: false, erro: e instanceof Error ? e.message : String(e) }, { status: 502 });
  }
}
