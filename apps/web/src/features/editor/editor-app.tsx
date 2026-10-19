"use client";

/**
 * Arranque del editor (DISENO_TECNICO_FASE4 §9):
 * 1. Si la URL trae `#k=<clave>`, se borra de la barra de direcciones y se canjea por la cookie
 *    de edición (POST edit-session). La clave no se guarda en ningún sitio.
 * 2. Se carga el borrador con la cookie o con la sesión del panel.
 * 3. Si hay copia local distinta de lo guardado, se ofrece recuperarla (§8.5).
 */
import { TEMPLATES } from "@inv/templates";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { browserStorage } from "../wizard/draft";
import { loadDraft, startEditSession, type ServerDraft } from "./api";
import { clearBackup, loadBackup, type EditorBackup } from "./backup";
import { Editor } from "./editor";
import { snapshotEquals, type Snapshot } from "./state";

type Phase =
  | { kind: "booting" }
  | { kind: "noAccess" }
  | { kind: "notFound" }
  | { kind: "forbidden" }
  | { kind: "error"; code: string }
  | { kind: "recover"; server: ServerDraft; backup: EditorBackup }
  | { kind: "ready"; server: ServerDraft; recovered: { snapshot: Snapshot; stale: boolean } | null };

/** Lee `#k=<clave>` del enlace privado de edición. */
export function readKeyFromHash(hash: string): string | null {
  const key = new URLSearchParams(hash.replace(/^#/, "")).get("k");
  return key && /^[A-Za-z0-9_-]{22}$/.test(key) ? key : null;
}

export function EditorApp(props: { slug: string; locale: "es" | "en"; publishedTemplateIds: string[] }) {
  const t = useTranslations("editor.boot");
  const [phase, setPhase] = useState<Phase>({ kind: "booting" });
  const started = useRef(false);
  const published = useMemo(
    () => props.publishedTemplateIds.map((id) => TEMPLATES.find((tpl) => tpl.id === id)).filter((tpl) => tpl !== undefined),
    [props.publishedTemplateIds],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const key = readKeyFromHash(window.location.hash);
      if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
      if (key) {
        const s = await startEditSession(props.slug, key);
        if (!s.ok) {
          if (s.error.status === 404) return setPhase({ kind: "notFound" });
          return setPhase({ kind: "error", code: s.error.code });
        }
      }
      const d = await loadDraft(props.slug);
      if (!d.ok) {
        if (d.error.status === 401) return setPhase({ kind: "noAccess" });
        if (d.error.status === 403) return setPhase({ kind: "forbidden" });
        if (d.error.status === 404) return setPhase({ kind: "notFound" });
        return setPhase({ kind: "error", code: d.error.code });
      }
      const storage = browserStorage();
      const backup = loadBackup(storage, props.slug, Date.now());
      const server = { doc: d.data.doc, templateId: d.data.templateId, paletteId: d.data.paletteId };
      if (backup) {
        const local = backup.sheetDraft ?? backup.snapshot;
        if (!snapshotEquals(local, server)) return setPhase({ kind: "recover", server: d.data, backup });
        clearBackup(storage, props.slug);
      }
      setPhase({ kind: "ready", server: d.data, recovered: null });
    })();
  }, [props.slug]);

  if (phase.kind === "ready") {
    return <Editor slug={props.slug} locale={props.locale} published={published} server={phase.server} recovered={phase.recovered} />;
  }

  if (phase.kind === "recover") {
    const { backup, server } = phase;
    const stale = backup.baseVersion !== server.version;
    const when = new Date(backup.updatedAt).toLocaleString(props.locale);
    return (
      <Shell>
        <h1 className="mb-3 font-display text-3xl">{t("recoverTitle")}</h1>
        <p className="mb-2">{t("recoverText", { when })}</p>
        {stale && <p className="mb-2 rounded-field border border-line bg-surface-2 p-3 text-sm">{t("recoverStale")}</p>}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => setPhase({ kind: "ready", server, recovered: { snapshot: backup.sheetDraft ?? backup.snapshot, stale } })}
            className="min-h-12 rounded-full bg-primary px-6 font-semibold text-white hover:bg-primary-strong"
          >
            {t("recover")}
          </button>
          <button
            type="button"
            onClick={() => {
              clearBackup(browserStorage(), props.slug);
              setPhase({ kind: "ready", server, recovered: null });
            }}
            className="min-h-12 rounded-full border border-line px-6 font-semibold hover:bg-surface-2"
          >
            {t("discard")}
          </button>
        </div>
      </Shell>
    );
  }

  if (phase.kind === "booting") {
    return (
      <Shell>
        <p role="status" className="text-center text-ink-muted">
          {t("loading")}
        </p>
      </Shell>
    );
  }

  const message =
    phase.kind === "noAccess" ? t("noAccess") : phase.kind === "forbidden" ? t("forbidden") : phase.kind === "notFound" ? t("notFound") : t("error");
  return (
    <Shell>
      <h1 className="mb-3 font-display text-3xl">{t("noAccessTitle")}</h1>
      <p role="alert" className="mb-6">
        {message}
      </p>
      <Link href="/acceso" className="font-semibold text-primary underline underline-offset-4">
        {t("goAccess")}
      </Link>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-xl px-4 py-12">{children}</main>;
}
