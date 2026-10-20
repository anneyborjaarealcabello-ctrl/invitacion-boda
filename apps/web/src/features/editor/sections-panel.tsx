"use client";

/**
 * Panel de secciones (Fase 5 · A2; F5-3, F5-5). Lista ordenada de las secciones visibles con:
 * - flechas ▲▼ en todos los dispositivos y Alt+↑/↓ con el teclado,
 * - arrastrar y soltar en ordenador (complemento, nunca la única vía),
 * - interruptor para ocultar (no borra el contenido; el editor ofrece Deshacer),
 * - «Añadir secciones» con las ocultas, y la etiqueta «Nueva» en las que el producto añadió
 *   después de crear el borrador.
 * La portada es fija: siempre la primera y visible.
 *
 * Las flechas mueven entre secciones VISIBLES: las ocultas conservan su sitio en el documento,
 * pero mover una visible "por encima" de una oculta no produciría ningún cambio visible.
 */
import { FIXED_SECTION, type InvitationDoc, type SectionId } from "@inv/template-engine";
import { useTranslations } from "next-intl";
import { useState, type DragEvent, type KeyboardEvent } from "react";
import { GENERAL_SHEETS, type GeneralSheetId } from "./fields";

type Sections = InvitationDoc["sections"];

export interface SectionsPanelProps {
  sections: Sections;
  /** Secciones añadidas por el producto después de crear este borrador */
  fresh: ReadonlySet<SectionId>;
  readOnly: boolean;
  /** Arrastrar y soltar solo con puntero fino (ordenador) */
  allowDrag: boolean;
  onOpen: (id: SectionId | GeneralSheetId) => void;
  onToggle: (id: SectionId, enabled: boolean) => void;
  /** Mover a la posición `index` de la lista completa (reglas de `sectionsAfter`) */
  onMoveTo: (id: SectionId, index: number) => void;
  onHighlight: (id: SectionId | null) => void;
}

const rowBtn = "min-h-11 min-w-11 rounded-field border border-line bg-surface text-sm hover:enabled:border-primary disabled:opacity-35";

export function SectionsPanel(props: SectionsPanelProps) {
  const t = useTranslations("editor");
  const tp = useTranslations("editor.sectionsPanel");
  const [announce, setAnnounce] = useState("");
  const [dragging, setDragging] = useState<SectionId | null>(null);
  const [dropTarget, setDropTarget] = useState<SectionId | null>(null);

  const { sections } = props;
  const visible = sections.filter((s) => s.enabled);
  const hidden = sections.filter((s) => !s.enabled);
  const fullIndex = (id: SectionId) => sections.findIndex((s) => s.id === id);
  const name = (id: string) => t(`sheets.${id}`);

  function move(id: SectionId, direction: -1 | 1) {
    const vi = visible.findIndex((s) => s.id === id);
    const neighbour = visible[vi + direction];
    if (!neighbour || neighbour.id === FIXED_SECTION) return;
    keepFocus();
    props.onMoveTo(id, fullIndex(neighbour.id));
    setAnnounce(tp("moved", { section: name(id), position: vi + direction + 1, total: visible.length }));
  }

  /** Al reordenar, React mueve la fila en el DOM y el navegador le quita el foco: se devuelve. */
  function keepFocus() {
    const el = document.activeElement;
    const testId = el instanceof HTMLElement ? el.dataset.testid : undefined;
    if (!testId) return;
    window.setTimeout(() => {
      const again = document.querySelector<HTMLElement>(`[data-testid="${CSS.escape(testId)}"]`);
      if (again && document.activeElement !== again && !again.hasAttribute("disabled")) again.focus();
    }, 0);
  }

  function onRowKey(e: KeyboardEvent, id: SectionId) {
    if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    move(id, e.key === "ArrowUp" ? -1 : 1);
  }

  function onDrop(e: DragEvent, target: SectionId) {
    e.preventDefault();
    const id = dragging;
    setDragging(null);
    setDropTarget(null);
    if (!id || id === target || target === FIXED_SECTION) return;
    props.onMoveTo(id, fullIndex(target));
    const after = visible.findIndex((s) => s.id === target);
    setAnnounce(tp("moved", { section: name(id), position: after + 1, total: visible.length }));
  }

  return (
    <nav aria-label={t("menu.label")} className="flex flex-col gap-4" data-testid="sections-panel">
      <h2 id="editor-sections" tabIndex={-1} className="font-display text-2xl outline-none">
        {t("menu.title")}
      </h2>
      <p className="text-xs text-ink-muted">{props.allowDrag ? tp("hintDrag") : tp("hint")}</p>

      <ol className="flex flex-col gap-2" aria-label={tp("visible")}>
        {visible.map((s, vi) => {
          const fixed = s.id === FIXED_SECTION;
          const label = name(s.id);
          const canDrag = props.allowDrag && !fixed && !props.readOnly;
          return (
            <li
              key={s.id}
              data-testid={`section-row-${s.id}`}
              onKeyDown={(e) => onRowKey(e, s.id)}
              onMouseEnter={() => props.onHighlight(s.id)}
              onMouseLeave={() => props.onHighlight(null)}
              onFocus={() => props.onHighlight(s.id)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) props.onHighlight(null);
              }}
              draggable={canDrag}
              onDragStart={canDrag ? (e) => {
                setDragging(s.id);
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", s.id);
              } : undefined}
              onDragEnd={() => {
                setDragging(null);
                setDropTarget(null);
              }}
              onDragOver={props.allowDrag && dragging && !fixed ? (e) => {
                e.preventDefault();
                setDropTarget(s.id);
              } : undefined}
              onDrop={props.allowDrag && !fixed ? (e) => onDrop(e, s.id) : undefined}
              className={`flex items-center gap-1.5 rounded-field border bg-surface p-1.5 ${dropTarget === s.id && dragging !== s.id ? "border-primary" : "border-line"} ${dragging === s.id ? "opacity-50" : ""}`}
            >
              {props.allowDrag && (
                <span aria-hidden className={`w-5 shrink-0 select-none text-center text-ink-muted ${canDrag ? "cursor-grab" : "opacity-0"}`} title={canDrag ? tp("dragHandle") : undefined}>
                  ⋮⋮
                </span>
              )}
              <button
                type="button"
                disabled={props.readOnly}
                onClick={() => props.onOpen(s.id)}
                data-testid={`open-${s.id}`}
                className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-field px-2 text-left font-semibold hover:bg-surface-2 disabled:opacity-50"
              >
                <span className="truncate">{label}</span>
                <span aria-hidden className="text-primary">›</span>
              </button>
              {fixed ? (
                <span className="shrink-0 px-2 text-xs text-ink-muted">{tp("fixed")}</span>
              ) : (
                <>
                  <button type="button" disabled={props.readOnly || vi <= 1} onClick={() => move(s.id, -1)} aria-label={tp("up", { section: label })} data-testid={`up-${s.id}`} className={rowBtn}>
                    ▲
                  </button>
                  <button type="button" disabled={props.readOnly || vi === visible.length - 1} onClick={() => move(s.id, 1)} aria-label={tp("down", { section: label })} data-testid={`down-${s.id}`} className={rowBtn}>
                    ▼
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked
                    disabled={props.readOnly}
                    onClick={() => props.onToggle(s.id, false)}
                    aria-label={tp("show", { section: label })}
                    data-testid={`toggle-${s.id}`}
                    className="flex min-h-11 min-w-14 shrink-0 items-center justify-center disabled:opacity-50"
                  >
                    <span aria-hidden className="relative h-6 w-11 rounded-full bg-primary">
                      <span className="absolute top-0.5 right-0.5 size-5 rounded-full bg-white shadow" />
                    </span>
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ol>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <section aria-labelledby="add-sections-title" className="flex flex-col gap-2">
        <h3 id="add-sections-title" className="text-sm font-semibold uppercase tracking-wider text-ink-muted">
          {tp("addTitle")}
        </h3>
        {hidden.length === 0 ? (
          <p className="text-sm text-ink-muted">{tp("allShown")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {hidden.map((s) => (
              <li key={s.id} data-testid={`hidden-row-${s.id}`} className="flex items-center gap-3 rounded-field border border-dashed border-line p-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {name(s.id)}
                    {props.fresh.has(s.id) && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">{tp("new")}</span>}
                  </p>
                  <p className="text-xs text-ink-muted">{tp(`desc.${s.id}`)}</p>
                </div>
                <button
                  type="button"
                  disabled={props.readOnly}
                  onClick={() => {
                    props.onToggle(s.id, true);
                    setAnnounce(tp("added", { section: name(s.id) }));
                  }}
                  aria-label={tp("addOne", { section: name(s.id) })}
                  data-testid={`add-${s.id}`}
                  className="min-h-11 shrink-0 rounded-full border border-primary px-4 text-sm font-semibold text-primary disabled:opacity-50"
                >
                  {tp("add")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="general-sheets-title" className="flex flex-col gap-2">
        <h3 id="general-sheets-title" className="text-sm font-semibold uppercase tracking-wider text-ink-muted">
          {tp("general")}
        </h3>
        <ul className="flex flex-col gap-2">
          {GENERAL_SHEETS.map((id) => (
            <li key={id}>
              <button
                type="button"
                disabled={props.readOnly}
                onClick={() => props.onOpen(id)}
                data-testid={`open-${id}`}
                className="flex min-h-12 w-full items-center justify-between rounded-field border border-line bg-surface px-4 text-left font-semibold hover:border-primary disabled:opacity-50"
              >
                {name(id)}
                <span aria-hidden className="text-primary">›</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </nav>
  );
}
