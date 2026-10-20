/**
 * Secciones de la invitación (solo lectura). Mismo componente para tarjeta de galería, vista
 * completa y, más adelante, editor (Fase 4) e invitación pública (Fase 8): fidelidad 1:1 (T-2).
 *
 * Reglas:
 * - Todo texto de usuario se pinta como texto (React escapa). El único HTML insertado es la
 *   salida de `renderMarkdownLite` (solo <strong>, <em>, <br>) — BL-1.4.
 * - Campo vacío ⇒ texto por defecto del idioma — BL-1.1.
 * - Lo interactivo (RSVP, regalos, agenda) aún no funciona: se muestra un aviso explícito en
 *   lugar de controles que aparenten funcionar.
 */
import {
  calendarLocation,
  coupleDisplayName,
  daysUntilEvent,
  deriveMonogram,
  isFormattableField,
  renderMarkdownLite,
  textOr,
  visibleBankAccounts,
  type DefaultTexts,
  type FormattableField,
  type InvitationDoc,
} from "@inv/template-engine";
import type { CSSProperties, ReactNode } from "react";
import type { Layout, OrnamentId } from "../catalog";
import { Ornament } from "./ornaments";

export interface SectionContext {
  doc: InvitationDoc;
  t: DefaultTexts;
  layout: Layout;
  ornament: OrnamentId;
  now: Date;
  /**
   * Incrustada en otra página (galería, propuesta, editor): los nombres no son <h1> y las
   * secciones usan <h3>, para no romper la jerarquía de encabezados de la página anfitriona.
   */
  embedded: boolean;
}

// ── utilidades ─────────────────────────────────────────────────────────────

/** Solo URLs https o rutas propias de la app (/uploads/…). Nunca javascript:, data:, etc. */
export function safeMediaUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  if (url.startsWith("/uploads/")) return url;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

export function mapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** «Cómo llegar» (requisito 26): abre la ruta hasta el lugar en la app de mapas del móvil. */
export function directionsUrl(destination: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

export function formatEventDate(date: string, lang: string): string {
  return new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/**
 * Estilo de texto por campo (doc.textStyles, F-042). Solo los campos de FORMATTABLE_FIELDS;
 * valores ya validados por el esquema. El tamaño escala sobre el tamaño base del elemento
 * (`base`, en cqw), así el formato se ve igual a cualquier tamaño de vista.
 */
function textStyle(doc: InvitationDoc, path: FormattableField, base: string): CSSProperties {
  const s = doc.textStyles[path];
  if (!s) return {};
  return {
    ...(s.bold ? { fontWeight: 700 } : {}),
    ...(s.italic ? { fontStyle: "italic" } : {}),
    ...(s.align ? { textAlign: s.align } : {}),
    ...(s.scale && s.scale !== 100 ? { fontSize: `calc(${base} * ${s.scale / 100})` } : {}),
  };
}

// Regla de contraste (WCAG AA): el texto usa --inv-title o --inv-text (validados ≥ 4,5:1 en
// las pruebas del catálogo). --inv-accent es solo para adornos SVG y bordes (no texto).
const TITLE_SIZE = "8cqw";
const BODY_SIZE = "4.3cqw";
const MUTED_SIZE = "3.6cqw";
const sectionStyle: CSSProperties = { padding: "9cqw 7cqw", textAlign: "center" };
const titleStyle: CSSProperties = {
  fontFamily: "var(--inv-font-title)",
  color: "var(--inv-title)",
  fontSize: TITLE_SIZE,
  fontWeight: 400,
  lineHeight: 1.15,
  margin: "0 0 3cqw",
};
const bodyStyle: CSSProperties = { fontSize: BODY_SIZE, lineHeight: 1.55, margin: "0 0 2cqw" };
const mutedStyle: CSSProperties = { ...bodyStyle, opacity: 0.8, fontSize: MUTED_SIZE };
const noteStyle: CSSProperties = {
  fontSize: "3.4cqw",
  border: "1px dashed var(--inv-accent)",
  borderRadius: "2cqw",
  padding: "2.5cqw 3cqw",
  margin: "3cqw auto 0",
  maxWidth: "85%",
};

function Section({ id, children, surface }: { id: string; children: ReactNode; surface?: boolean }) {
  return (
    <section data-section={id} style={{ ...sectionStyle, ...(surface ? { background: "var(--inv-surface)" } : {}) }}>
      {children}
    </section>
  );
}

function Title({ children, field, embedded, doc }: { children: ReactNode; field: string; embedded: boolean; doc: InvitationDoc }) {
  const Tag = embedded ? "h3" : "h2";
  const style = isFormattableField(field) ? { ...titleStyle, ...textStyle(doc, field, TITLE_SIZE) } : titleStyle;
  return (
    <Tag data-field={field} style={style}>
      {children}
    </Tag>
  );
}

/** Aviso honesto para funciones que se activan al publicar (no hay botones falsos). */
function PublishedOnlyNote({ text }: { text: string }) {
  return (
    <p role="note" data-preview-note style={noteStyle}>
      {text}
    </p>
  );
}

// ── portada ────────────────────────────────────────────────────────────────

export function Hero({ doc, t, layout, ornament, embedded }: SectionContext) {
  const NamesTag = embedded ? "p" : "h1";
  const [a, b] = doc.couple.names;
  const connector = doc.couple.connector.trim() || "&";
  const date = textOr(doc.hero.dateText, doc.event.date ? formatEventDate(doc.event.date, doc.lang) : t.dateToBeConfirmed);
  const photo = doc.hero.photo ? safeMediaUrl(doc.hero.photo.url) : null;

  const frame: CSSProperties =
    layout === "framed"
      ? { border: "1px solid var(--inv-accent)", outline: "1px solid var(--inv-accent)", outlineOffset: "1.5cqw", margin: "6cqw" }
      : layout === "arch"
        ? { border: "1px solid var(--inv-accent)", borderRadius: "40cqw 40cqw 3cqw 3cqw", margin: "6cqw" }
        : { margin: "6cqw" };

  return (
    <header
      data-section="hero"
      style={{
        minHeight: "150cqw",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: layout === "split" ? "left" : "center",
      }}
    >
      <div style={{ ...frame, padding: "10cqw 7cqw", width: "100%", boxSizing: "border-box" }}>
        <p data-field="couple.monogram" aria-hidden style={{ fontFamily: "var(--inv-font-title)", color: "var(--inv-title)", fontSize: "7cqw", margin: "0 0 4cqw", letterSpacing: "0.1em" }}>
          {deriveMonogram(doc)}
        </p>
        {photo && (
          <img
            data-field="hero.photo"
            src={photo}
            alt=""
            style={{ width: "60%", aspectRatio: "1", objectFit: "cover", objectPosition: `${doc.hero.photo?.focusX ?? 50}% ${doc.hero.photo?.focusY ?? 50}%`, borderRadius: layout === "arch" ? "30cqw 30cqw 2cqw 2cqw" : "2cqw", margin: "0 auto 5cqw", display: "block" }}
          />
        )}
        <p data-field="hero.tagline" style={{ textTransform: "uppercase", letterSpacing: "0.25em", fontSize: "3.4cqw", margin: "0 0 4cqw", ...textStyle(doc, "hero.tagline", "3.4cqw") }}>
          {textOr(doc.hero.tagline, t.heroTagline)}
        </p>
        {/* Cada nombre y el conector son campos propios: tocar "Lucía" edita el nombre 1 (F-041) */}
        <NamesTag
          style={{
            fontFamily: "var(--inv-font-title)",
            color: "var(--inv-title)",
            fontWeight: 400,
            fontSize: "12cqw",
            lineHeight: 1.05,
            margin: "0 0 5cqw",
            overflowWrap: "anywhere",
            ...textStyle(doc, "couple.names", "12cqw"),
          }}
        >
          <span data-field="couple.names.0">{a}</span>{" "}
          {layout === "split" && <br />}
          <span data-field="couple.connector" style={layout === "split" ? { fontStyle: "italic" } : undefined}>
            {connector}
          </span>{" "}
          <span data-field="couple.names.1">{b}</span>
        </NamesTag>
        <Ornament id={ornament} width={layout === "split" ? "30%" : "40%"} />
        <p data-field="hero.dateText" style={{ fontSize: "4.6cqw", margin: "5cqw 0 1cqw", letterSpacing: "0.05em", ...textStyle(doc, "hero.dateText", "4.6cqw") }}>
          {date}
        </p>
        {doc.hero.place.trim() && (
          <p data-field="hero.place" style={{ ...mutedStyle, ...textStyle(doc, "hero.place", MUTED_SIZE) }}>
            {doc.hero.place}
          </p>
        )}
      </div>
    </header>
  );
}

// ── secciones de contenido ─────────────────────────────────────────────────

export function Greeting({ doc, t, ornament, embedded }: SectionContext) {
  return (
    <Section id="greeting">
      <Title doc={doc} embedded={embedded} field="greeting.title">{textOr(doc.greeting.title, t.greetingTitle)}</Title>
      <p
        data-field="greeting.text"
        style={{ ...bodyStyle, ...textStyle(doc, "greeting.text", BODY_SIZE) }}
        dangerouslySetInnerHTML={{ __html: renderMarkdownLite(textOr(doc.greeting.text, t.greetingText)) }}
      />
      <Ornament id={ornament} width="25%" />
    </Section>
  );
}

export function Countdown({ doc, t, now, embedded }: SectionContext) {
  const { date, timezone } = doc.event;
  const days = date ? daysUntilEvent(date, timezone, now) : null;
  const label = textOr(doc.countdown.labels.days, t.countdownLabels.days);
  return (
    <Section id="countdown" surface>
      <Title doc={doc} embedded={embedded} field="countdown.title">{textOr(doc.countdown.title, t.countdownTitle)}</Title>
      {days === null ? (
        <p style={bodyStyle}>{t.dateToBeConfirmed}</p>
      ) : days > 0 ? (
        <p style={{ margin: 0 }}>
          <span style={{ display: "block", fontFamily: "var(--inv-font-title)", color: "var(--inv-title)", fontSize: "14cqw", lineHeight: 1 }}>{days}</span>
          <span style={{ textTransform: "uppercase", letterSpacing: "0.2em", fontSize: "3.4cqw" }}>{label}</span>
        </p>
      ) : (
        <p style={bodyStyle}>{days === 0 ? t.countdownToday : t.countdownPast}</p>
      )}
    </Section>
  );
}

function Venue({ doc, t, which, embedded }: SectionContext & { which: "ceremony" | "party" }) {
  const v = doc[which];
  const query = v.mapsQuery.trim() || [v.venue, v.address].filter((s) => s.trim()).join(", ");
  return (
    <Section id={which}>
      <Title doc={doc} embedded={embedded} field={`${which}.title`}>{textOr(v.title, which === "ceremony" ? t.ceremonyTitle : t.partyTitle)}</Title>
      {v.time && (
        <p style={{ ...bodyStyle, fontSize: "6cqw", color: "var(--inv-title)" }} data-field={`${which}.time`}>
          {v.time}
        </p>
      )}
      <p style={{ ...bodyStyle, fontWeight: 600, ...textStyle(doc, `${which}.venue`, BODY_SIZE) }} data-field={`${which}.venue`}>
        {v.venue.trim() || t.placeToBeConfirmed}
      </p>
      {v.address.trim() && (
        <p style={mutedStyle} data-field={`${which}.address`}>
          {v.address}
        </p>
      )}
      {v.note.trim() && (
        <p style={{ ...mutedStyle, ...textStyle(doc, `${which}.note`, MUTED_SIZE) }} data-field={`${which}.note`}>
          {v.note}
        </p>
      )}
      {!v.hideMap && query && (
        <a
          href={directionsUrl(query)}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: "inline-block", marginTop: "2cqw", color: "var(--inv-title)", fontSize: "3.8cqw", border: "1px solid var(--inv-accent)", borderRadius: "999px", padding: "2cqw 5cqw", textDecoration: "none" }}
        >
          {textOr(v.mapButton, t.mapButton)}
        </a>
      )}
    </Section>
  );
}

export const Ceremony = (ctx: SectionContext) => <Venue {...ctx} which="ceremony" />;
export const Party = (ctx: SectionContext) => <Venue {...ctx} which="party" />;

export function Schedule({ doc, t, embedded }: SectionContext) {
  return (
    <Section id="schedule" surface>
      <Title doc={doc} embedded={embedded} field="schedule.title">{textOr(doc.schedule.title, t.scheduleTitle)}</Title>
      {doc.schedule.items.length > 0 && (
        <ol data-field="schedule.items" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {doc.schedule.items.map((item) => (
            <li key={item.id} style={{ ...bodyStyle, display: "flex", gap: "4cqw", justifyContent: "center" }}>
              <span style={{ color: "var(--inv-title)", minWidth: "14cqw", textAlign: "right" }}>{item.time}</span>
              <span style={{ textAlign: "left" }}>{item.label}</span>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}

export function Gallery({ doc, t, embedded }: SectionContext) {
  const photos = doc.gallery.photos.map((p) => ({ ...p, safe: safeMediaUrl(p.url) })).filter((p) => p.safe);
  return (
    <Section id="gallery">
      <Title doc={doc} embedded={embedded} field="gallery.title">{textOr(doc.gallery.title, t.galleryTitle)}</Title>
      {photos.length === 0 ? (
        <p data-field="gallery.photos" style={{ ...mutedStyle, border: "1px solid var(--inv-accent)", borderRadius: "2cqw", padding: "12cqw 4cqw" }}>{t.photosPlaceholder}</p>
      ) : (
        <div data-field="gallery.photos" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2cqw" }}>
          {photos.map((p) => (
            <img key={p.id} src={p.safe as string} alt={p.alt} loading="lazy" style={{ width: "100%", aspectRatio: "1", objectFit: "cover", objectPosition: `${p.focusX}% ${p.focusY}%`, borderRadius: "1.5cqw" }} />
          ))}
        </div>
      )}
    </Section>
  );
}

export function Dresscode({ doc, t, embedded }: SectionContext) {
  const d = doc.dresscode;
  return (
    <Section id="dresscode" surface>
      <Title doc={doc} embedded={embedded} field="dresscode.title">{textOr(d.title, t.dresscodeTitle)}</Title>
      {d.intro.trim() && <p style={bodyStyle}>{d.intro}</p>}
      {d.men.trim() && (
        <p style={bodyStyle}>
          <strong>{t.dresscodeMen}:</strong> {d.men}
        </p>
      )}
      {d.women.trim() && (
        <p style={bodyStyle}>
          <strong>{t.dresscodeWomen}:</strong> {d.women}
        </p>
      )}
      {d.palette.length > 0 && (
        <div aria-hidden style={{ display: "flex", gap: "2cqw", justifyContent: "center", margin: "3cqw 0" }}>
          {d.palette.map((hex, i) => (
            <span key={`${hex}-${i}`} style={{ width: "8cqw", height: "8cqw", borderRadius: "50%", background: hex, border: "1px solid var(--inv-accent)" }} />
          ))}
        </div>
      )}
      {d.inspirationUrl && (
        <a href={d.inspirationUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--inv-title)", fontSize: "3.8cqw" }}>
          {textOr(d.inspirationLabel, t.dresscodeInspiration)}
        </a>
      )}
    </Section>
  );
}

export function Gifts({ doc, t, embedded }: SectionContext) {
  const g = doc.gifts;
  const accounts = visibleBankAccounts(doc);
  return (
    <Section id="gifts">
      <Title doc={doc} embedded={embedded} field="gifts.title">{textOr(g.title, t.giftsTitle)}</Title>
      <p style={bodyStyle} dangerouslySetInnerHTML={{ __html: renderMarkdownLite(textOr(g.text, t.giftsText)) }} />
      {/* BL-1.9: la caja bancaria solo aparece con IBAN o alias */}
      {accounts.length > 0 && (
        <div data-bank-box style={{ border: "1px solid var(--inv-accent)", borderRadius: "2cqw", padding: "3cqw", margin: "3cqw 0" }}>
          <p style={{ ...mutedStyle, textTransform: "uppercase", letterSpacing: "0.15em" }}>{t.bankDetails}</p>
          {accounts.map((acc) => (
            <div key={acc.id} style={{ ...bodyStyle, overflowWrap: "anywhere" }}>
              {acc.holder.trim() && (
                <div>
                  {t.bankHolder}: {acc.holder}
                </div>
              )}
              {acc.iban.trim() && <div style={{ fontFamily: "ui-monospace, monospace", fontSize: "3.6cqw" }}>{acc.iban}</div>}
              {acc.alias.trim() && (
                <div>
                  {t.bankAlias}: {acc.alias}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {g.registry.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "2cqw" }}>
          {g.registry.map((item) => (
            <li key={item.id} style={{ ...bodyStyle, border: "1px solid var(--inv-accent)", borderRadius: "2cqw", padding: "2.5cqw" }}>
              {item.emoji && <span aria-hidden>{item.emoji} </span>}
              {item.title}
              {item.amount && <span style={{ opacity: 0.8 }}> · {item.amount}</span>}
            </li>
          ))}
        </ul>
      )}
      {(g.allowTransferNotice || g.registry.length > 0) && <PublishedOnlyNote text={t.activeWhenPublished} />}
    </Section>
  );
}

export function Calendar({ doc, t, embedded }: SectionContext) {
  const c = doc.calendar;
  const place = calendarLocation(doc);
  return (
    <Section id="calendar" surface>
      <Title doc={doc} embedded={embedded} field="calendar.title">{textOr(c.title, t.calendarTitle)}</Title>
      {c.intro.trim() && <p style={bodyStyle}>{c.intro}</p>}
      <p style={bodyStyle}>
        {doc.event.date ? formatEventDate(doc.event.date, doc.lang) : t.dateToBeConfirmed}
        {doc.event.time ? ` · ${doc.event.time}` : ""}
      </p>
      {place && <p style={mutedStyle}>{place}</p>}
      <PublishedOnlyNote text={t.activeWhenPublished} />
    </Section>
  );
}

export function Rsvp({ doc, t, embedded }: SectionContext) {
  const r = doc.rsvp;
  return (
    <Section id="rsvp">
      <Title doc={doc} embedded={embedded} field="rsvp.title">{textOr(r.title, t.rsvpTitle)}</Title>
      <p style={bodyStyle}>{textOr(r.subtitle, t.rsvpSubtitle)}</p>
      {r.deadlineText.trim() && <p style={mutedStyle}>{r.deadlineText}</p>}
      <PublishedOnlyNote text={t.activeWhenPublished} />
    </Section>
  );
}

export function Footer({ doc, t, ornament }: SectionContext) {
  return (
    <footer data-section="footer" style={{ ...sectionStyle, paddingBottom: "12cqw" }}>
      <Ornament id={ornament} width="25%" />
      <p data-field="footer.text" style={{ ...bodyStyle, marginTop: "4cqw" }}>
        {textOr(doc.footer.text, t.footerText)}
      </p>
      <p style={{ fontFamily: "var(--inv-font-title)", color: "var(--inv-title)", fontSize: "7cqw", margin: 0 }}>{coupleDisplayName(doc)}</p>
    </footer>
  );
}
