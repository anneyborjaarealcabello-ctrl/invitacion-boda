"use client";

/**
 * Vista en vivo del editor (F-040, RF-04, T-2): el mismo renderizador que la galería y la futura
 * página pública. Tocar un texto abre su hoja con el campo enfocado (F-041 adaptado, C-3):
 * delegación de clics sobre `data-field` / `data-section`, sin `contenteditable`.
 *
 * La vista no añade paradas de tabulación: la vía de teclado es la lista de secciones.
 */
import { InvitationView } from "@inv/templates/render";
import { useDeferredValue, useEffect, useRef, type MouseEvent } from "react";
import { FIELDS, fieldDef, sheetForSection, type ContentSheetId } from "./fields";
import type { Snapshot } from "./state";

/** Selector CSS de los campos editables (cursor y contorno al pasar). */
const EDITABLE_SELECTOR = FIELDS.filter((f) => f.rendered)
  .map((f) => `[data-editor-preview] [data-field="${f.path}"]`)
  .join(",");

const EDITABLE_CSS = `
${EDITABLE_SELECTOR}{cursor:pointer;border-radius:4px;transition:outline-color .15s}
@media (hover:hover){${FIELDS.filter((f) => f.rendered)
  .map((f) => `[data-editor-preview] [data-field="${f.path}"]:hover`)
  .join(",")}{outline:2px dashed var(--color-primary-muted);outline-offset:3px}}
[data-editor-preview] [data-section]{cursor:pointer}
`;

export function LivePreview(props: {
  snapshot: Snapshot;
  /** Campo resaltado (hoja abierta) */
  activeField: string | null;
  /** Sección a la que llevar la vista al abrir una hoja */
  activeSection: ContentSheetId | null;
  /** Sección resaltada desde el panel de secciones (al pasar o enfocar una fila) */
  highlightSection?: string | null;
  onPick: (sheet: ContentSheetId, field: string | null) => void;
  /** En escritorio la vista va en un marco con su propio desplazamiento */
  framed: boolean;
}) {
  // RF-04: la escritura no espera al repintado completo de la invitación
  const snapshot = useDeferredValue(props.snapshot);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!props.activeSection) return;
    const el = rootRef.current?.querySelector(`[data-section="${props.activeSection}"]`);
    el?.scrollIntoView({ block: props.framed ? "start" : "nearest", behavior: "smooth" });
  }, [props.activeSection, props.framed]);

  function onClick(e: MouseEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    // En el editor los enlaces de la invitación (mapa) no navegan: tocar = editar
    if (target.closest("a")) e.preventDefault();
    const fieldEl = target.closest<HTMLElement>("[data-field]");
    const def = fieldEl ? fieldDef(fieldEl.dataset.field ?? "") : undefined;
    if (def) {
      props.onPick(def.sheet, def.path);
      return;
    }
    const sectionEl = target.closest<HTMLElement>("[data-section]");
    const sheet = sectionEl ? sheetForSection(sectionEl.dataset.section ?? "") : null;
    if (sheet) props.onPick(sheet, null);
  }

  const highlight =
    (props.activeField ? `[data-editor-preview] [data-field="${props.activeField}"]{outline:2px solid var(--color-primary);outline-offset:3px}` : "") +
    (props.highlightSection ? `[data-editor-preview] [data-section="${props.highlightSection}"]{outline:3px solid var(--color-primary);outline-offset:-3px}` : "");

  useEffect(() => {
    if (!props.highlightSection) return;
    rootRef.current?.querySelector(`[data-section="${props.highlightSection}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [props.highlightSection]);

  return (
    // Sin teclado a propósito: la alternativa accesible es la lista de secciones
    <div ref={rootRef} data-editor-preview onClick={onClick} data-testid="editor-preview">
      <style>{EDITABLE_CSS + highlight}</style>
      <InvitationView embedded doc={snapshot.doc} templateId={snapshot.templateId} paletteId={snapshot.paletteId} mode="full" />
    </div>
  );
}
