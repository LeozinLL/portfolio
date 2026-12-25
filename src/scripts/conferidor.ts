/**
 * Versão pequena do verificador da skill Sites profissionais.
 * Cada regra mede a página de exemplo na tela; nada aqui é resultado escrito à mão.
 */
interface Regra { alvo: string; certo: (el: HTMLElement) => string; medir: (el: HTMLElement) => string | false }

/** Contraste entre duas cores, pela conta da WCAG */
function contraste(a: string, b: string) {
  const luz = (cor: string) => {
    const [r, g, z] = cor.match(/[\d.]+/g)!.slice(0, 3).map((v) => { const c = Number(v) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * z!;
  };
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}

export function iniciar() {
  const pegar = (s: string) => document.querySelector<HTMLElement>(s)!;
  const [convite, laudo, titulo, tudo] = [pegar('#convite'), pegar('#laudo'), pegar('#laudo-titulo'), pegar('#refazer')];
  const peca = (nome: string) => convite.querySelector<HTMLElement>(`[data-item="${nome}"]`)!;
  const num = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const razao = (el: HTMLElement) => contraste(getComputedStyle(el.querySelector('p')!).color, getComputedStyle(convite).backgroundColor);
  const letra = (el: HTMLElement) => parseFloat(getComputedStyle(el.querySelector('input')!).fontSize);
  const altura = (el: HTMLElement) => el.querySelector<HTMLElement>('.convite-botao')!.offsetHeight;

  const REGRAS: Regra[] = [
    { alvo: 'faixa', medir: () => convite.scrollWidth > convite.clientWidth + 1 && `A página rola de lado: ${convite.scrollWidth}px em ${convite.clientWidth}px`, certo: () => 'Tudo cabe na largura da tela' },
    { alvo: 'texto', medir: (el) => razao(el) < 4.5 && `Texto apagado: contraste ${num(razao(el))}, o mínimo é 4,5`, certo: (el) => `Texto legível: contraste ${num(razao(el))}` },
    { alvo: 'campo', medir: (el) => letra(el) < 16 && `Letra de ${num(letra(el))}px no campo: o iPhone dá zoom`, certo: (el) => `Campo com letra de ${num(letra(el))}px` },
    { alvo: 'alvo', medir: (el) => altura(el) < 44 && `Botão de ${altura(el)}px: o dedo pede 44px`, certo: (el) => `Botão de ${altura(el)}px` },
  ];
  const marcas = new Map<string, HTMLButtonElement>();

  function conferir() {
    // Mede o resultado final, sem esperar a animação do conserto
    convite.classList.add('medindo');
    const linhas = REGRAS.map((regra) => {
      const defeito = regra.medir(peca(regra.alvo));
      return { regra, defeito, texto: defeito || regra.certo(peca(regra.alvo)) };
    });
    convite.classList.remove('medindo');
    void convite.offsetWidth;
    const defeitos = linhas.filter((l) => l.defeito).length;
    laudo.replaceChildren(...linhas.map(({ defeito, texto }) => {
      const li = document.createElement('li');
      li.className = defeito ? 'errado' : 'certo';
      li.textContent = texto;
      return li;
    }));
    for (const { regra, defeito } of linhas) {
      const marca = marcas.get(regra.alvo)!;
      marca.hidden = !defeito;
      if (defeito) marca.setAttribute('aria-label', `Corrigir: ${defeito}`);
    }
    titulo.textContent = defeitos ? `${defeitos} ${defeitos === 1 ? 'defeito' : 'defeitos'} na página` : 'Página aprovada';
    tudo.textContent = defeitos ? 'Corrigir tudo' : 'Quebrar de novo';
    return defeitos;
  }

  function corrigir(nome: string) {
    const el = peca(nome);
    if (!el.classList.contains('quebrado')) return;
    // Troca de tamanho com animação: guarda onde estava, conserta e parte de lá
    el.classList.replace('quebrado', 'consertado');
    convite.scrollLeft = 0;
    conferir();
    setTimeout(() => el.classList.remove('consertado'), 1100);
  }

  for (const { alvo } of REGRAS) {
    const marca = Object.assign(document.createElement('button'), { type: 'button', className: 'conserto', textContent: 'Corrigir' });
    marca.addEventListener('click', () => {
      corrigir(alvo);
      ([...marcas.values()].find((m) => !m.hidden) ?? tudo).focus({ preventScroll: true });
    });
    peca(alvo).append(marca);
    marcas.set(alvo, marca);
  }
  tudo.addEventListener('click', () => {
    if (conferir()) REGRAS.forEach(({ alvo }, i) => setTimeout(() => corrigir(alvo), i * 260));
    else quebrar();
  });

  function quebrar() {
    REGRAS.forEach(({ alvo }) => peca(alvo).classList.add('quebrado'));
    conferir();
  }
  let largura = 0;
  new ResizeObserver(() => {
    if (convite.clientWidth === largura) return;
    largura = convite.clientWidth;
    conferir();
  }).observe(convite);
  quebrar();
}
