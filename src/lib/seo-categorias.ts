import type { Category } from "./products";

// Página própria de cada categoria (/categoria/<slug>) — é o que as pessoas buscam no Google
// ("topo de bolo personalizado", "cortador de biscoito 3d", "placa de porta com nome").
// O filtro /produtos?c=… continua existindo, mas tem canonical em /produtos e não ranqueia.
export type CategoriaSeo = { slug: string; title: string; h1: string; description: string; intro: string };

export const CATEGORIA_SEO: Record<Category, CategoriaSeo> = {
  invencoes: {
    slug: "invencoes",
    title: "Invenções impressas em 3D",
    h1: "Invenções que você não acha em loja",
    description: "Criações próprias da Inventores 3D: projetadas, impressas e testadas aqui. Peças únicas feitas sob encomenda no Brasil.",
    intro: "Aqui ficam as peças que nasceram na nossa bancada: projeto próprio, testado na impressora antes de virar produto.",
  },
  carnaval: {
    slug: "carnaval",
    title: "Carnaval 2027: tiaras, topos e lembrancinhas em 3D",
    h1: "Carnaval em 3D",
    description: "Tiaras, máscaras, topos de bolo, cortadores e lembrancinhas de Carnaval impressos em 3D, muitos com nome. Feito sob encomenda.",
    intro: "Tudo pro bloquinho, pra festa e pra mesa de doces do Carnaval 2027, impresso na cor que você escolher.",
  },
  mulheres: {
    slug: "dia-das-mulheres",
    title: "Presentes e lembrancinhas para o Dia das Mulheres",
    h1: "Dia das Mulheres",
    description: "Flores, frases e lembrancinhas impressas em 3D para o 8 de março: presente pra equipe, pra mãe, pra amiga. Feito sob encomenda.",
    intro: "Lembranças pro 8 de março que duram mais que um buquê: flores, frases e mimos pra entregar em quantidade.",
  },
  pascoa: {
    slug: "pascoa",
    title: "Páscoa: cortadores, topos e lembrancinhas em 3D",
    h1: "Páscoa em 3D",
    description: "Cortadores de biscoito de coelho e ovo, topos de bolo e lembrancinhas de Páscoa impressos em 3D. Feito sob encomenda.",
    intro: "Coelhos, ovos e cenouras pra confeitaria, pra decoração e pras lembrancinhas da escola.",
  },
  escola: {
    slug: "volta-as-aulas",
    title: "Volta às aulas: material com nome e presentes para professora",
    h1: "Volta às Aulas",
    description: "Etiquetas e material escolar com nome, lembrancinhas da turma e presentes para professora impressos em 3D. Feito sob encomenda.",
    intro: "Material que não se perde porque leva o nome da criança, e lembranças pra turma e pra professora.",
  },
  anonovo: {
    slug: "reveillon",
    title: "Réveillon 2027: topos, tiaras e cortadores em 3D",
    h1: "Réveillon",
    description: "Topos de bolo, tiaras, cortadores de biscoito e lembrancinhas para a virada de 2027, impressos em 3D sob encomenda.",
    intro: "Decoração e lembrancinhas pra virada do ano, com o 2027 em destaque.",
  },
  incenso: {
    slug: "suportes-de-incenso",
    title: "Suportes de incenso em 3D: canoas, pratos e figuras",
    h1: "Suportes de Incenso",
    description: "Porta-incenso impresso em 3D que apara a cinza: canoas, pratos e figuras de fé, Natal e casa. Feito sob encomenda.",
    intro: "Suportes que seguram a vareta e aparam a cinza, em vários temas e cores.",
  },
  catolico: {
    slug: "artigos-catolicos",
    title: "Artigos católicos em 3D: imagens, oratórios e lembrancinhas",
    h1: "Fé Católica",
    description: "Imagens de santos, oratórios, porta-terços, placas e lembrancinhas de batizado e primeira comunhão impressos em 3D.",
    intro: "Peças pra casa, pro altar e pras lembrancinhas de batizado, crisma e primeira comunhão.",
  },
  natal: {
    slug: "natal",
    title: "Natal: enfeites, cortadores e presentes em 3D",
    h1: "Natal em 3D",
    description: "Enfeites de árvore, estrela de Belém, cortadores de biscoito e lembrancinhas de Natal impressos em 3D, muitos com nome.",
    intro: "Enfeites, presépio, cortadores de biscoito e lembranças pra família, feitos sob encomenda pro Natal.",
  },
  articulados: {
    slug: "brinquedos-articulados",
    title: "Bichos articulados impressos em 3D",
    h1: "Articulados",
    description: "Dragões, dinossauros, axolotes e outros bichos articulados impressos em 3D: cada junta mexe. Feito sob encomenda.",
    intro: "Bichos impressos já montados, com cada junta mexendo de verdade.",
  },
  fidget: {
    slug: "fidget",
    title: "Fidgets e antiestresse impressos em 3D",
    h1: "Fidget & Antiestresse",
    description: "Spinners, sliders, engrenagens e quebra-cabeças impressos em 3D pra mão que não para quieta. Produto para maiores de 14 anos.",
    intro: "Pra mão que não para quieta: peças que giram, deslizam e encaixam.",
  },
  chaveiros: {
    slug: "chaveiros",
    title: "Chaveiros personalizados em 3D",
    h1: "Chaveiros",
    description: "Chaveiros impressos em 3D: com nome, com a marca da sua empresa, articulados e temáticos. Feito sob encomenda.",
    intro: "Chaveiros com nome, com logo de empresa e mini articulados pra levar junto.",
  },
  kits: {
    slug: "lembrancinhas-de-festa",
    title: "Lembrancinhas de festa impressas em 3D",
    h1: "Kits & Lembrancinhas",
    description: "Kits de lembrancinhas para aniversário, batizado e festa infantil, impressos em 3D em quantidade e com nome.",
    intro: "Lembrancinhas em kit pra festa, com o nome do aniversariante e as cores do tema.",
  },
  personalizados: {
    slug: "personalizados-com-nome",
    title: "Personalizados com nome ou logo, impressos em 3D",
    h1: "Personalizados",
    description: "Placas de porta com nome, topos de bolo, chaveiros e brindes com a marca da sua empresa, impressos em 3D sob encomenda.",
    intro: "Tudo que leva o nome de alguém ou a marca do seu negócio: placas, topos, brindes e presentes.",
  },
  setup: {
    slug: "casa-e-organizacao",
    title: "Organizadores, suportes e decoração em 3D",
    h1: "Setup & Casa",
    description: "Suportes, organizadores de gaveta e de mesa, placas decorativas e utilidades para casa impressos em 3D sob encomenda.",
    intro: "Suportes, organizadores e decoração que resolvem um problema da casa ou da mesa.",
  },
  cozinha: {
    slug: "mesa-e-churrasco",
    title: "Mesa, churrasco e lanchonete: peças em PETG",
    h1: "Mesa, Churrasco & Lanchonete",
    description: "Porta-guardanapos, paliteiros, prendedores de toalha e peças de churrasco impressos em PETG, muitos com o seu nome.",
    intro: "Peças de mesa e balcão em PETG, mais resistente ao calor, muitas com o nome da casa ou do negócio.",
  },
  comercio: {
    slug: "placas-para-comercio",
    title: "Placas para comércio: aberto/fechado, horário e banheiro",
    h1: "Placas pra Comércio",
    description: "Placas de aberto/fechado, horário de funcionamento, banheiro, mesa e vitrine impressas em 3D, com a marca da sua loja.",
    intro: "Sinalização pra loja, consultório e restaurante, com o nome do seu negócio.",
  },
  confeitaria: {
    slug: "cortadores-e-carimbos-de-biscoito",
    title: "Cortadores e carimbos de biscoito em 3D",
    h1: "Confeitaria",
    description: "Cortadores e carimbos de biscoito impressos em 3D, com nome e com tema: batizado, Natal, Páscoa, festa infantil.",
    intro: "Cortadores e carimbos pra biscoito e bolo, com o tema e o nome que você quiser.",
  },
};

export const categoriaPorSlug = (slug: string) =>
  (Object.entries(CATEGORIA_SEO) as [Category, CategoriaSeo][]).find(([, s]) => s.slug === slug);

export const urlCategoria = (id: Category) => `/categoria/${CATEGORIA_SEO[id].slug}`;
