"use client";

/**
 * Foto de portada (F-064, AT-10 parte foto; DISENO_TECNICO_FASE4 §10).
 * Subir / sustituir / quitar y encuadre (focusX/focusY) tocando o arrastrando sobre la miniatura,
 * o con las flechas del teclado. La foto subida se procesa en el servidor (WebP, sin EXIF/GPS);
 * aquí solo se valida lo básico para dar un aviso temprano.
 */
import type { InvitationDoc } from "@inv/template-engine";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { uploadImage } from "./api";

type Photo = NonNullable<InvitationDoc["hero"]["photo"]>;

const ACCEPT = "image/jpeg,image/png,image/webp";
const MAX_BYTES = 10 * 1024 * 1024;
const STEP = 5;

export function PhotoField(props: { slug: string; photo: Photo | null; onChange: (photo: Photo | null) => void }) {
  const t = useTranslations("editor.photo");
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { photo } = props;

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!ACCEPT.split(",").includes(file.type)) return setError(t("errors.type"));
    if (file.size > MAX_BYTES) return setError(t("errors.size"));
    setBusy(true);
    const r = await uploadImage(props.slug, file);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
    if (!r.ok) {
      const code = r.error.code;
      const field = r.error.fields?.file;
      return setError(
        code === "UPLOAD_TYPE" ? t("errors.type") : code === "UPLOAD_TOO_LARGE" ? t("errors.size") : field === "quota" ? t("errors.quota") : field === "dimensions" ? t("errors.dimensions") : code === "NETWORK" ? t("errors.network") : t("errors.generic"),
      );
    }
    props.onChange({ id: r.data.id, url: r.data.url, focusX: 50, focusY: 50, alt: "" });
  }

  function setFocus(x: number, y: number) {
    if (!photo) return;
    const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));
    props.onChange({ ...photo, focusX: clamp(x), focusY: clamp(y) });
  }

  function onPointer(e: PointerEvent<HTMLDivElement>) {
    if (e.type === "pointermove" && e.buttons === 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    setFocus(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (!photo) return;
    const d = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
    if (!d) return;
    e.preventDefault();
    setFocus(photo.focusX + (d[0] as number), photo.focusY + (d[1] as number));
  }

  return (
    <div className="flex flex-col gap-2" data-field-input="hero.photo">
      <p id={`${id}-label`} className="text-sm font-semibold">
        {t("label")}
      </p>
      {photo ? (
        <>
          <div
            role="slider"
            tabIndex={0}
            aria-labelledby={`${id}-label`}
            aria-describedby={`${id}-hint`}
            aria-valuetext={t("focusValue", { x: photo.focusX, y: photo.focusY })}
            aria-valuenow={photo.focusX}
            aria-valuemin={0}
            aria-valuemax={100}
            onPointerDown={onPointer}
            onPointerMove={onPointer}
            onKeyDown={onKey}
            data-testid="photo-focus"
            className="relative aspect-square w-full max-w-64 cursor-crosshair touch-none overflow-hidden rounded-field border border-line"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- foto propia ya optimizada en el servidor */}
            <img src={photo.url} alt="" draggable={false} className="size-full object-cover" style={{ objectPosition: `${photo.focusX}% ${photo.focusY}%` }} />
            <span aria-hidden className="pointer-events-none absolute size-6 -translate-1/2 rounded-full border-2 border-white shadow" style={{ left: `${photo.focusX}%`, top: `${photo.focusY}%` }} />
          </div>
          <p id={`${id}-hint`} className="text-xs text-ink-muted">
            {t("focusHint")}
          </p>
        </>
      ) : (
        <p className="text-sm text-ink-muted">{t("none")}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <label className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border border-primary px-4 font-semibold text-primary focus-within:outline focus-within:outline-2 focus-within:outline-primary ${busy ? "opacity-50" : ""}`}>
          {busy ? t("uploading") : photo ? t("replace") : t("upload")}
          <input ref={inputRef} type="file" accept={ACCEPT} disabled={busy} className="sr-only" data-testid="photo-input" onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>
        {photo && (
          <button type="button" onClick={() => props.onChange(null)} className="min-h-11 rounded-full border border-line px-4 font-semibold hover:bg-surface-2">
            {t("remove")}
          </button>
        )}
      </div>
      <p className="text-xs text-ink-muted">{t("privacy")}</p>
      {busy && (
        <p role="status" className="sr-only">
          {t("uploading")}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
