"use client";

/**
 * Editor de listas reutilizable (Fase 5): añadir, ordenar (flechas) y quitar elementos con un
 * límite. Lo usan el programa, las cuentas bancarias y la mesa de regalos, y lo usarán historia,
 * menú, alojamiento y transporte (Etapa B). Cada elemento conserva su `id` estable.
 */
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export const fieldInput = "min-h-11 w-full rounded-field border border-line bg-surface px-3 text-base aria-[invalid]:border-danger";

export function newItemId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function ListEditor<T extends { id: string }>(props: {
  /** Clave en editor.lists.<kind>: legend, empty, add, item */
  kind: string;
  items: readonly T[];
  max: number;
  dataFieldInput: string;
  newItem: () => T;
  onChange: (items: T[]) => void;
  renderItem: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  error?: string;
}) {
  const t = useTranslations("editor.lists");
  const tk = useTranslations(`editor.lists.${props.kind}`);
  const { items, onChange } = props;
  const update = (i: number, patch: Partial<T>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    const [it] = next.splice(i, 1);
    if (it) next.splice(i + d, 0, it);
    onChange(next);
  };
  const full = items.length >= props.max;
  return (
    <fieldset className="flex flex-col gap-3" data-field-input={props.dataFieldInput}>
      <legend className="mb-1 text-sm font-semibold">{tk("legend")}</legend>
      {items.length === 0 && <p className="text-sm text-ink-muted">{tk("empty")}</p>}
      <ol className="flex flex-col gap-3">
        {items.map((it, i) => {
          const name = tk("item", { n: i + 1 });
          return (
            <li key={it.id} className="flex flex-col gap-2 rounded-field border border-line bg-surface p-3" aria-label={name}>
              {props.renderItem(it, (patch) => update(i, patch), i)}
              <div className="flex flex-wrap gap-2 text-sm">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("up", { item: name })} className="min-h-11 min-w-11 rounded-field border border-line disabled:opacity-40">
                  ↑
                </button>
                <button type="button" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label={t("down", { item: name })} className="min-h-11 min-w-11 rounded-field border border-line disabled:opacity-40">
                  ↓
                </button>
                <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="min-h-11 rounded-field border border-line px-3 text-danger">
                  {t("remove", { item: name })}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" disabled={full} onClick={() => onChange([...items, props.newItem()])} className="min-h-11 self-start rounded-full border border-primary px-4 font-semibold text-primary disabled:opacity-40">
        {tk("add")}
      </button>
      {full && <p className="text-xs text-ink-muted">{t("max", { max: props.max })}</p>}
      {props.error && (
        <p role="alert" className="text-sm text-danger">
          {props.error}
        </p>
      )}
    </fieldset>
  );
}

/** Campo pequeño dentro de un elemento de lista. */
export function ItemField(props: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 text-xs font-semibold ${props.className ?? ""}`}>
      {props.label}
      {props.children}
    </label>
  );
}
