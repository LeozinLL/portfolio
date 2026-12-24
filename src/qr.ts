import qrcode from 'qrcode-generator';

export const LINKEDIN = 'https://www.linkedin.com/in/leonardollr';

const codigo = qrcode(0, 'L');
codigo.addData(LINKEDIN);
codigo.make();
const n = codigo.getModuleCount();

/** QR Code do LinkedIn em zeros e uns, uma linha por barra. É gerado no build; o navegador só lê. */
export const matriz = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (codigo.isDark(y, x) ? '1' : '0')).join('')).join('/');
