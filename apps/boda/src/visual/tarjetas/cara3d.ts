/**
 * Tarjetas · la cara de la tarjeta que sale del sobre 3D, dibujada en un lienzo con la MISMA
 * composición que la tarjeta de la página (tarjetas.tsx), para que el paso de una a otra no se note:
 *
 *  A · marfil, la foto con bordes de pincel sobre una aguada azul, los nombres escalonados y la
 *      fecha compuesta (SÁBADO | 26 | JUNIO 2027) entre filetes de oro;
 *  B · relieve en seco: orla y monograma gigante hundidos en el papel, medalla de oro, nombres y fecha;
 *  C · papel con aguadas azules de acuarela, la foto en una ventana en arco, varas de flores azules y los nombres;
 *  D · la tarjeta cubierta por la vitela (los nombres se adivinan debajo), con la faja y el sello de oro.
 *
 * Además del color, devuelve dos máscaras que la escena 3D convierte en materia:
 *  - `oro`: lo estampado en pan de oro (metal pulido que destella al moverse la tarjeta);
 *  - `relieve`: lo estampado en seco (el papel se hunde y la luz rasante lo dibuja).
 */
import { FAJAS, PAPELES, fechaCorta, fechaLarga, monograma, partesFecha, type Personalizacion } from "./estado";
import { urlVara } from "../flores";
import { FUENTES, cargarFuente } from "./fuentes";

/** Velo sobre la foto de A cuando la tarjeta empieza su animación en la página */
export const VELO_SOBRE = 0.62;

const ANCHO = 1024;
const ALTO = Math.round(ANCHO * 1.414);
/** 1 cqw de la tarjeta de la página, en píxeles del lienzo */
const CQW = ANCHO / 100;

const METALES: Record<Personalizacion["acabado"], [string, string, string]> = {
  champan: ["#8a6a36", "#d9c08a", "#fff6dc"],
  oroRosa: ["#87554a", "#d8ab9b", "#fff1ea"],
  plata: ["#6f7275", "#c3c6c9", "#ffffff"],
  oroViejo: ["#6b4f22", "#bf9d5a", "#f6e6b8"],
};

type Ctx = CanvasRenderingContext2D;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) || 0) as [number, number, number];
const rgba = (hex: string, a: number) => `rgba(${rgb(hex).join(",")},${a})`;
/** Mezcla dos colores (#rrggbb): `t` = proporción del segundo */
const mezclar = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i]! - v) * t)).join(",")})`;
};

interface Linea {
  texto: string;
  /** centro vertical */
  y: number;
  /** tamaño en cqw (como en la página) */
  u: number;
  familia: string;
  color: string | CanvasGradient;
  cursiva?: boolean;
  /** espaciado en em */
  espaciado?: number;
  mayusculas?: boolean;
  x?: number;
  alinear?: CanvasTextAlign;
  anchoMax?: number;
  alfa?: number;
  /** halo del color del papel alrededor de las letras (para leerse sobre la foto) */
  halo?: string;
  sombra?: string;
  /** engrosa un poco el trazo: la letra pequeña se lee igual de nítida al reducirse en la escena 3D */
  grueso?: boolean;
}

function fuente(x: Ctx, px: number, familia: string, cursiva = false, espaciado = 0) {
  x.font = `${cursiva ? "italic " : ""}400 ${px}px ${familia}`;
  if ("letterSpacing" in x) (x as Ctx & { letterSpacing: string }).letterSpacing = `${espaciado * px}px`;
}

/** Escribe una línea; si no cabe en `anchoMax`, reduce el cuerpo (como «Ajustado» en la página) */
function escribir(x: Ctx, l: Linea) {
  const texto = l.mayusculas ? l.texto.toUpperCase() : l.texto;
  if (!texto.trim()) return;
  let px = l.u * CQW;
  fuente(x, px, l.familia, l.cursiva, l.espaciado);
  const max = l.anchoMax ?? ANCHO * 0.84;
  const ancho = x.measureText(texto).width;
  if (ancho > max) {
    px *= max / ancho;
    fuente(x, px, l.familia, l.cursiva, l.espaciado);
  }
  x.save();
  x.globalAlpha = l.alfa ?? 1;
  x.fillStyle = l.color;
  x.textAlign = l.alinear ?? "center";
  x.textBaseline = "middle";
  const px0 = l.x ?? ANCHO / 2;
  if (l.halo) {
    x.shadowColor = l.halo;
    x.shadowBlur = 4 * CQW;
    x.fillText(texto, px0, l.y);
    x.shadowBlur = 1.5 * CQW;
    x.fillText(texto, px0, l.y);
  }
  if (l.sombra) {
    x.shadowColor = l.sombra;
    x.shadowBlur = 1.2 * CQW;
    x.shadowOffsetY = 0.15 * CQW;
  }
  x.fillText(texto, px0, l.y);
  if (l.grueso) {
    x.strokeStyle = l.color;
    x.lineWidth = px * 0.045;
    x.lineJoin = "round";
    x.strokeText(texto, px0, l.y);
  }
  x.restore();
}

/** Foto ajustada a un rectángulo (como `object-fit: cover`, con el encuadre y el zoom elegidos) */
async function dibujarFoto(x: Ctx, p: Personalizacion, r: { x: number; y: number; w: number; h: number }) {
  const f = p.foto;
  if (!f) return false;
  try {
    const img = new Image();
    // publicada, la foto llega del almacenamiento en internet: pedirla con CORS para poder pintarla en 3D
    img.crossOrigin = "anonymous";
    img.src = `/archivos/${f.clave}-1600.webp`;
    try {
      await img.decode();
    } catch {
      img.src = `/archivos/${f.clave}-800.webp`;
      await img.decode();
    }
    const escala = Math.max(r.w / img.width, r.h / img.height) * f.zoom;
    const dw = img.width * escala;
    const dh = img.height * escala;
    x.drawImage(img, r.x + (r.w - dw) * (f.x / 100), r.y + (r.h - dh) * (f.y / 100), dw, dh);
    return true;
  } catch {
    return false;
  }
}

/** Imagen (SVG o foto) lista para dibujar en el lienzo */
async function imagen(src: string) {
  const i = new Image();
  i.src = src;
  await i.decode();
  return i;
}

/** Borde de pincel para la foto de A: el mismo dibujo que la máscara CSS de la tarjeta de la página */
const MASCARA_PINCEL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400' preserveAspectRatio='none'><filter id='b' x='-5%' y='-5%' width='110%' height='110%'><feTurbulence type='fractalNoise' baseFrequency='0.035' numOctaves='3' seed='5'/><feDisplacementMap in='SourceGraphic' scale='16'/><feGaussianBlur stdDeviation='1.6'/></filter><rect x='10' y='10' width='380' height='380' fill='white' filter='url(#b)'/></svg>")}`;

/** Aguada azul de acuarela en un óvalo de bordes irregulares */
async function aguada(x: CanvasRenderingContext2D, ax: number, ay: number, aw: number, ah: number) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'><defs><radialGradient id='g'><stop offset='0' stop-color='rgb(150,180,210)' stop-opacity='0.45'/><stop offset='0.6' stop-color='rgb(170,196,222)' stop-opacity='0.22'/><stop offset='1' stop-color='rgb(170,196,222)' stop-opacity='0'/></radialGradient><filter id='a'><feTurbulence type='fractalNoise' baseFrequency='.02' numOctaves='3' seed='2'/><feDisplacementMap in='SourceGraphic' scale='40'/></filter></defs><ellipse cx='200' cy='200' rx='196' ry='196' fill='url(#g)' filter='url(#a)'/></svg>`;
  x.drawImage(await imagen(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`), ax, ay, aw, ah);
}

function lienzo() {
  const c = document.createElement("canvas");
  c.width = ANCHO;
  c.height = ALTO;
  return c;
}

/**
 * La tarjeta elegida, terminada, para imprimirla en la tarjeta 3D que sale del sobre: con las
 * letras, tamaños, tinta, foto, papel, faja y acabados que los novios han elegido en el editor.
 */
export async function caraTerminada(p: Personalizacion): Promise<HTMLCanvasElement & { oro?: HTMLCanvasElement; relieve?: HTMLCanvasElement }> {
  const n = FUENTES[p.fuenteNombres];
  const t = FUENTES[p.fuenteTexto];
  await Promise.all([
    cargarFuente(p.fuenteNombres),
    cargarFuente(p.fuenteTexto),
    document.fonts.load(`italic 400 40px ${t.familia}`).catch(() => undefined),
    document.fonts.load(`400 40px "Cormorant Garamond"`).catch(() => undefined),
  ]);
  const c: HTMLCanvasElement & { oro?: HTMLCanvasElement; relieve?: HTMLCanvasElement } = lienzo();
  const x = c.getContext("2d")!;
  const oro = lienzo();
  const mo = oro.getContext("2d")!;
  const relieve = lienzo();
  const mr = relieve.getContext("2d")!;
  c.oro = oro;
  c.relieve = relieve;
  const W = ANCHO;
  const H = ALTO;
  const tinta = p.tinta;
  const caligrafia = n.tipo === "caligrafia";
  const escalaN = n.escala * p.tamano;
  const espN = n.espaciado + p.espaciado;
  const versalitasTexto = !t.textoCursiva;

  // ── pan de oro: cada trazo va a la tarjeta (degradado) y a la máscara de metal (blanco) ──
  const [oscuro, medio, claro] = METALES[p.acabado];
  const pan = x.createLinearGradient(0, 0, W, H);
  [oscuro, medio, claro, medio, oscuro, medio, claro, medio].forEach((col, i, a) => pan.addColorStop(i / (a.length - 1), col));
  const enOro = (dibujar: (k: Ctx, relleno: string | CanvasGradient) => void) => {
    for (const [k, relleno] of [
      [x, pan],
      [mo, "#fff"],
    ] as const) {
      k.save();
      dibujar(k, relleno);
      k.restore();
    }
  };

  // ── textos con los mismos estilos que la página (estiloTexto / estiloNombres / estiloConector) ──
  const versal = (texto: string, y: number, escala = 1, extra: Partial<Linea> = {}) =>
    escribir(x, { texto, y, u: 2.7 * escala * (t.id === "tenor" ? 0.9 : 1), familia: t.familia, color: tinta, espaciado: 0.34, mayusculas: true, alfa: 0.95, grueso: true, ...extra });
  const fechaLinea = (y: number, escala = 1) =>
    escribir(x, { texto: fechaLarga(p.fecha), y, u: (versalitasTexto ? 2.7 : 4.5) * escala, familia: t.familia, color: tinta, cursiva: !versalitasTexto, espaciado: versalitasTexto ? 0.34 : 0.02, mayusculas: versalitasTexto, alfa: 0.95, grueso: true });
  const nombre = (texto: string, y: number, base: number, extra: Partial<Linea> = {}) =>
    escribir(x, { texto, y, u: base * escalaN, familia: n.familia, color: tinta, espaciado: espN, mayusculas: n.mayusculas, anchoMax: W * 0.8, ...extra });
  const altoNombre = (base: number) => base * escalaN * CQW * (caligrafia ? 1.15 : 1.05);
  const tamConector = (base: number) => base * (caligrafia ? n.escala * 0.8 : 0.55) * p.tamano;
  const conector = (y: number, base: number, escala = 1) =>
    enOro((k, relleno) => escribir(k, { texto: p.conector, y, u: tamConector(base) * escala, familia: caligrafia ? n.familia : t.familia, cursiva: !caligrafia, color: relleno, anchoMax: W * 0.6 }));

  /** Filete de oro a (mx, my) del borde, y una segunda línea fina si `doble` */
  const filete = (mx: number, my: number, doble = false) =>
    enOro((k, relleno) => {
      k.strokeStyle = relleno;
      k.lineWidth = 0.32 * CQW;
      k.strokeRect(mx, my, W - 2 * mx, H - 2 * my);
      if (doble) {
        const g = 1.8 * CQW;
        k.globalAlpha = 0.75;
        k.lineWidth = 0.15 * CQW;
        k.strokeRect(mx + g, my + g, W - 2 * (mx + g), H - 2 * (my + g));
      }
    });

  /** «SÁBADO | 26 | JUNIO 2027»: el día protagonista entre dos filetes de oro, centrada en `cy` */
  const fechaPartida = (cy: number, escala = 1) => {
    const f = partesFecha(p.fecha);
    const uLado = 2.7 * 0.92 * escala;
    const uDia = 11 * escala;
    const hueco = 3 * CQW;
    fuente(x, uDia * CQW, t.familia);
    const anchoDia = x.measureText(f.num).width;
    const xIzq = W / 2 - anchoDia / 2 - hueco;
    const xDer = W / 2 + anchoDia / 2 + hueco;
    const lado = { u: uLado, familia: t.familia, color: tinta, espaciado: 0.34, mayusculas: true, alfa: 0.95, grueso: true };
    escribir(x, { ...lado, texto: f.semana, y: cy, x: xIzq - hueco, alinear: "right" });
    escribir(x, { ...lado, texto: f.mes, y: cy - uLado * CQW * 0.62, x: xDer + hueco, alinear: "left" });
    escribir(x, { ...lado, texto: f.anio, y: cy + uLado * CQW * 0.62, x: xDer + hueco, alinear: "left" });
    escribir(x, { texto: f.num, y: cy + uDia * CQW * 0.04, u: uDia, familia: t.familia, color: tinta });
    enOro((k, relleno) => {
      k.fillStyle = relleno;
      for (const xr of [xIzq, xDer]) k.fillRect(xr - 0.15 * CQW, cy - 4.5 * escala * CQW, 0.3 * CQW, 9 * escala * CQW);
    });
  };

  if (p.tarjeta === "A") {
    // marfil, aguada azul detrás y la foto con bordes de pincel (como la máscara CSS de la página)
    const papelA = "#f8f4ed";
    x.fillStyle = papelA;
    x.fillRect(0, 0, W, H);
    await aguada(x, W * 0.02, H * 0.34, W * 0.62, H * 0.34);
    const r = { x: W * 0.08, y: H * 0.09, w: W * 0.84, h: H * 0.51 };
    const foto = lienzo();
    const fx = foto.getContext("2d")!;
    fx.fillStyle = "#e8e1d6";
    fx.fillRect(r.x, r.y, r.w, r.h);
    await dibujarFoto(fx, p, r);
    fx.globalCompositeOperation = "destination-in";
    fx.drawImage(await imagen(MASCARA_PINCEL), r.x, r.y, r.w, r.h);
    x.drawImage(foto, 0, 0);

    filete(W * 0.032, H * 0.032);
    versal(p.frase, H * 0.044 + 1.8 * CQW, 0.95);
    // nombres escalonados: A a la izquierda, B a la derecha, el conector en oro entre los dos
    const base = caligrafia ? 15 : 13;
    const hN = altoNombre(base);
    const yA = H * 0.62 + hN / 2;
    const yB = yA + hN - 3.5 * CQW;
    const izq = W * 0.06 + 2 * CQW;
    nombre(p.nombreA, yA, base, { x: izq, alinear: "left", anchoMax: W * 0.76, halo: papelA });
    nombre(p.nombreB, yB, base, { x: W - izq, alinear: "right", anchoMax: W * 0.76, halo: papelA });
    conector(H * 0.62 + (yB + hN / 2 - H * 0.62) * 0.46, base, 1.05 * 1.5);
    fechaPartida(H * 0.89 - 5.5 * CQW);
    versal(p.lugar, H * 0.938 - 1.8 * CQW, 0.95);
  } else if (p.tarjeta === "B") {
    x.fillStyle = "#f3eee4";
    x.fillRect(0, 0, W, H);
    const brillo = x.createRadialGradient(W * 0.6, H * 0.4, 0, W * 0.6, H * 0.4, W * 1.1);
    brillo.addColorStop(0, "rgba(255,252,244,0.7)");
    brillo.addColorStop(0.6, "rgba(255,252,244,0)");
    x.fillStyle = brillo;
    x.fillRect(0, 0, W, H);
    // orla en seco
    mr.strokeStyle = "#fff";
    mr.lineWidth = 0.5 * CQW;
    mr.strokeRect(W * 0.055, H * 0.055, W * 0.89, H * 0.89);
    filete(W * 0.075, H * 0.075, true);
    // monograma gigante en seco (solo relieve y una sombra mínima de tono)
    const mono = monograma(p);
    const uMono = (caligrafia ? 64 * n.escala : 46) * Math.min(1, 2.2 / Math.max(2, mono.length));
    escribir(x, { texto: mono, y: H * 0.47, u: uMono, familia: n.familia, color: "rgba(120,95,55,0.05)", mayusculas: n.mayusculas, anchoMax: W * 0.95 });
    escribir(mr, { texto: mono, y: H * 0.47, u: uMono, familia: n.familia, color: "#fff", mayusculas: n.mayusculas, anchoMax: W * 0.95 });
    // medalla: aro en seco y monograma pequeño en oro
    const cyM = H * 0.095 + 7.5 * CQW;
    mr.lineWidth = 0.45 * CQW;
    mr.beginPath();
    mr.arc(W / 2, cyM, 7.5 * CQW * 0.72, 0, Math.PI * 2);
    mr.stroke();
    enOro((k, relleno) => escribir(k, { texto: mono, y: cyM, u: ((caligrafia ? 9 * n.escala : 6) * 2.2) / Math.max(2.2, mono.length), familia: n.familia, color: relleno, mayusculas: n.mayusculas, espaciado: caligrafia ? -0.04 : 0.06 }));
    // columna de textos centrada entre el 20 % y el 89 %
    const base = caligrafia ? 14 : 15;
    const hN = altoNombre(base);
    const hY = tamConector(base) * 0.95 * CQW * 1.6 + 2 * CQW;
    const bloques = [3.7 * CQW + 3 * CQW, hN, hY, hN, 9 * CQW + 11 * CQW + 3 * CQW, 3.7 * CQW];
    let y = H * 0.2 + (H * 0.69 - bloques.reduce((a, b) => a + b, 0)) / 2;
    versal(p.frase, y + 1.85 * CQW, 0.95);
    y += bloques[0]!;
    nombre(p.nombreA, y + hN / 2, base, { anchoMax: W * 0.78 * 0.78 });
    y += hN;
    conector(y + hY / 2, base, 0.95 * 1.6);
    y += hY;
    nombre(p.nombreB, y + hN / 2, base, { anchoMax: W * 0.78 * 0.78 });
    y += hN;
    fechaPartida(y + 9 * CQW + 5.5 * CQW * 0.95, 0.95);
    y += bloques[4]!;
    versal(p.lugar, y + 1.85 * CQW, 0.95);
  } else if (p.tarjeta === "C") {
    const papel = PAPELES.find((q) => q.id === p.papel)?.color ?? "#e9d6cf";
    x.fillStyle = papel;
    x.fillRect(0, 0, W, H);
    // aguadas de acuarela: manchas superpuestas de tinte, más densas en las esquinas
    const mancha = (cx: number, cy: number, r: number, color: string) => {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    };
    for (const [cx, cy, r, a] of [
      [0.02, 0.02, 0.5, 0.3],
      [0.12, 0.08, 0.32, 0.16],
      [0.98, 0.98, 0.45, 0.26],
      [0.86, 0.92, 0.28, 0.14],
    ] as const)
      mancha(W * cx, H * cy, W * r, `rgba(140,172,204,${a})`);
    mancha(W * 0.94, H * 0.1, W * 0.3, "rgba(255,255,255,0.35)");
    // vara pequeña arriba a la derecha (girada), detrás del arco
    const flor2 = await imagen(urlVara(9, { flores: 14, hojas: 1 }));
    x.save();
    x.globalAlpha = 0.9;
    x.translate(W * 0.99, H * 0.01);
    x.scale(-1, 1);
    x.drawImage(flor2, 0, 0, W * 0.2, W * 0.2 * 2.1);
    x.restore();
    // ventana en arco
    const ax = W * 0.21;
    const aw = W * 0.58;
    const ay = H * 0.07;
    const ah = H * 0.43;
    const arco = (k: Ctx, m: number) => {
      const r = aw / 2 + m;
      k.beginPath();
      k.moveTo(ax - m, ay + ah + m);
      k.lineTo(ax - m, ay + r - m);
      k.arc(W / 2, ay + r - m, r, Math.PI, 0);
      k.lineTo(ax + aw + m, ay + ah + m);
      k.closePath();
    };
    x.save();
    arco(x, 0);
    x.clip();
    x.fillStyle = mezclar(papel, tinta, 0.08);
    x.fillRect(ax, ay, aw, ah);
    const hay = await dibujarFoto(x, p, { x: ax, y: ay, w: aw, h: ah });
    x.restore();
    if (!hay) {
      const mono = monograma(p);
      enOro((k, relleno) => escribir(k, { texto: mono, y: ay + ah * 0.55, u: 24, familia: n.familia, color: relleno, mayusculas: n.mayusculas, anchoMax: aw * 0.8 }));
    }
    x.save();
    arco(x, 2.2 * CQW);
    x.strokeStyle = rgba(tinta, 0.38);
    x.lineWidth = 0.22 * CQW;
    x.stroke();
    x.restore();
    // la vara grande nace junto a la base del arco, por delante
    x.drawImage(await imagen(urlVara(5)), W * 0.02, H * 0.1, W * 0.3, W * 0.3 * 2.1);
    // textos bajo el arco
    const base = caligrafia ? 15 : 13.5;
    const hN = altoNombre(base);
    const hY = tamConector(base) * 0.8 * CQW * 1.5;
    const alturas = [3.7 * CQW, hN, Math.max(2 * CQW, hY - 4 * CQW), hN, 6 * CQW, (versalitasTexto ? 3.7 : 5.2) * CQW, 3.7 * CQW];
    let y = H * 0.53 + (H * 0.41 - alturas.reduce((a, b) => a + b, 0)) / 2;
    versal(p.frase, y + alturas[0]! / 2, 0.95);
    y += alturas[0]!;
    nombre(p.nombreA, y + hN / 2, base, { anchoMax: W * 0.84 * 0.8 });
    y += hN;
    conector(y + alturas[2]! / 2, base, 0.8 * 1.5);
    y += alturas[2]!;
    nombre(p.nombreB, y + hN / 2, base, { anchoMax: W * 0.84 * 0.8 });
    y += hN;
    // rúbrica (la misma curva que en la página)
    x.save();
    x.globalAlpha = 0.55;
    x.strokeStyle = tinta;
    x.lineWidth = 0.22 * CQW;
    x.lineCap = "round";
    const e = (40 * CQW) / 200;
    const r0 = W / 2 - 100 * e;
    const ry = y + 1 * CQW;
    x.beginPath();
    x.moveTo(r0 + 4 * e, ry + 16 * e);
    x.bezierCurveTo(r0 + 40 * e, ry + 4 * e, r0 + 70 * e, ry + 22 * e, r0 + 100 * e, ry + 13 * e);
    x.bezierCurveTo(r0 + 130 * e, ry + 4 * e, r0 + 160 * e, ry + 4 * e, r0 + 196 * e, ry + 12 * e);
    x.stroke();
    x.restore();
    y += alturas[4]!;
    fechaLinea(y + alturas[5]! / 2, 0.85);
    y += alturas[5]!;
    versal(p.lugar, y + alturas[6]! / 2, 0.95);
  } else {
    // D · debajo, la tarjeta impresa con su composición; encima, la vitela, la faja y el sello
    x.fillStyle = "#f4efe6";
    x.fillRect(0, 0, W, H);
    filete(W * 0.05, H * 0.05);
    const base = 13 * 1.12;
    const hN = altoNombre(base);
    escribir(x, { texto: p.conector, y: H * 0.46, u: 78, familia: caligrafia ? n.familia : t.familia, cursiva: !caligrafia, color: "rgba(191,157,90,0.2)" });
    const mono = monograma(p);
    let y = H * 0.27;
    enOro((k, relleno) => escribir(k, { texto: mono, y, u: caligrafia ? 9 * n.escala : 6, familia: n.familia, color: relleno, mayusculas: n.mayusculas }));
    y += 9 * CQW;
    versal(p.frase, y, 0.95);
    y += 4 * CQW + hN / 2;
    nombre(p.nombreA, y, base, { x: W * 0.1, alinear: "left" });
    y += hN - 1 * CQW;
    nombre(p.nombreB, y, base, { x: W * 0.9, alinear: "right" });
    y += hN / 2 + 9 * CQW + 5 * CQW;
    fechaPartida(y, 0.9);
    y += 9 * CQW;
    versal(p.lugar, y, 0.95);
    // vitela translúcida: la tarjeta se adivina debajo (y su oro apenas brilla)
    x.fillStyle = "rgba(250,248,243,0.8)";
    x.fillRect(0, 0, W, H);
    mo.globalCompositeOperation = "destination-out";
    mo.fillStyle = "rgba(0,0,0,0.85)";
    mo.fillRect(0, 0, W, H);
    mo.globalCompositeOperation = "source-over";
    escribir(x, { texto: fechaCorta(p.fecha), y: H * 0.25, u: 3, familia: '"Cormorant Garamond", Georgia, serif', color: "rgba(60,50,40,0.65)", espaciado: 0.4 });
    // faja con filos de oro
    const faja = FAJAS.find((q) => q.id === p.faja)?.color ?? "#5e1f2b";
    const yF = H * 0.52;
    const hF = H * 0.12;
    x.fillStyle = faja;
    x.fillRect(0, yF, W, hF);
    const luz = x.createLinearGradient(0, yF, 0, yF + hF);
    luz.addColorStop(0, "rgba(255,255,255,0.12)");
    luz.addColorStop(0.3, "rgba(255,255,255,0)");
    luz.addColorStop(0.7, "rgba(0,0,0,0)");
    luz.addColorStop(1, "rgba(0,0,0,0.18)");
    x.fillStyle = luz;
    x.fillRect(0, yF, W, hF);
    enOro((k, relleno) => {
      k.fillStyle = relleno;
      k.fillRect(0, yF + 1.2 * CQW, W, 0.25 * CQW);
      k.fillRect(0, yF + hF - 1.45 * CQW, W, 0.25 * CQW);
    });
    // sello de oro con el monograma en relieve
    const r = 10.5 * CQW;
    const cy = H * 0.58;
    enOro((k, relleno) => {
      k.fillStyle = relleno;
      k.beginPath();
      k.arc(W / 2, cy, r, 0, Math.PI * 2);
      k.fill();
    });
    mr.strokeStyle = "#fff";
    mr.lineWidth = 0.6 * CQW;
    mr.beginPath();
    mr.arc(W / 2, cy, r * 0.82, 0, Math.PI * 2);
    mr.stroke();
    escribir(x, { texto: mono, y: cy, u: caligrafia ? 8 * n.escala : 5.6, familia: n.familia, color: "rgba(70,50,20,0.55)", mayusculas: n.mayusculas });
    escribir(mr, { texto: mono, y: cy, u: caligrafia ? 8 * n.escala : 5.6, familia: n.familia, color: "#fff", mayusculas: n.mayusculas });
  }
  return c;
}
