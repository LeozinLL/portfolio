# Portfólio de Leonardo Lima

[leonardollr.vercel.app](https://leonardollr.vercel.app)

Dez mil esferas em WebGL atravessam o site inteiro e mudam de forma conforme a página rola: viram Saturno, um rio, um QR Code que funciona, um ingresso, uma pista de dança e uma página quebrada que se conserta. Elas ficam sempre atrás do texto e trocam de cor onde há algo para ler.

## Feito com

- Astro e TypeScript
- GSAP (ScrollTrigger e SplitText) e Lenis
- OGL, com shaders próprios
- Uma fonte só, recortada da Mona Sans

## Como rodar

```bash
npm install
npm run dev
```

## Onde fica cada coisa

- `src/scripts/formas.ts`: a posição de cada esfera em cada forma
- `src/scripts/enxame.ts`: shaders e desenho
- `src/scripts/app.ts`: rolagem, cenas e troca de página
- `src/projetos.ts`: dados dos projetos

Sem WebGL, o site continua completo, só sem as esferas. Com movimento reduzido no sistema, as animações param.
