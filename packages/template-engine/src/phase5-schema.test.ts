/**
 * Fase 5 · Etapa A: música extensible, texto alternativo, preguntas del RSVP (U-7) y
 * compatibilidad con documentos guardados en las Fases 1–4.
 */
import { describe, expect, it } from "vitest";
import { createInvitationDoc } from "./defaults";
import { musicRef, upgradeMusic } from "./music";
import { invitationDocSchema, looksLikeHealthQuestion, optionsFor, upgradeStoredDoc, validateDocForSave, type RsvpQuestion } from "./schema";

const base = () => createInvitationDoc({ names: ["Lucía", "Tomás"], date: "2027-09-18" });

/** Documento con la forma exacta que guardaba la Fase 4 (música y preguntas antiguas, fotos sin alt). */
function phase4Doc() {
  const d = JSON.parse(JSON.stringify(base())) as Record<string, any>;
  d.music = { source: "youtube", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", autoplay: true };
  d.hero.photo = { id: "p1", url: "/uploads/aaaaaaaaaaaaaaaaaaaaaa.webp", focusX: 30, focusY: 70 };
  delete d.hero.photo.alt;
  d.gallery.photos = [{ id: "g1", url: "/uploads/bbbbbbbbbbbbbbbbbbbbbb.webp", focusX: 50, focusY: 50 }];
  d.rsvp.questions = [
    { id: "q1", kind: "question", label: "¿Vendrás en autobús?" },
    { id: "n1", kind: "notice", label: "Habrá servicio de guardería" },
  ];
  return d;
}

describe("compatibilidad con documentos de la Fase 4", () => {
  it("un documento guardado antes valida y no pierde información", () => {
    const parsed = invitationDocSchema.parse(phase4Doc());
    expect(parsed.music).toEqual({ source: "youtube", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", playOnOpen: true });
    expect(parsed.hero.photo).toEqual({ id: "p1", url: "/uploads/aaaaaaaaaaaaaaaaaaaaaa.webp", focusX: 30, focusY: 70, alt: "" });
    expect(parsed.gallery.photos[0]?.alt).toBe("");
    expect(parsed.rsvp.questions[0]).toMatchObject({ id: "q1", label: "¿Vendrás en autobús?", type: "text", required: false, perPerson: false, options: [], preset: null });
    expect(parsed.rsvp.questions[1]).toMatchObject({ kind: "notice", label: "Habrá servicio de guardería" });
  });

  it("validar dos veces da lo mismo (idempotente)", () => {
    const once = invitationDocSchema.parse(phase4Doc());
    expect(invitationDocSchema.parse(once)).toEqual(once);
  });

  it("un documento sin bloque de música sigue siendo válido", () => {
    const d = phase4Doc();
    delete d.music;
    expect(invitationDocSchema.parse(d).music).toEqual({ source: "none", url: "", playOnOpen: false });
  });
});

describe("música: proveedores autorizados (F5-2)", () => {
  it("acepta los formatos de enlace de YouTube y extrae la referencia", () => {
    for (const url of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtube.com/watch?v=dQw4w9WgXcQ&t=30",
      "https://youtu.be/dQw4w9WgXcQ",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/shorts/dQw4w9WgXcQ",
    ]) {
      expect(musicRef("youtube", url), url).toBe("dQw4w9WgXcQ");
    }
  });

  it("rechaza dominios ajenos, http, ids inválidos y basura", () => {
    for (const url of ["http://youtu.be/dQw4w9WgXcQ", "https://evil.example/watch?v=dQw4w9WgXcQ", "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ", "https://youtu.be/abc", "javascript:alert(1)", "", "no es un enlace"]) {
      expect(musicRef("youtube", url), url).toBeNull();
    }
    expect(musicRef("none", "https://youtu.be/dQw4w9WgXcQ")).toBeNull();
  });

  it("el esquema exige un enlace válido del proveedor elegido; sin música, el enlace no importa", () => {
    const bad = { ...base(), music: { source: "youtube", url: "https://vimeo.com/123", playOnOpen: false } };
    const r = invitationDocSchema.safeParse(bad);
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]).toMatchObject({ path: ["music", "url"], message: "music_url" });
    expect(invitationDocSchema.safeParse({ ...base(), music: { source: "none", url: "cualquier cosa", playOnOpen: false } }).success).toBe(true);
  });

  it("upgradeMusic no toca la forma nueva ni valores no objeto", () => {
    expect(upgradeMusic({ source: "none", url: "", playOnOpen: false })).toEqual({ source: "none", url: "", playOnOpen: false });
    expect(upgradeMusic(null)).toBeNull();
  });
});

describe("preguntas del RSVP (U-7)", () => {
  const withQuestions = (questions: unknown[], children = true) => {
    const d = base();
    return { ...d, rsvp: { ...d.rsvp, fields: { ...d.rsvp.fields, children }, questions } };
  };
  const menu = (over: Partial<RsvpQuestion> = {}) => ({
    id: "menu", kind: "question", label: "¿Qué menú prefieres?", type: "choice", required: true, perPerson: true, preset: "menu",
    options: [
      { id: "carne", label: "Carne", audience: "all" },
      { id: "pescado", label: "Pescado", audience: "all" },
      { id: "infantil", label: "Menú infantil", audience: "child" },
    ],
    ...over,
  });
  const issues = (doc: unknown) => {
    const r = validateDocForSave(doc);
    return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}:${i.message}`);
  };

  it("acepta una pregunta de menú completa por persona con opción infantil", () => {
    expect(issues(withQuestions([menu()]))).toEqual([]);
  });

  it("opción única: entre 2 y 8 opciones, sin duplicados", () => {
    expect(issues(withQuestions([menu({ options: [{ id: "a", label: "A", audience: "all" }] })]))).toContain("rsvp.questions.0.options:min_options");
    expect(issues(withQuestions([menu({ options: [{ id: "a", label: "A", audience: "all" }, { id: "a", label: "B", audience: "all" }] })]))).toContain("rsvp.questions.0.options:duplicate");
    const nine = Array.from({ length: 9 }, (_, i) => ({ id: `o${i}`, label: `O${i}`, audience: "all" }));
    expect(invitationDocSchema.safeParse(withQuestions([menu({ options: nine as RsvpQuestion["options"] })])).success).toBe(false);
  });

  it("texto y sí/no no llevan opciones", () => {
    expect(issues(withQuestions([menu({ type: "yesno" })]))).toContain("rsvp.questions.0.options:options_not_allowed");
    expect(issues(withQuestions([{ id: "t", kind: "question", label: "¿Algo más?", type: "text" }]))).toEqual([]);
  });

  it("con opciones por grupo, adultos y niños tienen al menos una opción", () => {
    const onlyChild = menu({ options: [{ id: "i", label: "Infantil", audience: "child" }, { id: "j", label: "Infantil 2", audience: "child" }] });
    expect(issues(withQuestions([onlyChild]))).toContain("rsvp.questions.0.options:no_adult_options");
    const onlyAdult = menu({ options: [{ id: "c", label: "Carne", audience: "adult" }, { id: "p", label: "Pescado", audience: "adult" }] });
    expect(issues(withQuestions([onlyAdult]))).toContain("rsvp.questions.0.options:no_child_options");
    expect(issues(withQuestions([onlyAdult], false))).toEqual([]); // sin niños, no hace falta opción infantil
  });

  it("máximo 6 preguntas (los avisos no cuentan) e ids de pregunta únicos", () => {
    const q = (i: number) => ({ id: `q${i}`, kind: "question", label: `P${i}` });
    expect(invitationDocSchema.safeParse(withQuestions([1, 2, 3, 4, 5, 6].map(q))).success).toBe(true);
    expect(invitationDocSchema.safeParse(withQuestions([1, 2, 3, 4, 5, 6, 7].map(q))).success).toBe(false);
    expect(issues(withQuestions([q(1), q(1)]))).toContain("rsvp.questions.1.id:duplicate");
  });

  it("opciones por persona: el menú infantil solo para niños y solo si se piden niños", () => {
    const q = invitationDocSchema.parse(withQuestions([menu()])).rsvp.questions[0] as RsvpQuestion;
    expect(optionsFor(q, "adult", true).map((o) => o.id)).toEqual(["carne", "pescado"]);
    expect(optionsFor(q, "child", true).map((o) => o.id)).toEqual(["carne", "pescado", "infantil"]);
    expect(optionsFor(q, "child", false).map((o) => o.id)).toEqual(["carne", "pescado"]);
  });

  it("detecta preguntas sobre salud para llevarlas al campo protegido", () => {
    for (const l of ["¿Alguna alergia?", "Intolerancias alimentarias", "¿Eres celíaco?", "Any allergies?"]) expect(looksLikeHealthQuestion(l), l).toBe(true);
    for (const l of ["¿Qué menú prefieres?", "¿Vendrás en autobús?"]) expect(looksLikeHealthQuestion(l), l).toBe(false);
  });
});

describe("upgradeStoredDoc (lectura de borradores guardados)", () => {
  it("un documento de la Fase 4 llega al editor en la forma actual, sin perder datos", () => {
    const doc = upgradeStoredDoc(phase4Doc());
    expect(doc.music).toEqual({ source: "youtube", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", playOnOpen: true });
    expect(doc.hero.photo?.alt).toBe("");
    expect(doc.hero.photo).toMatchObject({ focusX: 30, focusY: 70 });
  });

  it("no aplica el rango de fechas: un borrador con fecha pasada se abre", () => {
    const old = { ...phase4Doc(), event: { date: "2019-05-04", time: null, timezone: "Europe/Madrid" } };
    expect(upgradeStoredDoc(old).event.date).toBe("2019-05-04");
  });

  it("si no encaja en el esquema, se devuelve tal cual (solo con la música convertida)", () => {
    const broken = { ...phase4Doc(), couple: { names: ["", ""] }, extra: "se conserva" };
    const doc = upgradeStoredDoc(broken) as unknown as Record<string, unknown> & { music: unknown };
    expect(doc.extra).toBe("se conserva");
    expect(doc.music).toEqual({ source: "youtube", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", playOnOpen: true });
  });
});
