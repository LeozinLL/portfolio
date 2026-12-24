const botao = document.querySelector('#copiar');
const email = document.querySelector('#email').textContent;

if (navigator.clipboard) {
  botao.hidden = false;
  botao.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
      botao.textContent = 'E-mail copiado';
    } catch {
      botao.textContent = 'Não deu para copiar';
    }
    setTimeout(() => (botao.textContent = 'Copiar e-mail'), 2000);
  });
}
