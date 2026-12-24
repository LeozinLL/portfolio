const raiz = document.documentElement;
const botao = document.querySelector('#tema');
const sistema = matchMedia('(prefers-color-scheme: dark)');

const escuro = () => (raiz.dataset.tema ? raiz.dataset.tema === 'dark' : sistema.matches);

function refletir() {
  botao.textContent = escuro() ? 'Tema claro' : 'Tema escuro';
  document
    .querySelector('meta[name="theme-color"]')
    .setAttribute('content', getComputedStyle(raiz).getPropertyValue('--fundo').trim());
}

botao.addEventListener('click', () => {
  raiz.dataset.tema = escuro() ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', raiz.dataset.tema);
  } catch {
    // Navegação privada: o tema vale só para esta visita
  }
  refletir();
});

sistema.addEventListener('change', refletir);
botao.hidden = false;
refletir();
