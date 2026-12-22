/**
 * Tarjetas · datos que necesitan las cuatro tarjetas, sacados del contenido de la invitación.
 * Cambiar de tarjeta no borra nada: todas leen lo mismo.
 */
import { fechaCorta as corta, fechaLarga as larga, type Contenido, type RefFoto, type Retablo } from "@/contenido/modelo";
import type { FuenteId } from "./fuentes";

export type TarjetaId = "A" | "B" | "C" | "D" | "E";
export type Acabado = "champan" | "oroRosa" | "plata" | "oroViejo";
export type Papel = "acuarela" | "rubor" | "salvia" | "niebla" | "marfil";
export type Faja = "azul" | "champan" | "burdeos" | "salvia" | "noche";

export interface Personalizacion {
  tarjeta: TarjetaId;
  nombreA: string;
  nombreB: string;
  conector: "&" | "y";
  /** AAAA-MM-DD */
  fecha: string;
  lugar: string;
  frase: string;
  monograma: string;
  foto: RefFoto | null;
  fuenteNombres: FuenteId;
  fuenteTexto: FuenteId;
  tamano: number;
  espaciado: number;
  tinta: string;
  acabado: Acabado;
  papel: Papel;
  faja: Faja;
  /** Tarjeta E: imagen del retablo y sus marcas (sin imagen, el retablo de ejemplo) */
  retablo: Retablo;
  /** Foto dentro del retablo: la de la tarjeta A o, si no hay, la principal */
  fotoRetablo: RefFoto | null;
}

export const TINTAS = [
  { id: "#2b2623", nombre: "Tinta negra" },
  { id: "#5a1f2a", nombre: "Burdeos" },
  { id: "#3b4a37", nombre: "Verde salvia oscuro" },
  { id: "#22304a", nombre: "Azul noche" },
  { id: "#5b4330", nombre: "Sepia" },
] as const;

export const ACABADOS: { id: Acabado; nombre: string }[] = [
  { id: "champan", nombre: "Oro champán" },
  { id: "oroRosa", nombre: "Oro rosa" },
  { id: "plata", nombre: "Plata" },
  { id: "oroViejo", nombre: "Oro viejo" },
];

export const PAPELES: { id: Papel; nombre: string; color: string }[] = [
  { id: "acuarela", nombre: "Azul acuarela", color: "#e4ecf3" },
  { id: "rubor", nombre: "Rosa empolvado", color: "#e9d6cf" },
  { id: "salvia", nombre: "Salvia", color: "#dfe2d3" },
  { id: "niebla", nombre: "Azul niebla", color: "#dae1e6" },
  { id: "marfil", nombre: "Marfil", color: "#f1e9dc" },
];

export const FAJAS: { id: Faja; nombre: string; color: string }[] = [
  { id: "azul", nombre: "Azul empolvado", color: "#a3b9cf" },
  { id: "champan", nombre: "Champán", color: "#d8c7a4" },
  { id: "burdeos", nombre: "Burdeos", color: "#5e1f2b" },
  { id: "salvia", nombre: "Salvia", color: "#5d6b55" },
  { id: "noche", nombre: "Azul noche", color: "#26344d" },
];

/** La personalización de las tarjetas a partir del contenido guardado */
export function personalizacionDe(c: Contenido): Personalizacion {
  const d = c.diseno;
  return {
    tarjeta: d.tarjeta,
    nombreA: c.novios.nombreA,
    nombreB: c.novios.nombreB,
    conector: d.conector,
    fecha: c.fecha.dia,
    lugar: c.novios.lugar,
    frase: d.frase,
    monograma: d.monograma,
    foto: d.foto,
    fuenteNombres: d.fuenteNombres,
    fuenteTexto: d.fuenteTexto,
    tamano: d.tamano,
    espaciado: d.espaciado,
    tinta: d.tinta,
    acabado: d.acabado,
    papel: d.papel,
    faja: d.faja,
    retablo: d.retablo,
    fotoRetablo: d.foto ?? c.portada,
  };
}

/** «Sábado, 26 de junio de 2027» */
export const fechaLarga = larga;
/** «26 · 06 · 2027» */
export const fechaCorta = corta;

/** La fecha en piezas para componerla: «Sábado» · «26» · «junio» · «2027» */
export function partesFecha(iso: string) {
  const [semana = "", resto = ""] = larga(iso).split(", ");
  const [num = "", , mes = "", , anio = ""] = resto.split(" ");
  return { semana, num, mes, anio };
}

/** Iniciales para el monograma (o las que hayan escrito los novios) */
export function monograma(p: Pick<Personalizacion, "monograma" | "nombreA" | "nombreB">) {
  if (p.monograma.trim()) return p.monograma.trim().slice(0, 3);
  const i = (t: string) => t.trim().charAt(0).toUpperCase();
  return `${i(p.nombreA)}${i(p.nombreB)}`;
}
