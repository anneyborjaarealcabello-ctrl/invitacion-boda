import type { Metadata } from "next";
import { fechaLarga, type Contenido } from "@/contenido/modelo";

/** Título y vista previa al compartir el enlace (WhatsApp muestra la foto principal) */
export function metadatosInvitacion(c: Contenido): Metadata {
  const titulo = `${c.novios.nombreA} & ${c.novios.nombreB}`;
  const descripcion = `Nos casamos el ${fechaLarga(c.fecha.dia).toLowerCase()}.`;
  const base = process.env.BODA_URL || "http://localhost:3002";
  return {
    metadataBase: new URL(base),
    title: titulo,
    description: descripcion,
    robots: { index: false, follow: false },
    openGraph: { title: titulo, description: descripcion, type: "website", images: c.portada ? [{ url: `/archivos/${c.portada.clave}-1600.webp` }] : undefined },
  };
}
