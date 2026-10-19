/**
 * Máquina de estados del wizard de creación (F-011, F-012, F-013; AT-01, AT-02, AT-03).
 * Pura y sin dependencias de React: la UI solo despacha acciones y pinta el estado.
 */
import {
  NAME_MAX,
  createInvitationDoc,
  isValidTimeZone,
  validateEventDate,
  type InvitationDoc,
  type Lang,
} from "@inv/template-engine";
import { STYLE_CATEGORIES, defaultStyle, isValidStyle, type StyleCategory } from "@inv/templates";

export const WIZARD_STEPS = ["names", "date", "style", "save"] as const;
export type WizardStep = (typeof WIZARD_STEPS)[number];

export interface ServerRef {
  slug: string;
  version: number;
}

export interface WizardState {
  step: WizardStep;
  names: [string, string];
  date: string; // "" = sin elegir
  noDate: boolean; // "Todavía no tenemos fecha"
  timezone: string;
  category: StyleCategory | null; // "Todavía no lo sabemos" = null
  templateId: string;
  paletteId: string;
  /** Documento completo cuando viene del servidor: se conserva todo su contenido. */
  baseDoc: InvitationDoc | null;
  server: ServerRef | null;
  /** Referencia no secreta del borrador local, para que el servidor no lo duplique. */
  clientRef: string;
}

export type WizardAction =
  | { type: "setName"; index: 0 | 1; value: string }
  | { type: "setDate"; value: string }
  | { type: "setNoDate"; value: boolean }
  | { type: "setTimezone"; value: string }
  | { type: "setCategory"; value: StyleCategory | null }
  | { type: "selectStyle"; templateId: string; paletteId: string }
  | { type: "goTo"; step: WizardStep }
  | { type: "back" }
  | { type: "next"; now?: Date }
  | { type: "loadServer"; doc: InvitationDoc; templateId: string; paletteId: string; server: ServerRef }
  | { type: "saved"; server: ServerRef }
  | { type: "restore"; state: WizardState }
  | { type: "startOver"; clientRef: string };

export function initialWizardState(opts: { timezone?: string; clientRef: string }): WizardState {
  const tz = opts.timezone && isValidTimeZone(opts.timezone) ? opts.timezone : "Europe/Madrid";
  return {
    step: "names",
    names: ["", ""],
    date: "",
    noDate: false,
    timezone: tz,
    category: null,
    ...defaultStyle(),
    baseDoc: null,
    server: null,
    clientRef: opts.clientRef,
  };
}

export type StepErrors = Partial<Record<"name0" | "name1" | "date" | "timezone" | "style", string>>;

/** Errores del paso indicado (códigos traducibles de messages/*.json → fields.*). */
export function validateStep(state: WizardState, step: WizardStep, now: Date = new Date()): StepErrors {
  const errors: StepErrors = {};
  if (step === "names") {
    state.names.forEach((raw, i) => {
      const v = raw.trim();
      const key = i === 0 ? "name0" : "name1";
      if (!v) errors[key] = "required";
      else if (v.length > NAME_MAX) errors[key] = "too_long";
    });
  }
  if (step === "date") {
    if (!isValidTimeZone(state.timezone)) errors.timezone = "timezone";
    if (!state.noDate) {
      if (!state.date) errors.date = "required";
      else {
        const r = validateEventDate(state.date, now);
        if (!r.ok) errors.date = `date_${r.error}`;
      }
    }
  }
  if (step === "style" && !isValidStyle(state.templateId, state.paletteId)) errors.style = "required";
  return errors;
}

/** Todos los pasos previos al indicado son válidos (no se puede saltar un paso inválido). */
export function canReach(state: WizardState, step: WizardStep, now?: Date): boolean {
  const target = WIZARD_STEPS.indexOf(step);
  return WIZARD_STEPS.slice(0, target).every((s) => Object.keys(validateStep(state, s, now)).length === 0);
}

export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case "setName": {
      const names: [string, string] = [...state.names];
      // AT-02: el campo se limita a 40 caracteres
      names[action.index] = action.value.slice(0, NAME_MAX);
      return { ...state, names };
    }
    case "setDate":
      return { ...state, date: action.value, noDate: false };
    case "setNoDate":
      return { ...state, noDate: action.value, date: action.value ? "" : state.date };
    case "setTimezone":
      return { ...state, timezone: action.value };
    case "setCategory":
      return { ...state, category: action.value };
    case "selectStyle":
      return isValidStyle(action.templateId, action.paletteId)
        ? { ...state, templateId: action.templateId, paletteId: action.paletteId }
        : state;
    case "goTo":
      return canReach(state, action.step) ? { ...state, step: action.step } : state;
    case "back": {
      const i = WIZARD_STEPS.indexOf(state.step);
      return i > 0 ? { ...state, step: WIZARD_STEPS[i - 1] as WizardStep } : state;
    }
    case "next": {
      if (Object.keys(validateStep(state, state.step, action.now)).length > 0) return state;
      const i = WIZARD_STEPS.indexOf(state.step);
      return i < WIZARD_STEPS.length - 1 ? { ...state, step: WIZARD_STEPS[i + 1] as WizardStep } : state;
    }
    case "loadServer": {
      const { doc } = action;
      return {
        ...state,
        step: "style",
        names: [...doc.couple.names],
        date: doc.event.date ?? "",
        noDate: doc.event.date === null,
        timezone: doc.event.timezone,
        templateId: action.templateId,
        paletteId: action.paletteId,
        baseDoc: doc,
        server: action.server,
      };
    }
    case "saved":
      return { ...state, server: action.server };
    case "restore":
      return action.state;
    case "startOver":
      // AT-11: se descarta el borrador pero se mantienen los nombres
      return {
        ...initialWizardState({ timezone: state.timezone, clientRef: action.clientRef }),
        names: state.names,
      };
  }
}

/**
 * Documento resultante. Si viene del servidor se conserva todo su contenido y solo se
 * sustituyen nombres y fecha; elegir composición/paleta nunca toca el documento (RF-03).
 */
export function buildDoc(state: WizardState, lang: Lang): InvitationDoc {
  const names: [string, string] = [state.names[0].trim(), state.names[1].trim()];
  const date = state.noDate || !state.date ? null : state.date;
  if (state.baseDoc) {
    return {
      ...state.baseDoc,
      couple: { ...state.baseDoc.couple, names },
      event: { ...state.baseDoc.event, date, timezone: state.timezone },
    };
  }
  return createInvitationDoc({ names, lang, date, timezone: state.timezone });
}

export function isStyleCategory(v: unknown): v is StyleCategory {
  return typeof v === "string" && (STYLE_CATEGORIES as readonly string[]).includes(v);
}
