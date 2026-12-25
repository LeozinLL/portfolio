/** As formas que as 10 mil esferas assumem. Cada forma devolve posição, raio e tom de cada esfera. */
export const TOTAL = 10_000;

export interface Forma {
  /** x, y, z, raio */
  pos: Float32Array;
  /** 0 = primeira cor da cena, 1 = segunda */
  tom: Float32Array;
  /** Movimento próprio, resolvido na placa de vídeo (ver `mover` no shader) */
  gesto: number;
}

export const GESTO = { nenhum: 0, gira: 1, onda: 2, rio: 3, flutua: 4, laco: 5 } as const;

function acaso(semente: number) {
  return () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ponto = [x: number, y: number, z: number, raio: number, tom: number];

/** Embaralha para que esferas vizinhas em uma forma não sejam vizinhas na próxima */
function montar(pontos: Ponto[], gesto: number, semente: number): Forma {
  const r = acaso(semente);
  const ordem = Array.from({ length: TOTAL }, (_, i) => i);
  for (let i = TOTAL - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j]!, ordem[i]!];
  }
  const pos = new Float32Array(TOTAL * 4);
  const tom = new Float32Array(TOTAL);
  for (let i = 0; i < TOTAL; i++) {
    const p = pontos[i % pontos.length]!;
    const o = ordem[i]!;
    pos.set([p[0], p[1], p[2], p[3]], o * 4);
    tom[o] = p[4];
  }
  return { pos, tom, gesto };
}

export function chuva(): Forma {
  const r = acaso(1);
  return montar(
    Array.from({ length: TOTAL }, () => [(r() - 0.5) * 16, 5 + r() * 14, (r() - 0.5) * 9, 0.03, r()] as Ponto),
    GESTO.nenhum,
    2,
  );
}

export function saturno(): Forma {
  const r = acaso(3);
  const corpo = 5600;
  const pontos: Ponto[] = [];
  for (let i = 0; i < corpo; i++) {
    const y = 1 - (2 * (i + 0.5)) / corpo;
    const raio = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const faixa = Math.sin(y * 11) * 0.5 + 0.5;
    pontos.push([Math.cos(a) * raio * 1.3, y * 1.3, Math.sin(a) * raio * 1.3, 0.046, faixa * 0.22]);
  }
  while (pontos.length < TOTAL) {
    const t = r();
    const d = 1.75 + t * 1.25;
    if (d > 2.38 && d < 2.5) continue; // a divisão de Cassini
    const a = r() * Math.PI * 2;
    pontos.push([Math.cos(a) * d, (r() - 0.5) * 0.045, Math.sin(a) * d, 0.022 + r() * 0.02, d > 2.38 ? 1 : 0.55 + r() * 0.45]);
  }
  return montar(pontos, GESTO.gira, 4);
}

/** Módulos escuros de um QR Code de verdade, cada um preenchido por umas 24 esferas */
export function qr(matriz: string): Forma {
  const linhas = matriz.split('/');
  const n = linhas.length;
  const modulo = 4.4 / n;
  const escuros: [number, number][] = [];
  linhas.forEach((linha, y) => [...linha].forEach((c, x) => c === '1' && escuros.push([x, y])));
  const pontos: Ponto[] = [];
  const passo = modulo / 5;
  for (let k = 0; pontos.length < TOTAL; k++) {
    // Preenche primeiro as bordas de cada módulo, para o contorno sair nítido
    const casa = [0, 4, 20, 24, 12, 2, 10, 14, 22, 6, 8, 16, 18, 1, 3, 5, 9, 15, 19, 21, 23, 7, 11, 13, 17][k % 25]!;
    for (const [x, y] of escuros) {
      if (pontos.length >= TOTAL) break;
      pontos.push([
        (x - n / 2) * modulo + ((casa % 5) + 0.5) * passo,
        (n / 2 - y) * modulo - (Math.floor(casa / 5) + 0.5) * passo,
        0,
        passo * 0.72,
        (x + y) / (2 * n),
      ]);
    }
  }
  return montar(pontos, GESTO.nenhum, 5);
}

/** 100 por 100: a pista de dança. A altura vem da onda, no shader. */
export function pista(): Forma {
  const pontos: Ponto[] = [];
  for (let i = 0; i < 100; i++) for (let j = 0; j < 100; j++) pontos.push([(i - 49.5) * 0.135, 0, (j - 49.5) * 0.135, 0.044, 0]);
  return montar(pontos, GESTO.onda, 6);
}

/** Um bloco da página: retângulo cheio de esferas */
type Bloco = { x: number; y: number; l: number; a: number; tom: number; peso?: number; dx?: number; dy?: number; giro?: number; dz?: number };

const PAGINA: Bloco[] = [
  { x: 0, y: 1.72, l: 5.2, a: 0.3, tom: 0, dx: 0.5, dy: 0.25, giro: 0.12 },
  { x: -1.35, y: 0.86, l: 2.5, a: 1.05, tom: 1, dx: -0.7, dy: -0.35, giro: -0.22, dz: 0.8 },
  { x: 1.3, y: 1.18, l: 2.6, a: 0.24, tom: 0, dx: 1.5, dy: 0.1, giro: 0.3 },
  { x: 1.05, y: 0.8, l: 2.1, a: 0.12, tom: 0, dx: -1.2, dy: -0.2, giro: -0.4 },
  { x: 1.2, y: 0.56, l: 2.4, a: 0.12, tom: 0, dx: 0.9, dy: -1.1, giro: 0.7 },
  { x: -1.79, y: -0.62, l: 1.62, a: 1.3, tom: 0, dx: -0.6, dy: -0.4, giro: 0.35, dz: -0.6 },
  { x: 0, y: -0.62, l: 1.62, a: 1.3, tom: 0, dx: 0.45, dy: 0.5, giro: -0.18, dz: 1 },
  { x: 1.79, y: -0.62, l: 1.62, a: 1.3, tom: 0, dx: 0.9, dy: -0.75, giro: -0.55 },
  { x: 0, y: -1.72, l: 1.5, a: 0.34, tom: 1, dx: -2.4, dy: 0.7, giro: 0.9, dz: 0.5 },
];

export function pagina(quebrada: boolean): Forma {
  const area = PAGINA.reduce((s, b) => s + b.l * b.a, 0);
  const passo = Math.sqrt(area / TOTAL);
  const pontos: Ponto[] = [];
  for (const b of PAGINA) {
    const c = Math.round(b.l / passo);
    const l = Math.round(b.a / passo);
    const giro = quebrada ? b.giro ?? 0 : 0;
    for (let i = 0; i < c; i++)
      for (let j = 0; j < l; j++) {
        const x = ((i + 0.5) / c - 0.5) * b.l;
        const y = ((j + 0.5) / l - 0.5) * b.a;
        pontos.push([
          b.x + x * Math.cos(giro) - y * Math.sin(giro) + (quebrada ? b.dx ?? 0 : 0),
          b.y + x * Math.sin(giro) + y * Math.cos(giro) + (quebrada ? b.dy ?? 0 : 0),
          quebrada ? b.dz ?? 0 : 0,
          passo * 0.5,
          b.tom,
        ]);
      }
  }
  // Mesma semente nas duas versões: a esfera que estava no botão torto é a que vai para o botão certo
  return montar(pontos.slice(0, TOTAL), GESTO.flutua, 7);
}

/** Fluxo contínuo que cruza a tela. x guarda a posição no curso; y e z, a posição na corrente. */
export function rio(): Forma {
  const r = acaso(8);
  return montar(
    Array.from({ length: TOTAL }, () => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 0.62;
      return [r(), Math.cos(a) * d, Math.sin(a) * d, 0.018 + r() ** 3 * 0.075, r() < 0.3 ? 1 : 0] as Ponto;
    }),
    GESTO.rio,
    9,
  );
}

/** Anel largo em volta da tela: enfeita as bordas e deixa o meio livre para ler */
export function moldura(): Forma {
  const r = acaso(14);
  return montar(
    Array.from({ length: TOTAL }, () => {
      const a = r() * Math.PI * 2;
      const d = 6.2 + r() ** 2 * 5;
      return [Math.cos(a) * d * 1.25, Math.sin(a) * d * 0.8, (r() - 0.5) * 5, 0.02 + r() ** 4 * 0.16, r()] as Ponto;
    }),
    GESTO.flutua,
    15,
  );
}

export function mola(): Forma {
  const r = acaso(10);
  return montar(
    Array.from({ length: TOTAL }, (_, i) => {
      const t = i / TOTAL;
      const a = t * Math.PI * 2 * 5;
      const b = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 0.2;
      const raio = 1.25 + Math.cos(b) * d;
      return [Math.cos(a) * raio, (t - 0.5) * 6.4 + Math.sin(b) * d, Math.sin(a) * raio, 0.036, t > 0.8 ? 1 : 0] as Ponto;
    }),
    GESTO.gira,
    11,
  );
}

/** Ingresso: picote nas bordas, linha de destaque e código de barras no canhoto */
export function ingresso(): Forma {
  const [l, a, corte] = [5.6, 2.9, 1.35];
  const passo = 0.0395;
  const barras = [0.1, 0.05, 0.16, 0.05, 0.1, 0.2, 0.05, 0.12, 0.05, 0.16, 0.1];
  const naBarra = (y: number) => {
    let em = -1.0;
    for (const [i, b] of barras.entries()) {
      if (y >= em && y < em + b) return i % 2 === 0 || i > 8;
      em += b + 0.075;
    }
    return false;
  };
  // Título, duas linhas de dados e o valor
  const linhas = [[-2.35, 0.62, 2.7, 0.42], [-2.35, 0.12, 1.75, 0.15], [-2.35, -0.2, 2.2, 0.15], [-2.35, -0.98, 1.15, 0.36]] as const;
  const pontos: Ponto[] = [];
  for (let y = -a / 2; y <= a / 2; y += passo)
    for (let x = -l / 2; x <= l / 2; x += passo) {
      if ([a / 2, -a / 2].some((b) => Math.hypot(x - corte, y - b) < 0.27)) continue;
      const canto = Math.hypot(Math.max(0, Math.abs(x) - l / 2 + 0.22), Math.max(0, Math.abs(y) - a / 2 + 0.22));
      if (canto > 0.22) continue;
      if (Math.abs(x - corte) < 0.035 && Math.abs(((y * 6) % 1 + 1) % 1 - 0.5) < 0.28) continue;
      const claro = linhas.some(([lx, ly, w, h]) => x > lx && x < lx + w && y > ly && y < ly + h) || (x > corte + 0.42 && x < l / 2 - 0.38 && naBarra(y));
      pontos.push([x, y, 0, passo * 0.56, claro ? 1 : 0]);
    }
  const r = acaso(17);
  while (pontos.length > TOTAL) pontos.splice(Math.floor(r() * pontos.length), 1);
  return montar(pontos, GESTO.flutua, 18);
}

/** Laço sem fim: as esferas correm em um oito deitado. x guarda a posição no curso. */
export function laco(): Forma {
  const r = acaso(19);
  return montar(
    Array.from({ length: TOTAL }, () => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * 0.36;
      return [r(), Math.cos(a) * d, Math.sin(a) * d, 0.02 + r() ** 3 * 0.05, 0] as Ponto;
    }),
    GESTO.laco,
    20,
  );
}

/** Texto em esferas, com três camadas de profundidade */
export function palavra(texto: string, fonte: string, { semente = 12, peso = 900, pingo = false } = {}): Forma {
  const tela = document.createElement('canvas');
  tela.width = 640;
  tela.height = 400;
  const c = tela.getContext('2d', { willReadFrequently: true })!;
  c.font = `${peso} 300px ${fonte}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  const largura = c.measureText(texto).width;
  c.setTransform(Math.min(1, 600 / largura), 0, 0, Math.min(1, 600 / largura), 320, 300);
  c.fillText(texto, 0, 0);
  const { data } = c.getImageData(0, 0, 640, 400);
  const dentro: [number, number][] = [];
  for (let y = 0; y < 400; y += 2) for (let x = 0; x < 640; x += 2) if (data[(y * 640 + x) * 4 + 3]! > 128) dentro.push([x, y]);
  const r = acaso(semente);
  return montar(
    Array.from({ length: TOTAL }, () => {
      const [x, y] = dentro[Math.floor(r() * dentro.length)] ?? [320, 200];
      return [(x + r() * 2 - 320) / 112, (215 - y - r() * 2) / 112, (r() - 0.5) * 0.6, 0.042 + r() * 0.022, pingo && x > 330 && y < 128 ? 1 : 0] as Ponto;
    }),
    GESTO.flutua,
    semente,
  );
}
