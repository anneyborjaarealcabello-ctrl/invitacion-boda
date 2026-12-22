/**
 * Tarjetas · catálogo de tipografías (prueba aislada). Las 12 tienen licencia SIL Open Font
 * License 1.1 (uso comercial y web permitido) y se sirven desde la propia app con @fontsource,
 * sin peticiones a terceros. Licencias documentadas en docs/prototipos-v0/direccion-artistica/TIPOGRAFIAS.md.
 *
 * Cada fuente lleva ajustes ópticos para que los nombres se vean equilibrados con cualquiera:
 * las caligrafías tienen ojo pequeño y necesitan más cuerpo; las serif de mayúsculas, menos.
 */
import "@fontsource/pinyon-script/400.css";
import "@fontsource/great-vibes/400.css";
import "@fontsource/alex-brush/400.css";
import "@fontsource/monsieur-la-doulaise/400.css";
import "@fontsource/allura/400.css";
import "@fontsource/corinthia/400.css";
import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/bodoni-moda/400.css";
import "@fontsource/bodoni-moda/400-italic.css";
import "@fontsource/cinzel/400.css";
import "@fontsource/italiana/400.css";
import "@fontsource/tenor-sans/400.css";

export type FuenteId = "pinyon" | "greatvibes" | "alexbrush" | "monsieur" | "allura" | "corinthia" | "cormorant" | "playfair" | "bodoni" | "cinzel" | "italiana" | "tenor";

export type Estilo = "Clásica de invitación" | "Caligrafía romántica" | "Caligrafía moderna" | "Serif elegante" | "Alta costura";

export interface Fuente {
  id: FuenteId;
  nombre: string;
  familia: string;
  estilo: Estilo;
  /** Caligrafía (solo nombres) o letra de texto (nombres y textos) */
  tipo: "caligrafia" | "texto";
  /** Tamaño relativo de los nombres para igualar la presencia óptica */
  escala: number;
  /** Los nombres se escriben en versalitas espaciadas */
  mayusculas: boolean;
  /** Espaciado base de los nombres (em) */
  espaciado: number;
  /** En textos secundarios: cursiva (serif) o versalitas espaciadas (sans) */
  textoCursiva?: boolean;
  peso?: number;
}

export const FUENTES: Record<FuenteId, Fuente> = {
  pinyon: { id: "pinyon", nombre: "Pinyon Script", familia: '"Pinyon Script", cursive', estilo: "Clásica de invitación", tipo: "caligrafia", escala: 1, mayusculas: false, espaciado: 0 },
  monsieur: { id: "monsieur", nombre: "Monsieur La Doulaise", familia: '"Monsieur La Doulaise", cursive', estilo: "Clásica de invitación", tipo: "caligrafia", escala: 1.32, mayusculas: false, espaciado: 0 },
  greatvibes: { id: "greatvibes", nombre: "Great Vibes", familia: '"Great Vibes", cursive', estilo: "Caligrafía romántica", tipo: "caligrafia", escala: 1.02, mayusculas: false, espaciado: 0 },
  alexbrush: { id: "alexbrush", nombre: "Alex Brush", familia: '"Alex Brush", cursive', estilo: "Caligrafía romántica", tipo: "caligrafia", escala: 1.02, mayusculas: false, espaciado: 0 },
  allura: { id: "allura", nombre: "Allura", familia: '"Allura", cursive', estilo: "Caligrafía moderna", tipo: "caligrafia", escala: 1.08, mayusculas: false, espaciado: 0 },
  corinthia: { id: "corinthia", nombre: "Corinthia", familia: '"Corinthia", cursive', estilo: "Caligrafía moderna", tipo: "caligrafia", escala: 1.34, mayusculas: false, espaciado: 0 },
  cormorant: { id: "cormorant", nombre: "Cormorant Garamond", familia: '"Cormorant Garamond", Georgia, serif', estilo: "Serif elegante", tipo: "texto", escala: 0.78, mayusculas: true, espaciado: 0.14, textoCursiva: true, peso: 400 },
  playfair: { id: "playfair", nombre: "Playfair Display", familia: '"Playfair Display", Georgia, serif', estilo: "Serif elegante", tipo: "texto", escala: 0.7, mayusculas: true, espaciado: 0.1, textoCursiva: true, peso: 400 },
  bodoni: { id: "bodoni", nombre: "Bodoni Moda", familia: '"Bodoni Moda", "Didot", serif', estilo: "Alta costura", tipo: "texto", escala: 0.68, mayusculas: true, espaciado: 0.16, textoCursiva: true, peso: 400 },
  cinzel: { id: "cinzel", nombre: "Cinzel", familia: '"Cinzel", serif', estilo: "Alta costura", tipo: "texto", escala: 0.64, mayusculas: true, espaciado: 0.16, peso: 400 },
  italiana: { id: "italiana", nombre: "Italiana", familia: '"Italiana", serif', estilo: "Alta costura", tipo: "texto", escala: 0.76, mayusculas: true, espaciado: 0.18, peso: 400 },
  tenor: { id: "tenor", nombre: "Tenor Sans", familia: '"Tenor Sans", sans-serif', estilo: "Alta costura", tipo: "texto", escala: 0.6, mayusculas: true, espaciado: 0.26, peso: 400 },
};

export const ORDEN_FUENTES: FuenteId[] = ["pinyon", "monsieur", "greatvibes", "alexbrush", "allura", "corinthia", "cormorant", "playfair", "bodoni", "cinzel", "italiana", "tenor"];

/** Solo las letras de texto sirven para fechas y lugares (las caligrafías no se leen en pequeño) */
export const FUENTES_TEXTO: FuenteId[] = ORDEN_FUENTES.filter((id) => FUENTES[id].tipo === "texto");

export interface Combinacion {
  id: string;
  nombre: string;
  nombres: FuenteId;
  texto: FuenteId;
}

export const COMBINACIONES: Combinacion[] = [
  { id: "clasica", nombre: "Invitación clásica", nombres: "pinyon", texto: "cormorant" },
  { id: "costura", nombre: "Alta costura", nombres: "bodoni", texto: "tenor" },
  { id: "romantica", nombre: "Romántica", nombres: "greatvibes", texto: "playfair" },
  { id: "moderna", nombre: "Moderna y delicada", nombres: "allura", texto: "italiana" },
  { id: "inscripcion", nombre: "Inscripción", nombres: "cinzel", texto: "cormorant" },
  { id: "ornamental", nombre: "Caligrafía ornamental", nombres: "monsieur", texto: "bodoni" },
  { id: "ligera", nombre: "Mano ligera", nombres: "corinthia", texto: "tenor" },
];

/** Carga una fuente antes de medir textos con ella */
export async function cargarFuente(id: FuenteId) {
  const f = FUENTES[id];
  try {
    await document.fonts.load(`${f.peso ?? 400} 48px ${f.familia}`, "ElenaMartínÁÉÍÓÚÑ&");
  } catch {
    // si falla, se mide con la fuente de reserva
  }
}
