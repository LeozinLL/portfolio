export const projetos = [
  {
    slug: 'ei-check-in',
    nome: 'E-i Check-in',
    resumo: 'O aplicativo que credenciou mais de 10 mil pessoas em um único evento. Fiz do planejamento à publicação nas lojas.',
    capa: 'Marca e tela real do aplicativo E-i Check-in',
    quando: '2023 a 2025',
    com: 'React Native e TypeScript',
    link: { texto: 'Ver na App Store', url: 'https://apps.apple.com/br/app/id1071614268' },
    fundo: '#DCCBFF',
    tinta: '#1A0B3B',
  },
  {
    slug: 'drop',
    nome: 'Drop',
    resumo: 'Minha plataforma de sites para DJs. Cada um com a própria cara, todos no mesmo código.',
    capa: 'Quatro temas do mesmo site de demonstração do Drop e o painel de agenda no celular',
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
    capa: 'O mesmo convite no celular, com três defeitos marcados e depois corrigido',
    quando: '2026',
    com: 'JavaScript e Playwright',
    link: { texto: 'Ver no GitHub', url: 'https://github.com/LeozinLL/sites-profissionais' },
    fundo: '#1747FF',
    tinta: '#FFFFFF',
  },
] as const;

export type Projeto = (typeof projetos)[number];
