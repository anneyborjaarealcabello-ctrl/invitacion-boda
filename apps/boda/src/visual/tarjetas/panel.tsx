"use client";

/**
 * Tarjetas · panel de personalización (prueba, no el editor comercial). Todo lo que se cambia aquí
 * se aplica al instante a la tarjeta elegida y se conserva al cambiar de tarjeta.
 */
import { type CSSProperties, type ReactNode } from "react";
import { diaMes } from "@/contenido/modelo";
import { ACABADOS, FAJAS, PAPELES, TINTAS, type Personalizacion } from "./estado";
import { COMBINACIONES, FUENTES, FUENTES_TEXTO, ORDEN_FUENTES, type FuenteId } from "./fuentes";
import { Ajustado } from "./tipografia";
import s from "./demo.module.css";

export type BloquePanel = "datos" | "combinaciones" | "nombres" | "textos" | "ajustes" | "acabados";

interface Props {
  /** Opcional: una marca junto al título de cada bloque (p. ej. el nivel que lo incluye) */
  etiquetas?: Partial<Record<BloquePanel, ReactNode>>;
  /** Opcional: algo que mostrar justo después de un bloque (p. ej. una mejora sugerida) */
  despues?: Partial<Record<BloquePanel, ReactNode>>;
  p: Personalizacion;
  cambiar: <K extends keyof Personalizacion>(clave: K, valor: Personalizacion[K]) => void;
}

function Bloque({ titulo, ayuda, children, id, etiqueta }: { titulo: string; ayuda?: string; children: ReactNode; id: string; etiqueta?: ReactNode }) {
  return (
    <section className={s.bloque} aria-labelledby={id}>
      <h2 id={id} className={s.bloqueTitulo}>
        {titulo}
        {etiqueta}
      </h2>
      {ayuda && <p className={s.ayuda}>{ayuda}</p>}
      {children}
    </section>
  );
}

/** Muestra de los nombres de la pareja en una fuente (para elegir viendo lo propio) */
function Muestra({ fuente, p, tam = 26 }: { fuente: FuenteId; p: Personalizacion; tam?: number }) {
  const f = FUENTES[fuente];
  const estilo: CSSProperties = {
    fontFamily: f.familia,
    fontSize: `calc(${(tam * f.escala).toFixed(1)}px * var(--ajuste, 1))`,
    letterSpacing: `${f.espaciado}em`,
    textTransform: f.mayusculas ? "uppercase" : "none",
    lineHeight: f.tipo === "caligrafia" ? 1.3 : 1.15,
    color: "#2b2623",
    textAlign: "center",
  };
  // en dos líneas, como en las tarjetas: así un nombre largo no queda diminuto
  return (
    <span className={s.muestraNombres}>
      <Ajustado clave={`${fuente}|${p.nombreA}`} style={estilo} ancho={0.96}>
        {p.nombreA || "Nombre"}
      </Ajustado>
      <Ajustado clave={`${fuente}|${p.nombreB}|${p.conector}`} style={estilo} ancho={0.96}>
        <span style={{ fontSize: "0.7em", marginRight: "0.25em" }}>{p.conector}</span>
        {p.nombreB || "Nombre"}
      </Ajustado>
    </span>
  );
}

export function Panel({ p, cambiar, etiquetas, despues }: Props) {
  const combinacionActual = COMBINACIONES.find((c) => c.nombres === p.fuenteNombres && c.texto === p.fuenteTexto)?.id;
  return (
    <div className={s.panel}>
      <Bloque titulo="Vuestros datos" ayuda="Tal como aparecerán en la tarjeta. Cada cambio se guarda solo." id="b-datos" etiqueta={etiquetas?.datos}>
        <div className={s.campos}>
          <label className={s.campo}>
            <span>Primer nombre</span>
            <input value={p.nombreA} maxLength={40} onChange={(e) => cambiar("nombreA", e.target.value)} autoComplete="off" data-campo="nombreA" />
          </label>
          <fieldset className={s.conector}>
            <legend>Unión</legend>
            {(["&", "y"] as const).map((c) => (
              <button key={c} type="button" aria-pressed={p.conector === c} onClick={() => cambiar("conector", c)} className={s.chip}>
                {c}
              </button>
            ))}
          </fieldset>
          <label className={s.campo}>
            <span>Segundo nombre</span>
            <input value={p.nombreB} maxLength={40} onChange={(e) => cambiar("nombreB", e.target.value)} autoComplete="off" data-campo="nombreB" />
          </label>
          <label className={s.campo}>
            <span>Fecha</span>
            <input type="date" value={p.fecha} onChange={(e) => e.target.value && cambiar("fecha", e.target.value)} />
          </label>
          <label className={s.campo}>
            <span>Lugar en la tarjeta (opcional, p. ej. la ciudad)</span>
            <input value={p.lugar} maxLength={60} onChange={(e) => cambiar("lugar", e.target.value)} autoComplete="off" />
          </label>
          <label className={s.campo}>
            <span>Frase de encabezado</span>
            <input value={p.frase} maxLength={40} placeholder="Por ejemplo: Nos casamos" onChange={(e) => cambiar("frase", e.target.value)} autoComplete="off" />
          </label>
          <label className={s.campo}>
            <span>Monograma (opcional)</span>
            <input value={p.monograma} maxLength={3} placeholder="Iniciales automáticas" onChange={(e) => cambiar("monograma", e.target.value)} autoComplete="off" />
          </label>
        </div>
      </Bloque>
      {despues?.datos}

      <Bloque titulo="Combinaciones recomendadas" ayuda="Parejas de letras que funcionan bien juntas. Después podéis cambiar cada una por separado." id="b-combinaciones" etiqueta={etiquetas?.combinaciones}>
        <ul className={s.combinaciones}>
          {COMBINACIONES.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={s.combinacion}
                aria-pressed={combinacionActual === c.id}
                onClick={() => {
                  cambiar("fuenteNombres", c.nombres);
                  cambiar("fuenteTexto", c.texto);
                }}
              >
                <span className={s.combinacionNombre}>{c.nombre}</span>
                <Muestra fuente={c.nombres} p={p} tam={24} />
                <span className={s.combinacionTexto} style={{ fontFamily: FUENTES[c.texto].familia }}>
                  {FUENTES[c.nombres].nombre} · {FUENTES[c.texto].nombre}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Bloque>
      {despues?.combinaciones}

      <Bloque titulo="Letra de los nombres" ayuda="Cada muestra está escrita con vuestros nombres." id="b-nombres" etiqueta={etiquetas?.nombres}>
        <ul className={s.fuentes}>
          {ORDEN_FUENTES.map((id) => (
            <li key={id}>
              <button type="button" className={s.fuente} aria-pressed={p.fuenteNombres === id} onClick={() => cambiar("fuenteNombres", id)} data-fuente={id}>
                <Muestra fuente={id} p={p} />
                <span className={s.fuenteNombre}>
                  {FUENTES[id].nombre} <em>· {FUENTES[id].estilo}</em>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Bloque>
      {despues?.nombres}

      <Bloque titulo="Letra de los textos" ayuda="Para la fecha, el lugar y el encabezado (las caligrafías no se leen bien en pequeño)." id="b-textos" etiqueta={etiquetas?.textos}>
        <ul className={s.fuentesTexto}>
          {FUENTES_TEXTO.map((id) => (
            <li key={id}>
              <button type="button" className={s.fuente} aria-pressed={p.fuenteTexto === id} onClick={() => cambiar("fuenteTexto", id)} data-fuente-texto={id}>
                <span className={s.textoMuestra} style={{ fontFamily: FUENTES[id].familia, fontStyle: FUENTES[id].textoCursiva ? "italic" : "normal" }}>
                  {diaMes(p.fecha)}{p.lugar ? ` · ${p.lugar}` : ""}
                </span>
                <span className={s.fuenteNombre}>{FUENTES[id].nombre}</span>
              </button>
            </li>
          ))}
        </ul>
      </Bloque>
      {despues?.textos}

      <Bloque titulo="Tamaño, espaciado y color" ayuda="Dentro de unos márgenes elegantes: un nombre largo se ajusta solo y nunca se corta." id="b-ajustes" etiqueta={etiquetas?.ajustes}>
        <label className={s.deslizador}>
          <span>
            Tamaño de los nombres <output>{Math.round(p.tamano * 100)} %</output>
          </span>
          <input type="range" min={0.85} max={1.15} step={0.01} value={p.tamano} onChange={(e) => cambiar("tamano", Number(e.target.value))} />
        </label>
        <label className={s.deslizador}>
          <span>
            Espaciado entre letras <output>{p.espaciado > 0 ? "+" : ""}{Math.round(p.espaciado * 100)}</output>
          </span>
          <input type="range" min={-0.03} max={0.12} step={0.005} value={p.espaciado} onChange={(e) => cambiar("espaciado", Number(e.target.value))} />
        </label>
        <fieldset className={s.muestras}>
          <legend>Color de la tinta</legend>
          {TINTAS.map((t) => (
            <button key={t.id} type="button" className={s.color} style={{ background: t.id }} aria-pressed={p.tinta === t.id} aria-label={t.nombre} title={t.nombre} onClick={() => cambiar("tinta", t.id)} />
          ))}
        </fieldset>
      </Bloque>
      {despues?.ajustes}

      <Bloque titulo="Acabados" ayuda="Cada tarjeta usa los suyos; todos se conservan al cambiar de tarjeta." id="b-acabados" etiqueta={etiquetas?.acabados}>
                <fieldset className={s.muestras}>
          <legend>Metal del monograma y del sello (B y D)</legend>
          {ACABADOS.map((a) => (
            <button key={a.id} type="button" className={`${s.chip} ${s[`chip_${a.id}`]}`} aria-pressed={p.acabado === a.id} onClick={() => cambiar("acabado", a.id)}>
              {a.nombre}
            </button>
          ))}
        </fieldset>
        <fieldset className={s.muestras}>
          <legend>Papel teñido (C)</legend>
          {PAPELES.map((x) => (
            <button key={x.id} type="button" className={s.color} style={{ background: x.color }} aria-pressed={p.papel === x.id} aria-label={x.nombre} title={x.nombre} onClick={() => cambiar("papel", x.id)} />
          ))}
        </fieldset>
        <fieldset className={s.muestras}>
          <legend>Faja (D)</legend>
          {FAJAS.map((x) => (
            <button key={x.id} type="button" className={s.color} style={{ background: x.color }} aria-pressed={p.faja === x.id} aria-label={`Faja ${x.nombre}`} title={x.nombre} onClick={() => cambiar("faja", x.id)} />
          ))}
        </fieldset>
      </Bloque>
      {despues?.acabados}

      
    </div>
  );
}
