"use client";

/**
 * Interior de la invitación: cada apartado con su propia composición dentro de una misma paleta
 * (papel, lino, salvia, pizarra y noche, con oro como acento) y la letra de los novios en los
 * titulares. Cada apartado lee el contenido que escriben los novios; solo se pintan los apartados
 * activos y completos (`apartadosVisibles`). Todo lo interactivo es real: mapas, calendario,
 * copiar el IBAN, enlaces de reserva y listas.
 */
import { useState, type CSSProperties, type ReactNode } from "react";
import { NOMBRE_SECCION, SECCIONES, estadoApartado, fechaLarga, ibanValido, type Contenido, type Lugar, type RefFoto, type SeccionId } from "@/contenido/modelo";
import { Foto, dos, fraseCuentaAtras, useCuentaAtras } from "../piezas";
import { Apartado, n } from "./apartado";
import { GaleriaLibro } from "./galeria";
import { HistoriaCine } from "./historia";
import { Vara } from "../flores";
import { Icono, iconoMomento } from "./iconos";
import { CancionYoutube, fotoPrincipal } from "./primer-plano";
import kBase from "./composicion.module.css";
import sBase from "./lujo.module.css";
import kR from "./retablo/composicion.module.css";
import sR from "./retablo/lujo.module.css";
import { useClases, useRetablo } from "./tema";
import pp from "./primer-plano.module.css";
import { AbanicoAzul, BienvenidaRetablo, FotoRetablo, GaleriaCollage, HistoriaAlbum, Ilustracion, MarcoRetablo, ParejaAndina } from "./retablo/piezas";

export const TITULO_INDICE: Record<SeccionId, string> = {
  presentacion: "Bienvenida",
  historia: "Nuestra historia",
  fotos: "Fotografías",
  cuenta: "Cuenta atrás",
  ceremonia: "Ceremonia",
  banquete: "Banquete",
  mapas: "Cómo llegar",
  programa: "Programa del día",
  rsvp: "Confirmación de asistencia",
  vestimenta: "Código de vestimenta",
  regalos: "Regalos",
  alojamiento: "Alojamiento",
  transporte: "Transporte",
  playlist: "Playlist",
  album: "Álbum de recuerdos",
  calendario: "Añadir al calendario",
  preguntas: "Preguntas frecuentes",
};

const parrafos = (t: string) =>
  t
    .split(/\n{1,}/)
    .map((x) => x.trim())
    .filter(Boolean);

/**
 * El texto de bienvenida en frases cortas, para que aparezcan una a una (como susurros): se corta
 * tras cada coma o punto y, si un trozo es muy largo, por el espacio más cercano a su mitad.
 */
function susurros(texto: string) {
  const trozos = texto
    .split(/(?<=[,.;:!?])\s+|\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  return trozos.flatMap((t) => {
    if (t.length <= 42) return [t];
    const medio = t.length / 2;
    let corte = -1;
    for (let k = 0; k < t.length; k++) if (t[k] === " " && (corte < 0 || Math.abs(k - medio) < Math.abs(corte - medio))) corte = k;
    return corte > 0 ? [t.slice(0, corte), t.slice(corte + 1)] : [t];
  });
}

function Cifra({ valor }: { valor: string | number }) {
  const s = useClases(sBase, sR);
  return (
    <span key={String(valor)} className={s.cifra}>
      {valor}
    </span>
  );
}

// ── mapas: enlaces reales a las aplicaciones de navegación ───────────────

export function enlacesMapa(l: Lugar) {
  const q = encodeURIComponent([l.nombre, l.direccion].filter(Boolean).join(", "));
  return {
    google: l.mapa || `https://www.google.com/maps/search/?api=1&query=${q}`,
    apple: `https://maps.apple.com/?q=${q}`,
    waze: `https://waze.com/ul?q=${q}&navigate=yes`,
  };
}

function BotonesMapa({ lugar, centro = false }: { lugar: Lugar; centro?: boolean }) {
  const s = useClases(sBase, sR);
  const e = enlacesMapa(lugar);
  return (
    <p className={`${s.enlaces} ${centro ? s.centro : ""}`}>
      <a className={s.botonLinea} href={e.google} target="_blank" rel="noopener noreferrer">
        Google Maps
      </a>
      <a className={s.botonLinea} href={e.apple} target="_blank" rel="noopener noreferrer">
        Apple Maps
      </a>
      <a className={s.botonLinea} href={e.waze} target="_blank" rel="noopener noreferrer">
        Waze
      </a>
    </p>
  );
}

// ── copiar el IBAN ──────────────────────────────────────────────────────

function CopiarIban({ iban }: { iban: string }) {
  const s = useClases(sBase, sR);
  const [estado, setEstado] = useState<"inactivo" | "copiado" | "fallo">("inactivo");
  return (
    <span className={s.demo}>
      <button
        type="button"
        className={s.botonLinea}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(iban.replace(/\s/g, ""));
            setEstado("copiado");
          } catch {
            setEstado("fallo");
          }
        }}
        data-testid="copiar-iban"
      >
        {estado === "copiado" ? "Copiado ✓" : "Copiar IBAN"}
      </button>
      {estado === "fallo" && (
        <span className={s.notaDemo} role="status">
          No se ha podido copiar: selecciónalo y cópialo a mano.
        </span>
      )}
    </span>
  );
}

// ── calendario: archivo .ics y Google Calendar ──────────────────────────

function datosEvento(c: Contenido) {
  const dia = c.fecha.dia.replace(/-/g, "");
  const horaIni = c.ceremonia.hora || c.banquete.hora;
  const titulo = `Boda de ${c.novios.nombreA} y ${c.novios.nombreB}`;
  const lugar = [c.ceremonia.nombre, c.ceremonia.direccion].filter(Boolean).join(", ") || [c.banquete.nombre, c.banquete.direccion].filter(Boolean).join(", ");
  const siguiente = (() => {
    const d = new Date(`${c.fecha.dia}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10).replace(/-/g, "");
  })();
  const ini = horaIni ? `${dia}T${horaIni.replace(":", "")}00` : dia;
  const fin = horaIni ? `${siguiente}T030000` : siguiente;
  return { dia, ini, fin, titulo, lugar, conHora: !!horaIni };
}

function descargarIcs(c: Contenido) {
  const e = datosEvento(c);
  const escapar = (t: string) => t.replace(/[\\,;]/g, (m) => `\\${m}`);
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Borja y Anne//Invitacion//ES",
    "BEGIN:VEVENT",
    `UID:boda-${e.dia}@borja-y-anne`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    e.conHora ? `DTSTART;TZID=${c.fecha.zona}:${e.ini}` : `DTSTART;VALUE=DATE:${e.ini}`,
    e.conHora ? `DTEND;TZID=${c.fecha.zona}:${e.fin}` : `DTEND;VALUE=DATE:${e.fin}`,
    `SUMMARY:${escapar(e.titulo)}`,
    e.lugar ? `LOCATION:${escapar(e.lugar)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "boda-borja-y-anne.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function urlGoogleCalendar(c: Contenido) {
  const e = datosEvento(c);
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.titulo, dates: `${e.ini}/${e.fin}`, ctz: c.fecha.zona });
  if (e.lugar) p.set("location", e.lugar);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/** Las semanas del mes de la boda (lunes primero), con huecos al principio y al final */
function semanasDelMes(iso: string) {
  const [a, m] = iso.split("-").map(Number);
  if (!a || !m) return [];
  const primero = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const dias = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const celdas: (number | null)[] = [...Array<null>(primero).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)];
  while (celdas.length % 7) celdas.push(null);
  return Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
}

/** Los apartados tal como se componen en la página (ceremonia y celebración juntas, sin repetir mapas) */
export function listaPagina(c: Contenido, visibles: SeccionId[]): SeccionId[] {
  const juntos = visibles.includes("ceremonia") && visibles.includes("banquete");
  return visibles.filter((id) => !(juntos && id === "banquete") && !(id === "mapas" && !c.mapas.texto.trim() && (visibles.includes("ceremonia") || visibles.includes("banquete"))));
}

/** Hoja del editor donde se rellena cada apartado */
const HOJA: Partial<Record<SeccionId, string>> = { presentacion: "textos", historia: "historia", fotos: "fotos", ceremonia: "lugares", banquete: "lugares", mapas: "lugares", programa: "lugares", vestimenta: "informacion", regalos: "informacion", alojamiento: "informacion", transporte: "informacion", playlist: "informacion", album: "informacion", preguntas: "informacion" };

/** Marca de un apartado pendiente, solo en la vista previa de los novios */
function Pendiente({ c, id }: { c: Contenido; id: SeccionId }) {
  return (
    <aside className={pp.pendiente} data-pendiente={id}>
      <p className={pp.pendienteEtiqueta}>Pendiente · solo lo veis vosotros</p>
      <p className={pp.pendienteNombre}>{NOMBRE_SECCION[id]}</p>
      <p className={pp.pendienteFalta}>{estadoApartado(c, id).falta}</p>
      <a className={pp.pendienteEnlace} href={`/admin#${HOJA[id] ?? "apartados"}`}>
        Completar en el editor
      </a>
    </aside>
  );
}

/** Foto dentro de una forma (arco u óvalo), que se descubre al aparecer */
function FotoForma({ foto, forma, tamanos, className }: { foto: RefFoto; forma: "arco" | "ovalo"; tamanos: string; className?: string }) {
  const k = useClases(kBase, kR);
  return (
    <figure className={`${k.fotoForma} ${className ?? ""}`} data-forma={forma} data-revelar="foto">
      <Foto foto={foto} tamanos={tamanos} style={{ position: "absolute", inset: 0 }} />
    </figure>
  );
}

// ── el interior ─────────────────────────────────────────────────────────

export function Interior({
  c,
  visibles,
  abrirFoto,
  portada,
  rsvp,
  pendientes,
}: {
  c: Contenido;
  visibles: SeccionId[];
  abrirFoto: (i: number) => void;
  portada: ReactNode;
  /** El formulario de confirmación (personal, de vista previa o el aviso del enlace general) */
  rsvp: ReactNode;
  /** Solo en la vista previa: apartados activos que aún no se han completado */
  pendientes?: SeccionId[];
}) {
  const k = useClases(kBase, kR);
  const s = useClases(sBase, sR);
  const retablo = useRetablo();
  const horaBoda = c.ceremonia.hora || c.banquete.hora;
  const cuenta = useCuentaAtras({ date: c.fecha.dia, time: horaBoda || "12:00", timezone: c.fecha.zona });
  const juntos = `${c.novios.nombreA} & ${c.novios.nombreB}`;
  const enMarco = (x: ReactNode) => (retablo ? <MarcoRetablo>{x}</MarcoRetablo> : x);
  const foto = fotoPrincipal(c);
  const iniciales = `${c.novios.nombreA.charAt(0)}${c.novios.nombreB.charAt(0)}`.toUpperCase();

  /** Un lugar solo (ceremonia o celebración): foto en arco, hora grande, filete de oro y los datos */
  const lugar = (id: "ceremonia" | "banquete", l: Lugar, p: number, tituloLugar: string) => (
    <Apartado key={id} id={id} posicion={p} titulo={tituloLugar} tono={id === "banquete" ? "lino" : "papel"} icono={id === "banquete" ? "copas" : "anillos"}>
      <article className={k.lugarSolo} data-lado={id === "banquete" ? "derecha" : "izquierda"}>
        {l.foto && (retablo ? <FotoRetablo foto={l.foto} tamanos="(max-width: 760px) 86vw, 420px" className={k.lugarSoloFoto} /> : <FotoForma foto={l.foto} forma="arco" tamanos="(max-width: 760px) 86vw, 420px" className={k.lugarSoloFoto} />)}
        {retablo && <Ilustracion nombre={id === "banquete" ? "copas" : "anillos"} className={k.lugarIlustracion} />}
        <div className={k.lugarSoloTexto} data-revelar style={n(1)}>
          {l.hora && (
            <p className={k.horaGrande}>
              {l.hora}
              <small>h</small>
            </p>
          )}
          <span className={k.fileteOro} aria-hidden />
          {l.nombre && <p className={k.nombreLugar}>{l.nombre}</p>}
          {l.direccion && <p className={k.direccion}>{l.direccion}</p>}
          {parrafos(l.nota).map((t, i) => (
            <p key={i} className={s.texto}>
              {t}
            </p>
          ))}
          {(l.direccion || l.mapa) && <BotonesMapa lugar={l} />}
        </div>
      </article>
    </Apartado>
  );

  const bloques: Record<SeccionId, (p: number) => ReactNode> = {
    // bienvenida «Sueño»: vuestra foto de fondo, desenfocada como un recuerdo, y las palabras en
    // blanco que aparecen una a una, como susurros
    presentacion: () => {
      const fondo = c.presentacion.foto ?? foto;
      if (retablo) return <BienvenidaRetablo key="presentacion" c={c} fondo={fondo} frases={susurros(c.presentacion.texto)} />;
      return (
        <section key="presentacion" id="presentacion" className={k.sueno} aria-labelledby="t-presentacion" data-seccion="presentacion">
          {fondo && (
            <div className={k.suenoFoto} aria-hidden>
              <Foto foto={fondo} tamanos="100vw" style={{ position: "absolute", inset: 0 }} />
            </div>
          )}
          <div className={k.suenoVelo} aria-hidden />
          <div className={k.suenoTexto}>
            <h2 id="t-presentacion" className={k.suenoTitulo} data-revelar="susurro" style={n(1)}>
              {c.presentacion.titulo || "Bienvenidos"}
            </h2>
            {susurros(c.presentacion.texto).map((t, j) => (
              <p key={j} className={k.susurro} data-revelar="susurro" style={n(3 + j * 2)}>
                {t}
              </p>
            ))}
            <p className={k.suenoFirma} data-revelar="susurro" style={n(4 + susurros(c.presentacion.texto).length * 2)}>
              {c.presentacion.firma || juntos}
            </p>
          </div>
        </section>
      );
    },

    historia: (p) => retablo ? <HistoriaAlbum key="historia" posicion={p} historia={c.historia} /> : <HistoriaCine key="historia" posicion={p} historia={c.historia} />,

    fotos: (p) => retablo ? <GaleriaCollage key="fotos" posicion={p} abrir={abrirFoto} fotos={c.fotos} /> : <GaleriaLibro key="fotos" posicion={p} abrir={abrirFoto} fotos={c.fotos} />,

    // cuenta atrás: vuestra foto de fondo, en noche, y cuatro aros de oro que se van cerrando
    cuenta: (p) => (
      <Apartado key="cuenta" id="cuenta" posicion={p} titulo="Falta muy poco" tono="niebla" icono="reloj" className={k.cuentaApartado}>
        {foto && !retablo && (
          <div className={k.fondoFoto} aria-hidden>
            <Foto foto={foto} tamanos="100vw" style={{ position: "absolute", inset: 0 }} />
          </div>
        )}
        <p className={s.soloLectores} data-testid="frase-cuenta">
          {fraseCuentaAtras(cuenta)}
        </p>
        {enMarco(<>
        {cuenta?.kind === "future" ? (
          <dl className={k.aros} aria-hidden data-revelar="escala">
            {(
              [
                [cuenta.days, cuenta.days === 1 ? "día" : "días", Math.min(1, cuenta.days / 365)],
                [dos(cuenta.hours), "horas", cuenta.hours / 24],
                [dos(cuenta.minutes), "minutos", cuenta.minutes / 60],
                [dos(cuenta.seconds), "segundos", cuenta.seconds / 60],
              ] as const
            ).map(([v, e, q], i) => (
              <div key={e} className={k.aro} style={n(i)}>
                <svg viewBox="0 0 100 100" className={k.aroSvg}>
                  <circle cx="50" cy="50" r="46" className={k.aroFondo} />
                  <circle cx="50" cy="50" r="46" className={k.aroOro} pathLength={100} style={{ strokeDashoffset: 100 - q * 100 }} />
                </svg>
                <dd>
                  <Cifra valor={v} />
                </dd>
                <dt>{e}</dt>
              </div>
            ))}
          </dl>
        ) : (
          <p className={`${s.entradilla} ${s.centro}`}>{fraseCuentaAtras(cuenta)}</p>
        )}
        <p className={k.cuentaFecha} data-revelar style={n(2)}>
          {fechaLarga(c.fecha.dia)}
          {horaBoda && ` · ${horaBoda} h`}
        </p>
        </>)}
      </Apartado>
    ),

    ceremonia: (p) => lugar("ceremonia", c.ceremonia, p, "La ceremonia"),
    banquete: (p) => lugar("banquete", c.banquete, p, "La celebración"),

    // cómo llegar: las paradas unidas por un camino punteado, con chinchetas de oro numeradas
    mapas: (p) => (
      <Apartado key="mapas" id="mapas" posicion={p} titulo="Cómo llegar" tono="niebla" icono="lugar">
        {c.mapas.texto && (
          <div className={s.columna} data-revelar>
            {parrafos(c.mapas.texto).map((t, i) => (
              <p key={i} className={`${s.texto} ${s.centro}`}>
                {t}
              </p>
            ))}
          </div>
        )}
        <ol className={k.ruta}>
          {(
            [
              ["Ceremonia", c.ceremonia],
              ["Celebración", c.banquete],
            ] as const
          )
            .filter(([, l]) => l.direccion || l.mapa)
            .map(([t, l], i) => (
              <li key={t} className={k.parada} data-revelar style={n(i)}>
                <span className={k.pin} aria-hidden>
                  {i + 1}
                </span>
                <div>
                  <p className={k.etiquetaOro}>{t}</p>
                  {l.nombre && <p className={k.nombreLugar}>{l.nombre}</p>}
                  {l.direccion && <p className={k.direccion}>{l.direccion}</p>}
                  <BotonesMapa lugar={l} />
                </div>
              </li>
            ))}
        </ol>
      </Apartado>
    ),

    // programa: línea del tiempo en salvia; la línea de oro se dibuja al bajar y cada momento lleva su icono
    programa: (p) => (
      <Apartado key="programa" id="programa" posicion={p} titulo="El día, hora a hora" tono="acuarela" icono="reloj">
        <ol className={k.linea}>
          {c.programa.momentos
            .filter((m) => m.titulo.trim())
            .map((m, i) => (
              <li key={m.id} className={k.momento} data-revelar={i % 2 ? "derecha" : "izquierda"} style={n(i)}>
                <span className={k.momentoIcono} aria-hidden>
                  {retablo ? <Ilustracion nombre={iconoMomento(m.titulo)} /> : <Icono nombre={iconoMomento(m.titulo)} />}
                </span>
                <div className={k.momentoTexto}>
                  <span className={k.momentoHora}>{m.hora}</span>
                  <strong>{m.titulo}</strong>
                  {m.detalle && <span className={k.momentoDetalle}>{m.detalle}</span>}
                </div>
              </li>
            ))}
        </ol>
      </Apartado>
    ),

    // confirmación: el formulario dentro de una tarjeta de papel con doble filete, como una carta de respuesta
    rsvp: (p) => (
      <Apartado key="rsvp" id="rsvp" posicion={p} titulo="¿Nos acompañas?" icono="corazon" antes={c.rsvp.fechaLimite ? `Antes del ${fechaLarga(c.rsvp.fechaLimite).replace(/^[^,]+, /, "")}` : undefined}>
        <div className={k.cartaRespuesta} data-revelar>
          {retablo && <AbanicoAzul className={k.selloCarta} />}
          {c.rsvp.texto && <p className={`${s.entradilla} ${s.centro}`}>{c.rsvp.texto}</p>}
          {rsvp}
        </div>
      </Apartado>
    ),

    // vestimenta: el código en grande y la paleta como muestras de tela que se abren en abanico
    vestimenta: (p) => (
      <Apartado key="vestimenta" id="vestimenta" posicion={p} titulo={c.vestimenta.codigo || "Vestimenta"} antes={c.vestimenta.codigo ? "Código de vestimenta" : undefined} tono="lino" icono="percha">
        {c.vestimenta.texto && (
          <div className={s.columna} data-revelar>
            {parrafos(c.vestimenta.texto).map((t, i) => (
              <p key={i} className={`${i === 0 ? s.entradilla : s.texto} ${s.centro}`}>
                {t}
              </p>
            ))}
          </div>
        )}
        {c.vestimenta.mostrarColores && c.vestimenta.colores.length > 0 && (
          <ul className={k.abanico} data-revelar="abanico" style={{ ["--total" as string]: c.vestimenta.colores.length } as CSSProperties}>
            {c.vestimenta.colores.map((col, i) => (
              <li key={`${col.hex}-${i}`} style={{ ["--i" as string]: i } as CSSProperties} tabIndex={0}>
                <span className={k.tela} style={{ background: col.hex }} aria-hidden />
                <span className={k.telaNombre}>{col.nombre}</span>
              </li>
            ))}
          </ul>
        )}
        {((c.vestimenta.mostrarColores && c.vestimenta.coloresEvitar.length > 0) || c.vestimenta.evitar) && (
          <div className={k.evitarBloque} data-revelar>
            <p className={k.etiquetaOro}>Mejor evitar</p>
            {c.vestimenta.mostrarColores && c.vestimenta.coloresEvitar.length > 0 && (
              <ul className={k.muestrasEvitar}>
                {c.vestimenta.coloresEvitar.map((col, i) => (
                  <li key={`${col.hex}-${i}`} tabIndex={0}>
                    <span className={k.gota} style={{ background: col.hex }} aria-hidden />
                    <span>{col.nombre || col.hex.toUpperCase()}</span>
                  </li>
                ))}
              </ul>
            )}
            {c.vestimenta.evitar && <p className={k.evitar}>{c.vestimenta.evitar}</p>}
          </div>
        )}
      </Apartado>
    ),

    // regalos: en noche, los datos grabados como en placas de papel con filo de oro
    regalos: (p) => {
      const r = c.regalos;
      return (
        <Apartado key="regalos" id="regalos" posicion={p} titulo="Un detalle, si queréis" tono="niebla" icono="regalo">
          <div className={k.sobreRegalo}>
            {r.texto && (
              <div className={k.sobreTexto} data-revelar>
                {parrafos(r.texto).map((t, i) => (
                  <p key={i} className={s.entradilla}>
                    {t}
                  </p>
                ))}
              </div>
            )}
            {(r.listaUrl || ibanValido(r.iban)) && (
              <div className={k.sobreDatos}>
                {r.listaUrl && (
                  <article className={k.placa} data-revelar="izquierda" style={n(1)}>
                    <p className={k.etiquetaOro}>Lista de bodas</p>
                    {r.listaNombre && <p className={k.nombreLugar}>{r.listaNombre}</p>}
                    <a className={s.botonPrincipal} href={r.listaUrl} target="_blank" rel="noopener noreferrer">
                      Ver la lista
                    </a>
                  </article>
                )}
                {ibanValido(r.iban) && (
                  <article className={k.placa} data-revelar="derecha" data-transferencia style={n(2)}>
                    <p className={k.etiquetaOro}>Transferencia</p>
                    <dl className={s.datos}>
                      {r.titular && (
                        <>
                          <dt>{/ y |&/.test(r.titular) ? "Titulares" : "Titular"}</dt>
                          <dd>{r.titular}</dd>
                        </>
                      )}
                      <dt>IBAN</dt>
                      <dd className={s.iban} data-testid="iban">
                        {r.iban}
                      </dd>
                      {r.concepto && (
                        <>
                          <dt>Concepto</dt>
                          <dd>{r.concepto}</dd>
                        </>
                      )}
                    </dl>
                    <CopiarIban iban={r.iban} />
                  </article>
                )}
              </div>
            )}
          </div>
        </Apartado>
      );
    },

    // alojamiento: fichas con número grande, que en el móvil se deslizan en horizontal
    alojamiento: (p) => (
      <Apartado key="alojamiento" id="alojamiento" posicion={p} titulo="Dónde descansar" icono="cama">
        {c.alojamiento.texto && (
          <div className={s.columna} data-revelar>
            {parrafos(c.alojamiento.texto).map((t, i) => (
              <p key={i} className={`${s.texto} ${s.centro}`}>
                {t}
              </p>
            ))}
          </div>
        )}
        <ol className={k.fichas}>
          {c.alojamiento.lugares
            .filter((h) => h.nombre.trim())
            .map((h, i) => (
              <li key={h.id} className={k.ficha} data-revelar style={n(i)}>
                <span className={k.fichaNumero} aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                {h.tipo && <p className={k.etiquetaOro}>{h.tipo}</p>}
                <h3 className={k.nombreLugar}>{h.nombre}</h3>
                {h.distancia && <p className={k.direccion}>{h.distancia}</p>}
                {h.nota && <p className={s.texto}>{h.nota}</p>}
                {h.codigo && (
                  <p className={k.codigo}>
                    Código para invitados <strong>{h.codigo}</strong>
                  </p>
                )}
                {h.url && (
                  <a className={s.botonLinea} href={h.url} target="_blank" rel="noopener noreferrer">
                    Reservar
                  </a>
                )}
              </li>
            ))}
        </ol>
      </Apartado>
    ),

    // transporte: billetes en pizarra, con la hora en el talón y el troquel punteado
    transporte: (p) => {
      const t = c.transporte;
      const paradas = t.paradas.filter((x) => x.nombre.trim());
      return (
        <Apartado key="transporte" id="transporte" posicion={p} titulo="Cómo llegar y volver" tono="acuarela" icono="bus">
          {t.texto && (
            <div className={s.columna} data-revelar>
              {parrafos(t.texto).map((x, i) => (
                <p key={i} className={`${s.texto} ${s.centro}`}>
                  {x}
                </p>
              ))}
            </div>
          )}
          {(paradas.length > 0 || t.horaVuelta) && (
            <ol className={k.billetes}>
              {paradas.map((b, i) => (
                <li key={b.id} className={k.billete} data-revelar={i % 2 ? "derecha" : "izquierda"} style={n(i)}>
                  <span className={k.talon}>
                    <small>Ida</small>
                    {b.horaIda}
                  </span>
                  <span className={k.billeteDatos}>
                    <strong>{b.nombre}</strong>
                    {b.direccion && <small>{b.direccion}</small>}
                  </span>
                </li>
              ))}
              {t.horaVuelta && (
                <li className={k.billete} data-vuelta="" data-revelar style={n(paradas.length)}>
                  <span className={k.talon}>
                    <small>Vuelta</small>
                    {t.horaVuelta}
                  </span>
                  <span className={k.billeteDatos}>
                    <strong>Regreso</strong>
                    <small>Desde la celebración</small>
                  </span>
                </li>
              )}
            </ol>
          )}
          {(t.aparcamiento || t.taxi) && (
            <div className={k.notasViaje} data-revelar>
              {t.aparcamiento && (
                <p>
                  <span className={k.etiquetaOro}>Aparcamiento</span>
                  {t.aparcamiento}
                </p>
              )}
              {t.taxi && (
                <p>
                  <span className={k.etiquetaOro}>Taxi</span>
                  {t.taxi}
                </p>
              )}
            </div>
          )}
        </Apartado>
      );
    },

    // playlist: un disco que gira junto al texto, en noche
    playlist: (p) => (
      <Apartado key="playlist" id="playlist" posicion={p} titulo="La música la ponemos entre todos" tono="lino" icono="musica">
        <div className={k.tocadiscos}>
          <div className={k.disco} data-revelar="escala" aria-hidden>
            <span className={k.galleta}>{iniciales}</span>
          </div>
          <div className={k.tocadiscosTexto} data-revelar style={n(1)}>
            {c.playlist.texto && <p className={s.entradilla}>{c.playlist.texto}</p>}
            {c.playlist.url && (
              <a className={s.botonPrincipal} href={c.playlist.url} target="_blank" rel="noopener noreferrer">
                Abrir la lista
              </a>
            )}
            {/* la canción se escribe y se envía en el formulario de confirmación */}
            {visibles.includes("rsvp") && (
              <>
                <p className={s.texto}>Escribe tu canción al confirmar que vienes y nos llegará con tu respuesta.</p>
                <a className={s.botonPrincipal} href="#rsvp" data-testid="proponer-cancion">
                  Proponer mi canción
                </a>
              </>
            )}
          </div>
        </div>
      </Apartado>
    ),

    // álbum: polaroids en abanico con vuestras fotos (si las hay) y el enlace para compartir las suyas
    album: (p) => {
      const fotos = c.fotos.lista.slice(0, 3);
      return (
        <Apartado key="album" id="album" posicion={p} titulo="Nuestro álbum de recuerdos" tono="niebla" icono="camara">
          <div className={k.album}>
            {fotos.length > 0 && (
              <div className={k.polaroids} data-revelar="abanico" aria-hidden>
                {fotos.map((f, i) => (
                  <figure key={f.clave} className={k.polaroid} style={{ ["--i" as string]: i } as CSSProperties}>
                    <span className={k.polaroidFoto}>
                      <Foto foto={f} tamanos="240px" style={{ position: "absolute", inset: 0 }} />
                    </span>
                  </figure>
                ))}
              </div>
            )}
            <div className={k.albumTexto} data-revelar style={n(1)}>
              {c.album.texto && <p className={s.entradilla}>{c.album.texto}</p>}
              <a className={s.botonPrincipal} href={c.album.url} target="_blank" rel="noopener noreferrer">
                Abrir el álbum
              </a>
            </div>
          </div>
        </Apartado>
      );
    },

    // preguntas: acordeón numerado, con la cruz que gira al abrir
    preguntas: (p) => (
      <Apartado key="preguntas" id="preguntas" posicion={p} titulo="Preguntas frecuentes" tono="lino" icono="pregunta">
        <div className={k.faq}>
          {c.preguntas.lista
            .filter((q) => q.pregunta.trim() && q.respuesta.trim())
            .map((q, i) => (
              <details key={q.id} className={k.pregunta} data-revelar style={n(i)}>
                <summary>
                  <span className={k.preguntaNumero} aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={k.preguntaTexto}>{q.pregunta}</span>
                  <span className={k.mas} aria-hidden />
                </summary>
                {parrafos(q.respuesta).map((x, j) => (
                  <p key={j}>{x}</p>
                ))}
              </details>
            ))}
        </div>
      </Apartado>
    ),

    // calendario: la hoja del mes con el día rodeado a mano en oro
    calendario: (p) => {
      const [a, , d] = c.fecha.dia.split("-");
      const mes = fechaLarga(c.fecha.dia).split(" de ")[1] ?? "";
      const dia = Number(d);
      return (
        <Apartado key="calendario" id="calendario" posicion={p} titulo="Guarda la fecha" icono="calendario">
          <div className={k.hojaMes} data-revelar="escala">
            <p className={k.mesTitulo}>
              {mes.charAt(0).toUpperCase() + mes.slice(1)} <span>{a}</span>
            </p>
            <table className={k.mes}>
              <thead>
                <tr>
                  {["L", "M", "X", "J", "V", "S", "D"].map((x) => (
                    <th key={x} scope="col">
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {semanasDelMes(c.fecha.dia).map((sem, i) => (
                  <tr key={i}>
                    {sem.map((x, j) => (
                      <td key={j} data-boda={x === dia ? "" : undefined}>
                        {x ?? ""}
                        {x === dia && (
                          <svg className={k.rodeo} viewBox="0 0 60 60" aria-hidden>
                            <path d="M30 5c14 0 25 9 25 23 0 15-12 27-27 26C13 53 4 43 5 29 6 14 18 4 34 7" pathLength={1} />
                          </svg>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={k.mesPie}>
              {fechaLarga(c.fecha.dia).split(",")[0]}
              {horaBoda && ` · ${horaBoda} h`}
              {c.ceremonia.nombre && ` · ${c.ceremonia.nombre}`}
            </p>
          </div>
          <p className={`${s.enlaces} ${s.centro}`}>
            <button type="button" className={s.botonLinea} onClick={() => descargarIcs(c)} data-testid="descargar-ics">
              Apple · Outlook (.ics)
            </button>
            <a className={s.botonLinea} href={urlGoogleCalendar(c)} target="_blank" rel="noopener noreferrer">
              Google Calendar
            </a>
          </p>
        </Apartado>
      );
    },
  };

  // composición: ceremonia y celebración juntas, y sin repetir las direcciones en «Cómo llegar»
  // si ya tienen sus botones de mapa y no hay texto propio
  const juntos2 = visibles.includes("ceremonia") && visibles.includes("banquete");
  const lista = listaPagina(c, visibles);
  const youtube = c.musica.modo === "youtube" ? c.musica.youtube : null;
  // en la vista previa de los novios, los apartados activos sin completar aparecen en su sitio
  // como una marca discreta (nunca con contenido inventado); los invitados no los ven
  const orden = [...c.apartados.orden, ...SECCIONES.filter((x) => !c.apartados.orden.includes(x))];
  const secuencia = orden.filter((id) => lista.includes(id) || pendientes?.includes(id));
  const numero = (id: SeccionId) => lista.indexOf(id);

  return (
    <main className={s.interior} data-tema={retablo ? "retablo" : undefined}>
      {portada}
      {secuencia.map((id) => {
        const i = numero(id);
        if (i < 0) return <Pendiente key={id} c={c} id={id} />;
        return id === "ceremonia" && juntos2 ? (
          // ceremonia y celebración: dos piezas unidas por un hilo de oro, cada una con su icono
          <Apartado key="ceremonia" id="ceremonia" posicion={i} titulo="Ceremonia y celebración" icono="anillos">
            <div className={k.pareja}>
              {(
                [
                  ["La ceremonia", c.ceremonia, "anillos"],
                  ["La celebración", c.banquete, "copas"],
                ] as const
              ).map(([t, l, ic], j) => (
                <article key={t} className={k.tarjetaLugar} data-revelar={j ? "derecha" : "izquierda"} style={n(j)}>
                  {retablo && <Ilustracion nombre={ic} className={k.lugarIlustracion} />}
                  {l.foto && retablo ? (
                    <FotoRetablo foto={l.foto} tamanos="(max-width: 760px) 80vw, 380px" className={k.tarjetaLugarFoto} />
                  ) : l.foto ? (
                    <FotoForma foto={l.foto} forma="arco" tamanos="(max-width: 760px) 80vw, 360px" className={k.tarjetaLugarFoto} />
                  ) : (
                    <span className={k.medallon} aria-hidden>
                      <Icono nombre={ic} />
                    </span>
                  )}
                  <p className={k.etiquetaOro}>{t}</p>
                  {l.hora && (
                    <p className={k.horaGrande}>
                      {l.hora}
                      <small>h</small>
                    </p>
                  )}
                  {l.nombre && <p className={k.nombreLugar}>{l.nombre}</p>}
                  {l.direccion && <p className={k.direccion}>{l.direccion}</p>}
                  {parrafos(l.nota).map((x, m) => (
                    <p key={m} className={s.texto}>
                      {x}
                    </p>
                  ))}
                  {(l.direccion || l.mapa) && <BotonesMapa lugar={l} centro />}
                </article>
              ))}
              <span className={k.hilo} aria-hidden>
                <span>{c.diseno.conector}</span>
              </span>
            </div>
          </Apartado>
        ) : (
          bloques[id](i)
        );
      })}
      {youtube && (
        <Apartado id="cancion" posicion={lista.length} titulo="Nuestra canción" tono="niebla" icono="disco">
          <CancionYoutube id={youtube.id} titulo={youtube.titulo} />
        </Apartado>
      )}
      {/* despedida: vuestra foto de fondo tras un velo de luz, dos varas de flores y las firmas */}
      <footer className={`${s.despedida} ${foto && !retablo ? k.despedidaFoto : k.despedidaClara}`}>
        {foto && !retablo && (
          <div className={k.fondoFoto} aria-hidden>
            <Foto foto={foto} tamanos="100vw" style={{ position: "absolute", inset: 0 }} />
          </div>
        )}
        <Vara semilla={11} className={k.floresDespedidaA} />
        <Vara semilla={7} className={k.floresDespedidaB} flores={18} />
        <div className={k.despedidaTexto}>
          {retablo && <ParejaAndina />}
          {c.despedida.texto && (
            <p className={s.entradilla} data-revelar>
              {c.despedida.texto}
            </p>
          )}
          <p className={k.firmaGrande} data-revelar style={n(1)}>
            {c.novios.nombreA}
            <span>{c.diseno.conector}</span>
            {c.novios.nombreB}
          </p>
          <p className={k.despedidaFecha} data-revelar style={n(2)}>
            {fechaLarga(c.fecha.dia)}
          </p>
        </div>
      </footer>
    </main>
  );
}
