import { Camera, Geometry, Mat4, Mesh, Program, Renderer, Transform } from 'ogl';
import { TOTAL, type Forma } from './formas';

export interface Lugar {
  x?: number;
  y?: number;
  z?: number;
  escala?: number;
  rx?: number;
  ry?: number;
  rz?: number;
}

export interface Cena {
  forma: Forma;
  /** Onde a forma fica. Em tela em pé vale `celular`. */
  lugar: Lugar;
  celular?: Lugar;
  /** Quantos pixels o bloco desta cena está longe do lugar: a forma rola junto com ele */
  desvio?: () => number;
  fundo: string;
  tinta: string;
  cor1: string;
  cor2: string;
  /** Cor que a esfera assume atrás de um texto: sempre contrasta com a tinta da cena */
  apoio: string;
}

/** Quantas unidades da cena cabem na altura da tela, com a câmera a 10 de distância */
export const ALTURA_VISTA = 20 * Math.tan((17.5 * Math.PI) / 180);

/** Quantos blocos de texto podem abrir espaço entre as esferas ao mesmo tempo */
const ZONAS = 8;

const VERTICE = /* glsl */ `#version 300 es
#define ZONAS ${ZONAS}
precision highp float;
in vec4 a0; in vec4 a1; in float t0; in float t1; in vec4 sorte;
uniform mat4 m0; uniform mat4 m1; uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
uniform float progresso, tempo, altura, gesto0, gesto1, escala0, escala1;
uniform vec3 mouse; uniform float alcance; uniform vec2 aspecto; uniform vec4 zonas[ZONAS]; uniform float forcas[ZONAS];
out float vTom; out float vLonge; out float vCalma;

vec3 mover(vec4 a, float gesto, inout float tom, inout float raio) {
  vec3 p = a.xyz;
  if (gesto == 1.) {
    float g = tempo * .22;
    p.xz = mat2(cos(g), -sin(g), sin(g), cos(g)) * p.xz;
  } else if (gesto == 2.) {
    float d = length(p.xz);
    float h = sin(d * 1.9 - tempo * 3.) * .34 + sin(p.x * 1.3 + tempo * 1.7) * .2 + sin(p.z * 1.7 - tempo * 1.1) * .16;
    float batida = pow(max(0., sin(tempo * 3.14159)), 6.);
    h *= .75 + batida * .55 * exp(-d * .22);
    p.y += h;
    tom = smoothstep(-.35, .6, h);
    raio *= .7 + tom * .85;
  } else if (gesto == 3.) {
    float u = fract(p.x + tempo * (.018 + sorte.y * .014));
    float s = u * 6.28318;
    vec3 eixo = vec3((u - .5) * 17., sin(s * 1.5 + tempo * .25) * 1.25, cos(s * 1.2) * 1.3);
    float g = s * 2.2 + tempo * .35;
    vec2 c = mat2(cos(g), -sin(g), sin(g), cos(g)) * p.yz * (1. + .7 * sin(s * 2.));
    p = eixo + vec3(0., c);
    raio *= smoothstep(0., .06, u) * smoothstep(1., .94, u);
  } else if (gesto == 5.) {
    float s = fract(p.x + tempo * (.045 + sorte.y * .02)) * 6.28318;
    float k = 1. + sin(s) * sin(s);
    vec3 eixo = vec3(2.55 * cos(s) / k, 3.1 * sin(s) * cos(s) / k, sin(s) * .5);
    p = eixo + vec3(p.y, p.z, (sorte.w - .5) * .6);
    tom = smoothstep(-.3, .3, eixo.x);
  } else if (gesto == 4.) {
    p.z += sin(tempo * 1.3 + p.x * 1.7 + p.y) * .07;
  }
  return p;
}

void main() {
  float tomA = t0, tomB = t1, rA = a0.w * escala0, rB = a1.w * escala1;
  vec3 pA = (m0 * vec4(mover(a0, gesto0, tomA, rA), 1.)).xyz;
  vec3 pB = (m1 * vec4(mover(a1, gesto1, tomB, rB), 1.)).xyz;

  // Cada esfera sai em um momento: a forma se desmancha em vez de só deslizar
  float t = clamp(progresso * 1.55 - sorte.x * .55, 0., 1.);
  t = t * t * t * (t * (t * 6. - 15.) + 10.);
  vec3 p = mix(pA, pB, t);
  float voo = sin(t * 3.14159);
  vec3 desvio = normalize(sorte.yzw - .5 + 1e-4);
  float g = voo * 1.6 * (sorte.z - .3);
  p.xz = mat2(cos(g), -sin(g), sin(g), cos(g)) * p.xz;
  p += desvio * voo * (.5 + sorte.w * 1.1) + vec3(0., sin(tempo + sorte.y * 20.), 0.) * voo * .12;

  vec4 vista = viewMatrix * vec4(p, 1.);
  vec4 tela = projectionMatrix * vista;
  // O mouse abre caminho entre as esferas
  vec2 longe = (tela.xy / tela.w - mouse.xy) * aspecto;
  float d = length(longe);
  float forca = mouse.z * exp(-d * d * alcance);
  vista.xy += normalize(longe + 1e-4) * forca * .24;
  vista.z += forca * (sorte.w * .5);

  gl_Position = projectionMatrix * vista;
  float raio = mix(rA, rB, t) * (1. + forca * .3 + voo * .15);
  gl_PointSize = max(raio * projectionMatrix[1][1] * altura / -vista.z, raio > 0. ? 1.2 : 0.);
  // Atrás de um texto cada esfera troca de cor no seu próprio momento: sem borda, sem faixa
  vCalma = 0.;
  vec2 ponto = gl_Position.xy / gl_Position.w;
  for (int i = 0; i < ZONAS; i++) {
    vec2 fora = max(abs(ponto - zonas[i].xy) - zonas[i].zw, 0.) * aspecto;
    vCalma = max(vCalma, forcas[i] * (1. - smoothstep(0., .1, length(fora) - .16 * sorte.x)));
  }
  vTom = mix(tomA, tomB, t);
  vLonge = smoothstep(8., 17., -vista.z);
}`;

const FRAGMENTO = /* glsl */ `#version 300 es
precision highp float;
in float vTom; in float vLonge; in float vCalma;
uniform vec3 cor1a, cor2a, cor1b, cor2b, apoioa, apoiob, fundo; uniform float mistura;
out vec4 saida;
void main() {
  vec2 c = gl_PointCoord * 2. - 1.;
  float r2 = dot(c, c);
  if (r2 > 1.) discard;
  // Cada ponto é pintado como uma esfera iluminada: 10 mil bolas pelo preço de 10 mil quadrados
  vec3 n = vec3(c.x, -c.y, sqrt(1. - r2));
  vec3 cor = mix(mix(cor1a, cor2a, vTom), mix(cor1b, cor2b, vTom), mistura);
  vec3 apoio = mix(apoioa, apoiob, mistura);
  cor = mix(cor, apoio, vCalma);
  float luz = dot(n, normalize(vec3(-.5, .8, .65)));
  float difusa = smoothstep(-.7, 1., luz);
  vec3 meio = normalize(normalize(vec3(-.5, .8, .65)) + vec3(0., 0., 1.));
  float brilho = pow(max(dot(n, meio), 0.), 38.);
  float borda = pow(1. - n.z, 3.);
  vec3 final = cor * (.42 + .72 * difusa) + brilho * .55 + mix(cor, vec3(1.), .5) * borda * .14;
  // Sombra e brilho mais suaves ali, para o relevo não disputar com as letras
  final = mix(final, apoio, vCalma * .8);
  final = mix(final, fundo, vLonge * .75);
  float a = smoothstep(1., .82, r2);
  saida = vec4(final, a);
}`;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const entre = (a: number, b: number, t: number) => a + (b - a) * t;
const misturar = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return x.map((v, i) => entre(v, y[i]!, t)) as [number, number, number];
};
const css = (c: number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
const degrau = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Fundo e cor do texto acompanham as esferas. Funciona também sem WebGL. */
export function pintarPagina(cenas: Cena[], atual: number) {
  const i = Math.min(Math.max(0, Math.floor(atual)), Math.max(0, cenas.length - 2));
  const p = Math.min(1, Math.max(0, atual - i));
  const [a, b] = [cenas[i]!, cenas[Math.min(i + 1, cenas.length - 1)]!];
  const cor = degrau(0.3, 0.62, p);
  const fundo = misturar(a.fundo, b.fundo, cor);
  const { style } = document.documentElement;
  style.setProperty('--fundo', css(fundo));
  style.setProperty('--tinta', css(misturar(a.tinta, b.tinta, degrau(0.4, 0.55, p))));
  return { cor, fundo };
}

function matriz(l: Lugar): Mat4 {
  const t = new Transform();
  t.position.set(l.x ?? 0, l.y ?? 0, l.z ?? 0);
  t.rotation.set(l.rx ?? 0, l.ry ?? 0, l.rz ?? 0);
  t.scale.set(l.escala ?? 1);
  t.updateMatrixWorld();
  return t.worldMatrix;
}

export class Enxame {
  /** Para onde ir: 2.5 é o meio do caminho entre a cena 2 e a 3 */
  alvo = 0;
  atual = 0;
  /** Suavização por quadro; 1 = instantâneo */
  resposta = 0.085;
  /** Movimento reduzido: as formas não respiram sozinhas */
  parado = false;
  private cenas: Cena[] = [];
  private par = -1;
  private mouse = { x: 0, y: 0, f: 0, ax: 0, ay: 0, af: 0 };
  private relogio = 0;
  private emPe = false;
  private gl;
  private renderer;
  private camera;
  private geometria;
  private programa;
  private malha;
  private lento = 0;
  private dpr: number;
  private vista = [0, 0];
  private cheia = 1;

  constructor(readonly tela: HTMLCanvasElement) {
    this.dpr = Math.min(devicePixelRatio, innerWidth < 800 ? 2 : 1.75);
    this.renderer = new Renderer({ canvas: tela, alpha: true, antialias: true, dpr: this.dpr, powerPreference: 'high-performance', webgl: 2 });
    const gl = (this.gl = this.renderer.gl);
    if (!this.renderer.isWebgl2) throw new Error('Sem WebGL 2');
    gl.clearColor(0, 0, 0, 0);
    this.camera = new Camera(gl, { fov: 35, near: 0.5, far: 60 });
    const sorte = new Float32Array(TOTAL * 4).map(() => Math.random());
    const vivo = gl.DYNAMIC_DRAW;
    this.geometria = new Geometry(gl, {
      a0: { size: 4, data: new Float32Array(TOTAL * 4), usage: vivo },
      a1: { size: 4, data: new Float32Array(TOTAL * 4), usage: vivo },
      t0: { size: 1, data: new Float32Array(TOTAL), usage: vivo },
      t1: { size: 1, data: new Float32Array(TOTAL), usage: vivo },
      sorte: { size: 4, data: sorte },
    });
    const u = (value: unknown) => ({ value });
    this.programa = new Program(gl, {
      vertex: VERTICE,
      fragment: FRAGMENTO,
      uniforms: {
        m0: u(new Mat4()), m1: u(new Mat4()), progresso: u(0), tempo: u(0), altura: u(1), gesto0: u(0), gesto1: u(0), escala0: u(1), escala1: u(1),
        mouse: u([0, 0, 0]), alcance: u(80), aspecto: u([1, 1]), cor1a: u([0, 0, 0]), cor2a: u([0, 0, 0]), cor1b: u([0, 0, 0]), cor2b: u([0, 0, 0]), apoioa: u([0, 0, 0]), apoiob: u([0, 0, 0]),
        fundo: u([1, 1, 1]), mistura: u(0),
        zonas: u(new Array(ZONAS * 4).fill(9)), forcas: u(new Array(ZONAS).fill(0)),
      },
    });
    this.malha = new Mesh(gl, { mode: gl.POINTS, geometry: this.geometria, program: this.programa, frustumCulled: false });
    addEventListener('resize', () => this.medir());
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      this.mouse.ax = (e.clientX / innerWidth) * 2 - 1;
      this.mouse.ay = 1 - (e.clientY / innerHeight) * 2;
      this.mouse.af = 1;
    });
    document.addEventListener('pointerleave', () => (this.mouse.af = 0));
    this.medir();
  }

  /** Textos à vista, em pixels da janela, e quanto cada um apaga as esferas atrás dele (0 a 1) */
  respeitar(textos: { caixa: DOMRect; forca: number }[]) {
    const u = this.programa.uniforms;
    const [l, a] = [innerWidth, this.cheia];
    for (let i = 0; i < ZONAS; i++) {
      const t = textos[i];
      u.forcas.value[i] = t?.forca ?? 0;
      if (!t) continue;
      const c = t.caixa;
      u.zonas.value.splice(i * 4, 4, ((c.left + c.width / 2) / l) * 2 - 1, 1 - ((c.top + c.height / 2) / a) * 2, c.width / l, c.height / a);
    }
  }

  /** Altura da janela usada como régua da cena, em pixels */
  get altura() {
    return this.vista[1]!;
  }

  usar(cenas: Cena[]) {
    this.cenas = cenas;
    this.par = -1;
  }

  medir() {
    const [l, a] = [innerWidth, innerHeight];
    // No celular a barra do navegador muda a altura o tempo todo; só redimensiona quando importa
    if (this.vista[0] === l && Math.abs(this.vista[1]! - a) < 130 && l < 800) return;
    this.vista = [l, a];
    // A tela de desenho já nasce com a altura da página sem a barra; o centro da cena segue o da área visível
    const cheia = Math.max(a, this.gl.canvas.parentElement!.querySelector<HTMLElement>('#altura')?.offsetHeight ?? 0);
    this.cheia = cheia;
    this.renderer.setSize(l, cheia);
    this.camera.perspective({ aspect: l / cheia, fov: (2 * Math.atan((ALTURA_VISTA / 20) * (cheia / a)) * 180) / Math.PI });
    this.camera.projectionMatrix[9] = a / cheia - 1;
    this.emPe = l / a < 0.85;
    this.programa.uniforms.altura.value = cheia * this.renderer.dpr;
    // Alcance do mouse em pixels: o mesmo em qualquer tamanho de tela
    this.programa.uniforms.alcance.value = (a / 2 / 40) ** 2;
    this.programa.uniforms.aspecto.value = [l / a, 1];
    this.par = -1;
  }

  private carregar(i: number) {
    const u = this.programa.uniforms;
    const at = this.geometria.attributes;
    [this.cenas[i]!, this.cenas[Math.min(i + 1, this.cenas.length - 1)]!].forEach((cena, k) => {
      const lugar = (this.emPe && cena.celular) || cena.lugar;
      (at[`a${k}`]!.data as Float32Array).set(cena.forma.pos);
      (at[`t${k}`]!.data as Float32Array).set(cena.forma.tom);
      at[`a${k}`]!.needsUpdate = at[`t${k}`]!.needsUpdate = true;
      u[`m${k}`].value = matriz(lugar);
      u[`escala${k}`].value = lugar.escala ?? 1;
      u[`gesto${k}`].value = cena.forma.gesto;
      u[k ? 'cor1b' : 'cor1a'].value = rgb(cena.cor1);
      u[k ? 'cor2b' : 'cor2a'].value = rgb(cena.cor2);
      u[k ? 'apoiob' : 'apoioa'].value = rgb(cena.apoio);
    });
    this.par = i;
  }

  /** Chamado a cada quadro pelo relógio do GSAP */
  quadro(delta: number) {
    if (!this.cenas.length || document.hidden) return;
    const s = Math.min(delta, 50) / 1000;
    if (!this.parado) this.relogio += s;
    this.atual += (this.alvo - this.atual) * (1 - (1 - this.resposta) ** (s * 60));
    if (Math.abs(this.alvo - this.atual) < 0.0004) this.atual = this.alvo;

    const i = Math.min(Math.max(0, Math.floor(this.atual)), Math.max(0, this.cenas.length - 2));
    if (i !== this.par) this.carregar(i);
    const p = Math.min(1, Math.max(0, this.atual - i));

    const m = this.mouse;
    m.x += (m.ax - m.x) * 0.14;
    m.y += (m.ay - m.y) * 0.14;
    m.f += (m.af - m.f) * 0.07;

    const u = this.programa.uniforms;
    [this.cenas[i]!, this.cenas[Math.min(i + 1, this.cenas.length - 1)]!].forEach((cena, k) => {
      const lugar = (this.emPe && cena.celular) || cena.lugar;
      u[`m${k}`].value[13] = (lugar.y ?? 0) - ((cena.desvio?.() ?? 0) * ALTURA_VISTA) / this.vista[1]!;
    });
    const { cor, fundo } = pintarPagina(this.cenas, this.atual);
    u.progresso.value = p;
    u.tempo.value = this.relogio;
    u.mistura.value = cor;
    u.fundo.value = fundo;
    u.mouse.value = [m.x, m.y, m.f];

    this.camera.position.set(m.x * 0.35, m.y * 0.22, 10);
    this.camera.lookAt([0, 0, 0]);
    this.gl.enable(this.gl.SAMPLE_ALPHA_TO_COVERAGE);
    this.renderer.render({ scene: this.malha, camera: this.camera });
    this.poupar(delta);
  }

  /** Aparelho sofrendo por quase um segundo: baixa a resolução, nunca a quantidade de esferas */
  private poupar(delta: number) {
    this.lento = delta > 24 ? this.lento + 1 : Math.max(0, this.lento - 0.5);
    if (this.lento < 45 || this.dpr <= 1) return;
    this.lento = 0;
    this.dpr = Math.max(1, this.dpr - 0.35);
    this.renderer.dpr = this.dpr;
    this.vista = [0, 0];
    this.medir();
  }
}
