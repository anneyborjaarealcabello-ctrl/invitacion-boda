"use client";

/**
 * Hojas de contenido de la Fase 4 (F-045, F-064…F-067) y barra de formato (F-042).
 * Los campos salen del registro (`fields.ts`); la validación es la del esquema compartido con el
 * servidor (`validateDocForSave`), así nada que el servidor rechace puede aplicarse aquí.
 */
import { validateDocForSave, type FormattableField, type InvitationDoc } from "@inv/template-engine";
import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import { fieldForServerError, fieldsOf, getAt, type ContentSheetId, type FieldDef } from "./fields";

type TextStyle = InvitationDoc["textStyles"][string];
type SetField = (path: string, value: unknown) => void;

/** Errores del documento que pertenecen a los campos de una hoja: { ruta: código }. */
export function sheetErrors(doc: InvitationDoc, sheet: ContentSheetId): Record<string, string> {
  const parsed = validateDocForSave(doc);
  if (parsed.success) return {};
  const out: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const def = fieldForServerError(issue.path.join("."));
    if (def && def.sheet === sheet && !(def.path in out)) out[def.path] = issue.message;
  }
  return out;
}

const FIELD_CODES = new Set(["required", "too_long", "time", "https_url", "date_format"]);

function useFieldError() {
  const tf = useTranslations("fields");
  return (code: string | undefined) => (code ? (FIELD_CODES.has(code) ? tf(code) : tf("invalid")) : undefined);
}

const input = "min-h-11 w-full rounded-field border border-line bg-surface px-3 text-base aria-[invalid]:border-danger";

function Field(props: { def: FieldDef; label: string; error?: string; hint?: ReactNode; children: (id: string, describedBy: string | undefined) => ReactNode }) {
  const id = useId();
  const errId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = [props.error ? errId : null, props.hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {props.label}
      </label>
      {props.children(id, describedBy)}
      {props.hint && (
        <p id={hintId} className="text-xs text-ink-muted">
          {props.hint}
        </p>
      )}
      {props.error && (
        <p id={errId} role="alert" className="text-sm text-danger">
          {props.error}
        </p>
      )}
    </div>
  );
}

// ── barra de formato (F-042) ───────────────────────────────────────────────

const SCALE_MIN = 50;
const SCALE_MAX = 200;
const SCALE_STEP = 10;

export function FormatBar(props: { field: FormattableField; label: string; style: TextStyle | undefined; onChange: (s: TextStyle | undefined) => void }) {
  const t = useTranslations("editor.format");
  const s = props.style ?? {};
  const scale = s.scale ?? 100;
  const set = (patch: Partial<TextStyle>) => {
    const next = { ...s, ...patch };
    // Valores por defecto fuera: el documento solo guarda lo que cambia
    for (const k of Object.keys(next) as (keyof TextStyle)[]) if (next[k] === undefined || next[k] === false || (k === "scale" && next[k] === 100)) delete next[k];
    props.onChange(Object.keys(next).length ? next : undefined);
  };
  const btn = (active: boolean) =>
    `min-h-11 min-w-11 rounded-field border px-2 text-sm ${active ? "border-primary bg-primary text-white" : "border-line bg-surface hover:border-primary"}`;
  return (
    <div role="group" aria-label={t("label", { field: props.label })} data-format-bar={props.field} className="flex flex-wrap items-center gap-1.5">
      <button type="button" aria-pressed={Boolean(s.bold)} onClick={() => set({ bold: !s.bold })} className={`${btn(Boolean(s.bold))} font-bold`}>
        {t("bold")}
      </button>
      <button type="button" aria-pressed={Boolean(s.italic)} onClick={() => set({ italic: !s.italic })} className={`${btn(Boolean(s.italic))} italic`}>
        {t("italic")}
      </button>
      {/* Nombre accesible en texto oculto (no aria-label): "A−" visible no forma parte del nombre (WCAG 2.5.3) */}
      <button type="button" disabled={scale <= SCALE_MIN} onClick={() => set({ scale: Math.max(SCALE_MIN, scale - SCALE_STEP) })} className={`${btn(false)} disabled:opacity-40`}>
        <span aria-hidden>A−</span>
        <span className="sr-only">{t("smaller")}</span>
      </button>
      <span className="min-w-12 text-center text-sm tabular-nums" aria-live="polite" aria-label={t("size", { value: scale })}>
        {scale}%
      </span>
      <button type="button" disabled={scale >= SCALE_MAX} onClick={() => set({ scale: Math.min(SCALE_MAX, scale + SCALE_STEP) })} className={`${btn(false)} disabled:opacity-40`}>
        <span aria-hidden>A+</span>
        <span className="sr-only">{t("bigger")}</span>
      </button>
      {(["left", "center", "right"] as const).map((a) => (
        <button key={a} type="button" aria-pressed={s.align === a} onClick={() => set({ align: s.align === a ? undefined : a })} className={btn(s.align === a)}>
          <span aria-hidden>{a === "left" ? "⇤" : a === "center" ? "↔" : "⇥"}</span>
          <span className="sr-only">{t(`align_${a}`)}</span>
        </button>
      ))}
      {props.style && (
        <button type="button" onClick={() => props.onChange(undefined)} className="min-h-11 px-2 text-sm font-semibold text-primary underline underline-offset-4">
          {t("reset")}
        </button>
      )}
    </div>
  );
}

// ── programa (lista) ───────────────────────────────────────────────────────

type ScheduleItem = InvitationDoc["schedule"]["items"][number];
const SCHEDULE_MAX = 20;

function newItemId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function ScheduleEditor(props: { items: ScheduleItem[]; onChange: (items: ScheduleItem[]) => void; error?: string }) {
  const t = useTranslations("editor.schedule");
  const update = (i: number, patch: Partial<ScheduleItem>) => props.onChange(props.items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...props.items];
    const [it] = next.splice(i, 1);
    if (it) next.splice(i + d, 0, it);
    props.onChange(next);
  };
  return (
    <fieldset className="flex flex-col gap-3" data-field-input="schedule.items">
      <legend className="mb-1 text-sm font-semibold">{t("legend")}</legend>
      {props.items.length === 0 && <p className="text-sm text-ink-muted">{t("empty")}</p>}
      <ol className="flex flex-col gap-3">
        {props.items.map((it, i) => (
          <li key={it.id} className="flex flex-col gap-2 rounded-field border border-line bg-surface p-3">
            <div className="flex gap-2">
              <label className="flex w-28 flex-col gap-1 text-xs font-semibold">
                {t("time")}
                <input type="time" value={it.time} onChange={(e) => update(i, { time: e.target.value })} className={input} />
              </label>
              <label className="flex flex-1 flex-col gap-1 text-xs font-semibold">
                {t("label")}
                <input value={it.label} maxLength={120} onChange={(e) => update(i, { label: e.target.value })} className={input} />
              </label>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("up", { n: i + 1 })} className="min-h-11 min-w-11 rounded-field border border-line disabled:opacity-40">
                ↑
              </button>
              <button type="button" disabled={i === props.items.length - 1} onClick={() => move(i, 1)} aria-label={t("down", { n: i + 1 })} className="min-h-11 min-w-11 rounded-field border border-line disabled:opacity-40">
                ↓
              </button>
              <button type="button" onClick={() => props.onChange(props.items.filter((_, j) => j !== i))} className="min-h-11 rounded-field border border-line px-3 text-danger">
                {t("remove", { n: i + 1 })}
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        disabled={props.items.length >= SCHEDULE_MAX}
        onClick={() => props.onChange([...props.items, { id: newItemId(), time: "", label: "" }])}
        className="min-h-11 self-start rounded-full border border-primary px-4 font-semibold text-primary disabled:opacity-40"
      >
        {t("add")}
      </button>
      {props.items.length >= SCHEDULE_MAX && <p className="text-xs text-ink-muted">{t("max", { max: SCHEDULE_MAX })}</p>}
      {props.error && (
        <p role="alert" className="text-sm text-danger">
          {props.error}
        </p>
      )}
    </fieldset>
  );
}

// ── hoja de contenido genérica ─────────────────────────────────────────────

export function ContentSheet(props: {
  sheet: ContentSheetId;
  doc: InvitationDoc;
  errors: Record<string, string>;
  setField: SetField;
  /** Campo de foto (Fase 4.7); se pinta solo si se proporciona */
  renderPhoto?: () => ReactNode;
}) {
  const t = useTranslations("editor.fields");
  const tc = useTranslations("editor");
  const fieldError = useFieldError();
  const defs = fieldsOf(props.sheet);
  const { doc, setField } = props;

  return (
    <>
      {props.sheet === "greeting" && <p className="text-sm text-ink-muted">{tc("markdownHint")}</p>}
      {defs.map((def, i) => {
        const value = getAt(doc, def.path);
        const error = fieldError(props.errors[def.path]);
        // La barra de formato va tras el último campo que comparte esa clave (los dos nombres)
        const showFormat = def.format && defs.slice(i + 1).every((d) => d.format !== def.format);
        let control: ReactNode;
        switch (def.input) {
          case "photo":
            control = props.renderPhoto?.() ?? null;
            break;
          case "schedule":
            control = <ScheduleEditor items={value as ScheduleItem[]} onChange={(items) => setField(def.path, items)} error={error} />;
            break;
          case "checkbox":
            control = (
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input type="checkbox" data-field-input={def.path} checked={Boolean(value)} onChange={(e) => setField(def.path, e.target.checked)} className="size-5 accent-primary" />
                {t(def.label)}
              </label>
            );
            break;
          default:
            control = (
              <Field def={def} label={t(def.label)} error={error} hint={def.path === "couple.monogram" || def.path === "couple.connector" || def.path.endsWith("mapsQuery") ? t(`${def.label}Hint`) : undefined}>
                {(id, describedBy) =>
                  def.input === "textarea" ? (
                    <textarea
                      id={id}
                      data-field-input={def.path}
                      value={String(value ?? "")}
                      maxLength={def.max}
                      rows={def.max && def.max > 500 ? 6 : 3}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={describedBy}
                      onChange={(e) => setField(def.path, e.target.value)}
                      className={`${input} py-2`}
                    />
                  ) : (
                    <input
                      id={id}
                      data-field-input={def.path}
                      type={def.input === "time" ? "time" : "text"}
                      value={String(value ?? "")}
                      maxLength={def.max}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={describedBy}
                      onChange={(e) => setField(def.path, e.target.value)}
                      className={input}
                    />
                  )
                }
              </Field>
            );
        }
        return (
          <div key={def.path} className="flex flex-col gap-2">
            {control}
            {showFormat && def.format && (
              <FormatBar
                field={def.format}
                label={t(def.format === "couple.names" ? "names" : def.label)}
                style={doc.textStyles[def.format]}
                onChange={(s) => {
                  const next = { ...doc.textStyles };
                  if (s) next[def.format as string] = s;
                  else delete next[def.format as string];
                  setField("textStyles", next);
                }}
              />
            )}
          </div>
        );
      })}
    </>
  );
}
