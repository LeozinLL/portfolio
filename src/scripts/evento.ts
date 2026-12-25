/** De um lado se monta o evento; do outro, o checkout reage na hora. Tudo fictício e só no navegador. */
type Passo = 'escolha' | 'pagamento' | 'pronto';
interface Item { nome: string; valor: number; quantos: number }

const real = (v: number) => (v ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: v % 1 ? 2 : 0 }) : 'Grátis');

/** Cria um elemento sem passar texto da pessoa por HTML */
function criar<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...filhos: (Node | string)[]) {
  const el = document.createElement(tag);
  Object.assign(el, props);
  el.append(...filhos);
  return el;
}

export function iniciar() {
  const pegar = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const [nome, data, valor, lote] = ['ev-nome', 'ev-data', 'ev-valor', 'ev-lote'].map((id) => pegar<HTMLInputElement>(id)) as [HTMLInputElement, HTMLInputElement, HTMLInputElement, HTMLInputElement];
  const tela = pegar('checkout');
  const quantos = [1, 0];
  let passo: Passo = 'escolha';
  let forma = 'Pix';

  const itens = (): Item[] => {
    const v = valor.valueAsNumber;
    const lista = [{ nome: lote.checked ? 'Primeiro lote' : 'Inscrição', valor: v, quantos: quantos[0]! }];
    if (lote.checked) lista.push({ nome: 'Segundo lote', valor: Math.ceil((v * 1.25) / 5) * 5, quantos: quantos[1]! });
    return lista;
  };
  const quando = () => (data.value ? new Date(`${data.value}T12:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Data a definir');

  function ir(para: Passo) {
    passo = para;
    desenhar();
    tela.querySelector<HTMLElement>('.ck-titulo')?.focus({ preventScroll: true });
  }

  function desenhar(foco?: string) {
    const lista = itens();
    const pessoas = lista.reduce((s, i) => s + i.quantos, 0);
    const total = lista.reduce((s, i) => s + i.quantos * i.valor, 0);
    const texto = `${pessoas} ${pessoas === 1 ? 'inscrição' : 'inscrições'}`;
    pegar('ev-valor-texto').textContent = real(valor.valueAsNumber);
    // Sem nada para pagar, o passo do pagamento some
    const etapas: [Passo, string][] = [['escolha', 'Inscrições'], ...(total ? [['pagamento', 'Pagamento'] as [Passo, string]] : []), ['pronto', 'Pronto']];
    if (passo === 'pagamento' && !total) passo = 'escolha';
    const atual = etapas.findIndex(([p]) => p === passo);

    const topo = criar('div', { className: 'ck-topo' },
      criar('p', { className: 'ck-titulo', tabIndex: -1 }, nome.value.trim() || 'Evento sem nome'),
      criar('p', {}, quando()),
      criar('ol', { className: 'ck-etapas' }, ...etapas.map(([, t], i) => {
        const li = criar('li', { className: i <= atual ? 'feita' : '' }, t);
        if (i === atual) li.setAttribute('aria-current', 'step');
        return li;
      })));

    const meio = criar('div', { className: 'ck-meio' });
    const pe = criar('div', { className: 'ck-pe' });
    const botao = (rotulo: string, clicar: () => void, className = 'ck-seguir') => criar('button', { type: 'button', className, onclick: clicar }, rotulo);

    if (passo === 'escolha') {
      lista.forEach((item, i) => {
        const mudar = (d: number, sinal: string) => {
          const b = botao(sinal, () => { quantos[i] = Math.min(9, Math.max(0, quantos[i]! + d)); desenhar(`${i}${d}`); }, 'ck-mais');
          b.dataset.foco = `${i}${d}`;
          b.setAttribute('aria-label', `${d > 0 ? 'Adicionar' : 'Tirar'} uma inscrição: ${item.nome}`);
          b.setAttribute('aria-disabled', String(d < 0 ? !item.quantos : item.quantos >= 9));
          return b;
        };
        meio.append(criar('div', { className: 'ck-item' },
          criar('div', {}, criar('strong', {}, item.nome), criar('span', {}, real(item.valor))),
          criar('div', { className: 'ck-conta' }, mudar(-1, '\u2212'), criar('b', { ariaLive: 'polite' }, String(item.quantos)), mudar(1, '+'))));
      });
      const seguir = botao(!pessoas ? 'Escolha uma inscrição' : total ? 'Ir para o pagamento' : 'Confirmar inscrição', () => ir(total ? 'pagamento' : 'pronto'));
      seguir.disabled = !pessoas;
      pe.append(criar('p', { className: 'ck-total' }, criar('span', {}, texto), criar('strong', {}, pessoas ? real(total) : '')), seguir);
    } else if (passo === 'pagamento') {
      const opcoes: [string, string][] = [['Pix', 'Confirma na hora'], ['Cartão', `3x de ${real(total / 3)}`]];
      const grupo = criar('fieldset', { className: 'ck-formas' }, criar('legend', {}, 'Como quer pagar?'));
      opcoes.forEach(([f, d]) => grupo.append(criar('label', {}, criar('input', { type: 'radio', name: 'ck-forma', value: f, checked: f === forma, onchange: () => (forma = f) }), criar('span', {}, criar('strong', {}, f), criar('small', {}, d)))));
      meio.append(grupo);
      pe.append(criar('p', { className: 'ck-total' }, criar('span', {}, texto), criar('strong', {}, real(total))), botao('Concluir inscrição', () => ir('pronto')), botao('Voltar', () => ir('escolha'), 'ck-voltar'));
    } else {
      meio.append(criar('div', { className: 'ck-ingresso' }, criar('strong', {}, 'Tudo certo!'), criar('p', {}, `${texto} em ${nome.value.trim() || 'Evento sem nome'}.`), criar('p', {}, total ? `${real(total)} no ${forma.toLowerCase()}` : 'Sem custo')));
      pe.append(botao('Começar de novo', () => { quantos.splice(0, 2, 1, 0); ir('escolha'); }));
    }
    tela.replaceChildren(topo, meio, pe);
    if (foco) tela.querySelector<HTMLElement>(`[data-foco="${foco}"]`)?.focus({ preventScroll: true });
  }

  [nome, data, valor, lote].forEach((el) => el.addEventListener('input', () => {
    if (!lote.checked) quantos[1] = 0;
    if (passo === 'pronto') passo = 'escolha';
    desenhar();
  }));
  desenhar();
}
