"use client";

/**
 * Controles específicos de las hojas (Fase 5 · Etapa A): programa, cuentas bancarias, mesa de
 * regalos, paleta de vestimenta, fecha del evento y zona horaria. Todos escriben en el documento
 * mediante `onChange`; la validación final es la del esquema compartido con el servidor.
 */
import { eventDateBounds, type InvitationDoc } from "@inv/template-engine";
import { useTranslations } from "next-intl";
import { useId, useMemo } from "react";
import { ItemField, ListEditor, fieldInput, newItemId } from "./list-editor";

type Doc = InvitationDoc;

// ── Programa ───────────────────────────────────────────────────────────────

export function ScheduleList(props: { items: Doc["schedule"]["items"]; onChange: (v: Doc["schedule"]["items"]) => void; error?: string }) {
  const t = useTranslations("editor.lists.schedule");
  return (
    <ListEditor
      kind="schedule"
      items={props.items}
      max={20}
      dataFieldInput="schedule.items"
      newItem={() => ({ id: newItemId(), time: "", label: "" })}
      onChange={props.onChange}
      error={props.error}
      renderItem={(it, update) => (
        <div className="flex gap-2">
          <ItemField label={t("time")} className="w-28">
            <input type="time" value={it.time} onChange={(e) => update({ time: e.target.value })} className={fieldInput} />
          </ItemField>
          <ItemField label={t("label")} className="flex-1">
            <input value={it.label} maxLength={120} onChange={(e) => update({ label: e.target.value })} className={fieldInput} />
          </ItemField>
        </div>
      )}
    />
  );
}

// ── Cuentas bancarias ──────────────────────────────────────────────────────

/** Comprobación orientativa del IBAN (mod 97). Solo avisa: en LatAm se usan otros formatos (CBU, CLABE…). */
export function ibanLooksWrong(value: string): boolean {
  const v = value.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v)) return false; // no parece un IBAN: no se opina
  const rearranged = v.slice(4) + v.slice(0, 4);
  let rem = 0;
  for (const ch of rearranged) {
    const n = ch >= "A" && ch <= "Z" ? (ch.charCodeAt(0) - 55).toString() : ch;
    for (const d of n) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem !== 1;
}

export function AccountsList(props: { items: Doc["gifts"]["accounts"]; onChange: (v: Doc["gifts"]["accounts"]) => void; error?: string }) {
  const t = useTranslations("editor.lists.accounts");
  return (
    <ListEditor
      kind="accounts"
      items={props.items}
      max={2}
      dataFieldInput="gifts.accounts"
      newItem={() => ({ id: newItemId(), holder: "", iban: "", alias: "" })}
      onChange={props.onChange}
      error={props.error}
      renderItem={(it, update) => (
        <div className="flex flex-col gap-2">
          <ItemField label={t("holder")}>
            <input value={it.holder} maxLength={80} onChange={(e) => update({ holder: e.target.value })} className={fieldInput} autoComplete="off" />
          </ItemField>
          <ItemField label={t("iban")}>
            <input value={it.iban} maxLength={42} onChange={(e) => update({ iban: e.target.value })} className={`${fieldInput} font-mono`} autoComplete="off" inputMode="text" spellCheck={false} />
          </ItemField>
          {ibanLooksWrong(it.iban) && (
            <p role="status" className="text-xs text-danger">
              {t("ibanWarning")}
            </p>
          )}
          <ItemField label={t("alias")}>
            <input value={it.alias} maxLength={60} onChange={(e) => update({ alias: e.target.value })} className={fieldInput} autoComplete="off" />
          </ItemField>
        </div>
      )}
    />
  );
}

// ── Mesa de regalos ────────────────────────────────────────────────────────

export function RegistryList(props: { items: Doc["gifts"]["registry"]; onChange: (v: Doc["gifts"]["registry"]) => void; error?: string }) {
  const t = useTranslations("editor.lists.registry");
  return (
    <ListEditor
      kind="registry"
      items={props.items}
      max={24}
      dataFieldInput="gifts.registry"
      newItem={() => ({ id: newItemId(), emoji: "", title: "", amount: "" })}
      onChange={props.onChange}
      error={props.error}
      renderItem={(it, update) => (
        <div className="flex flex-wrap gap-2">
          <ItemField label={t("emoji")} className="w-20">
            <input value={it.emoji} maxLength={8} onChange={(e) => update({ emoji: e.target.value })} className={fieldInput} />
          </ItemField>
          <ItemField label={t("title")} className="min-w-40 flex-1">
            <input value={it.title} maxLength={80} onChange={(e) => update({ title: e.target.value })} className={fieldInput} />
          </ItemField>
          <ItemField label={t("amount")} className="w-32">
            <input value={it.amount} maxLength={40} onChange={(e) => update({ amount: e.target.value })} className={fieldInput} />
          </ItemField>
        </div>
      )}
    />
  );
}

// ── Paleta de vestimenta ───────────────────────────────────────────────────

export function ColorsList(props: { value: string[]; onChange: (v: string[]) => void; suggestions: readonly string[]; label: string; hint: string }) {
  const t = useTranslations("editor.lists.colors");
  const groupId = useId();
  const max = 6;
  const add = (hex: string) => props.value.length < max && props.onChange([...props.value, hex.toUpperCase()]);
  return (
    <fieldset className="flex flex-col gap-2" data-field-input="dresscode.palette" aria-describedby={`${groupId}-hint`}>
      <legend className="mb-1 text-sm font-semibold">{props.label}</legend>
      <div className="flex flex-wrap items-center gap-2">
        {props.value.map((hex, i) => (
          <div key={`${hex}-${i}`} className="flex items-center gap-1 rounded-full border border-line bg-surface py-1 pr-1 pl-1">
            <input
              type="color"
              aria-label={t("color", { n: i + 1 })}
              value={hex.toLowerCase()}
              onChange={(e) => props.onChange(props.value.map((c, j) => (j === i ? e.target.value.toUpperCase() : c)))}
              className="h-9 w-9 cursor-pointer rounded-full border-0 bg-transparent p-0"
            />
            <button type="button" onClick={() => props.onChange(props.value.filter((_, j) => j !== i))} aria-label={t("remove", { n: i + 1 })} className="min-h-11 min-w-11 rounded-full text-ink-muted hover:bg-surface-2">
              ×
            </button>
          </div>
        ))}
        {props.value.length < max && (
          <button type="button" onClick={() => add(props.suggestions.find((s) => !props.value.includes(s.toUpperCase())) ?? "#C9A27A")} className="min-h-11 rounded-full border border-primary px-4 text-sm font-semibold text-primary">
            {t("add")}
          </button>
        )}
      </div>
      {props.suggestions.length > 0 && props.value.length < max && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          {t("suggested")}
          {props.suggestions.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} aria-label={t("addSuggested", { color: s })} className="size-8 rounded-full border border-line" style={{ background: s }} />
          ))}
        </div>
      )}
      <p id={`${groupId}-hint`} className="text-xs text-ink-muted">
        {props.hint}
      </p>
    </fieldset>
  );
}

// ── Fecha y zona horaria del evento ────────────────────────────────────────

export function EventDateField(props: { value: string | null; onChange: (v: string | null) => void; error?: string; label: string; hint: string }) {
  const t = useTranslations("editor.event");
  const id = useId();
  const bounds = useMemo(() => eventDateBounds(new Date()), []);
  const noDate = props.value === null;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {props.label}
      </label>
      <input
        id={id}
        type="date"
        data-field-input="event.date"
        value={props.value ?? ""}
        min={bounds.min}
        max={bounds.max}
        disabled={noDate}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={`${id}-hint${props.error ? ` ${id}-err` : ""}`}
        onChange={(e) => props.onChange(e.target.value || null)}
        className={`${fieldInput} disabled:opacity-50`}
      />
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={noDate}
          onChange={(e) => props.onChange(e.target.checked ? null : bounds.min > todayIso() ? bounds.min : todayIso())}
          className="size-5 accent-primary"
        />
        {t("noDate")}
      </label>
      <p id={`${id}-hint`} className="text-xs text-ink-muted">
        {props.hint}
      </p>
      {props.error && (
        <p id={`${id}-err`} role="alert" className="text-sm text-danger">
          {props.error}
        </p>
      )}
    </div>
  );
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function TimezoneSelect(props: { value: string; onChange: (v: string) => void; label: string; error?: string }) {
  const id = useId();
  const zones = useMemo(() => {
    let list: string[] = [];
    try {
      list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
    } catch {
      list = [];
    }
    return list.includes(props.value) ? list : [props.value, ...list];
  }, [props.value]);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {props.label}
      </label>
      <select id={id} data-field-input="event.timezone" value={props.value} onChange={(e) => props.onChange(e.target.value)} className={fieldInput} aria-invalid={props.error ? true : undefined}>
        {zones.map((z) => (
          <option key={z} value={z}>
            {z.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      {props.error && (
        <p role="alert" className="text-sm text-danger">
          {props.error}
        </p>
      )}
    </div>
  );
}
