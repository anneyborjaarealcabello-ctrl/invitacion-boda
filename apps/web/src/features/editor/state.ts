/**
 * Estado del editor (DISENO_TECNICO_FASE4 §4). Reducer puro, sin efectos: el guardado vive en
 * `autosave.ts` y la copia local en `backup.ts`.
 *
 * Reglas (T-3):
 * 1. Con una hoja abierta se edita su copia (`sheet.draft`); la vista muestra esa copia.
 * 2. Aplicar ⇒ un único paso de historial (ninguno si no hay cambios).
 * 3. Cancelar ⇒ se descarta la copia; el historial no cambia.
 * 4. Plantilla y paleta (sin hoja) ⇒ un paso por acción.
 * 5. Deshacer/rehacer no actúan con una hoja abierta.
 * 6. Cambiar de plantilla nunca toca el contenido; los ajustes de color se conservan si siguen
 *    siendo legibles (AA) y, si no, se restauran los del diseño con aviso (§12, condición 10).
 */
import { FIXED_SECTION, moveSection, normalizeSections, setSectionEnabled, type InvitationDoc, type SectionId } from "@inv/template-engine";
import { contrastIssues } from "@inv/templates";
import { commit, initHistory, redo, reset, undo, type History } from "./history";
import { getAt, setAt, type SheetId } from "./fields";

export interface Snapshot {
  doc: InvitationDoc;
  templateId: string;
  paletteId: string;
}

export interface SheetState {
  id: SheetId;
  draft: Snapshot;
  /** Campo que recibe el foco al abrir (tocar para editar) */
  focusField: string | null;
  /** Al cambiar de diseño en la hoja se restauraron los colores (aviso al aplicar) */
  colorsReset?: boolean;
}

export type EditorNotice = "colorsReset" | null;

export interface EditorState {
  history: History<Snapshot>;
  sheet: SheetState | null;
  notice: EditorNotice;
}

export type EditorAction =
  | { type: "openSheet"; id: SheetId; focusField?: string | null }
  | { type: "setField"; path: string; value: unknown }
  | { type: "setDraft"; draft: Snapshot }
  | { type: "setDraftStyle"; templateId: string; paletteId: string }
  | { type: "applySheet" }
  | { type: "cancelSheet" }
  | { type: "setStyle"; templateId: string; paletteId: string }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "replace"; snapshot: Snapshot }
  /** Adoptar la versión del servidor como un paso más: Deshacer recupera la de este dispositivo */
  | { type: "adopt"; snapshot: Snapshot }
  | { type: "dismissNotice" }
  /** Panel de secciones (Fase 5 · A2): cada acción es un paso del historial */
  | { type: "setSectionEnabled"; id: SectionId; enabled: boolean }
  | { type: "moveSection"; id: SectionId; direction: -1 | 1 }
  | { type: "moveSectionTo"; id: SectionId; index: number };

export function snapshotEquals(a: Snapshot, b: Snapshot): boolean {
  return (
    a === b ||
    (a.templateId === b.templateId && a.paletteId === b.paletteId && (a.doc === b.doc || JSON.stringify(a.doc) === JSON.stringify(b.doc)))
  );
}

export function initEditorState(snapshot: Snapshot): EditorState {
  return { history: initHistory(snapshot), sheet: null, notice: null };
}

/**
 * Lo que la vista debe mostrar: la copia de la hoja abierta o el estado aplicado. La vista nunca
 * muestra texto ilegible: si los colores de la copia no cumplen AA, se muestran los aplicados
 * (la hoja explica por qué no se puede aplicar).
 */
export function visibleSnapshot(state: EditorState): Snapshot {
  const draft = state.sheet?.draft;
  if (!draft) return state.history.present;
  const issues = contrastIssues(draft.templateId, draft.paletteId, draft.doc.theme);
  if (issues && issues.length > 0) {
    return { ...draft, doc: setAt(draft.doc, "theme.colors", state.history.present.doc.theme.colors) };
  }
  return draft;
}

export function sheetIsDirty(state: EditorState): boolean {
  return state.sheet !== null && !snapshotEquals(state.sheet.draft, state.history.present);
}

/** Cambia plantilla/paleta conservando el contenido; restaura colores si dejan de ser legibles. */
export function withStyle(s: Snapshot, templateId: string, paletteId: string): { snapshot: Snapshot; colorsReset: boolean } {
  let doc = s.doc;
  let colorsReset = false;
  if (Object.keys(doc.theme.colors).length > 0) {
    const issues = contrastIssues(templateId, paletteId, doc.theme);
    if (issues === null || issues.length > 0) {
      doc = setAt(doc, "theme.colors", {});
      colorsReset = true;
    }
  }
  return { snapshot: { doc, templateId, paletteId }, colorsReset };
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "openSheet":
      return {
        ...state,
        notice: null,
        sheet: { id: action.id, draft: state.history.present, focusField: action.focusField ?? null },
      };
    case "setField": {
      if (!state.sheet) return state;
      const draft = state.sheet.draft;
      if (Object.is(getAt(draft.doc, action.path), action.value)) return state;
      return { ...state, sheet: { ...state.sheet, draft: { ...draft, doc: setAt(draft.doc, action.path, action.value) } } };
    }
    case "setDraft":
      return state.sheet ? { ...state, sheet: { ...state.sheet, draft: action.draft } } : state;
    case "setDraftStyle": {
      if (!state.sheet) return state;
      // Siempre desde el estado aplicado: probar diseños y volver no pierde los colores propios
      const base = { ...state.sheet.draft, doc: setAt(state.sheet.draft.doc, "theme.colors", state.history.present.doc.theme.colors) };
      const { snapshot, colorsReset } = withStyle(base, action.templateId, action.paletteId);
      return { ...state, sheet: { ...state.sheet, draft: snapshot, colorsReset } };
    }
    case "applySheet": {
      if (!state.sheet) return state;
      const history = commit(state.history, state.sheet.draft, { equals: snapshotEquals });
      const notice = history !== state.history && state.sheet.colorsReset ? "colorsReset" : null;
      return { ...state, sheet: null, history, notice };
    }
    case "cancelSheet":
      return state.sheet ? { ...state, sheet: null } : state;
    case "setStyle": {
      if (state.sheet) return state;
      const { snapshot, colorsReset } = withStyle(state.history.present, action.templateId, action.paletteId);
      const history = commit(state.history, snapshot, { equals: snapshotEquals });
      return { ...state, history, notice: history !== state.history && colorsReset ? "colorsReset" : null };
    }
    case "undo":
      return state.sheet ? state : { ...state, notice: null, history: undo(state.history) };
    case "redo":
      return state.sheet ? state : { ...state, notice: null, history: redo(state.history) };
    case "replace":
      return { history: reset(action.snapshot), sheet: null, notice: null };
    case "adopt":
      return { ...state, sheet: null, history: commit(state.history, action.snapshot, { equals: snapshotEquals }) };
    case "setSectionEnabled":
    case "moveSection":
    case "moveSectionTo": {
      if (state.sheet) return state;
      const present = state.history.present;
      const sections = sectionsAfter(present.doc.sections, action);
      if (!sections) return state;
      const next = { ...present, doc: setAt(present.doc, "sections", sections) };
      return { ...state, notice: null, history: commit(state.history, next, { equals: snapshotEquals }) };
    }
    case "dismissNotice":
      return { ...state, notice: null };
  }
}

type SectionAction = Extract<EditorAction, { type: "setSectionEnabled" | "moveSection" | "moveSectionTo" }>;

/**
 * Lista de secciones tras una acción del panel, o null si no procede (portada, fuera de rango).
 * Las reglas son las del motor (BL-1.2, BL-1.3): la portada es fija y siempre la primera.
 * Ocultar no borra el contenido de la sección (F5-5).
 */
export function sectionsAfter(current: InvitationDoc["sections"], action: SectionAction): InvitationDoc["sections"] | null {
  const sections = normalizeSections(current).sections;
  if (action.id === FIXED_SECTION) return null;
  try {
    if (action.type === "setSectionEnabled") return setSectionEnabled(sections, action.id, action.enabled);
    if (action.type === "moveSection") return moveSection(sections, action.id, action.direction);
  } catch {
    return null;
  }
  const from = sections.findIndex((s) => s.id === action.id);
  const to = Math.max(1, Math.min(sections.length - 1, Math.round(action.index)));
  if (from < 1 || from === to) return null;
  const next = [...sections];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved as (typeof next)[number]);
  return next;
}

/**
 * Documento con la lista de secciones completa (las que el producto añadió después de crear el
 * borrador, al final y ocultas) y los ids de esas secciones nuevas (etiqueta «Nueva»).
 */
export function withNormalizedSections(snapshot: Snapshot): { snapshot: Snapshot; added: SectionId[] } {
  const { sections, added } = normalizeSections(snapshot.doc.sections);
  if (added.length === 0 && JSON.stringify(sections) === JSON.stringify(snapshot.doc.sections)) return { snapshot, added };
  return { snapshot: { ...snapshot, doc: setAt(snapshot.doc, "sections", sections) }, added };
}
