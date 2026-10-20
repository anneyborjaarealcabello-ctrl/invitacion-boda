"use client";

/**
 * Hojas de contenido de la Fase 4 (F-045, F-064…F-067) y barra de formato (F-042).
 * Los campos salen del registro (`fields.ts`); la validación es la del esquema compartido con el
 * servidor (`validateDocForSave`), así nada que el servidor rechace puede aplicarse aquí.
 */
import { musicRef, validateDocForSave, type FormattableField, type InvitationDoc } from "@inv/template-engine";
import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import { fieldForServerError, fieldsOf, getAt, type ContentSheetId, type FieldDef } from "./fields";
import { fieldInput } from "./list-editor";
import { AccountsList, ColorsList, EventDateField, RegistryList, ScheduleList, TimezoneSelect } from "./special-inputs";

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

const FIELD_CODES = new Set([
  "required",
  "too_long",
  "time",
  "https_url",
  "date_format",
  "date_nonexistent",
  "date_too_early",
  "date_too_late",
  "email",
  "e164",
  "timezone",
  "music_url",
  "photo_limit",
]);

function useFieldError() {
  const tf = useTranslations("fields");
  return (code: string | undefined) => (code ? (FIELD_CODES.has(code) ? tf(code) : tf("invalid")) : undefined);
}

const input = fieldInput;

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

// ── hoja de contenido genérica ─────────────────────────────────────────────

/** Colores sugeridos para la paleta de vestimenta (tonos de boda habituales, editables). */
const DRESSCODE_SUGGESTIONS = ["#C9A27A", "#8A9A5B", "#B76E79", "#2F4858", "#E8DCCB", "#6B4E71"] as const;

const INPUT_TYPES: Partial<Record<FieldDef["input"], string>> = { time: "time", email: "email", tel: "tel", url: "url" };

export function ContentSheet(props: {
  sheet: ContentSheetId;
  doc: InvitationDoc;
  errors: Record<string, string>;
  setField: SetField;
  /** Campo de foto (Fase 4.7); se pinta solo si se proporciona */
  renderPhoto?: () => ReactNode;
  /** Galería (Fase 5 · A5); se pinta solo si se proporciona */
  renderGallery?: () => ReactNode;
}) {
  const t = useTranslations("editor.fields");
  const to = useTranslations("editor.options");
  const tc = useTranslations("editor");
  const fieldError = useFieldError();
  const defs = fieldsOf(props.sheet);
  const { doc, setField } = props;

  return (
    <>
      {(props.sheet === "greeting" || props.sheet === "gifts") && <p className="text-sm text-ink-muted">{tc("markdownHint")}</p>}
      {defs.map((def, i) => {
        const value = getAt(doc, def.path);
        const error = fieldError(props.errors[def.path]);
        const hint = def.hint ? t(def.hint) : undefined;
        // La barra de formato va tras el último campo que comparte esa clave (los dos nombres)
        const showFormat = def.format && defs.slice(i + 1).every((d) => d.format !== def.format);
        let control: ReactNode;
        switch (def.input) {
          case "photo":
            control = props.renderPhoto?.() ?? null;
            break;
          case "gallery":
            control = props.renderGallery?.() ?? null;
            break;
          case "schedule":
            control = <ScheduleList items={value as InvitationDoc["schedule"]["items"]} onChange={(v) => setField(def.path, v)} error={error} />;
            break;
          case "accounts":
            control = (
              <>
                {hint && <p className="text-xs text-ink-muted">{hint}</p>}
                <AccountsList items={value as InvitationDoc["gifts"]["accounts"]} onChange={(v) => setField(def.path, v)} error={error} />
              </>
            );
            break;
          case "registry":
            control = <RegistryList items={value as InvitationDoc["gifts"]["registry"]} onChange={(v) => setField(def.path, v)} error={error} />;
            break;
          case "colors":
            control = <ColorsList value={value as string[]} onChange={(v) => setField(def.path, v)} suggestions={DRESSCODE_SUGGESTIONS} label={t(def.label)} hint={hint ?? ""} />;
            break;
          case "date":
            control = <EventDateField value={(value as string | null) ?? null} onChange={(v) => setField(def.path, v)} error={error} label={t(def.label)} hint={hint ?? ""} />;
            break;
          case "timezone":
            control = <TimezoneSelect value={String(value ?? "Europe/Madrid")} onChange={(v) => setField(def.path, v)} label={t(def.label)} error={error} />;
            break;
          case "checkbox":
            control = (
              <div className="flex flex-col gap-1">
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input type="checkbox" data-field-input={def.path} checked={Boolean(value)} onChange={(e) => setField(def.path, e.target.checked)} className="size-5 accent-primary" />
                  {t(def.label)}
                </label>
                {hint && <p className="pl-8 text-xs text-ink-muted">{hint}</p>}
              </div>
            );
            break;
          case "select":
            control = (
              <Field def={def} label={t(def.label)} error={error} hint={hint}>
                {(id, describedBy) => (
                  <select
                    id={id}
                    data-field-input={def.path}
                    value={String(value ?? "")}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy}
                    onChange={(e) => {
                      // Conserva el tipo de la opción (la duración de la agenda es un número)
                      const opt = def.options?.find((o) => String(o.value) === e.target.value);
                      setField(def.path, opt ? opt.value : e.target.value);
                    }}
                    className={input}
                  >
                    {def.options?.map((o) => (
                      <option key={String(o.value)} value={String(o.value)}>
                        {o.literal ? o.label : to(o.label)}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            );
            break;
          default: {
            // La hora general del evento es opcional: vacía se guarda como null
            const nullable = def.path === "event.time";
            control = (
              <Field def={def} label={t(def.label)} error={error} hint={hint}>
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
                      type={INPUT_TYPES[def.input] ?? "text"}
                      inputMode={def.input === "tel" ? "tel" : undefined}
                      autoComplete="off"
                      value={String(value ?? "")}
                      maxLength={def.max}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={describedBy}
                      onChange={(e) => setField(def.path, nullable && e.target.value === "" ? null : e.target.value)}
                      className={input}
                    />
                  )
                }
              </Field>
            );
            if (def.path === "music.url") {
              control = (
                <>
                  {control}
                  <MusicCheck source={doc.music.source} url={doc.music.url} />
                </>
              );
            }
          }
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

/** Comprueba el enlace sin cargar nada del proveedor (sin cookies ni rastreo hasta la Fase 8). */
function MusicCheck(props: { source: InvitationDoc["music"]["source"]; url: string }) {
  const t = useTranslations("editor.music");
  if (props.source === "none") return <p className="text-xs text-ink-muted">{t("none")}</p>;
  if (!props.url.trim()) return null;
  const ok = musicRef(props.source, props.url) !== null;
  return (
    <p role="status" data-testid="music-check" className={`text-sm ${ok ? "text-ink" : "text-danger"}`}>
      {ok ? t("ok") : t("bad")}
    </p>
  );
}
