"use client";

import type { Contenido } from "@/contenido/modelo";
import type { GrupoInvitado } from "@/contenido/respuesta";
import { Experiencia } from "@/visual/experiencia";
import { FormularioRsvp } from "./rsvp";

/** La invitación publicada: general (sin formulario) o personal de un grupo (con su formulario) */
export function InvitacionPublica({ c, grupo, cerrado }: { c: Contenido; grupo?: GrupoInvitado; cerrado: boolean }) {
  return <Experiencia c={c} rsvp={<FormularioRsvp c={c} grupo={grupo} cerrado={cerrado} />} />;
}
