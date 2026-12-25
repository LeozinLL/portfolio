interface Dados {
  slug: string;
  nome: string;
  resumo: string;
  capa: string;
  quando: string;
  papel?: string;
  com?: string;
  link?: { texto: string; url: string };
  fundo: string;
  tinta: string;
}

export const projetos = [
  {
    slug: 'ei-check-in',
    nome: 'E-i Check-in',
    resumo: 'O aplicativo que credenciou mais de 10 mil pessoas em um único evento. Fiz do planejamento à publicação nas lojas.',
    capa: 'Ilustração de uma lista de credenciamento no celular, com nomes fictícios',
    quando: '2023 a 2025',
    com: 'React Native e TypeScript',
    link: { texto: 'Ver na App Store', url: 'https://apps.apple.com/br/app/id1071614268' },
    fundo: '#DCCBFF',
    tinta: '#1A0B3B',
  },
  {
    slug: 'evento-e-checkout',
    nome: 'Evento e checkout',
    resumo: 'Na E‑inscrição, participei da refatoração da criação de eventos, o fluxo principal da plataforma, e do novo checkout.',
    capa: 'Ilustração de um formulário de criação de evento ao lado do checkout que ele gera',
    quando: '2026',
    papel: 'Front‑end, em equipe',
    fundo: '#5C0F30',
    tinta: '#FFE6EE',
  },
  {
    slug: 'drop',
    nome: 'Drop',
    resumo: 'Minha plataforma de sites para DJs. Cada um com a própria cara, todos no mesmo código.',
    capa: 'Quatro sites de demonstração do Drop, cada um com um tema, e o painel de agenda no celular',
    quando: '2026 até hoje',
    com: 'Astro, React, TypeScript e Cloudflare Workers',
    link: { texto: 'Abrir dropdj.com.br', url: 'https://dropdj.com.br' },
    fundo: '#0A0A0D',
    tinta: '#F5F5F7',
  },
  {
    slug: 'sites-profissionais',
    nome: 'Sites profissionais',
    resumo: 'Skill de código aberto que ensina agentes de IA a fazer site com critério, e um verificador que acha o que quebrou.',
    capa: 'A mesma página de jantar no celular em duas versões: a genérica e a feita com critério',
    quando: '2026',
    com: 'JavaScript e Playwright',
    link: { texto: 'Ver no GitHub', url: 'https://github.com/LeozinLL/sites-profissionais' },
    fundo: '#1747FF',
    tinta: '#FFFFFF',
  },
] as const satisfies readonly Dados[];

export type Projeto = (typeof projetos)[number];
