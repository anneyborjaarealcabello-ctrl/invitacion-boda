/**
 * Prueba 3D · texturas generadas por código (sin descargas).
 * Cada material se describe con mapas como en un estudio de render:
 *  - color (albedo): el color del material sin luz;
 *  - relieve (normal map): las microsombras de la fibra, de la impresión o del sello;
 *  - recorte (alpha): la silueta de piezas planas como la solapa.
 * La luz de la escena hace el resto: por eso el relieve se ve solo con luz rasante, como en la realidad.
 */
import * as THREE from "three";

// ── ruido determinista (mismo resultado en cada carga) ──────────────────

function aleatorio(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Ruido de valor en mosaico (se repite sin costuras) con varias octavas */
function campoRuido(n: number, octavas: number, semilla: number, estiramiento = 1) {
  const r = aleatorio(semilla);
  const campo = new Float32Array(n * n);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octavas; o++) {
    const celdas = 4 << o;
    const rejilla = new Float32Array((celdas + 1) * (celdas + 1));
    for (let i = 0; i < rejilla.length; i++) rejilla[i] = r();
    for (let j = 0; j <= celdas; j++) rejilla[celdas * (celdas + 1) + j] = rejilla[j]!;
    for (let i = 0; i <= celdas; i++) rejilla[i * (celdas + 1) + celdas] = rejilla[i * (celdas + 1)]!;
    for (let y = 0; y < n; y++) {
      const fy = ((y / n) * celdas) / estiramiento;
      const y0 = Math.floor(fy) % celdas;
      const ty = fy - Math.floor(fy);
      const sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < n; x++) {
        const fx = (x / n) * celdas;
        const x0 = Math.floor(fx);
        const tx = fx - x0;
        const sx = tx * tx * (3 - 2 * tx);
        const a = rejilla[y0 * (celdas + 1) + x0]!;
        const b = rejilla[y0 * (celdas + 1) + x0 + 1]!;
        const c = rejilla[(y0 + 1) * (celdas + 1) + x0]!;
        const d = rejilla[(y0 + 1) * (celdas + 1) + x0 + 1]!;
        campo[y * n + x]! += (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < campo.length; i++) campo[i]! /= total;
  return campo;
}

function lienzo(ancho: number, alto = ancho) {
  const c = document.createElement("canvas");
  c.width = ancho;
  c.height = alto;
  return c;
}

/** Mapa de relieve (normal map) a partir de un campo de alturas */
function normalesDesdeAlturas(alturas: Float32Array | Uint8ClampedArray, ancho: number, alto: number, fuerza: number, paso = 1) {
  const c = lienzo(ancho, alto);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(ancho, alto);
  const h = (x: number, y: number) => alturas[(((y + alto) % alto) * ancho + ((x + ancho) % ancho)) * paso]! / (paso === 4 ? 255 : 1);
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < ancho; x++) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * fuerza;
      const dy = (h(x, y + 1) - h(x, y - 1)) * fuerza;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * ancho + x) * 4;
      img.data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

function textura(c: HTMLCanvasElement, color = false, repetir = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repetir !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repetir, repetir);
  }
  return t;
}

// ── papel de algodón ────────────────────────────────────────────────────

/** Papel de algodón actual: liso, mate, con fibra muy fina (no envejecido) */
export function papelAlgodon(tono: [number, number, number]) {
  const n = 512;
  const fibra = campoRuido(n, 6, 11);
  const nube = campoRuido(n, 3, 29);
  const c = lienzo(n);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = (fibra[i]! - 0.5) * 6 + (nube[i]! - 0.5) * 5;
    img.data[i * 4] = tono[0] + v;
    img.data[i * 4 + 1] = tono[1] + v;
    img.data[i * 4 + 2] = tono[2] + v * 0.9;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const alturas = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) alturas[i] = fibra[i]! * 0.7 + nube[i]! * 0.3;
  return { color: textura(c, true, 2), relieve: textura(normalesDesdeAlturas(alturas, n, n, 2.2), false, 2) };
}

/** Forro: papel teñido con trama de lino muy fina */
export function forroLino(tono: [number, number, number]) {
  const n = 512;
  const ruido = campoRuido(n, 5, 41);
  const c = lienzo(n);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(n, n);
  const alturas = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const trama = (Math.sin((x / n) * Math.PI * 2 * 140) * 0.5 + 0.5) * 0.5 + (Math.sin((y / n) * Math.PI * 2 * 140) * 0.5 + 0.5) * 0.5;
      const v = (ruido[i]! - 0.5) * 10 + (trama - 0.5) * 6;
      img.data[i * 4] = tono[0] + v;
      img.data[i * 4 + 1] = tono[1] + v;
      img.data[i * 4 + 2] = tono[2] + v;
      img.data[i * 4 + 3] = 255;
      alturas[i] = trama * 0.6 + ruido[i]! * 0.4;
    }
  ctx.putImageData(img, 0, 0);
  return { color: textura(c, true, 1.5), relieve: textura(normalesDesdeAlturas(alturas, n, n, 3), false, 1.5) };
}

/** Superficie de la mesa: lino marfil muy claro, mate (luz de mañana) */
export function mesaPiedra() {
  const n = 512;
  const r1 = campoRuido(n, 6, 77);
  const r2 = campoRuido(n, 3, 91);
  const c = lienzo(n);
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = (r1[i]! - 0.5) * 10 + (r2[i]! - 0.5) * 14;
    img.data[i * 4] = 236 + v * 0.7;
    img.data[i * 4 + 1] = 231 + v * 0.7;
    img.data[i * 4 + 2] = 222 + v * 0.7;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const alt = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) alt[i] = r1[i]!;
  return { color: textura(c, true, 3), relieve: textura(normalesDesdeAlturas(alt, n, n, 1.2), false, 3) };
}

// ── siluetas ────────────────────────────────────────────────────────────

/** Recorte de la solapa: triángulo con la punta redondeada (u: 0→1 ancho; v: 1 bisagra → 0 punta) */
export function siluetaSolapa(proporcionPunta = 0.11) {
  const w = 512;
  const h = 512;
  const c = lienzo(w, h);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff";
  const r = w * proporcionPunta;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(w - 1, 0);
  // los lados bajan hasta casi la punta y se redondean
  ctx.lineTo(w / 2 + r * 0.9, h - r * 1.05);
  ctx.quadraticCurveTo(w / 2, h - 2, w / 2 - r * 0.9, h - r * 1.05);
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// ── tarjeta impresa en relieve (letterpress) ─────────────────────────────

export interface TextosTarjeta {
  antes: string;
  nombreA: string;
  nombreB: string;
  fecha: string;
  lugar: string;
}

/** Cara de la tarjeta: tinta y relieve hundido de la impresión, en alta resolución */
export async function caraTarjeta(textos: TextosTarjeta) {
  const ancho = 1024;
  const alto = Math.round(ancho * 1.414);
  await Promise.all([
    document.fonts.load('500 120px "Cormorant Garamond"'),
    document.fonts.load('italic 400 80px "Cormorant Garamond"'),
    document.fonts.load('600 40px "Nunito Sans"'),
  ]);
  // la misma composición se dibuja dos veces: en color (tinta) y en alturas (relieve)
  const dibujar = (ctx: CanvasRenderingContext2D, tinta: string, fondo: string | null) => {
    if (fondo) {
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, ancho, alto);
    }
    ctx.fillStyle = tinta;
    ctx.strokeStyle = tinta;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // filete hundido a sangre (sin tinta en la versión de color)
    ctx.lineWidth = 3;
    ctx.font = '600 30px "Nunito Sans"';
    const espaciado = (t: string, y: number, sep: number) => {
      const letras = [...t];
      const anchoTotal = letras.reduce((s, l) => s + ctx.measureText(l).width + sep, -sep);
      let x = ancho / 2 - anchoTotal / 2;
      ctx.textAlign = "left";
      for (const l of letras) {
        ctx.fillText(l, x, y);
        x += ctx.measureText(l).width + sep;
      }
      ctx.textAlign = "center";
    };
    espaciado(textos.antes.toUpperCase(), alto * 0.27, 9);
    ctx.font = '500 132px "Cormorant Garamond"';
    espaciado(textos.nombreA.toUpperCase(), alto * 0.4, 14);
    ctx.font = 'italic 400 110px "Cormorant Garamond"';
    ctx.fillText("&", ancho / 2, alto * 0.488);
    ctx.font = '500 132px "Cormorant Garamond"';
    espaciado(textos.nombreB.toUpperCase(), alto * 0.575, 14);
    ctx.font = 'italic 400 46px "Cormorant Garamond"';
    ctx.fillText(textos.fecha, ancho / 2, alto * 0.7);
    ctx.font = '600 28px "Nunito Sans"';
    espaciado(textos.lugar.toUpperCase(), alto * 0.75, 12);
  };

  const color = lienzo(ancho, alto);
  const cc = color.getContext("2d")!;
  const ruido = campoRuido(512, 5, 13);
  cc.fillStyle = "#f6f2ea";
  cc.fillRect(0, 0, ancho, alto);
  const grano = cc.getImageData(0, 0, ancho, alto);
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < ancho; x++) {
      const v = (ruido[(y % 512) * 512 + (x % 512)]! - 0.5) * 7;
      const i = (y * ancho + x) * 4;
      grano.data[i] = grano.data[i]! + v;
      grano.data[i + 1] = grano.data[i + 1]! + v;
      grano.data[i + 2] = grano.data[i + 2]! + v;
    }
  cc.putImageData(grano, 0, 0);
  dibujar(cc, "#3a332e", null);

  // alturas: papel a 1 y lo impreso hundido; un desenfoque suaviza el borde como la presión real
  const alt = lienzo(ancho, alto);
  const ac = alt.getContext("2d")!;
  ac.fillStyle = "#fff";
  ac.fillRect(0, 0, ancho, alto);
  ac.filter = "blur(2.2px)";
  dibujar(ac, "#000", null);
  // filete hundido sin tinta (relieve en seco)
  ac.lineWidth = 6;
  ac.strokeStyle = "#202020";
  ac.strokeRect(ancho * 0.06, alto * 0.06, ancho * 0.88, alto * 0.88);
  ac.filter = "none";
  const datos = ac.getImageData(0, 0, ancho, alto).data;
  const relieve = normalesDesdeAlturas(datos, ancho, alto, 5, 4);
  return { color: textura(color, true), relieve: textura(relieve) };
}

/**
 * Cara de tarjeta a partir de un lienzo ya dibujado (p. ej. una de las tarjetas A–D en su estado
 * inicial). Se le suma el grano del papel y un relieve de fibra muy suave, como a la tarjeta impresa.
 */
/**
 * `oro` (opcional, mismo tamaño): máscara blanca de lo estampado en oro. Esas zonas se vuelven
 * metálicas y pulidas (brillan al moverse la tarjeta) y quedan algo en relieve, como el foil real.
 * `relieve` (opcional): máscara de lo estampado en seco; el papel se hunde ahí, sin tinta.
 */
export function caraDesdeLienzo(origen: HTMLCanvasElement, oro?: HTMLCanvasElement, relieve?: HTMLCanvasElement) {
  const ancho = origen.width;
  const alto = origen.height;
  const color = lienzo(ancho, alto);
  const cc = color.getContext("2d")!;
  cc.drawImage(origen, 0, 0);
  const ruido = campoRuido(512, 5, 13);
  const img = cc.getImageData(0, 0, ancho, alto);
  const mascara = oro?.getContext("2d")!.getImageData(0, 0, ancho, alto).data;
  const seco = relieve?.getContext("2d")!.getImageData(0, 0, ancho, alto).data;
  const alturas = new Float32Array(ancho * alto);
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < ancho; x++) {
      const r = ruido[(y % 512) * 512 + (x % 512)]!;
      const m = mascara ? mascara[(y * ancho + x) * 4]! / 255 : 0;
      const v = (r - 0.5) * 7 * (1 - m);
      const i = (y * ancho + x) * 4;
      img.data[i] = img.data[i]! + v;
      img.data[i + 1] = img.data[i + 1]! + v;
      img.data[i + 2] = img.data[i + 2]! + v;
      const hundido = seco ? seco[(y * ancho + x) * 4]! / 255 : 0;
      alturas[y * ancho + x] = r * (1 - m * 0.7) + m * 1.4 - hundido * 1.6;
    }
  cc.putImageData(img, 0, 0);
  let metal: THREE.CanvasTexture | undefined;
  if (mascara) {
    // canal verde: rugosidad (papel mate, oro pulido); canal azul: metalicidad
    const mc = lienzo(ancho, alto);
    const mx = mc.getContext("2d")!;
    const md = mx.createImageData(ancho, alto);
    for (let i = 0; i < ancho * alto; i++) {
      const m = mascara[i * 4]! / 255;
      md.data[i * 4 + 1] = (0.86 - m * 0.48) * 255;
      md.data[i * 4 + 2] = m * 255;
      md.data[i * 4 + 3] = 255;
    }
    mx.putImageData(md, 0, 0);
    metal = textura(mc);
  }
  return { color: textura(color, true), relieve: textura(normalesDesdeAlturas(alturas, ancho, alto, 1.2)), metal };
}

// ── lacre ───────────────────────────────────────────────────────────────

/**
 * Lacre de cera: borde irregular derramado, cúpula baja y un sello estampado con aro e iniciales.
 * Devuelve alturas (para desplazar la malla), relieve fino y recorte.
 */
export async function lacre(iniciales: string) {
  const n = 512;
  await document.fonts.load('italic 500 160px "Cormorant Garamond"');
  const r = aleatorio(7);
  // borde: radio que varía suavemente alrededor (cera derramada)
  const lobulos = Array.from({ length: 7 }, () => ({ f: 2 + Math.floor(r() * 4), a: 0.004 + r() * 0.011, p: r() * Math.PI * 2 }));
  const radio = (ang: number) => 0.44 + lobulos.reduce((s, l) => s + Math.sin(ang * l.f + l.p) * l.a, 0);

  const alt = lienzo(n);
  const ctx = alt.getContext("2d")!;
  const img = ctx.createImageData(n, n);
  const forma = lienzo(n);
  const fctx = forma.getContext("2d")!;
  const fimg = fctx.createImageData(n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = x / n - 0.5;
      const dy = y / n - 0.5;
      const d = Math.hypot(dx, dy);
      const rb = radio(Math.atan2(dy, dx));
      const borde = Math.max(0, Math.min(1, (rb - d) / 0.05));
      // cúpula baja con labio en el borde; el centro, estampado, es plano y algo más bajo
      let h = Math.pow(borde, 0.6) * 0.75;
      if (d < 0.3) h = 0.62;
      else if (d < 0.33) h = 0.62 + ((d - 0.3) / 0.03) * 0.25; // labio interior del sello
      const i = (y * n + x) * 4;
      const v = Math.round(h * 255);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
      const a = borde > 0.02 ? 255 : 0;
      fimg.data[i] = fimg.data[i + 1] = fimg.data[i + 2] = a;
      fimg.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  fctx.putImageData(fimg, 0, 0);
  // aro y monograma hundidos en el área estampada
  ctx.strokeStyle = "rgb(120,120,120)";
  ctx.lineWidth = 7;
  ctx.filter = "blur(1.5px)";
  ctx.beginPath();
  ctx.arc(n / 2, n / 2, n * 0.255, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgb(105,105,105)";
  ctx.font = 'italic 500 150px "Cormorant Garamond"';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(iniciales, n / 2, n / 2 + 8);
  ctx.filter = "none";
  const datos = ctx.getImageData(0, 0, n, n).data;
  const alturas = new THREE.CanvasTexture(alt);
  alturas.colorSpace = THREE.NoColorSpace;
  const recorte = new THREE.CanvasTexture(forma);
  recorte.colorSpace = THREE.NoColorSpace;
  return { alturas, relieve: textura(normalesDesdeAlturas(datos, n, n, 9, 4)), recorte };
}
