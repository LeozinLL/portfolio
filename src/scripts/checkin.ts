/**
 * Lista virtualizada: 10 mil participantes, mas só as linhas à vista existem no DOM.
 * As linhas que saem por um lado são reaproveitadas do outro.
 */
const TOTAL = 10_000;
const ALTURA = 68;
const FOLGA = 3;

const NOMES = 'Adriana Alice Amanda Ana André Antônio Arthur Beatriz Bernardo Bianca Bruno Caio Camila Carla Carlos Cecília Clara Daniel Davi Débora Diego Eduardo Elisa Enzo Fábio Felipe Fernanda Gabriel Giovana Guilherme Gustavo Helena Heitor Igor Isabela João Joana José Júlia Karina Laura Letícia Lívia Lorena Lucas Luísa Marcos Maria Mariana Mateus Miguel Natália Nina Otávio Paula Pedro Rafael Renata Rodrigo Sofia Tainá Tiago Valentina Vinícius Vitória Yasmin'.split(' ');
const SOBRENOMES = 'Abreu Almeida Alves Andrade Araújo Azevedo Barbosa Barros Batista Borges Brito Campos Cardoso Carvalho Castro Cavalcanti Costa Cunha Dias Duarte Farias Fernandes Ferreira Figueiredo Fonseca Freitas Gomes Gonçalves Guimarães Lopes Macedo Machado Marques Martins Medeiros Melo Mendes Miranda Monteiro Moraes Moreira Moura Nascimento Neves Nogueira Nunes Oliveira Pacheco Peixoto Pereira Pinheiro Pires Queiroz Ramos Reis Rezende Ribeiro Rocha Sales Santana Santos Silva Soares Souza Teixeira Vasconcelos Viana Vieira Xavier'.split(' ');

const numero = new Intl.NumberFormat('pt-BR');
const simples = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Sempre os mesmos nomes a cada visita (mulberry32) */
function sorteio(semente: number) {
  return () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Pessoa { nome: string; codigo: string; busca: string; entrou: boolean }

function criarParticipantes(): Pessoa[] {
  const acaso = sorteio(2023);
  const um = (lista: string[]) => lista[Math.floor(acaso() * lista.length)]!;
  const ordem = new Intl.Collator('pt-BR').compare;
  return Array.from({ length: TOTAL }, (_, i) => {
    const [primeiro, meio, ultimo] = [um(NOMES), um(SOBRENOMES), um(SOBRENOMES)];
    const completo = `${primeiro} ${meio} ${ultimo}`;
    // Nome longo abrevia o do meio, para caber inteiro no celular
    const nome = completo.length > 17 ? `${primeiro} ${meio[0]}. ${ultimo}` : completo;
    const codigo = (i * 7919 + 46656).toString(36).toUpperCase().padStart(5, '0');
    return { nome, codigo, busca: `${simples(completo)} ${codigo.toLowerCase()}`, entrou: false };
  }).sort((a, b) => ordem(a.nome, b.nome));
}

export function iniciar() {
  const rolagem = document.querySelector<HTMLElement>('#rolagem')!;
  const lista = document.querySelector<HTMLElement>('#linhas')!;
  const campo = document.querySelector<HTMLInputElement>('#busca')!;
  const contagem = document.querySelector<HTMLElement>('#contagem')!;
  const credenciados = document.querySelector<HTMLElement>('#credenciados')!;
  const vazio = document.querySelector<HTMLElement>('#vazio')!;

  const participantes = criarParticipantes();
  let visiveis = participantes;
  let entradas = 0;
  const linhas = new Map<number, HTMLElement>(); // posição na lista -> elemento

  function criarLinha() {
    const li = document.createElement('li');
    li.innerHTML = '<div><strong></strong><small></small></div><button type="button"></button>';
    return li;
  }

  function preencher(li: HTMLElement, posicao: number) {
    const pessoa = visiveis[posicao]!;
    const botao = li.querySelector('button')!;
    li.dataset.posicao = String(posicao);
    li.style.transform = `translateY(${posicao * ALTURA}px)`;
    li.setAttribute('aria-setsize', String(visiveis.length));
    li.setAttribute('aria-posinset', String(posicao + 1));
    li.querySelector('strong')!.textContent = pessoa.nome;
    li.querySelector('small')!.textContent = `Inscrição ${pessoa.codigo}`;
    botao.textContent = pessoa.entrou ? 'Entrou' : 'Check-in';
    botao.setAttribute('aria-pressed', String(pessoa.entrou));
    botao.setAttribute('aria-label', `Check-in de ${pessoa.nome}`);
  }

  function desenhar() {
    const primeira = Math.max(0, Math.floor(rolagem.scrollTop / ALTURA) - FOLGA);
    const ultima = Math.min(visiveis.length, Math.ceil((rolagem.scrollTop + rolagem.clientHeight) / ALTURA) + FOLGA);

    const livres: HTMLElement[] = [];
    for (const [posicao, li] of linhas) {
      // A linha com o foco do teclado não é reciclada enquanto a pessoa está nela
      if ((posicao < primeira || posicao >= ultima) && !li.contains(document.activeElement)) {
        linhas.delete(posicao);
        livres.push(li);
      }
    }
    for (let posicao = primeira; posicao < ultima; posicao++) {
      if (linhas.has(posicao)) continue;
      const li = livres.pop() ?? lista.appendChild(criarLinha());
      preencher(li, posicao);
      linhas.set(posicao, li);
    }
    livres.forEach((li) => li.remove());

    const aqui = lista.childElementCount;
    contagem.innerHTML = `${numero.format(visiveis.length)} ${visiveis.length === 1 ? 'nome fictício' : 'nomes fictícios'} na lista, <strong>${aqui} ${aqui === 1 ? 'linha' : 'linhas'} na página</strong> neste momento.`;
  }

  function filtrar() {
    const termos = simples(campo.value).split(/\s+/).filter(Boolean);
    visiveis = termos.length ? participantes.filter((p) => termos.every((t) => p.busca.includes(t))) : participantes;
    linhas.clear();
    lista.replaceChildren();
    lista.style.height = `${visiveis.length * ALTURA}px`;
    vazio.hidden = visiveis.length > 0;
    rolagem.scrollTop = 0;
    desenhar();
  }

  let agendado = false;
  rolagem.addEventListener(
    'scroll',
    () => {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(() => {
        agendado = false;
        desenhar();
      });
    },
    { passive: true },
  );

  lista.addEventListener('click', (evento) => {
    const botao = (evento.target as Element).closest('button');
    if (!botao) return;
    const li = botao.closest('li')!;
    const pessoa = visiveis[Number(li.dataset.posicao)]!;
    pessoa.entrou = !pessoa.entrou;
    entradas += pessoa.entrou ? 1 : -1;
    preencher(li, Number(li.dataset.posicao));
    credenciados.textContent = entradas
      ? `${numero.format(entradas)} de ${numero.format(TOTAL)} ${entradas === 1 ? 'credenciado' : 'credenciados'}`
      : 'Nenhum credenciado ainda';
  });

  campo.addEventListener('input', filtrar);
  new ResizeObserver(desenhar).observe(rolagem);
  filtrar();
}
