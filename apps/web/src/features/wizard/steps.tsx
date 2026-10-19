"use client";

import { NAME_MAX } from "@inv/template-engine";
import { STYLE_CATEGORIES, rankTemplates, type Palette, type TemplateManifest } from "@inv/templates";
import { useTranslations } from "next-intl";
import { useMemo, useState, type RefObject } from "react";
import { Link } from "@/i18n/navigation";
import type { StyleCategory } from "@inv/templates";
import type { WizardState } from "./wizard";

const label = "text-xs font-semibold uppercase tracking-wider text-ink-muted";
const input =
  "h-14 w-full rounded-field border border-line bg-surface px-4 text-lg outline-none focus:border-primary aria-[invalid]:border-danger";

function Heading({ headingRef, children }: { headingRef: RefObject<HTMLHeadingElement | null>; children: React.ReactNode }) {
  return (
    <h1 ref={headingRef} tabIndex={-1} className="mb-6 text-center font-display text-3xl leading-tight outline-none sm:text-4xl">
      {children}
    </h1>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="text-sm text-danger">
      {message}
    </p>
  ) : null;
}

export function NamesStep(props: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  names: [string, string];
  errors: [string | undefined, string | undefined];
  onChange: (index: 0 | 1, value: string) => void;
  onBlur: (index: 0 | 1) => void;
}) {
  const t = useTranslations("wizard.names");
  return (
    <section>
      <Heading headingRef={props.headingRef}>{t("title")}</Heading>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {([0, 1] as const).map((i) => (
          <div key={i} className="flex flex-1 flex-col gap-1.5">
            <label htmlFor={`name${i}`} className={label}>
              {t(i === 0 ? "name1Label" : "name2Label")}
            </label>
            <input
              id={`name${i}`}
              value={props.names[i]}
              maxLength={NAME_MAX}
              autoComplete="off"
              autoFocus={i === 0}
              placeholder={t(i === 0 ? "placeholder1" : "placeholder2")}
              aria-invalid={props.errors[i] ? true : undefined}
              aria-describedby={props.errors[i] ? `name${i}-error` : undefined}
              onChange={(e) => props.onChange(i, e.target.value)}
              onBlur={() => props.onBlur(i)}
              className={input}
            />
            <FieldError id={`name${i}-error`} message={props.errors[i]} />
          </div>
        ))}
      </div>
      <p aria-hidden className="mt-4 text-center font-display text-2xl text-ink-muted">
        {props.names[0].trim() || "…"} &amp; {props.names[1].trim() || "…"}
      </p>
    </section>
  );
}

function timeZones(current: string): string[] {
  try {
    const all = Intl.supportedValuesOf("timeZone");
    return all.includes(current) ? all : [current, ...all];
  } catch {
    return [current];
  }
}

export function DateStep(props: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  date: string;
  noDate: boolean;
  timezone: string;
  min: string;
  max: string;
  dateError?: string;
  timezoneError?: string;
  onDate: (v: string) => void;
  onDateBlur: () => void;
  onNoDate: (v: boolean) => void;
  onTimezone: (v: string) => void;
}) {
  const t = useTranslations("wizard.date");
  const zones = useMemo(() => timeZones(props.timezone), [props.timezone]);
  return (
    <section>
      <Heading headingRef={props.headingRef}>{t("title")}</Heading>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="event-date" className={label}>
          {t("label")}
        </label>
        <input
          id="event-date"
          type="date"
          value={props.date}
          min={props.min}
          max={props.max}
          disabled={props.noDate}
          aria-invalid={props.dateError ? true : undefined}
          aria-describedby={props.dateError ? "event-date-error" : undefined}
          onChange={(e) => props.onDate(e.target.value)}
          onBlur={props.onDateBlur}
          className={`${input} disabled:opacity-50`}
        />
        <FieldError id="event-date-error" message={props.dateError} />
      </div>
      <label className="mt-4 flex min-h-12 cursor-pointer items-center gap-3 rounded-field border border-line bg-surface px-4">
        <input
          type="checkbox"
          checked={props.noDate}
          onChange={(e) => props.onNoDate(e.target.checked)}
          className="size-5 accent-primary"
        />
        <span>{t("noDate")}</span>
      </label>
      <div className="mt-6 flex flex-col gap-1.5">
        <label htmlFor="event-tz" className={label}>
          {t("timezoneLabel")}
        </label>
        <select
          id="event-tz"
          value={props.timezone}
          onChange={(e) => props.onTimezone(e.target.value)}
          aria-invalid={props.timezoneError ? true : undefined}
          className="h-12 w-full rounded-field border border-line bg-surface px-3"
        >
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <FieldError id="event-tz-error" message={props.timezoneError} />
        <p className="text-sm text-ink-muted">{t("hint")}</p>
      </div>
    </section>
  );
}

function formatDate(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/** Vista previa mínima con los tokens de la paleta. No es un diseño definitivo (D-6). */
function StylePreview({ template, palette, names, dateText }: { template: TemplateManifest; palette: Palette; names: string; dateText: string }) {
  const tk = palette.tokens;
  return (
    <div
      aria-hidden
      className="flex aspect-[3/4] flex-col items-center justify-center rounded-field border p-4 text-center"
      style={{ background: tk.background, borderColor: tk.accent, color: tk.text }}
    >
      <span className="mb-2 h-px w-10" style={{ background: tk.accent }} />
      <span className="text-2xl leading-tight" style={{ color: tk.title, fontFamily: `"${template.fonts.title}", Georgia, serif` }}>
        {names}
      </span>
      <span className="mt-2 text-sm" style={{ fontFamily: `"${template.fonts.body}", Georgia, serif` }}>
        {dateText}
      </span>
      <span className="mt-2 h-px w-10" style={{ background: tk.accent }} />
    </div>
  );
}

export function StyleStep(props: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  locale: "es" | "en";
  state: WizardState;
  onCategory: (c: StyleCategory | null) => void;
  onSelect: (templateId: string, paletteId: string) => void;
}) {
  const t = useTranslations("wizard.style");
  const ts = useTranslations("styles");
  const { state } = props;
  const names = `${state.names[0].trim()} & ${state.names[1].trim()}`;
  const dateText = state.date && !state.noDate ? formatDate(state.date, props.locale) : t("noDateYet");
  const ranked = rankTemplates(state.category);
  const options = ranked.flatMap((tpl) => tpl.palettes.map((p) => ({ tpl, p })));
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.tpl.id === state.templateId && o.p.id === state.paletteId),
  );

  // Patrón WAI-ARIA de radiogroup: una sola parada de tabulación y flechas para moverse
  function onRadioKey(e: React.KeyboardEvent<HTMLDivElement>) {
    const delta = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const target = delta !== undefined ? (selectedIndex + delta + options.length) % options.length : e.key === "Home" ? 0 : e.key === "End" ? options.length - 1 : -1;
    if (target < 0) return;
    e.preventDefault();
    const o = options[target];
    if (!o) return;
    props.onSelect(o.tpl.id, o.p.id);
    e.currentTarget.querySelector<HTMLElement>(`[data-testid="style-${o.tpl.id}-${o.p.id}"]`)?.focus();
  }

  return (
    <section>
      <Heading headingRef={props.headingRef}>{t("title")}</Heading>
      <fieldset className="mb-6">
        <legend className={`${label} mb-2`}>{t("categoryLabel")}</legend>
        <div className="flex flex-wrap gap-2">
          {[...STYLE_CATEGORIES, null].map((c) => {
            const active = state.category === c;
            return (
              <button
                key={c ?? "none"}
                type="button"
                aria-pressed={active}
                onClick={() => props.onCategory(c)}
                className={`min-h-10 rounded-full border px-4 text-sm ${active ? "border-primary bg-primary text-white" : "border-line bg-surface"}`}
              >
                {c ? ts(c) : t("unknown")}
              </button>
            );
          })}
        </div>
      </fieldset>

      <h2 className={`${label} mb-1`}>{t("compositionsTitle")}</h2>
      <p className="mb-3 text-sm text-ink-muted">{t("provisional")}</p>
      <div role="radiogroup" aria-label={t("compositionsTitle")} onKeyDown={onRadioKey} className="grid grid-cols-2 gap-3 sm:gap-4">
        {options.map(({ tpl, p }, index) => {
            const selected = index === selectedIndex;
            return (
              <button
                key={`${tpl.id}:${p.id}`}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                data-testid={`style-${tpl.id}-${p.id}`}
                onClick={() => props.onSelect(tpl.id, p.id)}
                className={`flex flex-col gap-2 rounded-sheet border-2 p-2 text-left transition ${selected ? "border-primary" : "border-transparent hover:border-line"}`}
              >
                <StylePreview template={tpl} palette={p} names={names} dateText={dateText} />
                <span className="px-1 text-sm font-semibold">{tpl.name[props.locale]}</span>
                <span className="px-1 text-xs text-ink-muted">
                  {t("palette")}: {p.name[props.locale]}
                  {selected && <span className="ml-1 text-primary">· {t("selected")}</span>}
                </span>
              </button>
            );
          })}
      </div>
    </section>
  );
}

export type SaveOutcome =
  | { kind: "created"; email: string; emailSent: boolean; editUrl: string }
  | { kind: "updated" }
  | { kind: "error"; code: string; fields?: Record<string, string> };

export function SaveStep(props: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  locale: "es" | "en";
  state: WizardState;
  hasKey: boolean;
  privacyPolicyUrl: string | null;
  outcome: SaveOutcome | null;
  onSave: (c: { email: string; privacy: boolean }) => Promise<void>;
  onClearOutcome: () => void;
}) {
  const t = useTranslations("wizard.save");
  const tf = useTranslations("fields");
  const te = useTranslations("errors");
  const [email, setEmail] = useState("");
  const [privacy, setPrivacy] = useState(false);
  // Sin casilla de marketing hasta que existan marca y política (D-3, F-165)
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const { state, outcome } = props;

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const serverFields = outcome?.kind === "error" ? (outcome.fields ?? {}) : {};
  const emailError = (tried && !emailValid ? "email" : undefined) ?? serverFields["contact.email"];
  const privacyError = tried && !privacy ? "required" : undefined;
  const isUpdate = state.server !== null;

  async function submit() {
    setTried(true);
    props.onClearOutcome();
    if (!isUpdate && (!emailValid || !privacy)) return;
    setBusy(true);
    try {
      await props.onSave({ email: email.trim(), privacy });
    } finally {
      setBusy(false);
    }
  }

  if (outcome?.kind === "created") {
    return (
      <section aria-live="polite">
        <Heading headingRef={props.headingRef}>{t("savedTitle")}</Heading>
        {outcome.emailSent ? (
          <p className="mb-6 text-center">{t("savedText", { email: outcome.email })}</p>
        ) : (
          <div className="mb-6 text-center">
            <p className="mb-2">{t("emailFailed")}</p>
            <code className="block break-all rounded-field bg-surface-2 p-3 text-sm">{outcome.editUrl}</code>
          </div>
        )}
        <div className="text-center">
          <Link href="/acceso" className="font-semibold text-primary underline underline-offset-4">
            {t("goPanel")}
          </Link>
        </div>
      </section>
    );
  }

  const errorMessage =
    outcome?.kind === "error"
      ? outcome.code === "CONFLICT_VERSION"
        ? t("conflict")
        : outcome.code === "DUPLICATE"
          ? t("duplicate")
          : outcome.code === "KEY_LOST"
            ? t("keyLost")
            : outcome.code === "VALIDATION" && Object.keys(serverFields).every((k) => k === "contact.email")
              ? null
              : te.has(outcome.code)
                ? te(outcome.code)
                : te("INTERNAL")
      : null;

  return (
    <section>
      <Heading headingRef={props.headingRef}>{isUpdate ? t("update") : t("title")}</Heading>
      <dl className="mb-6 rounded-sheet border border-line bg-surface p-4 text-sm">
        <dt className={label}>{t("summary")}</dt>
        <dd className="mt-1 font-display text-xl">
          {state.names[0].trim()} &amp; {state.names[1].trim()}
        </dd>
      </dl>

      {isUpdate && !props.hasKey ? (
        <p role="alert" className="text-center">{t("keyLost")}</p>
      ) : (
        <>
          {!isUpdate && (
            <>
              <p className="mb-6 text-center text-ink-muted">{t("text")}</p>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="save-email" className={label}>
                  {t("emailLabel")}
                </label>
                <input
                  id="save-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  aria-invalid={emailError ? true : undefined}
                  aria-describedby={emailError ? "save-email-error" : undefined}
                  onChange={(e) => setEmail(e.target.value)}
                  className={input}
                />
                <FieldError id="save-email-error" message={emailError ? tf(emailError) : undefined} />
              </div>
              <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={privacy}
                  aria-invalid={privacyError ? true : undefined}
                  aria-describedby={privacyError ? "privacy-error" : undefined}
                  onChange={(e) => setPrivacy(e.target.checked)}
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                />
                <span>{t("privacy")} *</span>
              </label>
              <FieldError id="privacy-error" message={privacyError ? tf(privacyError) : undefined} />
              {props.privacyPolicyUrl ? (
                <p className="mt-2 text-sm">
                  <a href={props.privacyPolicyUrl} target="_blank" rel="noopener" className="text-primary underline underline-offset-4">
                    {t("policyLink")}
                  </a>
                </p>
              ) : (
                // Solo puede ocurrir fuera de producción: allí PRIVACY_POLICY_URL es obligatoria
                <p role="note" data-testid="legal-pending" className="mt-3 rounded-field border border-danger/40 bg-danger/5 px-3 py-2 text-xs text-danger">
                  {t("legalPending")}
                </p>
              )}
            </>
          )}
          {outcome?.kind === "updated" && (
            <p role="status" className="mt-4 rounded-field bg-success/10 px-4 py-3 text-center text-success">
              {t("updated")}
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="mt-4 rounded-field bg-danger/10 px-4 py-3 text-sm text-danger">
              {errorMessage}
            </p>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="mt-6 h-12 w-full rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong disabled:bg-primary-muted"
          >
            {busy ? t("submitting") : isUpdate ? t("update") : t("submit")}
          </button>
        </>
      )}
    </section>
  );
}
