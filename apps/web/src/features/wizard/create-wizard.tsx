"use client";

/**
 * Wizard de creación (S-03, S-04, S-05, S-15): nombres → fecha → estilo preferido →
 * propuesta (reveal) → galería → guardar.
 * Estado en `wizardReducer` (puro, probado); persistencia local en `draft.ts`;
 * servidor vía `api.ts`. La clave de edición solo vive en memoria (ref).
 */
import { eventDateBounds } from "@inv/template-engine";
import { TEMPLATES } from "@inv/templates";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { createDraft, loadServerDraft, newClientRef, readEditLink, updateServerDraft } from "./api";
import { browserStorage, clearDraft, hasMeaningfulContent, loadDraft, saveDraft } from "./draft";
import { GalleryStep, RevealStep } from "./design";
import { DateStep, NamesStep, SaveStep, StyleStep, type SaveOutcome } from "./steps";
import {
  PROGRESS_GROUPS,
  WIZARD_STEPS,
  buildDoc,
  canReach,
  progressIndex,
  initialWizardState,
  validateStep,
  wizardReducer,
  type WizardState,
} from "./wizard";

type Phase = "booting" | "resume" | "editing" | "loadingServer" | "serverNotFound";

function browserTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

export function CreateWizard({
  locale,
  privacyPolicyUrl,
  publishedTemplateIds,
}: {
  locale: "es" | "en";
  /** Política publicada (F-165). Sin ella no se enlaza ninguna política. */
  privacyPolicyUrl: string | null;
  /** Plantillas publicadas en BD (no ocultas ni privadas), en su orden — F-020. */
  publishedTemplateIds: string[];
}) {
  const t = useTranslations("wizard");
  const tf = useTranslations("fields");
  const [state, dispatch] = useReducer(wizardReducer, undefined, () =>
    initialWizardState({ clientRef: "00000000-0000-4000-8000-000000000000" }),
  );
  const [phase, setPhase] = useState<Phase>("booting");
  const [pending, setPending] = useState<WizardState | null>(null);
  // Campos que la persona ya ha visitado: sus errores se muestran al salir del campo
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [saveOutcome, setSaveOutcome] = useState<SaveOutcome | null>(null);
  const editKeyRef = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lastStepRef = useRef<string | null>(null);

  // Arranque: enlace privado de edición > borrador local > nuevo
  useEffect(() => {
    const link = readEditLink(window.location);
    if (link) {
      // La clave sale de la barra de direcciones en cuanto se lee (no queda en el historial)
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setPhase("loadingServer");
      void loadServerDraft(link.slug, link.editKey).then((r) => {
        if (!r.ok) {
          setPhase("serverNotFound");
          return;
        }
        editKeyRef.current = link.editKey;
        dispatch({ type: "restore", state: initialWizardState({ timezone: browserTimeZone(), clientRef: newClientRef() }) });
        dispatch({
          type: "loadServer",
          doc: r.data.doc,
          templateId: r.data.templateId,
          paletteId: r.data.paletteId,
          server: { slug: r.data.slug, version: r.data.version },
        });
        setPhase("editing");
      });
      return;
    }
    const loaded = loadDraft(browserStorage());
    if (loaded.status === "found" && hasMeaningfulContent(loaded.state)) {
      setPending(loaded.state);
      setPhase("resume");
      return;
    }
    dispatch({ type: "restore", state: initialWizardState({ timezone: browserTimeZone(), clientRef: newClientRef() }) });
    setPhase("editing");
  }, []);

  // Guardado automático local en cada cambio (F-050)
  useEffect(() => {
    if (phase === "editing") saveDraft(browserStorage(), state);
  }, [state, phase]);

  // Al CAMBIAR de paso, el foco va al título (lectores de pantalla). En la carga inicial se
  // respeta el autofocus del primer campo.
  useEffect(() => {
    if (phase !== "editing") return;
    if (lastStepRef.current !== null && lastStepRef.current !== state.step) headingRef.current?.focus();
    lastStepRef.current = state.step;
    setTouched({});
  }, [state.step, phase]);

  const published = useMemo(
    () => publishedTemplateIds.map((id) => TEMPLATES.find((t) => t.id === id)).filter((t) => t !== undefined),
    [publishedTemplateIds],
  );
  const selectionPublished = published.some(
    (t) => t.id === state.templateId && t.palettes.some((p) => p.id === state.paletteId),
  );
  const errors = validateStep(state, state.step);
  // En la galería se pueden editar nombres y fecha (F-028): para continuar, todo debe ser válido
  // y el diseño elegido debe estar publicado
  const hasErrors =
    Object.keys(errors).length > 0 || (state.step === "gallery" && (!selectionPublished || !canReach(state, "save")));
  const stepIndex = WIZARD_STEPS.indexOf(state.step);
  const progress = progressIndex(state.step);
  const touch = useCallback((key: string) => setTouched((t) => (t[key] ? t : { ...t, [key]: true })), []);

  const next = useCallback(() => {
    if (Object.keys(validateStep(state, state.step)).length > 0) {
      // Envío con Enter estando incompleto: se muestran todos los errores del paso
      setTouched({ name0: true, name1: true, date: true, timezone: true, style: true });
      return;
    }
    dispatch({ type: "next" });
  }, [state]);

  async function save(contact: { email: string; privacy: boolean }): Promise<void> {
    const doc = buildDoc(state, locale);
    if (state.server) {
      const key = editKeyRef.current;
      if (!key) {
        setSaveOutcome({ kind: "error", code: "KEY_LOST" });
        return;
      }
      const r = await updateServerDraft(state.server.slug, key, {
        templateId: state.templateId,
        paletteId: state.paletteId,
        doc,
        version: state.server.version,
      });
      if (r.ok) {
        dispatch({ type: "saved", server: { slug: r.data.slug, version: r.data.version } });
        setSaveOutcome({ kind: "updated" });
      } else setSaveOutcome({ kind: "error", code: r.error.code, fields: r.error.fields });
      return;
    }
    const r = await createDraft({
      templateId: state.templateId,
      paletteId: state.paletteId,
      doc,
      contact: { email: contact.email },
      consents: { privacy: contact.privacy },
      clientRef: state.clientRef,
    });
    if (r.ok) {
      editKeyRef.current = r.data.editKey;
      dispatch({ type: "saved", server: { slug: r.data.slug, version: r.data.version } });
      setSaveOutcome({ kind: "created", email: contact.email, emailSent: r.data.emailSent, editUrl: r.data.editUrl });
    } else setSaveOutcome({ kind: "error", code: r.error.code, fields: r.error.fields });
  }

  if (phase === "booting" || phase === "loadingServer") {
    return (
      <Shell>
        <p role="status" className="text-center text-ink-muted">
          {phase === "loadingServer" ? t("edit.loading") : "…"}
        </p>
      </Shell>
    );
  }

  if (phase === "serverNotFound") {
    return (
      <Shell>
        <p role="alert" className="mb-6 text-center">{t("edit.notFound")}</p>
        <div className="text-center">
          <Link href="/acceso" className="font-semibold text-primary underline underline-offset-4">
            {t("save.goPanel")}
          </Link>
        </div>
      </Shell>
    );
  }

  if (phase === "resume" && pending) {
    return (
      <Shell>
        <div role="dialog" aria-modal="true" aria-labelledby="resume-title" className="rounded-sheet border border-line bg-surface p-6 text-center shadow-sm sm:p-8">
          <h1 id="resume-title" className="mb-6 font-display text-2xl leading-snug sm:text-3xl">
            {t("resume.title", { names: `${pending.names[0].trim()} & ${pending.names[1].trim()}` })}
          </h1>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              autoFocus
              onClick={() => {
                dispatch({ type: "restore", state: pending });
                setPending(null);
                setPhase("editing");
              }}
              className="h-12 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong"
            >
              {t("resume.continue")}
            </button>
            <button
              type="button"
              onClick={() => {
                // AT-11: se elimina el borrador local pero se conservan los nombres
                clearDraft(browserStorage());
                dispatch({ type: "restore", state: pending });
                dispatch({ type: "startOver", clientRef: newClientRef() });
                setPending(null);
                setPhase("editing");
              }}
              className="h-12 rounded-full px-6 font-semibold text-primary underline underline-offset-4"
            >
              {t("resume.restart")}
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  const bounds = eventDateBounds(new Date());
  // Un valor introducido e inválido (p. ej. año 0027) se señala al momento; un campo vacío, al salir de él
  const shownNow = (key: keyof typeof errors) => key === "date" && state.date !== "" && !state.noDate;
  const fieldError = (key: keyof typeof errors) =>
    errors[key] && (touched[key] || shownNow(key)) ? tf(errors[key] as string) : undefined;

  return (
    <Shell wide={state.step === "gallery"}>
      <nav aria-label={t("title")} className="mb-6">
        <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {t("stepOf", { current: progress + 1, total: PROGRESS_GROUPS.length })}
        </p>
        <ol className="flex justify-center gap-2">
          {PROGRESS_GROUPS.map((g, i) => (
            <li key={g}>
              <span
                aria-current={i === progress ? "step" : undefined}
                className={`block h-2 w-10 rounded-full ${i <= progress ? "bg-primary" : "bg-line"}`}
              >
                <span className="sr-only">{t(`steps.${g}`)}</span>
              </span>
            </li>
          ))}
        </ol>
      </nav>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (state.step !== "save") next();
        }}
      >
        {state.step === "names" && (
          <NamesStep
            headingRef={headingRef}
            names={state.names}
            onChange={(index, value) => dispatch({ type: "setName", index, value })}
            onBlur={(index) => touch(index === 0 ? "name0" : "name1")}
            errors={[fieldError("name0"), fieldError("name1")]}
          />
        )}
        {state.step === "date" && (
          <DateStep
            headingRef={headingRef}
            date={state.date}
            noDate={state.noDate}
            timezone={state.timezone}
            min={bounds.min}
            max={bounds.max}
            dateError={fieldError("date")}
            timezoneError={fieldError("timezone")}
            onDate={(value) => dispatch({ type: "setDate", value })}
            onDateBlur={() => touch("date")}
            onNoDate={(value) => dispatch({ type: "setNoDate", value })}
            onTimezone={(value) => dispatch({ type: "setTimezone", value })}
          />
        )}
        {state.step === "style" && (
          <StyleStep
            headingRef={headingRef}
            category={state.category}
            onCategory={(value) => dispatch({ type: "setCategory", value })}
          />
        )}
        {state.step === "reveal" && (
          <RevealStep headingRef={headingRef} locale={locale} state={state} published={published} dispatch={dispatch} />
        )}
        {state.step === "gallery" && (
          <GalleryStep headingRef={headingRef} locale={locale} state={state} published={published} dispatch={dispatch} />
        )}
        {state.step === "save" && (
          <SaveStep
            headingRef={headingRef}
            locale={locale}
            state={state}
            hasKey={editKeyRef.current !== null}
            privacyPolicyUrl={privacyPolicyUrl}
            outcome={saveOutcome}
            onSave={save}
            onClearOutcome={() => setSaveOutcome(null)}
          />
        )}

        <div className="sticky bottom-0 mt-8 flex gap-3 border-t border-line bg-bg/95 py-4 backdrop-blur">
          {stepIndex > 0 && (
            <button
              type="button"
              onClick={() => dispatch({ type: "back" })}
              className="h-12 flex-1 rounded-full border border-line px-6 font-semibold hover:bg-surface-2"
            >
              {t("back")}
            </button>
          )}
          {state.step !== "save" && state.step !== "reveal" && (
            <button
              id="wizard-next"
              type="submit"
              // AT-02: deshabilitado de verdad mientras el paso no es válido; el motivo se explica abajo
              disabled={hasErrors}
              aria-describedby={hasErrors ? "next-hint" : undefined}
              className="h-12 flex-[2] rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong disabled:cursor-not-allowed disabled:bg-primary-muted"
            >
              {t("next")}
            </button>
          )}
        </div>
        {state.step !== "save" && state.step !== "reveal" && hasErrors && (
          <p id="next-hint" className="text-center text-sm text-ink-muted">
            {t(`hint.${state.step}`)}
          </p>
        )}
      </form>
      <p className="mt-2 text-center text-xs text-ink-muted">{t("localOnly")}</p>
    </Shell>
  );
}

function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <main className={`mx-auto flex min-h-dvh w-full ${wide ? "max-w-4xl" : "max-w-xl"} flex-col justify-center px-4 py-8 sm:px-6`}>
      {children}
    </main>
  );
}
