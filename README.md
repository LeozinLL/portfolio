# Portfólio de Leonardo Lima

[leonardollr.vercel.app](https://leonardollr.vercel.app)

Dez mil esferas em WebGL atravessam o site inteiro e mudam de forma conforme a página rola: viram Saturno, um rio, um QR Code que funciona, uma pista de dança e uma página quebrada que se conserta.

## Feito com

- Astro e TypeScript
- GSAP (ScrollTrigger e SplitText) e Lenis
- OGL, com shaders próprios
- Fontes Anybody e Archivo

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
