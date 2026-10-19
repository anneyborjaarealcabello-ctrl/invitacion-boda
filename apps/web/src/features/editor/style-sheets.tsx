"use client";

/**
 * Hojas de estilo del editor (módulo 4.5): Diseño (plantilla y paleta, RF-03), Colores (F-062)
 * y Tipografía (F-061). Todo dentro de listas cerradas: ningún valor libre llega al CSS, y los
 * colores no pueden dejar el texto por debajo de AA (`contrastIssues`, mismo umbral que el
 * catálogo y que el servidor).
 */
import {
  FONTS,
  TOKEN_NAMES,
  contrastIssues,
  fontStack,
  galleryOptions,
  getPalette,
  getTemplate,
  type FontId,
  type TemplateManifest,
  type TokenName,
} from "@inv/templates";
import { InvitationView } from "@inv/templates/render";
import { useTranslations } from "next-intl";
import { useId } from "react";
import type { Snapshot } from "./state";

const HEX = /^#[0-9a-fA-F]{6}$/;

// ── Diseño ─────────────────────────────────────────────────────────────────

export function DesignSheet(props: {
  draft: Snapshot;
  published: readonly TemplateManifest[];
  locale: "es" | "en";
  onPick: (templateId: string, paletteId: string) => void;
}) {
  const t = useTranslations("editor.design");
  const options = galleryOptions({ list: props.published });
  return (
    <>
      <p className="text-sm text-ink-muted">{t("intro")}</p>
      <ul role="list" className="grid grid-cols-2 gap-3">
        {options.map((o) => {
          const selected = o.template.id === props.draft.templateId && o.palette.id === props.draft.paletteId;
          const name = `${o.template.name[props.locale]} — ${o.palette.name[props.locale]}`;
          return (
            <li key={`${o.template.id}:${o.palette.id}`}>
              <button
                type="button"
                aria-pressed={selected}
                data-testid={`design-${o.template.id}-${o.palette.id}`}
                onClick={() => props.onPick(o.template.id, o.palette.id)}
                className={`flex w-full flex-col gap-1.5 rounded-sheet border-2 bg-surface p-2 text-left ${selected ? "border-primary" : "border-transparent hover:border-primary-muted"}`}
              >
                <div className="aspect-[2/3] overflow-hidden rounded-field border border-line">
                  <InvitationView embedded doc={props.draft.doc} templateId={o.template.id} paletteId={o.palette.id} mode="card" label={name} />
                </div>
                <span className="px-1 text-sm font-semibold">{o.template.name[props.locale]}</span>
                <span className="px-1 text-xs text-ink-muted">
                  {o.palette.name[props.locale]}
                  {selected && <span className="ml-1 font-semibold text-primary">· {t("selected")}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-ink-muted">{t("keepsContent")}</p>
    </>
  );
}

// ── Colores ────────────────────────────────────────────────────────────────

/** Motivo para no poder aplicar (contraste insuficiente), o null. */
export function colorsBlockedReason(draft: Snapshot, tColors: (key: string, values?: Record<string, string>) => string): string | null {
  const issues = contrastIssues(draft.templateId, draft.paletteId, draft.doc.theme);
  if (!issues || issues.length === 0) return null;
  const first = issues[0] as NonNullable<typeof issues>[number];
  return tColors("lowContrast", { token: tColors(`tokens.${first.token}`), against: tColors(`tokens.${first.against}`), ratio: first.ratio.toFixed(1) });
}

export function ColorsSheet(props: {
  draft: Snapshot;
  locale: "es" | "en";
  onPalette: (paletteId: string) => void;
  onColors: (colors: Record<string, string>) => void;
}) {
  const t = useTranslations("editor.colors");
  const groupId = useId();
  const template = getTemplate(props.draft.templateId);
  const palette = getPalette(props.draft.templateId, props.draft.paletteId);
  const colors = props.draft.doc.theme.colors;
  if (!template || !palette) return null;

  const setToken = (token: TokenName, value: string) => {
    const next = { ...colors };
    if (!HEX.test(value) || value.toLowerCase() === palette.tokens[token].toLowerCase()) delete next[token];
    else next[token] = value.toUpperCase();
    props.onColors(next);
  };

  return (
    <>
      <div role="radiogroup" aria-labelledby={`${groupId}-pal`} className="flex flex-col gap-2">
        <p id={`${groupId}-pal`} className="text-sm font-semibold">
          {t("palettes")}
        </p>
        <div className="flex flex-wrap gap-2">
          {template.palettes.map((p) => {
            const active = p.id === props.draft.paletteId;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => props.onPalette(p.id)}
                className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm ${active ? "border-primary bg-primary text-white" : "border-line bg-surface hover:border-primary"}`}
              >
                <span aria-hidden className="flex">
                  {(["background", "title", "accent"] as const).map((k) => (
                    <span key={k} className="-ml-1 size-4 rounded-full border border-line first:ml-0" style={{ background: p.tokens[k] }} />
                  ))}
                </span>
                {p.name[props.locale]}
              </button>
            );
          })}
        </div>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">{t("custom")}</legend>
        <p className="text-xs text-ink-muted">{t("customHint")}</p>
        {TOKEN_NAMES.map((token) => {
          const value = colors[token] ?? palette.tokens[token];
          const custom = token in colors;
          const id = `${groupId}-${token}`;
          return (
            <div key={token} className="flex items-center gap-3">
              <input
                id={id}
                type="color"
                value={value.toLowerCase()}
                data-field-input={`theme.colors.${token}`}
                onChange={(e) => setToken(token, e.target.value)}
                className="h-11 w-14 shrink-0 cursor-pointer rounded-field border border-line bg-surface p-1"
              />
              <label htmlFor={id} className="flex-1 text-sm">
                <span className="font-semibold">{t(`tokens.${token}`)}</span>
                <span className="ml-2 font-mono text-xs text-ink-muted">{value.toUpperCase()}</span>
                {token === "accent" && <span className="block text-xs text-ink-muted">{t("accentHint")}</span>}
              </label>
              {custom && (
                <button type="button" onClick={() => setToken(token, palette.tokens[token])} className="min-h-11 px-2 text-sm font-semibold text-primary underline underline-offset-4">
                  {t("resetToken")}
                </button>
              )}
            </div>
          );
        })}
      </fieldset>
      {Object.keys(colors).length > 0 && (
        <button type="button" onClick={() => props.onColors({})} className="min-h-11 self-start rounded-full border border-line px-4 font-semibold hover:bg-surface-2">
          {t("resetAll")}
        </button>
      )}
    </>
  );
}

// ── Tipografía ─────────────────────────────────────────────────────────────

export function TypographySheet(props: { draft: Snapshot; onFonts: (fonts: { titleFont: string; bodyFont: string }) => void }) {
  const t = useTranslations("editor.typography");
  const groupId = useId();
  const template = getTemplate(props.draft.templateId);
  const theme = props.draft.doc.theme;
  const names = props.draft.doc.couple.names;
  if (!template) return null;
  const current = { title: (theme.titleFont || template.fonts.title) as FontId, body: (theme.bodyFont || template.fonts.body) as FontId };

  const set = (which: "title" | "body", id: FontId) => {
    // Igual que el de la plantilla ⇒ vacío (sigue a la plantilla si se cambia de diseño)
    const value = id === template.fonts[which] ? "" : id;
    props.onFonts({ titleFont: which === "title" ? value : theme.titleFont, bodyFont: which === "body" ? value : theme.bodyFont });
  };

  return (
    <>
      {(["title", "body"] as const).map((which) => (
        <div key={which} role="radiogroup" aria-labelledby={`${groupId}-${which}`} className="flex flex-col gap-2">
          <p id={`${groupId}-${which}`} className="text-sm font-semibold">
            {t(which)}
          </p>
          {(Object.keys(FONTS) as FontId[]).map((id) => {
            const active = current[which] === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                data-font={id}
                onClick={() => set(which, id)}
                className={`flex min-h-12 items-center justify-between gap-3 rounded-field border px-3 py-2 text-left ${active ? "border-primary bg-surface ring-2 ring-primary" : "border-line bg-surface hover:border-primary"}`}
              >
                <span style={{ fontFamily: fontStack(id), fontSize: which === "title" ? "1.5rem" : "1.05rem" }}>
                  {which === "title" ? `${names[0]} & ${names[1]}` : t("sample")}
                </span>
                <span className="shrink-0 text-xs text-ink-muted">
                  {FONTS[id].family}
                  {id === template.fonts[which] && ` · ${t("templateDefault")}`}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </>
  );
}
