"use client";

/**
 * Editor de la invitación (Fase 4; DISENO_TECNICO_FASE4). Une:
 * - estado e historial (`state.ts`, `history.ts`),
 * - vista en vivo con tocar para editar (`preview.tsx`),
 * - hojas de edición (`sheet.tsx`, `content-sheets.tsx`, `style-sheets.tsx`),
 * - autoguardado en servidor (`autosave.ts`) y copia local (`backup.ts`),
 * - atajos de teclado, botón "atrás" del sistema y detección temprana de conflictos.
 */
import { upgradeStoredDoc, type SectionId } from "@inv/template-engine";
import type { TemplateManifest } from "@inv/templates";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { PhoneFrame } from "@/components/phone-frame";
import { Link, useRouter } from "@/i18n/navigation";
import { browserStorage } from "../wizard/draft";
import "../templates/fonts";
import { KEEPALIVE_MAX_BYTES, endEditSession, loadDraft, loadVersion, saveDraft, type ServerDraft } from "./api";
import { AutosaveController, type SaveStatus } from "./autosave";
import { clearBackup, saveBackup } from "./backup";
import { ContentSheet, sheetErrors } from "./content-sheets";
import { CONTENT_SHEETS, STYLE_SHEETS, fieldForServerError, type ContentSheetId, type SheetId } from "./fields";
import { GalleryField } from "./gallery-field";
import { PhotoField } from "./photo-field";
import { SectionsPanel } from "./sections-panel";
import { LivePreview } from "./preview";
import { SaveStatusIndicator } from "./save-status";
import { Sheet } from "./sheet";
import { editorReducer, initEditorState, sheetIsDirty, visibleSnapshot, withNormalizedSections, type Snapshot } from "./state";
import { ColorsSheet, DesignSheet, TypographySheet, colorsBlockedReason } from "./style-sheets";

const DESKTOP_QUERY = "(min-width: 1024px)";
const FINE_POINTER_QUERY = "(pointer: fine)";

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const useIsDesktop = () => useMediaQuery(DESKTOP_QUERY);

const isContent = (id: SheetId): id is ContentSheetId => (CONTENT_SHEETS as readonly string[]).includes(id);
const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

export interface EditorProps {
  slug: string;
  locale: "es" | "en";
  published: readonly TemplateManifest[];
  server: ServerDraft;
  /** Estado inicial recuperado de la copia local (si la persona eligió recuperarla) */
  recovered: { snapshot: Snapshot; stale: boolean } | null;
}

export function Editor(props: EditorProps) {
  const t = useTranslations("editor");
  const router = useRouter();
  const desktop = useIsDesktop();
  const finePointer = useMediaQuery(FINE_POINTER_QUERY);
  // Borradores anteriores: se completa la lista de secciones (las nuevas, al final y ocultas)
  const normalized = useMemo(
    () => withNormalizedSections({ doc: props.server.doc, templateId: props.server.templateId, paletteId: props.server.paletteId }),
    [props.server],
  );
  const serverSnapshot: Snapshot = normalized.snapshot;
  const freshSections = useMemo(() => new Set<SectionId>(normalized.added), [normalized]);
  const [state, dispatch] = useReducer(editorReducer, undefined, () => {
    const s = initEditorState(serverSnapshot);
    return props.recovered ? editorReducer(s, {
          type: "adopt",
          // La copia local puede ser de una versión anterior del editor
          snapshot: withNormalizedSections({ ...props.recovered.snapshot, doc: upgradeStoredDoc(props.recovered.snapshot.doc) }).snapshot,
        }) : s;
  });
  const [hiddenNotice, setHiddenNotice] = useState<SectionId | null>(null);
  const [highlight, setHighlight] = useState<SectionId | null>(null);
  const readOnly = props.server.status === "EXPIRED" || props.server.status === "SUSPENDED";
  const [status, setStatus] = useState<SaveStatus>({ kind: "saved", at: props.server.updatedAt });
  const [sheetErrs, setSheetErrs] = useState<Record<string, string>>({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [info, setInfo] = useState<null | "updatedFromServer" | "otherTab" | "sessionEnded">(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [cancelRequest, setCancelRequest] = useState(0);
  const returnFocus = useRef<HTMLElement | null>(null);
  const focusPending = useRef(false);
  const ignorePop = useRef(false);
  const storage = useMemo(() => browserStorage(), []);

  const present = state.history.present;
  const visible = visibleSnapshot(state);
  const sheet = state.sheet;
  const dirtySheet = sheetIsDirty(state);

  // ── autoguardado ─────────────────────────────────────────────────────────
  const controllerRef = useRef<AutosaveController | null>(null);
  if (controllerRef.current === null) {
    controllerRef.current = new AutosaveController(
      { snapshot: serverSnapshot, version: props.server.version, updatedAt: props.server.updatedAt },
      {
        save: (body, opts) => saveDraft(props.slug, body, opts),
        onStatus: setStatus,
      },
    );
  }
  const controller = controllerRef.current;
  // Montar ⇒ reactivar (el modo estricto de React desmonta y vuelve a montar en desarrollo)
  useEffect(() => {
    controller.resume();
    return () => controller.dispose();
  }, [controller]);

  // Recuperación sobre una versión del servidor más reciente: decisión explícita ⇒ sobrescribir con punto de control
  const recoveredStale = useRef(props.recovered?.stale === true);
  useEffect(() => {
    if (recoveredStale.current) {
      recoveredStale.current = false;
      controller.update(present);
      controller.keepMine(props.server.version);
      return;
    }
    if (!readOnly) controller.update(present);
  }, [present, controller, readOnly, props.server.version]);

  // Copia local: estado aplicado + hoja con cambios sin aplicar
  useEffect(() => {
    const unsaved = controller.hasUnsaved() || dirtySheet;
    if (!unsaved) {
      clearBackup(storage, props.slug);
      return;
    }
    saveBackup(storage, props.slug, {
      snapshot: present,
      sheetDraft: dirtySheet && sheet ? sheet.draft : null,
      baseVersion: controller.serverVersion,
      updatedAt: Date.now(),
    });
  }, [present, sheet, dirtySheet, status, controller, storage, props.slug]);

  // Salir con cambios no confirmados por el servidor: aviso + último intento con keepalive
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => {
      if (controller.hasUnsaved() || dirtySheet) e.preventDefault();
    };
    const pageHide = () => controller.pagehide(KEEPALIVE_MAX_BYTES);
    window.addEventListener("beforeunload", beforeUnload);
    window.addEventListener("pagehide", pageHide);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      window.removeEventListener("pagehide", pageHide);
    };
  }, [controller, dirtySheet]);

  // Detección temprana de conflictos al volver a la pestaña o recuperar la conexión (§8.3)
  const checkServer = useCallback(async () => {
    if (readOnly) return;
    controller.online();
    const r = await loadVersion(props.slug);
    if (!r.ok || r.data.version === controller.serverVersion) return;
    if (controller.hasUnsaved() || state.sheet) {
      controller.markConflict();
      return;
    }
    const full = await loadDraft(props.slug);
    if (!full.ok) return;
    const snap = withNormalizedSections({ doc: full.data.doc, templateId: full.data.templateId, paletteId: full.data.paletteId }).snapshot;
    controller.useServer(snap, full.data.version, full.data.updatedAt);
    dispatch({ type: "adopt", snapshot: snap });
    setInfo("updatedFromServer");
  }, [controller, props.slug, readOnly, state.sheet]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void checkServer();
    };
    const onOnline = () => void checkServer();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [checkServer]);

  // Otra pestaña con la misma invitación
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const id = Math.random().toString(36).slice(2);
    const channel = new BroadcastChannel(`inv-editor-${props.slug}`);
    channel.onmessage = (e: MessageEvent<{ type: string; id: string }>) => {
      if (e.data?.id === id) return;
      setInfo("otherTab");
      if (e.data?.type === "hello") channel.postMessage({ type: "here", id });
    };
    channel.postMessage({ type: "hello", id });
    return () => channel.close();
  }, [props.slug]);

  // ── hojas ────────────────────────────────────────────────────────────────
  const openSheet = useCallback(
    (id: SheetId, focusField: string | null = null, errors: Record<string, string> = {}) => {
      if (readOnly) return;
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setMenuOpen(false);
      setSheetErrs(errors);
      dispatch({ type: "openSheet", id, focusField });
      // "Atrás" del sistema cierra la hoja (Android)
      window.history.pushState({ invSheet: id }, "");
    },
    [readOnly],
  );

  const closeSheet = useCallback((action: "applySheet" | "cancelSheet") => {
    dispatch({ type: action });
    setSheetErrs({});
    if (window.history.state?.invSheet) {
      ignorePop.current = true;
      window.history.back();
    }
    focusPending.current = true;
  }, []);

  // Al cerrarse la hoja, el foco vuelve a quien la abrió (tras el repintado y la navegación de historial)
  useEffect(() => {
    if (sheet || !focusPending.current) return;
    focusPending.current = false;
    const target = returnFocus.current;
    const id = window.setTimeout(() => {
      // En escritorio el panel sustituye a la lista: el botón original ya no existe, pero sí su
      // equivalente recién pintado (mismo data-testid)
      const again = target?.dataset.testid ? document.querySelector<HTMLElement>(`[data-testid="${CSS.escape(target.dataset.testid)}"]`) : null;
      if (target && document.contains(target)) target.focus();
      else if (again) again.focus();
      else document.getElementById("editor-sections")?.focus();
    }, 0);
    return () => window.clearTimeout(id);
  }, [sheet]);

  useEffect(() => {
    const onPop = () => {
      if (ignorePop.current) {
        ignorePop.current = false;
        return;
      }
      if (state.sheet) {
        if (sheetIsDirty(state)) window.history.pushState({ invSheet: state.sheet.id }, "");
        setCancelRequest((n) => n + 1);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [state]);

  function apply() {
    if (!sheet) return;
    if (isContent(sheet.id)) {
      const errs = sheetErrors(sheet.draft.doc, sheet.id);
      if (Object.keys(errs).length > 0) {
        setSheetErrs(errs);
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-testid="editor-sheet"] [aria-invalid="true"]')?.focus());
        return;
      }
    }
    closeSheet("applySheet");
  }

  // ── atajos de teclado (fuera de campos de texto y sin hoja abierta) ───────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      if (k === "s") {
        e.preventDefault();
        controller.flush();
        return;
      }
      if (state.sheet || isTyping(e.target)) return;
      if (k === "z" && !e.shiftKey) {
        e.preventDefault();
        dispatch({ type: "undo" });
      } else if ((k === "z" && e.shiftKey) || k === "y") {
        e.preventDefault();
        dispatch({ type: "redo" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [controller, state.sheet]);

  // ── conflicto ────────────────────────────────────────────────────────────
  async function adoptOtherVersion() {
    const full = await loadDraft(props.slug);
    if (!full.ok) return;
    const snap = withNormalizedSections({ doc: full.data.doc, templateId: full.data.templateId, paletteId: full.data.paletteId }).snapshot;
    controller.useServer(snap, full.data.version, full.data.updatedAt);
    dispatch({ type: "adopt", snapshot: snap });
    setConflictOpen(false);
  }

  async function keepMine() {
    const v = await loadVersion(props.slug);
    if (!v.ok) return;
    controller.keepMine(v.data.version);
    setConflictOpen(false);
  }

  async function leaveDevice() {
    await endEditSession(props.slug);
    clearBackup(storage, props.slug);
    setInfo("sessionEnded");
    router.push("/panel");
  }

  // Revisar un error de validación del servidor: abre la hoja del primer campo
  const reviewTarget =
    status.kind === "error" && status.fields
      ? Object.keys(status.fields)
          .map((k) => ({ key: k, def: fieldForServerError(k) }))
          .find((x) => x.def)
      : undefined;
  const onReview = reviewTarget?.def
    ? () => {
        const errs: Record<string, string> = {};
        for (const [k, v] of Object.entries(status.kind === "error" ? (status.fields ?? {}) : {})) {
          const d = fieldForServerError(k);
          if (d && d.sheet === reviewTarget.def?.sheet) errs[d.path] = v;
        }
        openSheet(reviewTarget.def!.sheet, reviewTarget.def!.path, errs);
      }
    : null;

  // ── render ───────────────────────────────────────────────────────────────
  const names = `${present.doc.couple.names[0]} & ${present.doc.couple.names[1]}`;
  const sheetTitle = sheet ? t(`sheets.${sheet.id}`) : "";
  const blockedReason =
    sheet?.id === "colors" ? colorsBlockedReason(sheet.draft, (key, values) => t(`colors.${key}`, values)) : null;

  const sheetBody: ReactNode = sheet
    ? isContent(sheet.id)
      ? (
          <ContentSheet
            sheet={sheet.id}
            doc={sheet.draft.doc}
            errors={sheetErrs}
            setField={(path, value) => {
              dispatch({ type: "setField", path, value });
              if (sheetErrs[path]) setSheetErrs((errs) => Object.fromEntries(Object.entries(errs).filter(([k]) => k !== path)));
            }}
            renderGallery={
              sheet.id === "gallery"
                ? () => (
                    <GalleryField
                      slug={props.slug}
                      photos={sheet.draft.doc.gallery.photos}
                      heroPhoto={sheet.draft.doc.hero.photo !== null}
                      error={sheetErrs["gallery.photos"]}
                      onChange={(photos) => dispatch({ type: "setField", path: "gallery.photos", value: photos })}
                    />
                  )
                : undefined
            }
            renderPhoto={
              sheet.id === "hero"
                ? () => (
                    <PhotoField
                      slug={props.slug}
                      photo={sheet.draft.doc.hero.photo}
                      onChange={(photo) => dispatch({ type: "setField", path: "hero.photo", value: photo })}
                    />
                  )
                : undefined
            }
          />
        )
      : sheet.id === "design"
        ? <DesignSheet draft={sheet.draft} published={props.published} locale={props.locale} onPick={(templateId, paletteId) => dispatch({ type: "setDraftStyle", templateId, paletteId })} />
        : sheet.id === "colors"
          ? (
              <ColorsSheet
                draft={sheet.draft}
                locale={props.locale}
                onPalette={(paletteId) => dispatch({ type: "setDraftStyle", templateId: sheet.draft.templateId, paletteId })}
                onColors={(colors) => dispatch({ type: "setField", path: "theme.colors", value: colors })}
              />
            )
          : (
              <TypographySheet
                draft={sheet.draft}
                onFonts={({ titleFont, bodyFont }) =>
                  dispatch({ type: "setDraft", draft: { ...sheet.draft, doc: { ...sheet.draft.doc, theme: { ...sheet.draft.doc.theme, titleFont, bodyFont } } } })
                }
              />
            )
    : null;

  const sheetEl = sheet && (
    <Sheet
      key={sheet.id}
      title={sheetTitle}
      presentation={desktop ? "panel" : "dialog"}
      dirty={dirtySheet}
      focusField={sheet.focusField}
      applyBlockedReason={blockedReason}
      onApply={apply}
      onCancel={() => closeSheet("cancelSheet")}
      cancelRequest={cancelRequest}
    >
      {sheetBody}
    </Sheet>
  );

  const sectionMenu = (
    <div className="flex flex-col gap-6">
      <SectionsPanel
        sections={present.doc.sections}
        fresh={freshSections}
        readOnly={readOnly}
        allowDrag={desktop && finePointer}
        onOpen={(id) => openSheet(id)}
        onToggle={(id, enabled) => {
          dispatch({ type: "setSectionEnabled", id, enabled });
          setHiddenNotice(enabled ? null : id);
        }}
        onMoveTo={(id, index) => dispatch({ type: "moveSectionTo", id, index })}
        onHighlight={setHighlight}
      />
      <nav aria-labelledby="style-sheets-title" className="flex flex-col gap-2">
        <h3 id="style-sheets-title" className="text-sm font-semibold uppercase tracking-wider text-ink-muted">{t("menu.style")}</h3>
        <ul className="flex flex-col gap-2">
          {STYLE_SHEETS.map((id) => (
            <li key={id}>
              <button type="button" disabled={readOnly} onClick={() => openSheet(id)} data-testid={`open-${id}`} className="flex min-h-12 w-full items-center justify-between rounded-field border border-line bg-surface px-4 text-left font-semibold hover:border-primary disabled:opacity-50">
                {t(`sheets.${id}`)}
                <span aria-hidden className="text-primary">›</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <button type="button" onClick={() => void leaveDevice()} className="min-h-11 self-start text-sm font-semibold text-ink-muted underline underline-offset-4">
        {t("menu.leaveDevice")}
      </button>
    </div>
  );

  const preview = (
    <LivePreview
      snapshot={visible}
      activeField={sheet?.focusField ?? null}
      activeSection={sheet && isContent(sheet.id) ? sheet.id : null}
      framed={desktop}
      highlightSection={sheet ? null : highlight}
      onPick={(id, field) => (state.sheet ? undefined : openSheet(id, field))}
    />
  );

  const iconBtn = "min-h-11 min-w-11 rounded-full border border-line bg-surface px-3 text-lg disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:border-primary";

  return (
    <div className="min-h-dvh pb-24 lg:pb-8">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 lg:px-6">
          <Link href="/panel" className="min-h-11 shrink-0 content-center px-1 text-sm font-semibold text-primary underline underline-offset-4">
            ← <span className="hidden sm:inline">{t("panel")}</span>
            <span className="sr-only sm:hidden">{t("panel")}</span>
          </Link>
          <h1 className="sr-only">{t("title", { names })}</h1>
          <div className="min-w-0 flex-1">
            <SaveStatusIndicator status={status} locale={props.locale} onRetry={() => controller.retry()} onResolve={() => setConflictOpen(true)} onReview={onReview} />
          </div>
          <button type="button" aria-label={t("undo")} title={t("undo")} disabled={state.history.past.length === 0 || Boolean(sheet) || readOnly} onClick={() => dispatch({ type: "undo" })} className={iconBtn}>
            ↶
          </button>
          <button type="button" aria-label={t("redo")} title={t("redo")} disabled={state.history.future.length === 0 || Boolean(sheet) || readOnly} onClick={() => dispatch({ type: "redo" })} className={iconBtn}>
            ↷
          </button>
          <button type="button" onClick={() => controller.flush()} disabled={readOnly} className="min-h-11 shrink-0 rounded-full bg-primary px-4 font-semibold text-white hover:bg-primary-strong disabled:opacity-50">
            {t("save.button")}
          </button>
        </div>
      </header>

      {(readOnly || info || state.notice || hiddenNotice) && (
        <div className="mx-auto mt-3 flex max-w-6xl flex-col gap-2 px-3 lg:px-6">
          {readOnly && (
            <p role="alert" className="rounded-field border border-line bg-surface-2 p-3 text-sm">
              {t("readOnly")}
            </p>
          )}
          {state.notice === "colorsReset" && (
            <p role="status" className="flex items-center justify-between gap-3 rounded-field border border-line bg-surface-2 p-3 text-sm">
              {t("notices.colorsReset")}
              <button type="button" onClick={() => dispatch({ type: "dismissNotice" })} className="min-h-11 shrink-0 font-semibold text-primary underline underline-offset-4">
                {t("notices.dismiss")}
              </button>
            </p>
          )}
          {hiddenNotice && (
            <p role="status" data-testid="section-hidden-notice" className="flex items-center justify-between gap-3 rounded-field border border-line bg-surface-2 p-3 text-sm">
              {t("sectionsPanel.hiddenNotice", { section: t(`sheets.${hiddenNotice}`) })}
              <span className="flex shrink-0 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    dispatch({ type: "setSectionEnabled", id: hiddenNotice, enabled: true });
                    setHiddenNotice(null);
                  }}
                  className="min-h-11 font-semibold text-primary underline underline-offset-4"
                >
                  {t("sectionsPanel.undoHide")}
                </button>
                <button type="button" onClick={() => setHiddenNotice(null)} aria-label={t("notices.dismiss")} className="min-h-11 min-w-11 font-semibold text-ink-muted">
                  ×
                </button>
              </span>
            </p>
          )}
          {info && (
            <p role="status" className="flex items-center justify-between gap-3 rounded-field border border-line bg-surface-2 p-3 text-sm">
              {t(`notices.${info}`)}
              <button type="button" onClick={() => setInfo(null)} className="min-h-11 shrink-0 font-semibold text-primary underline underline-offset-4">
                {t("notices.dismiss")}
              </button>
            </p>
          )}
        </div>
      )}

      <main className="mx-auto max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-8 lg:px-6 lg:pt-6">
        <div className="lg:sticky lg:top-24 lg:self-start">
          {/* Jerarquía: h1 (editor) → h2 (vista) → h3 (secciones de la invitación incrustada) */}
          <h2 className="sr-only">{t("previewLabel")}</h2>
          <p className="px-4 py-2 text-center text-xs text-ink-muted lg:mb-3">{t("tapHint")}</p>
          {desktop ? (
            <PhoneFrame label={t("previewLabel")}>{preview}</PhoneFrame>
          ) : (
            <section aria-label={t("previewLabel")} className="mx-auto max-w-[480px] overflow-hidden border-y border-line">
              {preview}
            </section>
          )}
        </div>
        {desktop && <aside className="min-w-0">{sheet ? sheetEl : sectionMenu}</aside>}
      </main>

      {!desktop && (
        <nav aria-label={t("menu.label")} className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto grid max-w-xl grid-cols-4">
            {(["sections", "design", "colors", "typography"] as const).map((id) => (
              <button
                key={id}
                type="button"
                disabled={readOnly}
                data-testid={`nav-${id}`}
                onClick={() => (id === "sections" ? setMenuOpen(true) : openSheet(id))}
                className="flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-xs font-semibold disabled:opacity-50"
              >
                <span aria-hidden className="text-lg">
                  {id === "sections" ? "☰" : id === "design" ? "▦" : id === "colors" ? "◐" : "Aa"}
                </span>
                {id === "sections" ? t("menu.title") : t(`sheets.${id}`)}
              </button>
            ))}
          </div>
        </nav>
      )}

      {!desktop && sheetEl}
      {!desktop && menuOpen && <MenuDialog onClose={() => setMenuOpen(false)} label={t("menu.title")} closeLabel={t("menu.close")}>{sectionMenu}</MenuDialog>}
      {conflictOpen && <ConflictDialog onUseOther={() => void adoptOtherVersion()} onKeepMine={() => void keepMine()} onClose={() => setConflictOpen(false)} />}
    </div>
  );
}

function MenuDialog(props: { onClose: () => void; label: string; closeLabel: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label={props.label} onClose={props.onClose} className="m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-sheet bg-bg p-4 pb-8 text-ink backdrop:bg-ink/50 md:m-auto md:max-w-md md:rounded-sheet">
      <div className="mb-2 flex justify-end">
        <button type="button" onClick={() => ref.current?.close()} className="min-h-11 rounded-full px-3 font-semibold text-ink-muted hover:bg-surface-2">
          {props.closeLabel}
        </button>
      </div>
      {props.children}
    </dialog>
  );
}

function ConflictDialog(props: { onUseOther: () => void; onKeepMine: () => void; onClose: () => void }) {
  const t = useTranslations("editor.conflict");
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="conflict-title" onClose={props.onClose} className="m-auto w-[min(100vw-2rem,32rem)] rounded-sheet bg-bg p-5 text-ink backdrop:bg-ink/60" data-testid="conflict-dialog">
      <h2 id="conflict-title" className="mb-2 font-display text-2xl">
        {t("title")}
      </h2>
      <p className="mb-5 text-sm">{t("text")}</p>
      <div className="flex flex-col gap-3">
        <button type="button" onClick={props.onUseOther} className="min-h-12 rounded-full border border-line px-5 text-left font-semibold hover:bg-surface-2">
          {t("useOther")}
          <span className="block text-xs font-normal text-ink-muted">{t("useOtherHint")}</span>
        </button>
        <button type="button" onClick={props.onKeepMine} className="min-h-12 rounded-full bg-primary px-5 text-left font-semibold text-white hover:bg-primary-strong">
          {t("keepMine")}
          <span className="block text-xs font-normal opacity-90">{t("keepMineHint")}</span>
        </button>
        <button type="button" onClick={() => ref.current?.close()} className="min-h-11 self-center text-sm font-semibold text-ink-muted underline underline-offset-4">
          {t("later")}
        </button>
      </div>
    </dialog>
  );
}
