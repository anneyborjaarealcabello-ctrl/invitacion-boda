/**
 * Renderizador de la invitación (solo lectura): tarjeta de galería (solo portada) o vista
 * completa (secciones activas en su orden, BL-1.2). Escala con unidades de contenedor (cqw):
 * el mismo marcado sirve a cualquier tamaño, de la miniatura al teléfono.
 */
import { DEFAULT_TEXTS, enabledSectionIds, normalizeSections, type InvitationDoc, type SectionId } from "@inv/template-engine";
import type { CSSProperties, ReactElement } from "react";
import { defaultStyle } from "../catalog";
import { resolveTheme, themeCssVars } from "../theme";
import {
  Calendar,
  Ceremony,
  Countdown,
  Dresscode,
  Footer,
  Gifts,
  Gallery,
  Greeting,
  Hero,
  Party,
  Rsvp,
  Schedule,
  type SectionContext,
} from "./sections";

const SECTION_COMPONENTS: Record<SectionId, (ctx: SectionContext) => ReactElement> = {
  hero: Hero,
  greeting: Greeting,
  countdown: Countdown,
  ceremony: Ceremony,
  party: Party,
  schedule: Schedule,
  gallery: Gallery,
  dresscode: Dresscode,
  gifts: Gifts,
  calendar: Calendar,
  rsvp: Rsvp,
};

export interface InvitationViewProps {
  doc: InvitationDoc;
  templateId: string;
  paletteId: string;
  mode: "card" | "full";
  /** Momento de referencia (cuenta regresiva); inyectable para pruebas. */
  now?: Date;
  /** Etiqueta accesible del contenedor. */
  label?: string;
  /** Incrustada en otra página: sin <h1> propio (ver SectionContext.embedded). */
  embedded?: boolean;
}

export function InvitationView({ doc, templateId, paletteId, mode, now = new Date(), label, embedded = false }: InvitationViewProps) {
  // Un estilo inexistente (p. ej. plantilla retirada) nunca rompe la vista: se usa el de por defecto
  const theme =
    resolveTheme(templateId, paletteId, doc.theme) ??
    resolveTheme(defaultStyle().templateId, defaultStyle().paletteId, doc.theme);
  if (!theme) return null;

  const ctx: SectionContext = {
    doc,
    t: DEFAULT_TEXTS[doc.lang],
    layout: theme.template.layout,
    ornament: theme.template.ornament,
    now,
    embedded,
  };
  const ids = mode === "card" ? (["hero"] as SectionId[]) : enabledSectionIds(normalizeSections(doc.sections).sections);

  const root: CSSProperties = {
    ...(themeCssVars(theme) as CSSProperties),
    containerType: "inline-size",
    background: "var(--inv-bg)",
    color: "var(--inv-text)",
    fontFamily: "var(--inv-font-body)",
    width: "100%",
    overflow: "hidden",
  };

  return (
    <div style={root} data-template={theme.template.id} data-palette={paletteId} data-mode={mode} lang={doc.lang} aria-label={label} role={label ? "img" : undefined}>
      {ids.map((id) => {
        const Component = SECTION_COMPONENTS[id];
        return <Component key={id} {...ctx} />;
      })}
      {mode === "full" && <Footer {...ctx} />}
    </div>
  );
}
