/**
 * O nome ocupa a largura exata da página. Com o mouse por perto, as letras vizinhas
 * alargam um pouco e as outras cedem espaço, sem que a palavra mude de tamanho.
 */
const MIN = 100;
const MAX = 125;
const ONDA = 9;

interface Letra { el: HTMLElement; a: number; b: number; atual: number; centro: number }

export function nomeElastico(linhas: HTMLElement[], sinal: AbortSignal, calmo: boolean) {
  const palavras = linhas.map((linha) => {
    const texto = linha.textContent!.trim();
    // Régua invisível com a palavra inteira: dela saem as posições já com o ajuste entre pares de letras
    const regua = Object.assign(document.createElement('span'), { className: 'regua', textContent: texto });
    const letras = [...texto].map((c) => {
      const el = Object.assign(document.createElement('span'), { className: 'letra' });
      el.append(Object.assign(document.createElement('span'), { textContent: c, className: 'miolo' }));
      return { el, a: 0, b: 0, atual: MIN, centro: 0 } as Letra;
    });
    linha.replaceChildren(regua, ...letras.map((l) => l.el));
    return { linha, regua, letras, largura: 0 };
  });

  const avancos = (regua: HTMLElement, largura: number) => {
    regua.style.fontStretch = `${largura}%`;
    const trecho = document.createRange();
    const texto = regua.firstChild!;
    const pontas = Array.from({ length: texto.textContent!.length + 1 }, (_, i) => {
      trecho.setStart(texto, 0);
      trecho.setEnd(texto, i);
      return i ? trecho.getBoundingClientRect().width : 0;
    });
    return pontas.slice(1).map((p, i) => p - pontas[i]!);
  };

  let pronto = false;
  function medir() {
    for (const p of palavras) {
      p.linha.style.fontSize = '100px';
      const [finas, largas] = [avancos(p.regua, MIN), avancos(p.regua, MAX)];
      p.largura = p.linha.clientWidth;
      const base = Number(p.linha.dataset.largura ?? 114);
      p.letras.forEach((l, i) => {
        l.b = (largas[i]! - finas[i]!) / (MAX - MIN);
        l.a = finas[i]! - l.b * MIN;
      });
      const total = p.letras.reduce((s, l) => s + l.a + l.b * base, 0);
      // O espaço negativo depois da última letra a empurraria para fora da margem
      const sobra = 0.03;
      const corpo = Math.min(p.largura / (total / 100 + sobra), innerHeight * (innerHeight < 560 ? 0.29 : 0.4));
      p.largura -= corpo * sobra;
      p.linha.style.fontSize = `${corpo}px`;
      p.letras.forEach((l) => {
        l.a *= corpo / 100;
        l.b *= corpo / 100;
        l.atual = base;
      });
    }
    pronto = false;
  }

  const mouse = { x: -1, y: 0, dentro: false };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') Object.assign(mouse, { x: e.clientX, y: e.clientY, dentro: true }); }, { signal: sinal });
  addEventListener('resize', medir, { signal: sinal });
  medir();

  return () => {
    // Sem mouse nada muda: desenha uma vez e descansa
    if (pronto && (calmo || !mouse.dentro || scrollY > innerHeight)) return;
    for (const p of palavras) {
      const caixa = p.linha.getBoundingClientRect();
      const perto = !calmo && mouse.dentro && mouse.y > caixa.top && mouse.y < caixa.bottom;
      // Mexe com a letra sob o mouse e pouco mais que a metade das vizinhas
      const alcance = p.largura / p.letras.length * 0.55;
      let x = caixa.left;
      const desejo = p.letras.map((l) => {
        const w = l.a + l.b * l.atual;
        l.centro = x + w / 2;
        x += w;
        return perto ? ONDA * Math.exp(-(((mouse.x - l.centro) / alcance) ** 2)) : 0;
      });
      // Procura a largura de base que faz a soma bater com a caixa
      const alvo = Math.min(p.largura, p.letras.reduce((s, l) => s + l.a + l.b * MAX, 0));
      let [baixo, alto] = [MIN - ONDA, MAX + ONDA];
      for (let i = 0; i < 12; i++) {
        const meio = (baixo + alto) / 2;
        const soma = p.letras.reduce((s, l, j) => s + l.a + l.b * Math.min(MAX, Math.max(MIN, meio + desejo[j]!)), 0);
        if (soma > alvo) alto = meio;
        else baixo = meio;
      }
      let fim = 0;
      p.letras.forEach((l, j) => {
        l.atual += (Math.min(MAX, Math.max(MIN, baixo + desejo[j]!)) - l.atual) * (pronto ? 0.06 : 1);
        l.el.style.fontStretch = `${l.atual.toFixed(2)}%`;
        l.el.style.translate = `${fim.toFixed(2)}px 0`;
        fim += l.a + l.b * l.atual;
      });
    }
    pronto = true;
  };
}
