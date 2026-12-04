import type { Product } from "./products";

// Aba "Personalizados": junta tudo que leva nome, marca ou é feito do jeito do cliente,
// de qualquer categoria, separado por tema (os mesmos das vitrines do Facebook Marketplace).
export const SECOES_PERSONALIZADOS = [
  { id: "negocio", label: "Para o seu negócio", desc: "Restaurante, pizzaria, lanchonete, salão, academia e loja com o nome da sua marca" },
  { id: "fe", label: "Artigos religiosos", desc: "Imagens, oratórios, cruz, batizado, 1ª Comunhão e Crisma" },
  { id: "escola", label: "Professora e formatura", desc: "Presentes e lembranças com o nome da turma ou da escola" },
  { id: "profissoes", label: "Profissões", desc: "Presente de formatura ou pra quem ama o que faz, com o nome" },
  { id: "pet", label: "Pet", desc: "Plaquinha, chaveiro e acessórios com o nome do pet" },
  { id: "confeitaria", label: "Confeitaria", desc: "Cortadores e carimbos com o nome que você quiser" },
  { id: "placas", label: "Placas e avisos", desc: "Porta, casa, mesa e aviso do seu jeito" },
  { id: "festas", label: "Festas e lembrancinhas", desc: "Casamento, chá revelação, aniversário e datas especiais" },
  { id: "esporte", label: "Medalhas, troféus e esporte", desc: "Torneio, corrida, academia e quem gosta de esporte" },
  { id: "casa", label: "Casa, mesa e família", desc: "Ímãs, porta-chaves, porta-guardanapos, churrasco e horta com o sobrenome" },
  { id: "presentes", label: "Chaveiros e presentes com nome", desc: "Lembranças com o nome de quem você gosta" },
] as const;

export type SecaoPersonalizado = (typeof SECOES_PERSONALIZADOS)[number]["id"];

export const ehPersonalizado = (p: Product) => p.category === "personalizados" || !!p.personalize;

const NEGOCIO = /estabelecimento|pizzaria|lanchonete|restaurante|hamburgueria|sorveteria|cafeteria|padaria|d[ao] (sal[aã]o|barbearia|confeitaria|loja|empresa|imobili[aá]ria|oficina|academia|cl[ií]nica|pet shop|farm[aá]cia)\b|comanda|card[aá]pio|balc[aã]o|vitrine/i;
const FE = /batizado|comunh[aã]o|eucarist|crisma|nossa senhora|s[aã]o (bento|miguel|francisco|jos[eé]|crist[oó]v[aã]o|jorge|judas)|santo|santa |cruz|ter[cç]o|b[ií]blia|vers[ií]culo|deus|jesus|anjinho|orat[oó]rio|pres[eé]pio|fil[ií]penses|salmo/i;
const ESCOLA = /professor|formatura|escola|mochila|turma/i;
const PROFISSOES = /^Chaveiro (Enfermagem|Odontologia|Direito|Medicina|Engenharia|Psicologia|Veterin[aá]ria|Fisioterapia|Nutri[cç][aã]o|Pedagogia|Farm[aá]cia|Arquitetura|Contabilidade|Administra[cç][aã]o|Biomedicina|Educa[cç][aã]o F[ií]sica|TI|Est[eé]tica|Barbeiro|Cabeleireira|Manicure|Corretor|Fonoaudiologia|Servi[cç]o Social|Gastronomia|Confeiteira)\b/i;
const PET = /\b[Pp]et\b|patinha|\bosso\b|gato|cachorr|coleira/;
const CONFEITARIA = /cortador|carimbo/i;
const PLACAS = /^placa|plaquinha|n[uú]mero residencial|letreiro/i;
const FESTAS = /casamento|noivos|ch[aá] revela|ch[aá] de beb|maternidade|anivers|festa|topo de bolo|topper|lembrancinha|enfeite|natal|p[aá]scoa|carnaval|folia|madrinha|padrinho|vov[oó]|garfinho|petisco|garrafinha|beb[eê]|marcadores de lugar/i;
const ESPORTE = /medalh|trof[eé]u|corrida|kart|piloto|haltere|futev[oô]lei|futebol|pesca|bicicleta|campe[aã]o|torneio/i;
const CASA = /[ií]m[aã] de geladeira|porta-chaves|porta-copos|horta|canteiro|escova de dente|enrolador|puxador/i;

export function secaoDe(p: Product): SecaoPersonalizado {
  const n = p.name;
  if (p.category === "comercio" || NEGOCIO.test(n)) return "negocio";
  if (p.category === "catolico" || FE.test(n)) return "fe";
  if (p.category === "escola" || ESCOLA.test(n)) return "escola";
  if (PROFISSOES.test(n)) return "profissoes";
  if (PET.test(n)) return "pet";
  if (p.category === "confeitaria" || CONFEITARIA.test(n)) return "confeitaria";
  if (PLACAS.test(n)) return "placas";
  if (["kits", "carnaval", "anonovo", "pascoa", "natal", "mulheres"].includes(p.category) || FESTAS.test(n)) return "festas";
  if (ESPORTE.test(n)) return "esporte";
  if (p.category === "cozinha" || CASA.test(n)) return "casa";
  return "presentes";
}
