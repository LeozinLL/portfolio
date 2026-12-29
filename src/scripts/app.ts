import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { ALTURA_VISTA, Enxame, pintarPagina, type Cena, type Lugar } from './enxame';
import * as formas from './formas';
import { nomeElastico } from './nome';

gsap.registerPlugin(ScrollTrigger, SplitText);
gsap.defaults({ duration: 0.9, ease: 'expo.out' });
ScrollTrigger.config({ ignoreMobileResize: true });

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const temMouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = <T extends HTMLElement>(s: string, em: ParentNode = document) => em.querySelector<T>(s);
const $$ = <T extends HTMLElement>(s: string, em: ParentNode = document) => [...em.querySelectorAll<T>(s)];

/* ---------- Cenas ---------- */

const FONTE = '"LL Grotesca"';
const CLARO = { fundo: '#EDEDEF', tinta: '#0B0B0F', apoio: '#FFA681' };
const guardadas = new Map<string, formas.Forma>();
const forma = (nome: string, criar: () => formas.Forma) => guardadas.get(nome) ?? guardadas.set(nome, criar()).get(nome)!;
let matriz = '';

const lado = (grande: Lugar, celular: Lugar) => ({ lugar: grande, celular });

/** Largura e altura de cada forma, com respiro, em unidades da cena */
const TAMANHO: Record<string, [number, number]> = { 'ei-check-in': [4.4, 4.7], 'evento-e-checkout': [6.5, 3.8], 'sites-profissionais': [5.5, 4.4] };

/** Encaixa uma forma (tamanho em unidades da cena) no espaço que o layout reservou para ela */
function encaixar(cena: Cena, vaga: HTMLElement | null, larg: number, alt: number) {
  if (!vaga) return;
  const v = vaga.getBoundingClientRect();
  // Dentro de um palco preso a vaga é medida a partir dele; no fim da página, a partir da última tela
  const palco = vaga.closest<HTMLElement>('.palco');
  const bloco = vaga.closest('section, .proximo')!;
  const zero = palco ? palco.getBoundingClientRect().top : bloco.getBoundingClientRect().bottom - innerHeight;
  const h = enxame?.altura ?? innerHeight;
  const unidade = h / ALTURA_VISTA;
  const escala = Math.min(v.width / larg, v.height / alt) / unidade;
  // Em tela larga a forma encosta na margem do texto; em pé, fica no centro
  const x = innerWidth > 800 && palco ? v.left + (larg * escala * unidade) / 2 : v.left + v.width / 2;
  Object.assign(cena.lugar, { x: (x - innerWidth / 2) / unidade, y: (h / 2 - (v.top - zero + v.height / 2)) / unidade, escala });
  cena.celular = cena.lugar;
  const ancora = palco ? ancorar(palco) : { topo: zero + scrollY, preso: 0 };
  cena.desvio = () => distancia(ancora);
}

const CENAS: Record<string, () => Cena> = {
  chuva: () => ({ forma: forma('chuva', formas.chuva), lugar: {}, ...CLARO, cor1: '#FF5A1F', cor2: '#C4C4CE' }),
  saturno: () => ({ forma: forma('saturno', formas.saturno), ...lado({ x: 2.05, y: -0.5, rx: 0.42, rz: -0.38, escala: 0.98 }, { x: 0.1, y: 0.35, rx: 0.5, rz: -0.5, escala: 0.6 }), ...CLARO, cor1: '#FF5A1F', cor2: '#C4C4CE' }),
  rio: () => ({ forma: forma('rio', formas.rio), ...lado({ y: 1.55, rz: -0.1 }, { y: 1.5, rz: -0.25, escala: 0.75 }), ...CLARO, cor1: '#FF5A1F', cor2: '#C4C4CE' }),
  'ei-check-in': () => ({ forma: forma('qr', () => formas.qr(matriz)), ...lado({ x: -2.95, y: -0.42, escala: 0.8 }, { x: 0, y: 0.98, escala: 0.44 }), fundo: '#DCCBFF', tinta: '#1A0B3B', cor1: '#35108F', apoio: '#B092FF', cor2: '#5A21D0' }),
  'evento-e-checkout': () => ({ forma: forma('ingresso', formas.ingresso), ...lado({ rz: 0.09, ry: 0.22 }, {}), fundo: '#5C0F30', tinta: '#FFE6EE', cor1: '#FF8FB4', apoio: '#8E2650', cor2: '#5C0F30' }),
  drop: () => ({ forma: forma('pista', formas.pista), ...lado({ y: -2.05, z: -0.6, rx: 0.34, escala: 1.12 }, { y: 0.55, z: -2.5, rx: 0.5, escala: 0.8 }), fundo: '#0A0A0D', tinta: '#F5F5F7', cor1: '#7A1FFF', apoio: '#43207F', cor2: '#FF7A2F' }),
  'sites-profissionais': () => ({ forma: forma('quebrada', () => formas.pagina(true)), ...lado({ x: -2.6, y: -0.5, ry: 0.35, rx: -0.12, escala: 0.74 }, { x: 0, y: 1, ry: 0.3, escala: 0.42 }), fundo: '#1747FF', tinta: '#FFFFFF', cor1: '#FFFFFF', apoio: '#0A2DC4', cor2: '#FFD21F' }),
  certa: () => ({ forma: forma('certa', () => formas.pagina(false)), ...lado({ x: -2.75, y: -0.5, ry: 0.16, rx: -0.05, escala: 0.74 }, { x: 0, y: 1, ry: 0.12, escala: 0.42 }), fundo: '#1747FF', tinta: '#FFFFFF', cor1: '#FFFFFF', apoio: '#0A2DC4', cor2: '#FFD21F' }),
  ia: () => ({ forma: forma('laco', formas.laco), ...lado({ rx: -0.1 }, {}), fundo: '#FFD6C2', tinta: '#1C0B05', cor1: '#1C0B05', apoio: '#FFAE8A', cor2: '#FF5A1F' }),
  mola: () => ({ forma: forma('mola', formas.mola), ...lado({ x: 3.4, rz: -0.18, escala: 1.05 }, { x: 1.5, z: -5, rz: -0.15 }), ...CLARO, cor1: '#FF5A1F', cor2: '#C4C4CE' }),
  oi: () => ({ forma: forma('oi', () => formas.palavra('oi', FONTE, { peso: 800, pingo: true })), ...lado({ x: 2.3, y: 1.15, rx: -0.08, ry: -0.24, escala: 1.12 }, { y: 1.05, ry: -0.15, escala: 0.58 }), fundo: '#FF5A1F', tinta: '#0B0B0F', cor1: '#15151C', apoio: '#FF9A6E', cor2: '#FFFFFF' }),
  erro: () => ({ forma: forma('404', () => formas.palavra('404', FONTE, { semente: 13 })), ...lado({ y: 0.7, ry: -0.2 }, { y: 0.9, escala: 0.44 }), ...CLARO, cor1: '#FF5A1F', cor2: '#C4C4CE' }),
  /** Moldura em volta da tela, para o texto do estudo de caso respirar no meio */
  fora: () => ({ forma: forma('moldura', formas.moldura), ...lado({ z: -1 }, { z: -4 }), ...CLARO, cor1: '#FF5A1F', cor2: '#15151C' }),
};

/* ---------- Palco permanente: sobrevive à troca de página ---------- */

let enxame: Enxame | undefined;
let cenas: Cena[] = [];
let passo: ((tempo: number) => void)[] = [];
let solto = true; // falso enquanto uma animação conduz o enxame

function ligarEnxame() {
  const tela = $<HTMLCanvasElement>('#enxame');
  if (enxame || !tela) return;
  try {
    enxame = new Enxame(tela);
    if (calmo) enxame.resposta = 1;
    enxame.parado = calmo;
  } catch {
    document.documentElement.classList.add('sem-gl');
  }
}

let lenis: Lenis | undefined;
let alvo = 0;
let seguindo = 0;

/* ---------- Rolagem: um número só por quadro para textos, cartões e esferas ---------- */

/** Onde um bloco começa na página e por quanto ele fica preso no alto da tela */
interface Ancora { topo: number; preso: number }
/** No toque o navegador rola por conta própria e entrega a posição aos trancos; aqui ela sai alisada */
let rolagem = 0;
let presos: { el: HTMLElement; secao: HTMLElement; ancora: Ancora }[] = [];

const distancia = ({ topo, preso }: Ancora) => {
  const y = rolagem - topo;
  return y < 0 ? -y : y > preso ? preso - y : 0;
};

/**
 * No iPhone, `position: sticky` é reposicionado com um quadro de atraso e treme.
 * No toque, o bloco fica fixo na tela e entra e sai por transformação, no mesmo quadro que as esferas.
 */
function prender(sinal: AbortSignal) {
  presos = [];
  if (temMouse || calmo) return;
  presos = $$('.palco, .frase > div').filter((el) => getComputedStyle(el).position === 'sticky').map((el) => {
    const secao = el.closest('section')!;
    const { left, width } = el.getBoundingClientRect();
    Object.assign(el.style, { position: 'fixed', top: '0', left: `${left}px`, width: `${width}px` });
    // Quem navega por foco (leitor de tela, teclado externo) chega ao bloco mesmo fora da tela
    el.addEventListener('focusin', (e) => {
      if (!(e.target as Element).matches(':focus-visible')) return;
      const { ancora } = presos.find((p) => p.el === el)!;
      if (distancia(ancora)) scrollTo(0, ancora.topo + ancora.preso * 0.45);
    }, { signal: sinal });
    return { el, secao, ancora: { topo: 0, preso: 0 } };
  });
}
function medirPresos() {
  for (const p of presos) {
    if (innerWidth < 800) Object.assign(p.el.style, { left: '0px', width: '100%' });
    Object.assign(p.ancora, { topo: p.secao.getBoundingClientRect().top + scrollY, preso: p.secao.offsetHeight - p.el.offsetHeight });
  }
}
function rolar(delta: number) {
  const falta = scrollY - rolagem;
  rolagem = temMouse || calmo || Math.abs(falta) < 0.3 || Math.abs(falta) > innerHeight * 1.5 ? scrollY : rolagem + falta * (1 - 0.6 ** (delta / 16.7));
  for (const { el, ancora } of presos) {
    const d = Math.max(-1.3 * innerHeight, Math.min(1.3 * innerHeight, distancia(ancora)));
    el.style.transform = `translate3d(0, ${d.toFixed(2)}px, 0)`;
  }
}
/** Âncora de um bloco qualquer: preso (sticky ou fixo) ou solto na página */
function ancorar(el: HTMLElement): Ancora {
  const fixo = presos.find((p) => p.el === el);
  if (fixo) return fixo.ancora;
  const topoDe = (e: HTMLElement) => e.getBoundingClientRect().top + scrollY;
  if (getComputedStyle(el).position !== 'sticky') return { topo: topoDe(el), preso: 0 };
  const secao = el.closest('section')!;
  const estilo = getComputedStyle(secao);
  const [cima, baixo] = [parseFloat(estilo.paddingTop), parseFloat(estilo.paddingBottom)];
  return { topo: topoDe(secao) + cima, preso: secao.offsetHeight - cima - baixo - el.offsetHeight };
}

gsap.ticker.lagSmoothing(0);
gsap.ticker.add((tempo, delta) => {
  lenis?.raf(tempo * 1000);
  rolar(delta);
  seguirRolagem();
  if (solto) seguindo = alvo;
  if (enxame) {
    enxame.alvo = seguindo;
    if (!solto) enxame.atual = seguindo;
    enxame.respeitar(lendo());
    enxame.quadro(delta);
  } else if (cenas.length) pintarPagina(cenas, seguindo);
  for (const f of passo) f(tempo);
});

/* ---------- Leitura: as esferas mudam de cor atrás de texto ---------- */

const TEXTOS = '.capa-pe, #frase, .passa span, .projeto-texto, .legenda, .ia-topo, .ia li, .trajetoria .titulo, .trajetoria ol, .faixa, .contato .titulo, .contato-corpo, .rodape, .caso .titulo, .abertura, .caso dl, .prosa, .bloco h2, .numero, .temas, .nota, .laudo, .laudo-lista, .demo-comparar h2, .comparador-rotulos, .proximo-rotulo, .erro > div';
const aVista = new Set<HTMLElement>();
let vigiaTextos: IntersectionObserver | undefined;

function observarTextos() {
  aVista.clear();
  vigiaTextos?.disconnect();
  vigiaTextos = new IntersectionObserver((entradas) => entradas.forEach((e) => aVista[e.isIntersecting ? 'add' : 'delete'](e.target as HTMLElement)));
  $$(TEXTOS).forEach((el) => vigiaTextos!.observe(el));
}

/**
 * Nome e legenda ficam colados na forma do projeto. Com ela pronta não há nada atrás deles,
 * então só pintam enquanto as esferas voam. A pista do Drop é a exceção: passa por trás de tudo.
 */
function lendo() {
  const voo = Math.min(1, Math.abs(enxame!.atual - Math.round(enxame!.atual)) * 8);
  return [...aVista]
    .map((el) => ({ caixa: el.getBoundingClientRect(), forca: Number(el.style.opacity || 1) * (el.matches('.projeto:not([data-cena="drop"]) :is(.passa span, .legenda)') ? voo : 1) }))
    .filter((t) => t.forca > 0.02);
}

/** Leva o enxame de uma cena a outra sem depender da rolagem */
function conduzir(de: number, ate: number, duration: number, ease = 'power2.inOut') {
  solto = false;
  const c = { v: de };
  seguindo = de;
  return gsap.to(c, { v: ate, duration: calmo ? 0 : duration, ease, onUpdate: () => (seguindo = c.v), onComplete: () => (solto = true) });
}

/* ---------- Cursor ---------- */

if (temMouse && !calmo) {
  document.documentElement.classList.add('com-cursor');
  const p = { x: innerWidth / 2, y: innerHeight / 2, ax: 0, ay: 0 };
  addEventListener('pointermove', (e) => {
    p.ax = e.clientX;
    p.ay = e.clientY;
    const bola = $('#cursor');
    const alvoRotulo = (e.target as Element | null)?.closest?.<HTMLElement>('[data-cursor]');
    if (!bola) return;
    bola.classList.add('vivo');
    bola.classList.toggle('grande', Boolean(alvoRotulo));
    if (alvoRotulo) bola.firstElementChild!.textContent = alvoRotulo.dataset.cursor!;
  });
  gsap.ticker.add(() => {
    p.x += (p.ax - p.x) * 0.2;
    p.y += (p.ay - p.y) * 0.2;
    const bola = $('#cursor');
    if (bola) bola.style.transform = `translate(${p.x}px, ${p.y}px)`;
  });
}

/* ---------- Partes de cada página ---------- */

const abrir = new Map<string, () => unknown>();
/** Registra algo que só carrega quando o elemento chega perto da tela */
export function aoAbrir(seletor: string, iniciar: () => unknown) {
  abrir.set(seletor, iniciar);
  vigiar();
}
function vigiar() {
  for (const [seletor, iniciar] of abrir) {
    const el = $(seletor);
    if (!el || el.dataset.ligado) continue;
    el.dataset.ligado = 'sim';
    new IntersectionObserver(([e], o) => {
      if (!e?.isIntersecting) return;
      o.disconnect();
      iniciar();
    }, { rootMargin: '400px' }).observe(el);
  }
}

/** As palavras sobem de trás da própria linha, e as quebras de linha são travadas antes de começar. Terminou, o texto volta a ser texto comum: nada fica cortado. */
function titulos() {
  $$('[data-letras]').forEach((el) => {
    const s = SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'linha' });
    gsap.from(s.words, {
      yPercent: 145,
      duration: 1,
      ease: 'power4.out',
      stagger: 0.07,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      onComplete: () => s.revert(),
    });
  });
}

function magnetico(sinal: AbortSignal) {
  if (!temMouse) return;
  $$('.botao, .email').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const c = el.getBoundingClientRect();
      x((e.clientX - c.left - c.width / 2) * 0.16);
      y((e.clientY - c.top - c.height / 2) * 0.2);
    }, { signal: sinal });
    el.addEventListener('pointerleave', () => { x(0); y(0); }, { signal: sinal });
  });
}

function projetosDoInicio(sinal: AbortSignal) {
  $$('.projeto').forEach((secao, i) => {
    const titulo = $('.passa span', secao)!;
    const cartao = $('.cartao', secao)!;
    const texto = $$('.projeto-texto, .legenda', secao);
    const vira = i % 2 ? -1 : 1;

    // O nome atravessa a tela: entra por um lado, pousa inteiro e sai pelo outro
    gsap.timeline({ scrollTrigger: { trigger: secao, start: 'top 85%', end: 'bottom 55%', scrub: 0.5, invalidateOnRefresh: true } })
      .fromTo(titulo, { x: () => innerWidth * vira }, { x: 0, duration: 3.6, ease: 'power3.out' })
      .to({}, { duration: 4 })
      .to(titulo, { x: () => -innerWidth * 1.05 * vira, duration: 2, ease: 'power2.in' });

    // O cartão entra voando de um lado, pousa e sai pelo outro
    gsap.timeline({ scrollTrigger: { trigger: secao, start: 'top 45%', end: 'bottom 35%', scrub: 0.8 } })
      .fromTo(cartao, { xPercent: 125 * vira, yPercent: 60, rotateY: -65 * vira, rotateX: 25, rotate: 14 * vira, scale: 0.7, transformPerspective: 1400 }, { xPercent: 0, yPercent: 0, rotateY: 0, rotateX: 0, rotate: 0, scale: 1, duration: 3, ease: 'power3.out' })
      .from(texto, { y: 26, autoAlpha: 0, duration: 1, stagger: 0.18, ease: 'power2.out' }, 2.6)
      .to({}, { duration: 2.6 })
      .to(texto, { autoAlpha: 0, duration: 0.7, ease: 'power1.in' })
      .to(cartao, { xPercent: -150 * vira, yPercent: -35, rotateY: 55 * vira, rotate: -12 * vira, scale: 0.8, duration: 2, ease: 'power2.in' }, '<');

    if (!temMouse) return;
    const img = $('img', cartao)!;
    const rx = gsap.quickTo(img, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(img, 'rotationY', { duration: 0.6, ease: 'power3' });
    cartao.addEventListener('pointermove', (e) => {
      const c = cartao.getBoundingClientRect();
      rx(((e.clientY - c.top) / c.height - 0.5) * -14);
      ry(((e.clientX - c.left) / c.width - 0.5) * 18);
    }, { signal: sinal });
    cartao.addEventListener('pointerleave', () => { rx(0); ry(0); }, { signal: sinal });
  });
}

function frase() {
  const el = $('#frase');
  if (!el) return;
  SplitText.create(el, {
    type: 'words',
    aria: 'none',
    autoSplit: true,
    onSplit: (s) => gsap.fromTo(s.words, { opacity: 0.13 }, { opacity: 1, ease: 'none', stagger: 0.5, scrollTrigger: { trigger: '.frase', start: 'top 35%', end: 'bottom 115%', scrub: true } }),
  });
}

function trajetoria() {
  $$('.trajetoria li').forEach((li) => {
    gsap.timeline({ scrollTrigger: { trigger: li, start: 'top 86%', once: true } })
      .from(li, { '--traco': 0, duration: 1.2 })
      .from($('.ano', li)!, { y: 34, autoAlpha: 0 }, 0.1)
      .from($$('h3, div > p', li), { y: 34, autoAlpha: 0, stagger: 0.07 }, 0.18);
  });
}

function ia() {
  $$('.ia li').forEach((li) => gsap.from(li, { y: 60, autoAlpha: 0, scrollTrigger: { trigger: li, start: 'top 84%', once: true } }));
}

function faixas() {
  $$('.faixa').forEach((faixa) => {
    const lista = $('ul', faixa)!;
    const sentido = Number(faixa.dataset.sentido);
    let x = sentido > 0 ? -lista.offsetWidth : 0;
    let rumo = 1;
    let ritmo = 0;
    passo.push(() => {
      const v = lenis?.velocity ?? 0;
      if (Math.abs(v) > 0.4) rumo = Math.sign(v);
      ritmo += (Math.min(Math.abs(v), 60) - ritmo) * 0.08;
      const l = lista.offsetWidth;
      if (!l) return;
      x += sentido * rumo * (1.1 + ritmo * 0.55);
      if (x <= -l) x += l;
      if (x > 0) x -= l;
      faixa.style.transform = `translate3d(${x}px, 0, 0)`;
    });
  });
}

function estudoDeCaso() {
  gsap.from('.abertura, .caso-intro dl > div', { y: 40, autoAlpha: 0, stagger: 0.08, delay: 0.45 });
  gsap.fromTo('.caso-capa img', { scale: 1 }, { scale: 1.12, yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.caso-capa', start: 'top top', end: 'bottom top', scrub: true } });
  $$('.prosa > p, .laudo > p, .nota').forEach((el) => gsap.from(el, { y: 36, autoAlpha: 0, scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
  $$('.lista, .navegador, .aparelho, .criador').forEach((el) => gsap.from(el, { y: 120, rotateX: -18, rotate: 2.5, transformPerspective: 1200, duration: 1.3, scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
  $$('[data-inclina]').forEach((el) => gsap.fromTo(el, { rotate: 9, y: 140 }, { rotate: -5, y: -60, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.8 } }));
  $$('[data-conta]').forEach((el) => {
    const c = { v: 0 };
    const fmt = new Intl.NumberFormat('pt-BR');
    gsap.to(c, { v: Number(el.dataset.conta), duration: 2, onUpdate: () => (el.textContent = fmt.format(Math.round(c.v))), scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });
  const proximo = $('.proximo img');
  if (proximo) gsap.fromTo(proximo, { yPercent: 70, rotate: 7 }, { yPercent: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '.proximo', start: 'top 80%', end: 'bottom bottom', scrub: 0.6 } });
}

function copiar(sinal: AbortSignal) {
  const botao = $<HTMLButtonElement>('#copiar');
  botao?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(botao.dataset.email!);
      botao.textContent = 'E-mail copiado';
    } catch {
      botao.textContent = 'Não deu para copiar';
    }
    setTimeout(() => (botao.textContent = 'Copiar e-mail'), 2000);
  }, { signal: sinal });
}

/* ---------- Rolagem -> cena ---------- */

/** Cada trecho leva o enxame de uma cena à seguinte entre duas alturas da página */
interface Trecho { de: number; ate: number; cena: number }
let trechos: Trecho[] = [];

function medirTrechos(marcas: { el: HTMLElement; cena: number }[]) {
  const topo = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
  const h = innerHeight;
  trechos = marcas.flatMap(({ el, cena }) => {
    const t = topo(el);
    const lista = [{ de: t - h * 0.85, ate: t - h * 0.02, cena }];
    if (el.dataset.cena === 'sites-profissionais' && el.classList.contains('projeto')) {
      const preso = el.offsetHeight - h;
      lista.push({ de: t + preso * 0.28, ate: t + preso * 0.68, cena: cena + 1 });
    }
    return lista;
  });
  // Uma seção no fim da página nunca encosta no topo: encurta o trecho para a forma fechar mesmo assim
  const fim = document.documentElement.scrollHeight - h;
  const ultimo = trechos.at(-1);
  if (ultimo && ultimo.ate > fim) Object.assign(ultimo, { ate: fim, de: Math.min(ultimo.de, fim - h * 0.6) });
}

let primeira = 1;
function seguirRolagem() {
  let a = primeira;
  for (const t of trechos) {
    if (rolagem <= t.de) break;
    a = t.cena - 1 + Math.min(1, (rolagem - t.de) / (t.ate - t.de));
  }
  alvo = a;
}

/* ---------- Atalhos: um dono só para todo link que leva a um ponto da mesma página ---------- */

/** Onde parar para chegar com a seção já montada: nos projetos, depois da entrada do cartão; nas outras, com o título logo abaixo do menu */
function chegada(el: HTMLElement) {
  const topo = el.getBoundingClientRect().top + scrollY;
  if (el.id === 'projetos') return topo + (calmo ? 0 : 0.6 * innerHeight);
  if (el.id === 'contato') return topo;
  const respiro = (e: HTMLElement | null) => (e ? parseFloat(getComputedStyle(e).paddingTop) : 0);
  return topo + Math.max(0, respiro(el) + respiro($('.palco', el)) - 80);
}
let viajando = false;
/** Última altura vista pelo menu, que some ao descer e volta ao subir */
let antes = 0;

function irPara(id: string, jaChega = false) {
  const el = id && id !== 'conteudo' ? document.getElementById(id) : null;
  const fimDaPagina = document.documentElement.scrollHeight - innerHeight;
  const y = el ? Math.min(fimDaPagina, chegada(el)) : 0;
  const chegou = () => {
    viajando = false;
    $('.topo')?.classList.remove('some');
  };
  if (!lenis || jaChega) {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
    antes = scrollY;
    return chegou();
  }
  viajando = true;
  lenis.scrollTo(y, { duration: Math.min(2.2, 0.9 + Math.abs(y - scrollY) / 7000), easing: (t) => 1 - (1 - t) ** 4, force: true, onComplete: chegou });
}

// Na captura, antes do roteador do Astro: os dois respondendo ao mesmo clique deixavam a página parada
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
  if (!link || link.target || link.origin !== location.origin || link.pathname !== location.pathname) return;
  const id = decodeURIComponent(link.hash.slice(1));
  if (id && !document.getElementById(id)) return;
  e.preventDefault();
  // Guarda o estado do roteador, para o botão de voltar continuar certo
  history.replaceState(history.state, '', id && id !== 'conteudo' ? `#${id}` : location.pathname);
  irPara(id);
  if (link.matches('.pular')) {
    const conteudo = $('#conteudo')!;
    conteudo.tabIndex = -1;
    conteudo.focus({ preventScroll: true });
  }
}, { capture: true });
addEventListener('wheel', () => (viajando = false), { passive: true });
addEventListener('touchstart', () => (viajando = false), { passive: true });

/** Voltar e recarregar devolvem a posição em que a pessoa estava; só uma visita nova vai para a seção do endereço */
let visitaNova = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'navigate';
document.addEventListener('astro:before-preparation', (e) => (visitaNova = (e as unknown as { navigationType: string }).navigationType !== 'traverse'));

/* ---------- Montagem ---------- */

let fim: AbortController | undefined;
let contexto: gsap.Context | undefined;
let primeiraVez = true;

function montar() {
  fim?.abort();
  fim = new AbortController();
  const { signal } = fim;
  const pagina = document.body.dataset.pagina!;
  ligarEnxame();
  passo = [];
  matriz ||= document.body.dataset.matriz ?? '';

  const caso = $('.caso')?.dataset;
  const marcas: { el: HTMLElement; cena: number }[] = [];
  let lista: string[];

  if (pagina === 'inicio') {
    lista = ['chuva', 'saturno', 'rio', 'ei-check-in', 'evento-e-checkout', 'drop', 'sites-profissionais', 'certa', 'ia', 'mola', 'oi'];
    $$('[data-cena]').forEach((el) => el.dataset.cena !== 'saturno' && marcas.push({ el, cena: lista.indexOf(el.dataset.cena!) }));
  } else if (caso) {
    lista = [caso.projeto === 'sites-profissionais' ? 'certa' : caso.projeto!, 'fora', caso.proximo!];
    marcas.push({ el: $('.proximo')!, cena: 2 });
  } else {
    lista = ['chuva', 'erro'];
  }
  cenas = lista.map((nome) => CENAS[nome]!());
  if (caso) {
    // No estudo de caso o fundo e as cores continuam as do projeto
    const base = CENAS[caso.projeto!]!();
    cenas[1] = { ...cenas[1]!, fundo: base.fundo, tinta: base.tinta, cor1: base.cor1, cor2: base.cor2, apoio: base.apoio };
  }
  enxame?.usar(cenas);
  prender(signal);

  // As animações são criadas com a página no topo: criadas já no fim dela, o ScrollTrigger quebrava e a página abria sem cena
  const ondeEstava = scrollY;
  if (ondeEstava) scrollTo(0, 0);

  if (!calmo) {
    lenis = new Lenis({ lerp: 0.105, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
  }

  contexto = gsap.context(() => {
    if (pagina === 'inicio') {
      passo.push(nomeElastico($$('.nome-linha'), signal, calmo));
    }
    if (calmo) return;
    titulos();
    magnetico(signal);
    if (pagina === 'inicio') {
      projetosDoInicio(signal);
      frase();
      ia();
      trajetoria();
      faixas();
      gsap.to('.nome', { yPercent: -22, ease: 'none', scrollTrigger: { trigger: '.capa', start: 'top top', end: 'bottom top', scrub: true } });
    }
    if (caso) estudoDeCaso();
  });
  copiar(signal);
  vigiar();
  observarTextos();

  const remedir = () => {
    medirPresos();
    rolagem = scrollY;
    rolar(16);
    if (pagina === 'inicio') {
      // Em tela em pé, Saturno fica logo abaixo do nome, qualquer que seja a altura do aparelho
      const [nome, pe] = [$('.nome-lima')!, $('.capa-pe')!];
      const h = $('.capa')!.offsetHeight;
      const [aCapa, aFrase] = [ancorar($('.capa')!), ancorar($('.frase > div')!)];
      cenas[1]!.desvio = () => distancia(aCapa);
      cenas[2]!.desvio = () => distancia(aFrase);
      const base = $('.nome')!.offsetTop + nome.offsetTop + nome.offsetHeight;
      const meio = base + (pe.offsetTop - base) * 0.42;
      cenas[1]!.celular = { x: 0.1, y: ((h / 2 - meio) / h) * ALTURA_VISTA, rx: 0.5, rz: -0.5, escala: 0.56 };
      const vaga = (nome: string) => $(`[data-cena="${nome}"] .vaga`);
      encaixar(cenas[3]!, vaga('ei-check-in'), ...TAMANHO['ei-check-in']!);
      encaixar(cenas[4]!, vaga('evento-e-checkout'), ...TAMANHO['evento-e-checkout']!);
      encaixar(cenas[6]!, vaga('sites-profissionais'), ...TAMANHO['sites-profissionais']!);
      encaixar(cenas[7]!, vaga('sites-profissionais'), ...TAMANHO['sites-profissionais']!);
      encaixar(cenas[8]!, vaga('ia'), 6, 3);
      encaixar(cenas[10]!, vaga('oi'), 3.1, 3);
      enxame?.usar(cenas);
    } else if (caso && TAMANHO[caso.proximo!]) {
      encaixar(cenas[2]!, $('.proximo .vaga'), ...TAMANHO[caso.proximo!]!);
      enxame?.usar(cenas);
    }
    medirTrechos(marcas);
    seguirRolagem();
  };
  ScrollTrigger.addEventListener('refresh', remedir);
  signal.addEventListener('abort', () => ScrollTrigger.removeEventListener('refresh', remedir));
  const topo = $('.topo')!;
  addEventListener('scroll', () => {
    // O menu sai do caminho ao descer e volta ao subir
    if (Math.abs(scrollY - antes) < 6) return;
    // No fim da página o repique da rolagem no iPhone não pode trazê-lo de volta por cima do conteúdo
    const noFim = scrollY > document.documentElement.scrollHeight - innerHeight - 90;
    topo.classList.toggle('some', !viajando && (scrollY > antes || noFim) && scrollY > innerHeight * 0.4);
    topo.classList.toggle('preso', scrollY > innerHeight * 0.4);
    antes = scrollY;
  }, { passive: true, signal });
  ScrollTrigger.refresh();
  if (ondeEstava) {
    if (lenis) lenis.scrollTo(ondeEstava, { immediate: true, force: true });
    else scrollTo(0, ondeEstava);
  }
  antes = scrollY;
  topo.classList.remove('some');
  topo.classList.toggle('preso', scrollY > innerHeight * 0.4);
  remedir();

  const destino = decodeURIComponent(location.hash.slice(1));
  if (visitaNova && destino && document.getElementById(destino)) {
    irPara(destino, true);
    rolar(16);
    seguirRolagem();
  }

  // Entrada: as esferas chovem e viram Saturno; vindo de outra página, partem da forma em que já estavam
  const noTopo = scrollY < innerHeight * 0.3;
  if (caso && noTopo) conduzir(primeiraVez ? 0.45 : 0, 1, 1.7);
  else if (noTopo && !calmo) entrada();
  else conduzir(Math.max(0, alvo - (primeiraVez ? 0 : 0.7)), alvo, 1.1);
  primeiraVez = false;
}

function entrada() {
  conduzir(0, 1, 2.6, 'power1.inOut');
  const n = $('#contador');
  if (n) {
    const c = { v: 0 };
    const fmt = new Intl.NumberFormat('pt-BR');
    gsap.to(c, { v: 10000, duration: 2.4, ease: 'power2.inOut', onUpdate: () => (n.textContent = fmt.format(Math.round(c.v))) });
  }
  if (!$('.miolo')) return;
  gsap.from('.miolo', { yPercent: 120, duration: 1.3, stagger: 0.035, delay: 0.15 });
  gsap.from('[data-surge], .contador', { y: 30, autoAlpha: 0, stagger: 0.08, delay: 1.1 });
}

function desmontar() {
  fim?.abort();
  contexto?.revert();
  contexto = undefined;
  ScrollTrigger.getAll().forEach((t) => t.kill());
  lenis?.destroy();
  lenis = undefined;
  passo = [];
  presos = [];
}

document.addEventListener('astro:before-swap', desmontar);
// Astro repõe o <html> da página nova: mantém as classes e as cores do momento, senão o fundo pisca
document.addEventListener('astro:before-swap', (e) => {
  const novo = (e as unknown as { newDocument: Document }).newDocument.documentElement;
  novo.className = document.documentElement.className;
  for (const v of ['--fundo', '--tinta']) novo.style.setProperty(v, document.documentElement.style.getPropertyValue(v));
});
document.addEventListener('astro:page-load', () => {
  document.fonts.load(`800 100px ${FONTE}`).then(() => montar(), () => montar());
});
