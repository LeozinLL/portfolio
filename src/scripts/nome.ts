/**
 * Letras elásticas. A fonte Anybody varia de 50% a 150% de largura; cada letra recebe a sua,
 * e a conta garante que a palavra sempre feche exatamente na largura da caixa.
 */
const MIN = 50;
const MAX = 150;

interface Letra { el: HTMLElement; a: number; b: number; atual: number; centro: number }

export function nomeElastico(linhas: HTMLElement[], sinal: AbortSignal, calmo: boolean) {
  const palavras = linhas.map((linha) => {
    const texto = linha.textContent!.trim();
    linha.setAttribute('aria-hidden', 'true');
    // Fora por posição absoluta e deslocamento: a largura muda a cada quadro sem empurrar nada na página
    linha.replaceChildren(...[...texto].map((c) => {
      const letra = Object.assign(document.createElement('span'), { className: 'letra' });
      letra.append(Object.assign(document.createElement('span'), { textContent: c, className: 'miolo' }));
      return letra;
    }));
    return { linha, letras: [...linha.children].map((el) => ({ el, a: 0, b: 0, atual: 100, centro: 0 }) as Letra), largura: 0 };
  });

  const largar = (el: HTMLElement, v: number) => (el.style.fontVariationSettings = `'wdth' ${v.toFixed(1)}`);

  function medir() {
    for (const p of palavras) {
      p.linha.style.fontSize = '100px';
      p.letras.forEach((l) => largar(l.el, MIN));
      const finas = p.letras.map((l) => l.el.getBoundingClientRect().width);
      p.letras.forEach((l) => largar(l.el, MAX));
      const largas = p.letras.map((l) => l.el.getBoundingClientRect().width);
      p.largura = p.linha.clientWidth;
      const base = Number(p.linha.dataset.largura ?? 100);
      p.letras.forEach((l, i) => {
        l.b = (largas[i]! - finas[i]!) / (MAX - MIN);
        l.a = finas[i]! - l.b * MIN;
      });
      const total = p.letras.reduce((s, l) => s + l.a + l.b * base, 0);
      const corpo = Math.min((p.largura / total) * 100, innerHeight * 0.44);
      p.linha.style.fontSize = `${corpo}px`;
      p.letras.forEach((l) => {
        l.a *= corpo / 100;
        l.b *= corpo / 100;
        l.atual = MIN;
      });
    }
  }

  const mouse = { x: -1, y: 0, dentro: false };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') Object.assign(mouse, { x: e.clientX, y: e.clientY, dentro: true }); }, { signal: sinal });
  addEventListener('resize', () => medir(), { signal: sinal });
  medir();

  return (tempo: number) => {
    if (scrollY > innerHeight) return;
    palavras.forEach((p, k) => {
      const caixa = p.linha.getBoundingClientRect();
      let x = caixa.left;
      const desejo = p.letras.map((l) => {
        const w = l.a + l.b * l.atual;
        l.centro = x + w / 2;
        x += w;
        if (calmo) return 0;
        const perto = mouse.dentro && mouse.y > caixa.top - 90 && mouse.y < caixa.bottom + 90;
        return perto ? 95 * Math.exp(-(((mouse.x - l.centro) / (p.largura * 0.16)) ** 2)) : 34 * Math.sin(tempo * 1.1 - (l.centro / innerWidth) * 5 + k * 1.6);
      });
      // Procura a largura de base que faz a soma bater com a caixa
      const alvo = Math.min(p.largura, p.letras.reduce((s, l) => s + l.a + l.b * MAX, 0));
      let [baixo, alto] = [-60, 260];
      for (let i = 0; i < 14; i++) {
        const meio = (baixo + alto) / 2;
        const soma = p.letras.reduce((s, l, j) => s + l.a + l.b * Math.min(MAX, Math.max(MIN, meio + desejo[j]!)), 0);
        if (soma > alvo) alto = meio;
        else baixo = meio;
      }
      let fim = 0;
      p.letras.forEach((l, j) => {
        l.atual += (Math.min(MAX, Math.max(MIN, baixo + desejo[j]!)) - l.atual) * (calmo ? 1 : 0.11);
        largar(l.el, l.atual);
        l.el.style.translate = `${fim.toFixed(2)}px 0`;
        fim += l.a + l.b * l.atual;
      });
    });
  };
}
