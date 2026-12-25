import gsap from 'gsap';

export function iniciar() {
  const palco = document.querySelector<HTMLElement>('#temas-drop')!;
  const tela = palco.querySelector('.navegador-tela')!;
  const botoes = [...palco.querySelectorAll<HTMLElement>('[data-tema]')];
  const celular = matchMedia('(max-width: 640px)');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  let pedido = 0;
  let passeio: gsap.core.Tween | undefined;
  let aVista = false;

  /** Mostra a capa, depois desce pelo site e volta. Para quando a moldura sai da tela. */
  function passear(img: HTMLImageElement) {
    passeio?.kill();
    if (calmo.matches) return;
    passeio = gsap.fromTo(img, { '--rola': 0 }, { '--rola': 1, duration: 13, delay: 1.8, ease: 'sine.inOut', repeat: -1, yoyo: true, repeatDelay: 1.6, paused: !aVista });
  }
  new IntersectionObserver(([e]) => {
    aVista = Boolean(e?.isIntersecting);
    passeio?.paused(!aVista);
  }, { threshold: 0.35 }).observe(tela);
  passear(tela.querySelector('img')!);


  const arquivo = (tema: string) => `/assets/drop/telas/${tema}${celular.matches ? '-celular' : ''}.webp`;

  /** Baixa e decodifica antes de mostrar, para a troca não piscar */
  async function carregar(tema: string, nome: string, dj: string) {
    const img = new Image();
    img.src = arquivo(tema);
    img.alt = `Site de demonstração de ${dj} no tema ${nome}`;
    await img.decode();
    return img;
  }

  async function trocar(botao: HTMLElement) {
    const meu = ++pedido;
    botoes.forEach((b) => b.setAttribute('aria-pressed', String(b === botao)));
    try {
      const nova = await carregar(botao.dataset.tema!, botao.textContent!.trim(), botao.dataset.dj!);
      if (meu !== pedido) return; // outra escolha chegou depois
      const antigas = [...tela.children];
      tela.append(nova);
      // A tela nova entra varrendo por cima da antiga
      if (!calmo.matches) await nova.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)' }], { duration: 750, easing: 'cubic-bezier(.76,0,.18,1)' }).finished;
      antigas.forEach((el) => el.remove());
      passear(nova);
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
