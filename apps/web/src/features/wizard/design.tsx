"use client";

/**
 * Elección de diseño (S-04 reveal, S-05 galería): F-014, F-020, F-021, F-022, F-027, F-028.
 * Las tarjetas y la vista completa usan el renderizador real (@inv/templates/render): lo que se
 * ve aquí es lo que verá el editor y, al publicar, los invitados.
 */
import { NAME_MAX } from "@inv/template-engine";
import {
  COLOR_FILTERS,
  STYLE_CATEGORIES,
  galleryOptions,
  getTemplate,
  type ColorFilter,
  type StyleCategory,
  type StyleOption,
  type TemplateManifest,
} from "@inv/templates";
import { InvitationView, formatEventDate } from "@inv/templates/render";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState, type RefObject } from "react";
import { PhoneFrame } from "@/components/phone-frame";
import "../templates/fonts";
import { previewDoc, validateStep, type WizardAction, type WizardState } from "./wizard";

type Dispatch = (a: WizardAction) => void;

/**
 * Fila de filtros: en móvil una sola línea con desplazamiento horizontal (no empuja los diseños
 * fuera de la primera pantalla, P1-4); a partir de sm, envuelta y centrada.
 */
const filterRow =
  "-mx-4 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:thin] sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0";

const chip = (active: boolean) =>
  `min-h-10 shrink-0 rounded-full border px-4 text-sm transition ${active ? "border-primary bg-primary text-white" : "border-line bg-surface hover:border-primary"}`;

function Heading({ headingRef, children }: { headingRef: RefObject<HTMLHeadingElement | null>; children: React.ReactNode }) {
  return (
    <h1 ref={headingRef} tabIndex={-1} className="mb-2 text-center font-display text-3xl leading-tight outline-none sm:text-4xl">
      {children}
    </h1>
  );
}

// ── Propuesta (reveal, F-014) ──────────────────────────────────────────────

export function RevealStep(props: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  locale: "es" | "en";
  state: WizardState;
  published: readonly TemplateManifest[];
  dispatch: Dispatch;
}) {
  const t = useTranslations("wizard.reveal");
  const { state, dispatch } = props;
  const options = useMemo(() => galleryOptions({ preferred: state.category, list: props.published }), [state.category, props.published]);
  const current = options.length ? options[state.revealIndex % options.length] : undefined;
  const doc = previewDoc(state, props.locale);

  return (
    <section>
      <Heading headingRef={props.headingRef}>{t("title")}</Heading>
      {current ? (
        <>
          <p className="mb-4 text-center text-sm text-ink-muted" aria-live="polite">
            {t("counter", { current: (state.revealIndex % options.length) + 1, total: options.length })} ·{" "}
            <span data-testid="reveal-name">
              {current.template.name[props.locale]} — {current.palette.name[props.locale]}
            </span>
          </p>
          <PhoneFrame size="compact" label={t("frameLabel")}>
            <InvitationView embedded doc={doc} templateId={current.template.id} paletteId={current.palette.id} mode="full" />
          </PhoneFrame>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => dispatch({ type: "choose", templateId: current.template.id, paletteId: current.palette.id })}
              className="h-12 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong"
            >
              {t("like")}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "revealNext", count: options.length })}
              className="h-12 rounded-full border border-line px-6 font-semibold hover:bg-surface-2"
            >
              {t("another")}
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "goTo", step: "gallery" })}
              className="h-12 rounded-full px-6 font-semibold text-primary underline underline-offset-4"
            >
              {t("all", { count: options.length })}
            </button>
          </div>
        </>
      ) : (
        <p role="alert" className="text-center text-ink-muted">
          {t("none")}
        </p>
      )}
    </section>
  );
}

// ── Galería (S-05) ─────────────────────────────────────────────────────────

function NamesChip({ locale, state, dispatch }: { locale: "es" | "en"; state: WizardState; dispatch: Dispatch }) {
  const t = useTranslations("wizard.gallery");
  const tw = useTranslations("wizard");
  const tf = useTranslations("fields");
  const [open, setOpen] = useState(false);
  const [tried, setTried] = useState(false);
  const errors = { ...validateStep(state, "names"), ...validateStep(state, "date") };
  const valid = Object.keys(errors).length === 0;
  const date = state.noDate || !state.date ? t("noDate") : !errors.date ? formatEventDate(state.date, locale) : state.date;

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-expanded={false} className="mx-auto flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm hover:border-primary">
        <span data-testid="names-chip" className="font-semibold">
          {state.names[0].trim()} &amp; {state.names[1].trim()}
        </span>
        <span className="text-ink-muted">· {date}</span>
        <span className="text-primary">✎ {t("change")}</span>
      </button>
    );
  }

  // Enter en estos campos no debe enviar el formulario del wizard (el envío implícito lo
  // atribuiría al botón "Continuar"): cierra el editor si los datos son válidos
  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    setTried(true);
    if (valid) setOpen(false);
  };
  const err = (key: keyof typeof errors) => (tried || key === "date") && errors[key] ? tf(errors[key] as string) : undefined;
  return (
    <fieldset className="rounded-sheet border border-line bg-surface p-4">
      <legend className="px-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">{t("changeTitle")}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {([0, 1] as const).map((i) => (
          <label key={i} className="flex flex-col gap-1 text-sm">
            {tw(i === 0 ? "names.name1Label" : "names.name2Label")}
            <input
              value={state.names[i]}
              maxLength={NAME_MAX}
              onChange={(e) => dispatch({ type: "setName", index: i, value: e.target.value })}
              aria-invalid={err(i === 0 ? "name0" : "name1") ? true : undefined}
              onKeyDown={onEnter}
              className="h-11 rounded-field border border-line px-3 aria-[invalid]:border-danger"
            />
            {err(i === 0 ? "name0" : "name1") && <span role="alert" className="text-danger">{err(i === 0 ? "name0" : "name1")}</span>}
          </label>
        ))}
        <label className="flex flex-col gap-1 text-sm">
          {tw("date.label")}
          <input
            type="date"
            value={state.date}
            disabled={state.noDate}
            onChange={(e) => dispatch({ type: "setDate", value: e.target.value })}
            aria-invalid={err("date") ? true : undefined}
            onKeyDown={onEnter}
            className="h-11 rounded-field border border-line px-3 disabled:opacity-50 aria-[invalid]:border-danger"
          />
          {err("date") && state.date !== "" && <span role="alert" className="text-danger">{err("date")}</span>}
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" checked={state.noDate} onChange={(e) => dispatch({ type: "setNoDate", value: e.target.checked })} className="size-5 accent-primary" />
          {tw("date.noDate")}
        </label>
      </div>
      <button
        type="button"
        onClick={() => {
          setTried(true);
          if (valid) setOpen(false);
        }}
        className="mt-4 h-11 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong"
      >
        {t("done")}
      </button>
    </fieldset>
  );
}

function TemplateCard(props: {
  option: StyleOption;
  locale: "es" | "en";
  doc: ReturnType<typeof previewDoc>;
  selected: boolean;
  onOpen: () => void;
}) {
  const t = useTranslations("wizard.gallery");
  const { template, palette } = props.option;
  return (
    <button
      type="button"
      onClick={props.onOpen}
      data-testid={`card-${template.id}-${palette.id}`}
      data-selected={props.selected || undefined}
      className={`flex w-full flex-col gap-2 rounded-sheet border-2 bg-surface p-2 text-left transition hover:border-primary ${props.selected ? "border-primary" : "border-transparent"}`}
    >
      <div className="aspect-[2/3] overflow-hidden rounded-field border border-line">
        <InvitationView embedded doc={props.doc} templateId={template.id} paletteId={palette.id} mode="card" label={`${template.name[props.locale]} — ${palette.name[props.locale]}`} />
      </div>
      <span className="px-1 text-sm font-semibold">{template.name[props.locale]}</span>
      <span className="px-1 text-xs text-ink-muted">
        {palette.name[props.locale]}
        {props.selected && <span className="ml-1 font-semibold text-primary">· {t("selected")}</span>}
      </span>
      <span className="px-1 text-xs text-primary">{t("open")} →</span>
    </button>
  );
}

function FullViewDialog(props: {
  dialogRef: RefObject<HTMLDialogElement | null>;
  locale: "es" | "en";
  doc: ReturnType<typeof previewDoc>;
  open: { templateId: string; paletteId: string } | null;
  onPalette: (paletteId: string) => void;
  onChoose: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("wizard.gallery");
  const template = props.open ? getTemplate(props.open.templateId) : undefined;
  return (
    <dialog
      ref={props.dialogRef}
      onClose={props.onClose}
      aria-labelledby="full-view-title"
      className="m-auto w-[min(100vw-1rem,30rem)] max-w-none rounded-sheet bg-bg p-4 text-ink backdrop:bg-ink/60 sm:p-6"
    >
      {template && props.open && (
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="full-view-title" className="font-display text-2xl">
                {template.name[props.locale]}
              </h2>
              <p className="text-sm text-ink-muted">{template.description[props.locale]}</p>
            </div>
            <button type="button" onClick={() => props.dialogRef.current?.close()} aria-label={t("close")} className="size-10 shrink-0 rounded-full border border-line text-lg hover:bg-surface-2">
              ×
            </button>
          </div>
          <PhoneFrame size="compact" label={t("frameLabel")}>
            <InvitationView embedded doc={props.doc} templateId={template.id} paletteId={props.open.paletteId} mode="full" />
          </PhoneFrame>
          <div role="radiogroup" aria-label={t("palette")} className="flex flex-wrap justify-center gap-2">
            {template.palettes.map((p) => {
              const active = p.id === props.open?.paletteId;
              return (
                <button key={p.id} type="button" role="radio" aria-checked={active} onClick={() => props.onPalette(p.id)} className={chip(active)}>
                  <span aria-hidden className="mr-2 inline-block size-3 rounded-full border border-line align-middle" style={{ background: p.tokens.accent }} />
                  {p.name[props.locale]}
                </button>
              );
            })}
          </div>
          <button type="button" onClick={props.onChoose} className="h-12 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong">
            {t("choose")}
          </button>
        </div>
      )}
    </dialog>
  );
}

export function GalleryStep(props: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  locale: "es" | "en";
  state: WizardState;
  published: readonly TemplateManifest[];
  dispatch: Dispatch;
}) {
  const t = useTranslations("wizard.gallery");
  const tr = useTranslations("wizard.reveal");
  const ts = useTranslations("styles");
  const tc = useTranslations("colors");
  const { state, dispatch, published } = props;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<{ templateId: string; paletteId: string } | null>(null);
  const doc = previewDoc(state, props.locale);

  const options = useMemo(
    () => galleryOptions({ preferred: state.category, category: state.galleryCategory, color: state.galleryColor, list: published }),
    [state.category, state.galleryCategory, state.galleryColor, published],
  );
  // Solo se ofrecen colores con algún diseño publicado
  const availableColors = useMemo(() => {
    const used = new Set(galleryOptions({ list: published }).map((o) => o.palette.color));
    return (Object.keys(COLOR_FILTERS) as ColorFilter[]).filter((c) => used.has(c));
  }, [published]);

  function openFull(o: StyleOption) {
    setOpen({ templateId: o.template.id, paletteId: o.palette.id });
    dialogRef.current?.showModal();
  }

  return (
    <section>
      <Heading headingRef={props.headingRef}>{t("title")}</Heading>
      <p className="mb-4 text-center text-sm text-ink-muted">{t("subtitle")}</p>
      <div className="mb-5">
        <NamesChip locale={props.locale} state={state} dispatch={dispatch} />
      </div>

      <div role="group" aria-label={t("filterStyle")} className={`mb-3 ${filterRow}`}>
        {([null, ...STYLE_CATEGORIES] as (StyleCategory | null)[]).map((c) => (
          <button key={c ?? "all"} type="button" aria-pressed={state.galleryCategory === c} onClick={() => dispatch({ type: "setGalleryCategory", value: c })} className={chip(state.galleryCategory === c)}>
            {c ? ts(c) : t("all")}
          </button>
        ))}
      </div>
      <div role="group" aria-label={t("filterColor")} className={`mb-5 items-center ${filterRow}`}>
        <button type="button" aria-pressed={state.galleryColor === null} onClick={() => dispatch({ type: "setGalleryColor", value: null })} className={chip(state.galleryColor === null)}>
          {t("allColors")}
        </button>
        {availableColors.map((c) => {
          const active = state.galleryColor === c;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active}
              aria-label={tc(c)}
              title={tc(c)}
              onClick={() => dispatch({ type: "setGalleryColor", value: c })}
              className={`size-10 shrink-0 rounded-full border-2 ${active ? "border-primary ring-2 ring-primary ring-offset-2" : "border-line"}`}
              style={{ background: COLOR_FILTERS[c] }}
            />
          );
        })}
      </div>

      <p className="mb-3 text-center text-xs text-ink-muted">{t("provisional")}</p>
      {published.length === 0 ? (
        // Catálogo vacío (todas las plantillas ocultas): no es un problema de filtros
        <p role="alert" className="text-center text-ink-muted">
          {tr("none")}
        </p>
      ) : options.length === 0 ? (
        <div className="text-center">
          <p role="status" className="mb-3 text-ink-muted">
            {t("empty")}
          </p>
          <button
            type="button"
            onClick={() => {
              dispatch({ type: "setGalleryCategory", value: null });
              dispatch({ type: "setGalleryColor", value: null });
            }}
            className="font-semibold text-primary underline underline-offset-4"
          >
            {t("clearFilters")}
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" aria-label={t("listLabel", { count: options.length })}>
          {options.map((o) => (
            <li key={`${o.template.id}:${o.palette.id}`}>
              <TemplateCard
                option={o}
                locale={props.locale}
                doc={doc}
                selected={state.templateId === o.template.id && state.paletteId === o.palette.id}
                onOpen={() => openFull(o)}
              />
            </li>
          ))}
        </ul>
      )}

      <FullViewDialog
        dialogRef={dialogRef}
        locale={props.locale}
        doc={doc}
        open={open}
        onPalette={(paletteId) => setOpen((o) => (o ? { ...o, paletteId } : o))}
        onChoose={() => {
          if (!open) return;
          dialogRef.current?.close();
          dispatch({ type: "choose", templateId: open.templateId, paletteId: open.paletteId });
        }}
        onClose={() => setOpen(null)}
      />
    </section>
  );
}
