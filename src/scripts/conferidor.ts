/**
 * Versão pequena do verificador da skill Sites profissionais.
 * Cada regra mede o convite na tela; nada aqui é resultado escrito à mão.
 */
export function iniciar() {
  const convite = document.querySelector<HTMLElement>('#convite')!;
  const laudo = document.querySelector<HTMLElement>('#laudo')!;
  const titulo = document.querySelector<HTMLElement>('#laudo-titulo')!;
  const refazer = document.querySelector<HTMLElement>('#refazer')!;
  const item = (nome: string) => convite.querySelector<HTMLElement>(`[data-item="${nome}"]`)!;

  const REGRAS: { alvo: string; certo: string; medir: (el: HTMLElement) => string | false }[] = [
    {
      alvo: 'faixa',
      medir: () =>
        convite.scrollWidth > convite.clientWidth + 1 &&
        `A página rola de lado: ${convite.scrollWidth}px em uma tela de ${convite.clientWidth}px.`,
      certo: 'Tudo cabe na largura da tela.',
    },
    {
      alvo: 'campo',
      medir: (el) => {
        const letra = parseFloat(getComputedStyle(el).fontSize);
        return letra < 16 && `Campo com letra de ${letra}px. Abaixo de 16px, o iPhone dá zoom sozinho.`;
      },
      certo: 'Campo com letra de 16px ou mais.',
    },
    {
      alvo: 'alvo',
      medir: (el) => {
        const altura = Math.round(el.getBoundingClientRect().height);
        return altura < 24 && `Botão com ${altura}px de altura. O dedo precisa de pelo menos 24px.`;
      },
      certo: 'Botão do tamanho do dedo.',
    },
  ];

  function conferir() {
    let defeitos = 0;
    laudo.replaceChildren(
      ...REGRAS.map((regra) => {
        const defeito = regra.medir(item(regra.alvo));
        const li = document.createElement('li');
        const p = document.createElement('p');
        p.textContent = defeito || regra.certo;
        li.append(p);
        li.classList.toggle('feito', !defeito);
        if (defeito) {
          defeitos++;
          const botao = document.createElement('button');
          botao.type = 'button';
          botao.className = 'botao';
          botao.textContent = 'Corrigir';
          botao.setAttribute('aria-label', `Corrigir: ${defeito}`);
          botao.addEventListener('click', () => {
            item(regra.alvo).classList.remove('quebrado');
            convite.scrollLeft = 0;
            conferir();
            (laudo.querySelector('button') ?? refazer).focus({ preventScroll: true });
          });
          li.append(botao);
        }
        return li;
      }),
    );
    titulo.textContent = defeitos ? `${defeitos} ${defeitos === 1 ? 'defeito encontrado' : 'defeitos encontrados'}` : 'Nenhum defeito encontrado';
    refazer.hidden = defeitos > 0;
  }

  function quebrar() {
    REGRAS.forEach((regra) => item(regra.alvo).classList.add('quebrado'));
    conferir();
  }

  refazer.addEventListener('click', () => {
    quebrar();
    laudo.querySelector('button')!.focus({ preventScroll: true });
  });

  let largura = 0;
  new ResizeObserver(() => {
    if (convite.clientWidth === largura) return;
    largura = convite.clientWidth;
    conferir();
  }).observe(convite);
  quebrar();
}
