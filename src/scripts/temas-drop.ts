export function iniciar() {
  const palco = document.querySelector<HTMLElement>('#temas-drop')!;
  const tela = palco.querySelector('.navegador-tela')!;
  const botoes = [...palco.querySelectorAll<HTMLElement>('[data-tema]')];
  const celular = matchMedia('(max-width: 640px)');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let pedido = 0;

  const arquivo = (tema: string) => `/assets/drop/${tema}${celular.matches ? '-celular' : ''}.webp`;

  /** Baixa e decodifica antes de mostrar, para a troca não piscar */
  async function carregar(tema: string, nome: string) {
    const img = new Image();
    img.src = arquivo(tema);
    img.alt = `Site de demonstração da DJ Marina Sol no tema ${nome}`;
    await img.decode();
    return img;
  }

  async function trocar(botao: HTMLElement) {
    const meu = ++pedido;
    botoes.forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
    try {
      const nova = await carregar(botao.dataset.tema!, botao.textContent!.trim());
      if (meu !== pedido) return; // outra escolha chegou depois
      const antigas = [...tela.children];
      tela.append(nova);
      // A tela nova entra varrendo por cima da antiga
      if (!calmo.matches) await nova.animate([{ clipPath: 'inset(0 0 0 100%)', transform: 'scale(1.12)' }, { clipPath: 'inset(0 0 0 0%)', transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.76,0,.18,1)' }).finished;
      antigas.forEach((el) => el.remove());
    } catch {
      // Sem internet: fica a tela anterior
    }
  }

  palco.addEventListener('click', (evento) => {
    const botao = (evento.target as Element).closest<HTMLElement>('[data-tema]');
    if (botao && botao.getAttribute('aria-pressed') !== 'true') trocar(botao);
  });

  // Atravessou o limite entre celular e computador: a imagem escolhida precisa da outra versão
  celular.addEventListener('change', () => trocar(botoes.find((b) => b.getAttribute('aria-pressed') === 'true')!));

  // As outras telas só são baixadas quando a pessoa chega perto do projeto
  new IntersectionObserver(
    ([entrada], observador) => {
      if (!entrada?.isIntersecting) return;
      observador.disconnect();
      botoes.slice(1).forEach((b) => (new Image().src = arquivo(b.dataset.tema!)));
    },
    { rootMargin: '200px' },
  ).observe(palco);
}
