"use client";

/**
 * Galería (Fase 5 · A5; F5-1). Subida de varias fotos a la vez, orden con flechas, encuadre
 * tocando la miniatura (o con las flechas del teclado), texto alternativo y quitar.
 * El contador muestra el límite del plan (beta: 12 fotos por invitación, portada incluida);
 * el servidor vuelve a comprobarlo al guardar (`photo_limit`).
 */
import { entitlementsFor, type InvitationDoc } from "@inv/template-engine";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { uploadImage } from "./api";
import { fieldInput } from "./list-editor";

type Photo = InvitationDoc["gallery"]["photos"][number];

const ACCEPT = "image/jpeg,image/png,image/webp";
const STEP = 5;

export function GalleryField(props: { slug: string; photos: Photo[]; heroPhoto: boolean; onChange: (photos: Photo[]) => void; error?: string }) {
  const t = useTranslations("editor.gallery");
  const tp = useTranslations("editor.photo");
  const tf = useTranslations("fields");
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const { photos, onChange } = props;
  const { maxPhotos, maxPhotoBytes } = entitlementsFor();
  const limit = maxPhotos - (props.heroPhoto ? 1 : 0);
  const left = Math.max(0, limit - photos.length);

  async function onFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    const msgs: string[] = [];
    const accepted = files.slice(0, left);
    if (files.length > left) msgs.push(t("tooMany", { count: files.length - left, max: maxPhotos }));
    let next = [...photos];
    setBusy({ done: 0, total: accepted.length });
    for (const [i, file] of accepted.entries()) {
      if (!ACCEPT.split(",").includes(file.type)) msgs.push(`${file.name}: ${tp("errors.type")}`);
      else if (file.size > maxPhotoBytes) msgs.push(`${file.name}: ${tp("errors.size")}`);
      else {
        const r = await uploadImage(props.slug, file);
        if (r.ok) {
          next = [...next, { id: r.data.id, url: r.data.url, focusX: 50, focusY: 50, alt: "" }];
          onChange(next);
        } else {
          const field = r.error.fields?.file;
          const code = r.error.code;
          const why = code === "UPLOAD_TYPE" ? tp("errors.type") : code === "UPLOAD_TOO_LARGE" ? tp("errors.size") : field === "quota" ? tp("errors.quota") : field === "dimensions" ? tp("errors.dimensions") : code === "NETWORK" ? tp("errors.network") : tp("errors.generic");
          msgs.push(`${file.name}: ${why}`);
        }
      }
      setBusy({ done: i + 1, total: accepted.length });
    }
    setBusy(null);
    setErrors(msgs);
    if (inputRef.current) inputRef.current.value = "";
  }

  const update = (i: number, patch: Partial<Photo>) => onChange(photos.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...photos];
    const [p] = next.splice(i, 1);
    if (p) next.splice(i + d, 0, p);
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-3" data-field-input="gallery.photos">
      <p id={`${id}-label`} className="text-sm font-semibold">
        {t("label")}
      </p>
      <p className="text-sm" data-testid="gallery-count" aria-live="polite">
        {t("count", { used: photos.length, max: limit })}
        {props.heroPhoto && <span className="text-ink-muted"> · {t("heroCounts")}</span>}
      </p>
      {photos.length === 0 && <p className="text-sm text-ink-muted">{t("empty")}</p>}
      <ol className="flex flex-col gap-3" aria-labelledby={`${id}-label`}>
        {photos.map((p, i) => (
          <GalleryItem
            key={p.id}
            photo={p}
            index={i}
            total={photos.length}
            onUpdate={(patch) => update(i, patch)}
            onMove={(d) => move(i, d)}
            onRemove={() => onChange(photos.filter((_, j) => j !== i))}
          />
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <label
          className={`inline-flex min-h-11 items-center rounded-full border border-primary px-4 font-semibold text-primary focus-within:outline focus-within:outline-2 focus-within:outline-primary ${busy || left === 0 ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
        >
          {busy ? t("uploading", { done: busy.done, total: busy.total }) : t("add")}
          <input ref={inputRef} type="file" multiple accept={ACCEPT} disabled={Boolean(busy) || left === 0} className="sr-only" data-testid="gallery-input" onChange={(e) => void onFiles(e.target.files)} />
        </label>
      </div>
      {left === 0 && <p className="text-xs text-ink-muted">{t("full", { max: maxPhotos })}</p>}
      <p className="text-xs text-ink-muted">{tp("privacy")}</p>
      {busy && (
        <p role="status" className="sr-only">
          {t("uploading", { done: busy.done, total: busy.total })}
        </p>
      )}
      {errors.length > 0 && (
        <ul role="alert" className="flex flex-col gap-1 text-sm text-danger">
          {errors.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      )}
      {props.error && (
        <p role="alert" className="text-sm text-danger">
          {props.error === "photo_limit" ? tf("photo_limit") : tf("invalid")}
        </p>
      )}
    </div>
  );
}

function GalleryItem(props: { photo: Photo; index: number; total: number; onUpdate: (p: Partial<Photo>) => void; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  const t = useTranslations("editor.gallery");
  const tp = useTranslations("editor.photo");
  const altId = useId();
  const { photo, index } = props;
  const n = index + 1;

  function setFocus(x: number, y: number) {
    const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));
    props.onUpdate({ focusX: clamp(x), focusY: clamp(y) });
  }
  function onPointer(e: PointerEvent<HTMLDivElement>) {
    if (e.type === "pointermove" && e.buttons === 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    setFocus(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  }
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const d = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key];
    if (!d) return;
    e.preventDefault();
    setFocus(photo.focusX + (d[0] as number), photo.focusY + (d[1] as number));
  }

  return (
    <li className="flex gap-3 rounded-field border border-line bg-surface p-3" aria-label={t("item", { n })} data-testid="gallery-item">
      <div
        role="slider"
        tabIndex={0}
        aria-label={t("focus", { n })}
        aria-valuetext={tp("focusValue", { x: photo.focusX, y: photo.focusY })}
        aria-valuenow={photo.focusX}
        aria-valuemin={0}
        aria-valuemax={100}
        onPointerDown={onPointer}
        onPointerMove={onPointer}
        onKeyDown={onKey}
        className="relative size-24 shrink-0 cursor-crosshair touch-none overflow-hidden rounded-field border border-line"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- foto propia ya optimizada en el servidor */}
        <img src={photo.url} alt="" draggable={false} className="size-full object-cover" style={{ objectPosition: `${photo.focusX}% ${photo.focusY}%` }} />
        <span aria-hidden className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow" style={{ left: `${photo.focusX}%`, top: `${photo.focusY}%` }} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <label htmlFor={altId} className="text-xs font-semibold">
          {t("alt")}
        </label>
        <input id={altId} value={photo.alt} maxLength={140} onChange={(e) => props.onUpdate({ alt: e.target.value })} className={fieldInput} placeholder={t("altPlaceholder")} />
        <div className="flex flex-wrap gap-2 text-sm">
          <button type="button" disabled={index === 0} onClick={() => props.onMove(-1)} aria-label={t("up", { n })} className="min-h-11 min-w-11 rounded-field border border-line disabled:opacity-40">
            ↑
          </button>
          <button type="button" disabled={index === props.total - 1} onClick={() => props.onMove(1)} aria-label={t("down", { n })} className="min-h-11 min-w-11 rounded-field border border-line disabled:opacity-40">
            ↓
          </button>
          <button type="button" onClick={props.onRemove} className="min-h-11 rounded-field border border-line px-3 text-danger">
            {t("remove", { n })}
          </button>
        </div>
      </div>
    </li>
  );
}
