"use client";

/** Las hojas del editor: una por cada parte de la invitación */
import { useState } from "react";
import { comprobarYoutubeAccion } from "@/acciones/editor";
import { subirArchivo } from "./subir";
import { NOMBRE_SECCION, SECCIONES, estadoApartado, estaActivo, fechaLarga, ibanValido, nuevoId, type Contenido, type Lugar, type SeccionId } from "@/contenido/modelo";
import { Panel } from "@/visual/tarjetas/panel";
import { personalizacionDe, type Personalizacion } from "@/visual/tarjetas/estado";
import { TARJETAS } from "@/visual/tarjetas/tarjetas";
import { Bloque, Lista, Texto, TextoLargo } from "./campos";
import type { Cambiar } from "./estado";
import { SelectorFoto, SubirFotos, refDesde, useBiblioteca } from "./fotos";
import { ConfigurarRetablo } from "./retablo";
import s from "./editor.module.css";

export interface PropsHoja {
  c: Contenido;
  cambiar: Cambiar;
}

/** Atajo para cambiar una parte del contenido */
const parte =
  <K extends keyof Contenido>(cambiar: Cambiar, k: K) =>
  (parcial: Partial<Contenido[K]>) =>
    cambiar((c) => ({ ...c, [k]: { ...(c[k] as object), ...parcial } }));

// ── diseño: tarjeta, letras y acabados ───────────────────────────────────

const OPCIONES_TARJETA = [
  { id: "A", nombre: "Fotografía" },
  { id: "B", nombre: "Monograma en oro" },
  { id: "C", nombre: "Caligrafía" },
  { id: "D", nombre: "Vitela, faja y sello" },
  { id: "E", nombre: "Retablo" },
] as const;

export function HojaDiseno({ c, cambiar }: PropsHoja) {
  const [repeticion, setRepeticion] = useState(0);
  const p = personalizacionDe(c);
  const Tarjeta = TARJETAS[p.tarjeta];

  const cambiarP = <K extends keyof Personalizacion>(k: K, v: Personalizacion[K]) =>
    cambiar((x) => {
      if (k === "nombreA" || k === "nombreB" || k === "lugar") return { ...x, novios: { ...x.novios, [k]: v } };
      if (k === "fecha") return { ...x, fecha: { ...x.fecha, dia: v as string } };
      return { ...x, diseno: { ...x.diseno, [k]: v } };
    });

  return (
    <div className={s.diseno}>
      <div className={s.mesa}>
        <div className={s.selectorTarjeta} role="group" aria-label="Tarjeta">
          {OPCIONES_TARJETA.map((o) => (
            <button
              key={o.id}
              type="button"
              className={s.botonClaro}
              aria-pressed={p.tarjeta === o.id}
              onClick={() => {
                cambiarP("tarjeta", o.id);
                setRepeticion((n) => n + 1);
              }}
              data-elegir={o.id}
            >
              {o.id} · {o.nombre}
            </button>
          ))}
        </div>
        <div className={s.tarjetaCaja} data-tarjeta-activa={p.tarjeta}>
          <Tarjeta key={`${p.tarjeta}-${repeticion}`} p={p} modo="animar" />
        </div>
        <button type="button" className={s.botonClaro} onClick={() => setRepeticion((n) => n + 1)}>
          Repetir animación
        </button>
        {p.tarjeta === "E" && <ConfigurarRetablo valor={c.diseno.retablo} onCambio={(v) => cambiarP("retablo", v)} />}
        {(p.tarjeta === "A" || p.tarjeta === "E") && (
          <div style={{ width: "100%" }}>
            <SelectorFoto etiqueta={p.tarjeta === "E" ? "Foto de dentro del retablo" : "Foto de la tarjeta A"} valor={c.diseno.foto} onCambio={(f) => cambiarP("foto", f)} proporcion="1 / 0.82" />
          </div>
        )}
      </div>
      <div className={s.bloque} style={{ padding: 0 }}>
        <Panel p={p} cambiar={cambiarP} />
      </div>
    </div>
  );
}

// ── textos ──────────────────────────────────────────────────────────────

export function HojaTextos({ c, cambiar }: PropsHoja) {
  const pres = parte(cambiar, "presentacion");
  const desp = parte(cambiar, "despedida");
  return (
    <>
      <Bloque titulo="Presentación" ayuda="El primer texto que leen vuestros invitados al entrar. Si lo dejáis vacío, este apartado no aparece.">
        <div className={s.campos}>
          <Texto etiqueta="Título" valor={c.presentacion.titulo} onCambio={(v) => pres({ titulo: v })} max={120} placeholder="Por ejemplo: Queridos familia y amigos" ancho />
          <TextoLargo etiqueta="Texto de bienvenida" valor={c.presentacion.texto} onCambio={(v) => pres({ texto: v })} max={2000} filas={6} />
          <Texto etiqueta="Firma" valor={c.presentacion.firma} onCambio={(v) => pres({ firma: v })} max={120} placeholder={`${c.novios.nombreA} & ${c.novios.nombreB}`} />
        </div>
        <div style={{ marginTop: 14 }}>
          <SelectorFoto etiqueta="Foto de fondo de la bienvenida (se verá suavemente desenfocada; si no elegís ninguna, se usa la foto principal)" valor={c.presentacion.foto} onCambio={(f) => pres({ foto: f })} proporcion="4 / 5" />
        </div>
      </Bloque>
      <Bloque titulo="Despedida" ayuda="Una frase al final de la invitación, antes de vuestras firmas (opcional).">
        <div className={s.campos}>
          <TextoLargo etiqueta="Frase de despedida" valor={c.despedida.texto} onCambio={(v) => desp({ texto: v })} max={300} filas={2} />
        </div>
      </Bloque>
      <Bloque titulo="Foto principal" ayuda="Vuestra foto a toda pantalla justo después de la tarjeta; también se ve al compartir el enlace (por ejemplo, en WhatsApp).">
        <SelectorFoto etiqueta="Foto principal" valor={c.portada} onCambio={(f) => cambiar((x) => ({ ...x, portada: f }))} proporcion="1.91 / 1" />
      </Bloque>
    </>
  );
}

// ── historia ────────────────────────────────────────────────────────────

export function HojaHistoria({ c, cambiar }: PropsHoja) {
  const h = parte(cambiar, "historia");
  return (
    <Bloque titulo="Nuestra historia" ayuda="Cada capítulo se ve como un plano de cine, con su foto a pantalla completa y el año en grande. Hasta 8 capítulos.">
      <div className={s.campos} style={{ marginBottom: 12 }}>
        <Texto etiqueta="Texto sobre el título (opcional)" valor={c.historia.antes} onCambio={(v) => h({ antes: v })} max={60} placeholder="Por ejemplo: Desde 2016" />
      </div>
      <Lista
        elementos={c.historia.capitulos}
        onCambio={(l) => h({ capitulos: l })}
        nuevo={() => ({ id: nuevoId(), anio: "", titulo: "", texto: "", foto: null })}
        nombre="Capítulo"
        max={8}
        render={(e, cam) => (
          <>
            <div className={s.campos}>
              <Texto etiqueta="Año" valor={e.anio} onCambio={(v) => cam({ anio: v })} max={20} />
              <Texto etiqueta="Título" valor={e.titulo} onCambio={(v) => cam({ titulo: v })} max={120} />
              <TextoLargo etiqueta="Texto" valor={e.texto} onCambio={(v) => cam({ texto: v })} max={1500} />
            </div>
            <SelectorFoto etiqueta="Foto del capítulo" valor={e.foto} onCambio={(f) => cam({ foto: f })} proporcion="16 / 10" />
          </>
        )}
      />
    </Bloque>
  );
}

// ── fotos ───────────────────────────────────────────────────────────────

export function HojaFotos({ c, cambiar }: PropsHoja) {
  const b = useBiblioteca();
  const f = parte(cambiar, "fotos");
  const enGaleria = new Set(c.fotos.lista.map((x) => x.clave));
  const mover = (i: number, d: -1 | 1) => {
    const l = [...c.fotos.lista];
    const j = i + d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j]!, l[i]!];
    f({ lista: l });
  };
  return (
    <>
      <Bloque titulo="Vuestras fotos" ayuda="Subidlas desde el ordenador o el móvil (JPG, PNG o WebP, hasta 20 MB). Se optimizan solas para que carguen rápido y se les quitan los datos de ubicación.">
        <div style={{ display: "grid", gap: 12 }}>
          <SubirFotos />
          {b.error && <p className={s.error}>{b.error}</p>}
          {b.fotos.length > 0 && (
            <>
              <p className={s.ayuda}>Toca una foto para añadirla a la galería o quitarla. El botón «Borrar» la elimina de todas partes.</p>
              <div className={s.biblioteca}>
                {b.fotos.map((x) => (
                  <div key={x.id} style={{ display: "grid", gap: 4 }}>
                    <button
                      type="button"
                      className={s.miniatura}
                      aria-pressed={enGaleria.has(x.clave)}
                      aria-label={`${enGaleria.has(x.clave) ? "Quitar de" : "Añadir a"} la galería: ${x.nombreOriginal}`}
                      onClick={() => f({ lista: enGaleria.has(x.clave) ? c.fotos.lista.filter((y) => y.clave !== x.clave) : [...c.fotos.lista, refDesde(x)] })}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- miniatura ya optimizada */}
                      <img src={`/archivos/${x.clave}-400.webp`} alt="" loading="lazy" />
                    </button>
                    <button
                      type="button"
                      className={s.mini}
                      onClick={() => {
                        if (window.confirm("¿Borrar esta foto? Se quitará de todos los sitios donde se use.")) void b.borrar(x);
                      }}
                    >
                      Borrar
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </Bloque>
      <Bloque titulo="Galería" ayuda="Las fotos se presentan como un libro de fotografía, en este orden. Podéis añadir un pie a cada una.">
        <div className={s.campos} style={{ marginBottom: 12 }}>
          <TextoLargo etiqueta="Frase entre fotos (opcional)" valor={c.fotos.texto} onCambio={(v) => f({ texto: v })} max={400} filas={2} />
        </div>
        {c.fotos.lista.length === 0 ? (
          <p className={s.nota}>Todavía no hay fotos en la galería: mientras tanto, este apartado no aparece.</p>
        ) : (
          <ol className={s.lista}>
            {c.fotos.lista.map((x, i) => (
              <li key={x.clave} className={s.elemento}>
                <div className={s.elementoCabecera}>
                  <span>Foto {i + 1}</span>
                  <span className={s.acciones}>
                    <button type="button" className={s.mini} onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir foto ${i + 1}`}>
                      ↑
                    </button>
                    <button type="button" className={s.mini} onClick={() => mover(i, 1)} disabled={i === c.fotos.lista.length - 1} aria-label={`Bajar foto ${i + 1}`}>
                      ↓
                    </button>
                  </span>
                </div>
                <SelectorFoto etiqueta="Foto" valor={x} onCambio={(n) => f({ lista: n ? c.fotos.lista.map((y, j) => (j === i ? n : y)) : c.fotos.lista.filter((_, j) => j !== i) })} />
                <Texto etiqueta="Pie de foto (opcional)" valor={x.pie} onCambio={(v) => f({ lista: c.fotos.lista.map((y, j) => (j === i ? { ...y, pie: v } : y)) })} max={200} ancho />
              </li>
            ))}
          </ol>
        )}
      </Bloque>
    </>
  );
}

// ── lugares y horarios ──────────────────────────────────────────────────

function CamposLugar({ l, onCambio }: { l: Lugar; onCambio: (p: Partial<Lugar>) => void }) {
  return (
    <div className={s.campos}>
      <Texto etiqueta="Lugar" valor={l.nombre} onCambio={(v) => onCambio({ nombre: v })} max={120} />
      <Texto etiqueta="Hora" tipo="time" valor={l.hora} onCambio={(v) => onCambio({ hora: v })} />
      <Texto etiqueta="Dirección" valor={l.direccion} onCambio={(v) => onCambio({ direccion: v })} max={200} ancho ayuda="Con ella se generan los botones de Google Maps, Apple Maps y Waze." />
      <TextoLargo etiqueta="Nota (opcional)" valor={l.nota} onCambio={(v) => onCambio({ nota: v })} max={400} filas={2} />
      <Texto etiqueta="Enlace de mapa propio (opcional)" tipo="url" valor={l.mapa} onCambio={(v) => onCambio({ mapa: v })} max={500} placeholder="https://maps.app.goo.gl/…" ancho />
      <div className={s.campoAncho}>
        <SelectorFoto etiqueta="Foto del lugar (opcional)" valor={l.foto} onCambio={(f) => onCambio({ foto: f })} proporcion="16 / 10" />
      </div>
    </div>
  );
}

export function HojaLugares({ c, cambiar }: PropsHoja) {
  return (
    <>
      <Bloque titulo="Fecha" ayuda={`La boda es el ${fechaLarga(c.fecha.dia).toLowerCase()}. La cuenta atrás y el calendario usan esta fecha y la hora de la ceremonia.`}>
        <div className={s.campos}>
          <Texto etiqueta="Fecha de la boda" tipo="date" valor={c.fecha.dia} onCambio={(v) => v && cambiar((x) => ({ ...x, fecha: { ...x.fecha, dia: v } }))} />
        </div>
      </Bloque>
      <Bloque titulo="Ceremonia">
        <CamposLugar l={c.ceremonia} onCambio={parte(cambiar, "ceremonia")} />
      </Bloque>
      <Bloque titulo="Banquete y celebración">
        <CamposLugar l={c.banquete} onCambio={parte(cambiar, "banquete")} />
      </Bloque>
      <Bloque titulo="Cómo llegar" ayuda="El apartado «Ubicaciones y mapas» reúne las dos direcciones con sus botones de navegación.">
        <div className={s.campos}>
          <TextoLargo etiqueta="Texto (opcional)" valor={c.mapas.texto} onCambio={(v) => parte(cambiar, "mapas")({ texto: v })} max={400} filas={2} />
        </div>
      </Bloque>
      <Bloque titulo="Programa del día">
        <Lista
          elementos={c.programa.momentos}
          onCambio={(l) => parte(cambiar, "programa")({ momentos: l })}
          nuevo={() => ({ id: nuevoId(), hora: "", titulo: "", detalle: "" })}
          nombre="Momento"
          max={20}
          render={(e, cam) => (
            <div className={s.campos}>
              <Texto etiqueta="Hora" tipo="time" valor={e.hora} onCambio={(v) => cam({ hora: v })} />
              <Texto etiqueta="Qué pasa" valor={e.titulo} onCambio={(v) => cam({ titulo: v })} max={120} />
              <Texto etiqueta="Detalle (opcional)" valor={e.detalle} onCambio={(v) => cam({ detalle: v })} max={300} ancho />
            </div>
          )}
        />
      </Bloque>
    </>
  );
}

/** Lista de colores: muestra con selector, código hexadecimal, nombre, orden y quitar */
function EditorColores({ titulo, ayuda, colores, onCambio, nombre }: { titulo: string; ayuda: string; colores: { nombre: string; hex: string }[]; onCambio: (l: { nombre: string; hex: string }[]) => void; nombre: string }) {
  const poner = (i: number, x: Partial<{ nombre: string; hex: string }>) => onCambio(colores.map((col, j) => (j === i ? { ...col, ...x } : col)));
  const mover = (i: number, d: -1 | 1) => {
    const l = [...colores];
    const [x] = l.splice(i, 1);
    l.splice(i + d, 0, x!);
    onCambio(l);
  };
  return (
    <div style={{ marginTop: 16 }} data-colores={nombre}>
      <p className={s.ayuda} style={{ margin: "0 0 8px" }}>
        <strong>{titulo}</strong> · {ayuda}
      </p>
      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
        {colores.map((col, i) => (
          <li key={i} className={s.acciones} style={{ border: "1px solid rgba(43,38,35,.16)", borderRadius: 12, padding: "6px 10px", background: "#fff", flexWrap: "wrap" }}>
            <input type="color" value={col.hex} aria-label={`Color ${nombre} ${i + 1}`} onChange={(e) => poner(i, { hex: e.target.value })} style={{ width: 44, height: 36 }} />
            <CampoHex valor={col.hex} onCambio={(hex) => poner(i, { hex })} etiqueta={`Código del color ${nombre} ${i + 1}`} />
            <input value={col.nombre} maxLength={40} placeholder="Nombre del color" aria-label={`Nombre del color ${nombre} ${i + 1}`} style={{ flex: "1 1 8rem", minHeight: 36, border: 0, borderBottom: "1px solid rgba(43,38,35,.2)", font: "inherit" }} onChange={(e) => poner(i, { nombre: e.target.value })} />
            <button type="button" className={s.mini} aria-label={`Subir el color ${i + 1}`} disabled={i === 0} onClick={() => mover(i, -1)}>
              ↑
            </button>
            <button type="button" className={s.mini} aria-label={`Bajar el color ${i + 1}`} disabled={i === colores.length - 1} onClick={() => mover(i, 1)}>
              ↓
            </button>
            <button type="button" className={s.mini} aria-label={`Quitar el color ${i + 1}`} onClick={() => onCambio(colores.filter((_, j) => j !== i))}>
              ✕
            </button>
          </li>
        ))}
      </ol>
      {colores.length < 8 && (
        <button type="button" className={s.mini} style={{ marginTop: 8 }} onClick={() => onCambio([...colores, { nombre: "", hex: "#c9d6e3" }])}>
          + Añadir color
        </button>
      )}
    </div>
  );
}

/** Código hexadecimal editable (#RRGGBB): solo se guarda cuando es válido */
function CampoHex({ valor, onCambio, etiqueta }: { valor: string; onCambio: (hex: string) => void; etiqueta: string }) {
  const [texto, setTexto] = useState(valor);
  const [antes, setAntes] = useState(valor);
  if (valor !== antes) {
    setAntes(valor);
    setTexto(valor);
  }
  const valido = /^#[0-9a-f]{6}$/i.test(texto);
  return (
    <input
      value={texto}
      maxLength={7}
      aria-label={etiqueta}
      aria-invalid={!valido}
      spellCheck={false}
      style={{ width: 92, minHeight: 36, border: 0, borderBottom: `1px solid ${valido ? "rgba(43,38,35,.2)" : "#a33"}`, font: "inherit", fontFamily: "monospace", textTransform: "uppercase" }}
      onChange={(e) => {
        const t = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
        setTexto(t);
        if (/^#[0-9a-f]{6}$/i.test(t)) onCambio(t.toLowerCase());
      }}
    />
  );
}

// ── información práctica ────────────────────────────────────────────────

export function HojaInformacion({ c, cambiar }: PropsHoja) {
  const ves = parte(cambiar, "vestimenta");
  const reg = parte(cambiar, "regalos");
  const alo = parte(cambiar, "alojamiento");
  const tra = parte(cambiar, "transporte");
  return (
    <>
      <Bloque titulo="Código de vestimenta">
        <div className={s.campos}>
          <Texto etiqueta="Código" valor={c.vestimenta.codigo} onCambio={(v) => ves({ codigo: v })} max={80} placeholder="Por ejemplo: Etiqueta de verano" />
          <TextoLargo etiqueta="Texto" valor={c.vestimenta.texto} onCambio={(v) => ves({ texto: v })} max={1000} />
          <Texto etiqueta="Algo a evitar (opcional)" valor={c.vestimenta.evitar} onCambio={(v) => ves({ evitar: v })} max={300} ancho />
        </div>
        <label className={s.campo} style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 14 }}>
          <input type="checkbox" checked={c.vestimenta.mostrarColores} onChange={(e) => ves({ mostrarColores: e.target.checked })} style={{ width: 22, minHeight: 22 }} data-testid="mostrar-colores" />
          <span>Mostrar las muestras de color en la invitación</span>
        </label>
        <EditorColores titulo="Colores que proponéis" ayuda="Hasta 8, en el orden en que queréis que aparezcan." colores={c.vestimenta.colores} onCambio={(l) => ves({ colores: l })} nombre="recomendado" />
        <EditorColores titulo="Colores que preferís evitar (opcional)" ayuda="Por ejemplo, el blanco. Aparecen aparte, con una línea fina que los tacha." colores={c.vestimenta.coloresEvitar} onCambio={(l) => ves({ coloresEvitar: l })} nombre="a evitar" />
      </Bloque>

      <Bloque titulo="Regalos" ayuda="Solo aparece lo que rellenéis. El IBAN se muestra con un botón para copiarlo.">
        <div className={s.campos}>
          <TextoLargo etiqueta="Texto" valor={c.regalos.texto} onCambio={(v) => reg({ texto: v })} max={2000} filas={6} />
          <Texto etiqueta="Lista de bodas: nombre" valor={c.regalos.listaNombre} onCambio={(v) => reg({ listaNombre: v })} max={120} />
          <Texto etiqueta="Lista de bodas: enlace" tipo="url" valor={c.regalos.listaUrl} onCambio={(v) => reg({ listaUrl: v })} max={500} placeholder="https://…" />
          <Texto etiqueta="Titulares de la cuenta" valor={c.regalos.titular} onCambio={(v) => reg({ titular: v })} max={120} />
          <Texto etiqueta="IBAN" valor={c.regalos.iban} onCambio={(v) => reg({ iban: v.toUpperCase() })} max={42} placeholder="ES12 3456 7890 1234 5678 9012" />
          <Texto etiqueta="Concepto" valor={c.regalos.concepto} onCambio={(v) => reg({ concepto: v })} max={120} />
        </div>
        {c.regalos.iban.trim() && !ibanValido(c.regalos.iban) && (
          <p className={s.error} role="alert" data-testid="iban-no-valido">
            Este IBAN no es válido. Mientras no lo corrijáis, el apartado «Regalos» no se mostrará a los invitados.
          </p>
        )}
      </Bloque>

      <Bloque titulo="Alojamiento">
        <div className={s.campos} style={{ marginBottom: 12 }}>
          <TextoLargo etiqueta="Texto (opcional)" valor={c.alojamiento.texto} onCambio={(v) => alo({ texto: v })} max={800} filas={2} />
        </div>
        <Lista
          elementos={c.alojamiento.lugares}
          onCambio={(l) => alo({ lugares: l })}
          nuevo={() => ({ id: nuevoId(), nombre: "", tipo: "", distancia: "", nota: "", codigo: "", url: "" })}
          nombre="Alojamiento"
          max={12}
          render={(e, cam) => (
            <div className={s.campos}>
              <Texto etiqueta="Nombre" valor={e.nombre} onCambio={(v) => cam({ nombre: v })} max={120} />
              <Texto etiqueta="Tipo" valor={e.tipo} onCambio={(v) => cam({ tipo: v })} max={60} placeholder="Hotel, casa rural…" />
              <Texto etiqueta="Distancia" valor={e.distancia} onCambio={(v) => cam({ distancia: v })} max={80} />
              <Texto etiqueta="Código para invitados" valor={e.codigo} onCambio={(v) => cam({ codigo: v })} max={60} />
              <Texto etiqueta="Enlace de reserva" tipo="url" valor={e.url} onCambio={(v) => cam({ url: v })} max={500} placeholder="https://…" ancho />
              <TextoLargo etiqueta="Nota" valor={e.nota} onCambio={(v) => cam({ nota: v })} max={400} filas={2} />
            </div>
          )}
        />
      </Bloque>

      <Bloque titulo="Transporte" ayuda="Las paradas que añadáis aquí son las que podrán elegir vuestros invitados en el formulario.">
        <div className={s.campos} style={{ marginBottom: 12 }}>
          <TextoLargo etiqueta="Texto (opcional)" valor={c.transporte.texto} onCambio={(v) => tra({ texto: v })} max={1000} filas={2} />
          <Texto etiqueta="Horario de vuelta" valor={c.transporte.horaVuelta} onCambio={(v) => tra({ horaVuelta: v })} max={120} placeholder="Por ejemplo: 01:30 y 03:30" />
          <Texto etiqueta="Aparcamiento" valor={c.transporte.aparcamiento} onCambio={(v) => tra({ aparcamiento: v })} max={400} />
          <Texto etiqueta="Taxi" valor={c.transporte.taxi} onCambio={(v) => tra({ taxi: v })} max={200} />
        </div>
        <Lista
          elementos={c.transporte.paradas}
          onCambio={(l) => tra({ paradas: l })}
          nuevo={() => ({ id: nuevoId(), nombre: "", direccion: "", horaIda: "" })}
          nombre="Parada"
          max={12}
          render={(e, cam) => (
            <div className={s.campos}>
              <Texto etiqueta="Nombre de la parada" valor={e.nombre} onCambio={(v) => cam({ nombre: v })} max={120} />
              <Texto etiqueta="Hora de salida" tipo="time" valor={e.horaIda} onCambio={(v) => cam({ horaIda: v })} />
              <Texto etiqueta="Dirección" valor={e.direccion} onCambio={(v) => cam({ direccion: v })} max={200} ancho />
            </div>
          )}
        />
      </Bloque>

      <Bloque titulo="Playlist" ayuda="Un enlace a vuestra lista (Spotify, Apple Music…) y una invitación a proponer canciones. Si se muestra, el formulario de confirmación pide una canción y la veréis en «Respuestas».">
        <div className={s.campos}>
          <TextoLargo etiqueta="Texto" valor={c.playlist.texto} onCambio={(v) => parte(cambiar, "playlist")({ texto: v })} max={400} filas={2} />
          <Texto etiqueta="Enlace de la lista" tipo="url" valor={c.playlist.url} onCambio={(v) => parte(cambiar, "playlist")({ url: v })} max={500} placeholder="https://open.spotify.com/…" ancho />
        </div>
      </Bloque>

      <Bloque titulo="Álbum de recuerdos" ayuda="Un enlace a un álbum compartido (Google Fotos, iCloud…) donde vuestros invitados puedan subir sus fotos.">
        <div className={s.campos}>
          <TextoLargo etiqueta="Texto" valor={c.album.texto} onCambio={(v) => parte(cambiar, "album")({ texto: v })} max={600} filas={2} />
          <Texto etiqueta="Enlace del álbum" tipo="url" valor={c.album.url} onCambio={(v) => parte(cambiar, "album")({ url: v })} max={500} placeholder="https://photos.app.goo.gl/…" ancho />
        </div>
      </Bloque>

      <Bloque titulo="Preguntas frecuentes" ayuda="Las dudas típicas de vuestros invitados: a qué hora llegar, si hay aparcamiento, si pueden venir niños… Cada respuesta se despliega al tocar la pregunta.">
        <Lista
          elementos={c.preguntas.lista}
          onCambio={(l) => cambiar((x) => ({ ...x, preguntas: { lista: l } }))}
          nuevo={() => ({ id: nuevoId(), pregunta: "", respuesta: "" })}
          nombre="Pregunta"
          max={20}
          render={(e, cam) => (
            <div className={s.campos}>
              <Texto etiqueta="Pregunta" valor={e.pregunta} onCambio={(v) => cam({ pregunta: v })} max={200} ancho placeholder="Por ejemplo: ¿Hay aparcamiento?" />
              <TextoLargo etiqueta="Respuesta" valor={e.respuesta} onCambio={(v) => cam({ respuesta: v })} max={1200} filas={3} />
            </div>
          )}
        />
      </Bloque>
    </>
  );
}

// ── música ──────────────────────────────────────────────────────────────

export function HojaMusica({ c, cambiar }: PropsHoja) {
  const m = parte(cambiar, "musica");
  const [error, setError] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [derechos, setDerechos] = useState(false);
  const [enlace, setEnlace] = useState(c.musica.youtube?.url ?? "");
  const [comprobando, setComprobando] = useState(false);

  const opciones = [
    { id: "propia", nombre: "Vuestra canción · recomendada", texto: "Música ambiental: subís un archivo de audio y empieza cuando el invitado toca el lacre, y sigue durante toda la invitación. Con un botón discreto para pausar. Necesitáis tener los derechos." },
    { id: "catalogo", nombre: "Música del catálogo", texto: "Música ambiental igual que la vuestra: «Air» de Bach, de dominio público." },
    { id: "youtube", nombre: "Vídeo de YouTube", texto: "No es música ambiental: aparece como un apartado «Nuestra canción» dentro de la invitación, y el invitado tiene que pulsar reproducir." },
    { id: "ninguna", nombre: "Sin música", texto: "La invitación se abre en silencio." },
  ] as const;

  return (
    <>
      <Bloque titulo="Música" ayuda="Elegid una de las cuatro opciones. Las diferencias:">
        <div className={s.musicaOpciones} role="group" aria-label="Tipo de música">
          {opciones.map((o) => (
            <button key={o.id} type="button" className={s.opcionMusica} aria-pressed={c.musica.modo === o.id} onClick={() => m({ modo: o.id })} data-musica={o.id}>
              <strong>{o.nombre}</strong>
              <span>{o.texto}</span>
            </button>
          ))}
        </div>
      </Bloque>

      {c.musica.modo === "propia" && (
        <Bloque titulo="Vuestra canción" ayuda="MP3, M4A, AAC, OGG o WAV, hasta 15 MB.">
          <div style={{ display: "grid", gap: 12 }}>
            {c.musica.propia && (
              <>
                <audio controls src={`/archivos/${c.musica.propia.clave}`} preload="metadata" style={{ width: "100%" }} />
                <div className={s.campos}>
                  <Texto etiqueta="Título (aparece en el reproductor)" valor={c.musica.propia.titulo} onCambio={(v) => c.musica.propia && m({ propia: { ...c.musica.propia, titulo: v } })} max={120} />
                  <Texto etiqueta="Artista" valor={c.musica.propia.autor} onCambio={(v) => c.musica.propia && m({ propia: { ...c.musica.propia, autor: v } })} max={120} />
                </div>
                <label className={s.campo}>
                  <span>Empieza a sonar en el segundo</span>
                  <input
                    type="number"
                    min={0}
                    max={600}
                    step={0.5}
                    value={c.musica.propia.inicio}
                    onChange={(e) => c.musica.propia && m({ propia: { ...c.musica.propia, inicio: Math.max(0, Math.min(600, Number(e.target.value) || 0)), analizada: true } })}
                    style={{ maxWidth: 140 }}
                    data-testid="inicio-musica"
                  />
                </label>
                <p className={s.nota}>
                  {!c.musica.propia.analizada
                    ? "Comprobando dónde empieza a sonar vuestra canción…"
                    : c.musica.propia.inicio > 0
                      ? `Vuestra canción tiene ${c.musica.propia.inicio.toLocaleString("es-ES")} s de silencio al principio: la invitación se los salta para que la música se oiga nada más abrir el sobre. Podéis cambiar el segundo si preferís que empiece en otro momento.`
                      : "La música empieza desde el principio. Si queréis que empiece en otro momento de la canción, indicad el segundo."}
                </p>
              </>
            )}
            <label className={s.campo} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <input type="checkbox" checked={derechos} onChange={(e) => setDerechos(e.target.checked)} style={{ width: 22, minHeight: 22, marginTop: 3 }} />
              <span>Confirmamos que tenemos los derechos para usar esta canción en nuestra invitación (por ejemplo, porque la hemos comprado con licencia para este uso, es nuestra o es de dominio público).</span>
            </label>
            <label className={s.campo}>
              <span>{c.musica.propia ? "Sustituir la canción" : "Subir la canción"}</span>
              <input
                type="file"
                accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav,.mp3,.m4a,.aac,.ogg,.wav"
                disabled={!derechos || subiendo}
                onChange={async (e) => {
                  const a = e.target.files?.[0];
                  if (!a) return;
                  setError(null);
                  setSubiendo(true);
                  try {
                    const r = await subirArchivo(a, "audio");
                    if (r.ok) m({ propia: { clave: r.datos.clave, nombre: ("nombre" in r.datos && r.datos.nombre) || a.name, mime: ("mime" in r.datos && r.datos.mime) || a.type, titulo: c.musica.propia?.titulo ?? "", autor: c.musica.propia?.autor ?? "", derechos: true, inicio: 0, analizada: false } });
                    else setError(r.error);
                  } catch {
                    setError("No se ha podido subir (¿pesa más de 15 MB o se ha cortado la conexión?).");
                  } finally {
                    setSubiendo(false);
                    e.target.value = "";
                  }
                }}
                data-testid="subir-audio"
              />
            </label>
            {subiendo && <p className={s.nota}>Subiendo la canción…</p>}
            {error && <p className={s.error}>{error}</p>}
            {c.musica.propia && (
              <p>
                <button type="button" className={s.botonPeligro} onClick={() => m({ propia: null })}>
                  Quitar la canción
                </button>
              </p>
            )}
          </div>
        </Bloque>
      )}

      {c.musica.modo === "catalogo" && (
        <Bloque titulo="Catálogo autorizado">
          <p className={s.ayuda}>«Air» (Suite orquestal n.º 3, BWV 1068), J. S. Bach, interpretada por la United States Air Force Band. Dominio público.</p>
          <audio controls preload="metadata" style={{ width: "100%" }}>
            <source src="/musica/air-bach.ogg" type="audio/ogg" />
            <source src="/musica/air-bach.mp3" type="audio/mpeg" />
          </audio>
        </Bloque>
      )}

      {(c.musica.modo === "propia" || c.musica.modo === "catalogo") && (
        <Bloque titulo="Volumen inicial">
          <label className={s.campo}>
            <span>{Math.round(c.musica.volumen * 100)} %</span>
            <input type="range" min={0.1} max={1} step={0.05} value={c.musica.volumen} onChange={(e) => m({ volumen: Number(e.target.value) })} />
          </label>
          <p className={s.nota}>En iPhone el volumen lo decide siempre el propio teléfono.</p>
        </Bloque>
      )}

      {c.musica.modo === "youtube" && (
        <Bloque titulo="Vídeo de YouTube" ayuda="Importante: YouTube no permite que su música suene sola ni de fondo. El invitado verá el apartado «Nuestra canción» y tendrá que pulsar «Escuchar en YouTube»; se reproduce con el reproductor oficial, dentro de la página. Si queréis que la música empiece al tocar el lacre y acompañe todo el recorrido, elegid «Vuestra canción» y subid el archivo.">
          <div style={{ display: "grid", gap: 12 }}>
            <div className={s.campos}>
              <Texto etiqueta="Enlace" tipo="url" valor={enlace} onCambio={setEnlace} max={300} placeholder="https://youtu.be/…" ancho />
            </div>
            <div className={s.acciones}>
              <button
                type="button"
                className={s.botonOscuro}
                disabled={comprobando || !enlace.trim()}
                onClick={async () => {
                  setComprobando(true);
                  setError(null);
                  const r = await comprobarYoutubeAccion(enlace);
                  setComprobando(false);
                  if (r.ok) m({ youtube: { id: r.datos.id, url: r.datos.url, titulo: r.datos.titulo } });
                  else setError(r.error);
                }}
              >
                {comprobando ? "Comprobando…" : "Usar este vídeo"}
              </button>
              {c.musica.youtube && (
                <button type="button" className={s.botonPeligro} onClick={() => (m({ youtube: null }), setEnlace(""))}>
                  Quitar el vídeo
                </button>
              )}
            </div>
            {error && <p className={s.error}>{error}</p>}
            {c.musica.youtube && (
              <>
                <p className={s.exito}>Vídeo elegido{c.musica.youtube.titulo ? `: ${c.musica.youtube.titulo}` : ""}.</p>
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${c.musica.youtube.id}?rel=0&playsinline=1`}
                  title="Vista previa del vídeo de YouTube"
                  style={{ width: "100%", aspectRatio: "16 / 9", border: 0, borderRadius: 6 }}
                  allow="encrypted-media; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </>
            )}
          </div>
        </Bloque>
      )}
    </>
  );
}

// ── apartados ───────────────────────────────────────────────────────────

export function HojaApartados({ c, cambiar }: PropsHoja) {
  const orden = [...c.apartados.orden, ...SECCIONES.filter((x) => !c.apartados.orden.includes(x))];
  const mover = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= orden.length) return;
    const l = [...orden];
    [l[i], l[j]] = [l[j]!, l[i]!];
    cambiar((x) => ({ ...x, apartados: { ...x.apartados, orden: l } }));
  };
  const alternar = (id: SeccionId) => cambiar((x) => ({ ...x, apartados: { ...x.apartados, activos: { ...x.apartados.activos, [id]: !estaActivo(x, id) } } }));
  return (
    <Bloque titulo="Apartados" ayuda="Activad los que queráis y ordenadlos. Un apartado activo pero sin completar no se muestra a los invitados hasta que lo rellenéis.">
      <ol className={s.apartados}>
        {orden.map((id, i) => {
          const est = estadoApartado(c, id);
          const activo = estaActivo(c, id);
          const visible = activo && est.completo;
          return (
            <li key={id} className={s.apartado} data-apartado={id}>
              <button type="button" role="switch" className={s.interruptor} aria-checked={activo} aria-label={`${NOMBRE_SECCION[id]}: ${activo ? "activado" : "desactivado"}`} onClick={() => alternar(id)} />
              <span>
                <span className={s.apartadoNombre}>{NOMBRE_SECCION[id]}</span>
                <span className={s.apartadoEstado} data-visible={visible ? "" : undefined}>
                  {!activo ? "Desactivado" : est.completo ? "Visible para los invitados" : `Oculto: ${est.falta?.toLowerCase()}`}
                </span>
              </span>
              <span className={s.acciones}>
                <button type="button" className={s.mini} onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${NOMBRE_SECCION[id]}`}>
                  ↑
                </button>
                <button type="button" className={s.mini} onClick={() => mover(i, 1)} disabled={i === orden.length - 1} aria-label={`Bajar ${NOMBRE_SECCION[id]}`}>
                  ↓
                </button>
              </span>
            </li>
          );
        })}
      </ol>
    </Bloque>
  );
}

// ── confirmaciones ──────────────────────────────────────────────────────

export function HojaConfirmaciones({ c, cambiar }: PropsHoja) {
  const r = parte(cambiar, "rsvp");
  const preg = (k: keyof Contenido["rsvp"]["preguntar"], v: boolean) => r({ preguntar: { ...c.rsvp.preguntar, [k]: v } });
  const PREGUNTAS: [keyof Contenido["rsvp"]["preguntar"], string][] = [
    ["menu", "Menú de cada persona"],
    ["alergias", "Alergias alimentarias de cada persona"],
    ["intolerancias", "Intolerancias de cada persona"],
    ["necesidades", "Otras necesidades de cada persona (movilidad, menú especial…)"],
    ["autobus", "Autobús de ida (plazas y parada)"],
    ["vuelta", "Autobús de vuelta (plazas y parada)"],
    ["cancion", "Una canción que no puede faltar"],
    ["comentarios", "Comentarios para vosotros"],
  ];
  const privacidad = parte(cambiar, "privacidad");
  return (
    <>
      <Bloque titulo="Formulario de confirmación" ayuda={c.rsvp.abierto ? "Enlace único: mandáis el mismo enlace a todos y cada invitado escribe su nombre (y el de quien venga con él). Las respuestas aparecen en «Respuestas»." : "Cada familia o grupo confirma desde su enlace personal: marca quién viene y, para cada persona, lo que activéis aquí."}>
        <ul className={s.apartados}>
          <li className={s.apartado} style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
            <button type="button" role="switch" className={s.interruptor} aria-checked={c.rsvp.abierto} aria-label="Enlace único: cada invitado escribe su nombre" onClick={() => r({ abierto: !c.rsvp.abierto })} />
            <span className={s.apartadoNombre}>Enlace único: cada invitado escribe su nombre (sin lista de invitados)</span>
          </li>
        </ul>
        <div className={s.campos}>
          {c.rsvp.abierto && (
            <Texto
              etiqueta="Número total de invitados"
              valor={c.rsvp.previstos ? String(c.rsvp.previstos) : ""}
              onCambio={(v) => r({ previstos: Math.min(5000, Math.max(0, parseInt(v.replace(/D/g, ""), 10) || 0)) })}
              max={4}
              placeholder="Por ejemplo, 120"
              ayuda="Con el enlace único sirve para saber cuántas personas faltan por responder en «Respuestas»."
            />
          )}
          <Texto etiqueta="Fecha límite para confirmar" tipo="date" valor={c.rsvp.fechaLimite} onCambio={(v) => r({ fechaLimite: v })} ayuda="Se muestra en la invitación. Para cerrar las confirmaciones usad «Publicar»." />
          <TextoLargo etiqueta="Texto encima del formulario (opcional)" valor={c.rsvp.texto} onCambio={(v) => r({ texto: v })} max={600} filas={2} />
        </div>
      </Bloque>
      <Bloque titulo="Qué preguntar">
        <ul className={s.apartados}>
          {PREGUNTAS.map(([k, t]) => (
            <li key={k} className={s.apartado} style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}>
              <button type="button" role="switch" className={s.interruptor} aria-checked={c.rsvp.preguntar[k]} aria-label={t} onClick={() => preg(k, !c.rsvp.preguntar[k])} />
              <span className={s.apartadoNombre}>{t}</span>
            </li>
          ))}
        </ul>
        {c.rsvp.preguntar.menu && (
          <div style={{ marginTop: 16 }}>
            <p className={s.ayuda}>Opciones de menú (la primera es la general):</p>
            <div className={s.acciones}>
              {c.rsvp.menus.map((m, i) => (
                <span key={i} className={s.acciones}>
                  <input value={m} maxLength={60} aria-label={`Menú ${i + 1}`} onChange={(e) => r({ menus: c.rsvp.menus.map((x, j) => (j === i ? e.target.value : x)) })} style={{ minHeight: 40, padding: "4px 8px", border: "1px solid rgba(43,38,35,.3)", borderRadius: 5, font: "inherit", fontSize: 17 }} />
                  {c.rsvp.menus.length > 1 && (
                    <button type="button" className={s.mini} aria-label={`Quitar menú ${i + 1}`} onClick={() => r({ menus: c.rsvp.menus.filter((_, j) => j !== i) })}>
                      ✕
                    </button>
                  )}
                </span>
              ))}
              {c.rsvp.menus.length < 8 && (
                <button type="button" className={s.mini} onClick={() => r({ menus: [...c.rsvp.menus, "Nuevo menú"] })}>
                  + Menú
                </button>
              )}
            </div>
          </div>
        )}
      </Bloque>
      <Bloque titulo="Preguntas propias" ayuda="Hasta 10. Por ejemplo: «¿Vendrás a la preboda del viernes?».">
        <Lista
          elementos={c.rsvp.personalizadas}
          onCambio={(l) => r({ personalizadas: l })}
          nuevo={() => ({ id: `p-${nuevoId()}`, texto: "Nueva pregunta", tipo: "sino" as const, porPersona: false })}
          nombre="Pregunta"
          max={10}
          render={(e, cam) => (
            <div className={s.campos}>
              <Texto etiqueta="Pregunta" valor={e.texto} onCambio={(v) => cam({ texto: v })} max={200} ancho />
              <label className={s.campo}>
                <span>Respuesta</span>
                <select value={e.tipo} onChange={(ev) => cam({ tipo: ev.target.value as "sino" | "texto" })}>
                  <option value="sino">Sí o no</option>
                  <option value="texto">Texto libre</option>
                </select>
              </label>
            </div>
          )}
        />
      </Bloque>
      <Bloque titulo="Privacidad" ayuda="Aparece en el aviso de privacidad del formulario. Como se recogen alergias (datos de salud), hace falta indicar quién es responsable de los datos y cómo contactar.">
        <div className={s.campos}>
          <Texto etiqueta="Responsables de los datos" valor={c.privacidad.responsable} onCambio={(v) => privacidad({ responsable: v })} max={200} placeholder={`${c.novios.nombreA} y ${c.novios.nombreB}`} />
          <Texto etiqueta="Correo de contacto" valor={c.privacidad.contacto} onCambio={(v) => privacidad({ contacto: v })} max={200} />
        </div>
      </Bloque>
    </>
  );
}
