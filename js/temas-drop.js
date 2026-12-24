const palco = document.querySelector('#temas-drop');
const tela = palco.querySelector('.navegador-tela');
const botoes = [...palco.querySelectorAll('[data-tema]')];
const celular = matchMedia('(max-width: 640px)');
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
let pedido = 0;

const arquivo = (tema) => `/assets/drop/${tema}${celular.matches ? '-celular' : ''}.webp`;

/** Baixa e decodifica antes de mostrar, para a troca não piscar */
async function carregar(tema, nome) {
  const img = new Image();
  img.src = arquivo(tema);
  img.alt = `Site de demonstração da DJ Marina Sol no tema ${nome}`;
  await img.decode();
  return img;
}

async function trocar(botao) {
  const meu = ++pedido;
  botoes.forEach((b) => b.setAttribute('aria-pressed', b === botao));
  try {
    const nova = await carregar(botao.dataset.tema, botao.textContent.trim());
    if (meu !== pedido) return; // outra escolha chegou depois
    const antigas = [...tela.children];
    tela.append(nova);
    if (!calmo.matches) await nova.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }).finished;
    antigas.forEach((el) => el.remove());
  } catch {
    // Sem internet: fica a tela anterior
  }
}

palco.addEventListener('click', (evento) => {
  const botao = evento.target.closest('[data-tema]');
  if (botao && botao.getAttribute('aria-pressed') !== 'true') trocar(botao);
});

// Atravessou o limite entre celular e computador: a imagem escolhida precisa da outra versão
celular.addEventListener('change', () => trocar(botoes.find((b) => b.getAttribute('aria-pressed') === 'true')));

// As outras telas só são baixadas quando a pessoa chega perto do projeto
new IntersectionObserver(
  ([entrada], observador) => {
    if (!entrada.isIntersecting) return;
    observador.disconnect();
    botoes.slice(1).forEach((b) => (new Image().src = arquivo(b.dataset.tema)));
  },
  { rootMargin: '200px' },
).observe(palco);
