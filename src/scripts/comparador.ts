import gsap from 'gsap';

/** Cortina entre as duas páginas. Abre sozinha ao chegar, para mostrar que se arrasta; tocou, é da pessoa. */
export function iniciar() {
  const palco = document.querySelector<HTMLElement>('.comparador')!;
  const controle = palco.querySelector('input')!;
  const cortar = (v: number) => palco.style.setProperty('--corte', `${v}%`);
  const c = { v: 50 };
  const mostrar = () => { controle.value = String(c.v); cortar(c.v); };
  let volta: gsap.core.Timeline | undefined;

  controle.addEventListener('input', () => { volta?.kill(); cortar(controle.valueAsNumber); });
  controle.addEventListener('pointerdown', () => volta?.kill());
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  c.v = 100;
  mostrar();
  new IntersectionObserver(([e], o) => {
    if (!e?.isIntersecting) return;
    o.disconnect();
    volta = gsap.timeline({ defaults: { ease: 'power2.inOut', onUpdate: mostrar } }).to(c, { v: 8, duration: 2.2, delay: 0.5 }).to(c, { v: 50, duration: 1.3 }, '+=0.7');
  }, { threshold: 0.55 }).observe(palco);
}
