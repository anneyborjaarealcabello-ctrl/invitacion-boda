"use client";

/**
 * Hoja de edición (F-045; DISENO_TECNICO_FASE4 §6, §7). Cabecera con Cancelar · título · Aplicar
 * ARRIBA (el teclado virtual tapa la parte inferior). En móvil y tableta es un <dialog> modal a
 * pantalla completa (o panel derecho en tableta); en escritorio, un panel dentro de la columna.
 *
 * - Esc / "atrás" / Cancelar con cambios ⇒ confirmación en línea; sin cambios ⇒ cierra.
 * - Foco: al abrir, al campo tocado (`[data-field-input="<ruta>"]`) o al primer control.
 */
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export interface SheetProps {
  title: string;
  presentation: "dialog" | "panel";
  dirty: boolean;
  focusField: string | null;
  /** Aplicar deshabilitado (p. ej. contraste insuficiente) con el motivo visible */
  applyBlockedReason?: string | null;
  onApply: () => void;
  onCancel: () => void;
  /** El padre pide cerrar (botón atrás del sistema): se trata como Cancelar */
  cancelRequest: number;
  children: ReactNode;
}

const FOCUSABLE = "input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])";

export function Sheet(props: SheetProps) {
  const t = useTranslations("editor.sheet");
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [confirming, setConfirming] = useState(false);
  const { onCancel, dirty } = props;

  // Abrir como modal (móvil/tableta)
  useEffect(() => {
    const d = dialogRef.current;
    if (props.presentation === "dialog" && d && !d.open) d.showModal();
  }, [props.presentation]);

  // Foco inicial: el campo tocado o el primer control del cuerpo
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const target =
      (props.focusField && body.querySelector<HTMLElement>(`[data-field-input="${CSS.escape(props.focusField)}"]`)) ||
      body.querySelector<HTMLElement>(FOCUSABLE);
    target?.focus();
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function requestCancel() {
    if (dirty) setConfirming(true);
    else onCancel();
  }

  // "Atrás" del sistema y Esc pasan por la misma regla. Solo cuentan las peticiones posteriores
  // a la apertura de ESTA hoja (el contador del padre no se reinicia entre hojas).
  const initialCancelRequest = useRef(props.cancelRequest);
  useEffect(() => {
    if (props.cancelRequest > initialCancelRequest.current) {
      if (dirty) setConfirming(true);
      else onCancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.cancelRequest]);

  const header = (
    // En el panel de escritorio la página es quien desplaza: la cabecera de la hoja se queda justo
    // debajo de la barra fija del editor (h-16 + borde) para que Aplicar/Cancelar no queden tapados
    <div className={`sticky z-10 flex items-center gap-2 border-b border-line bg-bg px-3 py-2 ${props.presentation === "panel" ? "top-[65px]" : "top-0"}`}>
      <button type="button" onClick={requestCancel} className="min-h-11 rounded-full px-3 font-semibold text-ink-muted hover:bg-surface-2">
        {t("cancel")}
      </button>
      <h2 id={titleId} className="flex-1 truncate text-center font-display text-xl">
        {props.title}
      </h2>
      <button
        type="button"
        onClick={props.onApply}
        disabled={Boolean(props.applyBlockedReason)}
        aria-describedby={props.applyBlockedReason ? `${titleId}-blocked` : undefined}
        className="min-h-11 rounded-full bg-primary px-4 font-semibold text-white hover:bg-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t("apply")}
      </button>
    </div>
  );

  const content = (
    <>
      {header}
      {props.applyBlockedReason && (
        <p id={`${titleId}-blocked`} role="alert" className="mx-4 mt-3 rounded-field border border-danger bg-surface p-3 text-sm text-danger">
          {props.applyBlockedReason}
        </p>
      )}
      {confirming && (
        <div role="alert" className="mx-4 mt-3 flex flex-col gap-3 rounded-field border border-line bg-surface-2 p-3 text-sm sm:flex-row sm:items-center">
          <p className="flex-1">{t("discardQuestion")}</p>
          <div className="flex gap-2">
            <button type="button" onClick={onCancel} className="min-h-11 rounded-full border border-danger px-4 font-semibold text-danger hover:bg-surface">
              {t("discard")}
            </button>
            <button type="button" autoFocus onClick={() => setConfirming(false)} className="min-h-11 rounded-full bg-primary px-4 font-semibold text-white hover:bg-primary-strong">
              {t("keepEditing")}
            </button>
          </div>
        </div>
      )}
      <div ref={bodyRef} className="flex flex-col gap-5 p-4 pb-10">
        {props.children}
      </div>
    </>
  );

  if (props.presentation === "panel") {
    return (
      <section
        aria-labelledby={titleId}
        data-testid="editor-sheet"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            requestCancel();
          }
        }}
        className="flex min-h-0 flex-col rounded-sheet border border-line bg-bg"
      >
        {content}
      </section>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      data-testid="editor-sheet"
      onCancel={(e) => {
        // Esc: misma regla que Cancelar (confirmación si hay cambios)
        e.preventDefault();
        requestCancel();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-bg p-0 text-ink backdrop:bg-ink/50 md:ml-auto md:max-w-[30rem]"
    >
      {content}
    </dialog>
  );
}
