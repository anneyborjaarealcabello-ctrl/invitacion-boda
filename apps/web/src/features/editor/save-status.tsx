"use client";

/**
 * Indicador de guardado, siempre visible (DISENO_TECNICO_FASE4 §8.2). "Guardado" solo cuando el
 * servidor confirmó el estado actual; la copia local nunca se presenta como guardado.
 * Texto + icono (no solo color). Anuncia solo los cambios relevantes, sin saturar.
 */
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import type { SaveStatus } from "./autosave";

function useRelativeMinutes(iso: string): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => setNow(Date.now()), [iso]);
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
}

const ICON: Record<SaveStatus["kind"], string> = {
  saved: "✓",
  pending: "•",
  saving: "↻",
  offline: "⚠",
  rateLimited: "⏳",
  error: "⚠",
  conflict: "⚠",
  expired: "⚠",
  readOnly: "🔒",
};

/** Estados que merecen anuncio a lectores de pantalla (no "Guardando…" ni "Cambios sin guardar"). */
const ANNOUNCE = new Set<SaveStatus["kind"]>(["saved", "offline", "error", "conflict", "expired", "readOnly"]);

export function SaveStatusIndicator(props: {
  status: SaveStatus;
  locale: string;
  onRetry: () => void;
  onResolve: () => void;
  onReview: (() => void) | null;
}) {
  const t = useTranslations("editor.save");
  const { status } = props;
  const minutes = useRelativeMinutes(status.kind === "saved" ? status.at : new Date(0).toISOString());
  const [announced, setAnnounced] = useState("");

  let text: string;
  switch (status.kind) {
    case "saved":
      text = minutes < 1 ? t("savedNow") : t("savedAgo", { minutes });
      break;
    case "error":
      text = status.code === "VALIDATION" ? t("invalid") : t("error");
      break;
    default:
      text = t(status.kind);
  }

  // Solo se anuncia al cambiar de tipo de estado relevante (no cada minuto de "hace X min")
  useEffect(() => {
    if (ANNOUNCE.has(status.kind)) setAnnounced(status.kind === "saved" ? t("savedNow") : text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.kind]);

  const exact = status.kind === "saved" ? new Date(status.at).toLocaleString(props.locale) : undefined;
  const tone =
    status.kind === "saved" ? "text-success" : ["error", "conflict", "expired", "offline"].includes(status.kind) ? "text-danger" : "text-ink-muted";

  return (
    <div className="flex min-w-0 items-center gap-2 text-sm" data-testid="save-status" data-status={status.kind}>
      <span aria-hidden className={`shrink-0 ${tone}`}>
        {ICON[status.kind]}
      </span>
      <span className={`truncate ${tone}`} title={exact}>
        {text}
      </span>
      {status.kind === "error" && !props.onReview && (
        <button type="button" onClick={props.onRetry} className="min-h-11 shrink-0 px-1 font-semibold text-primary underline underline-offset-4">
          {t("retry")}
        </button>
      )}
      {status.kind === "error" && props.onReview && (
        <button type="button" onClick={props.onReview} className="min-h-11 shrink-0 px-1 font-semibold text-primary underline underline-offset-4">
          {t("review")}
        </button>
      )}
      {status.kind === "conflict" && (
        <button type="button" onClick={props.onResolve} className="min-h-11 shrink-0 px-1 font-semibold text-primary underline underline-offset-4">
          {t("resolve")}
        </button>
      )}
      {status.kind === "expired" && (
        <Link href="/acceso" className="min-h-11 shrink-0 content-center px-1 font-semibold text-primary underline underline-offset-4">
          {t("reenter")}
        </Link>
      )}
      <span role="status" className="sr-only">
        {announced}
      </span>
    </div>
  );
}
