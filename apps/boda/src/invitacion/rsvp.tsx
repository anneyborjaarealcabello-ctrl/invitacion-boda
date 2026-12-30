"use client";

/**
 * Tarjeta de respuesta de un grupo (familia). Cada persona de la lista marca si viene y, si los
 * novios lo han activado, su menú, alergias, intolerancias y necesidades. Después, autobús,
 * canción, comentarios y preguntas propias. Se puede corregir con el mismo enlace.
 *  - `prueba`: vista previa del editor; aparece plegada y no guarda nada.
 *  - sin `grupo` y sin `prueba`: enlace general; si `rsvp.abierto`, cada invitado escribe su nombre
 *    (enlace único); si no, se explica que cada familia tiene el suyo.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { enviarRespuestaAbiertaAccion, enviarRespuestaAccion } from "@/acciones/invitado";
import { fechaLarga, pideCancion, type Contenido } from "@/contenido/modelo";
import { ABIERTO_MAX_ADULTOS, ABIERTO_MAX_NINOS, tieneDatosSalud, type GrupoInvitado, type PersonaRespuesta, type RespuestaEnviada } from "@/contenido/respuesta";
import { useClases } from "@/visual/interior/tema";
import sBase from "./rsvp.module.css";
import sR from "@/visual/interior/retablo/rsvp.module.css";

const GRUPO_PRUEBA: GrupoInvitado = {
  token: "prueba",
  nombre: "Familia de ejemplo",
  maxAdultos: 2,
  maxNinos: 1,
  personas: [
    { id: "p1", nombre: "Invitada de ejemplo", nino: false },
    { id: "p2", nombre: "Invitado de ejemplo", nino: false },
  ],
  respuesta: null,
  actualizada: null,
};

/** Enlace único: nadie está en una lista; cada invitado escribe su nombre */
const GRUPO_ABIERTO: GrupoInvitado = { token: "", nombre: "", maxAdultos: ABIERTO_MAX_ADULTOS, maxNinos: ABIERTO_MAX_NINOS, personas: [], respuesta: null, actualizada: null };

const menuInfantil = (c: Contenido) => c.rsvp.menus.find((m) => /infantil/i.test(m));
const sinDia = (iso: string) => fechaLarga(iso).replace(/^\S+, /, "");

function inicial(g: GrupoInvitado, c: Contenido): RespuestaEnviada {
  if (g.respuesta) return g.respuesta;
  return {
    personas: g.personas.map((p) => ({ id: p.id, nombre: p.nombre, nino: p.nino, asiste: true, menu: (p.nino && menuInfantil(c)) || (c.rsvp.menus[0] ?? ""), alergias: "", intolerancias: "", necesidades: "" })),
    autobusIdaPlazas: 0,
    paradaIda: "",
    autobusVueltaPlazas: 0,
    paradaVuelta: "",
    cancion: "",
    comentarios: "",
    extra: {},
    consentimiento: false,
    web: "",
  };
}

export function FormularioRsvp({ c, grupo, prueba = false, cerrado = false }: { c: Contenido; grupo?: GrupoInvitado; prueba?: boolean; cerrado?: boolean }) {
  const s = useClases(sBase, sR);
  const [desplegado, setDesplegado] = useState(false);
  const abierto = !grupo && c.rsvp.abierto;
  const g = grupo ?? (abierto ? GRUPO_ABIERTO : prueba ? GRUPO_PRUEBA : null);
  if (!g)
    return (
      <div className={s.tarjeta} data-revelar>
        <p className={s.texto}>Para confirmar tu asistencia, abre el enlace personal que te hemos enviado. Si no lo encuentras, escríbenos y te lo mandamos de nuevo.</p>
      </div>
    );
  if (prueba && !desplegado)
    return (
      <div className={s.tarjeta} data-revelar data-testid="rsvp-plegado">
        <div className={s.cabecera}>
          <p className={s.prueba}>{abierto ? "Vista previa · no se guarda nada" : "Vista previa con una familia de ejemplo · no se guarda nada"}</p>
          <p className={s.grupo}>Tarjeta de respuesta</p>
          <p className={s.texto}>{abierto ? "Cada invitado escribirá su nombre y el de quien venga con él." : "Cada familia la verá con sus nombres al abrir su enlace personal."}</p>
        </div>
        <button type="button" className={s.enviar} onClick={() => setDesplegado(true)} data-testid="ver-formulario">
          Ver cómo la verán
        </button>
      </div>
    );
  return <Formulario c={c} g={g} prueba={prueba} cerrado={cerrado} abierto={abierto} />;
}

/** Respuestas ya enviadas desde este móvil con el enlace único (para no repetirlas y poder corregirlas) */
const CLAVE_ENVIADAS = "boda-respuestas-enviadas";
type Enviada = { token: string; nombres: string[]; fecha: string };
function leerEnviadas(): Enviada[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_ENVIADAS) || "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.token === "string" && x.token) : [];
  } catch {
    return [];
  }
}
function anotarEnviada(e: Enviada) {
  try {
    localStorage.setItem(CLAVE_ENVIADAS, JSON.stringify([...leerEnviadas().filter((x) => x.token !== e.token), e].slice(-10)));
  } catch {}
}

function Formulario({ c, g, prueba, cerrado, abierto }: { c: Contenido; g: GrupoInvitado; prueba: boolean; cerrado: boolean; abierto: boolean }) {
  const s = useClases(sBase, sR);
  const nueva = (nino: boolean): PersonaRespuesta => ({ nombre: "", nino, asiste: true, menu: (nino && menuInfantil(c)) || (c.rsvp.menus[0] ?? ""), alergias: "", intolerancias: "", necesidades: "" });
  // enlace único: se empieza con una persona sin nombre (quien responde)
  const [r, setR] = useState<RespuestaEnviada>(() => (abierto ? { ...inicial(g, c), personas: [nueva(false)] } : inicial(g, c)));
  // quién ha elegido ya «asistirá» o «no podrá»: hasta entonces no se muestran menú ni alergias
  const [elegido, setElegido] = useState<boolean[]>(() => (g.respuesta ? g.respuesta.personas.map(() => true) : abierto ? [false] : g.personas.map(() => false)));
  // enlace único: tras enviar, el enlace personal para poder corregir la respuesta
  const [token, setToken] = useState(g.token);
  const [editando, setEditando] = useState(!g.respuesta);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardadoEn, setGuardadoEn] = useState<string | null>(g.actualizada);
  const resumen = useRef<HTMLDivElement>(null);
  const botonEnviar = useRef<HTMLButtonElement>(null);
  const [enviadas, setEnviadas] = useState<Enviada[]>([]);
  useEffect(() => {
    if (abierto && !prueba) setEnviadas(leerEnviadas());
  }, [abierto, prueba]);
  // mientras el botón «Enviar respuesta» está a la vista, el control de música se aparta
  useEffect(() => {
    const b = botonEnviar.current;
    if (!b || typeof IntersectionObserver === "undefined") return;
    const raiz = document.documentElement;
    const o = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) raiz.setAttribute("data-enviar-visible", "");
      else raiz.removeAttribute("data-enviar-visible");
    });
    o.observe(b);
    return () => {
      o.disconnect();
      raiz.removeAttribute("data-enviar-visible");
    };
  }, [editando]);
  const p = { ...c.rsvp.preguntar, cancion: pideCancion(c) };
  const asistentes = r.personas.filter((x, i) => x.asiste && elegido[i]).length;
  const paradas = c.transporte.paradas.filter((x) => x.nombre.trim());
  const quedanAdultos = g.maxAdultos - r.personas.filter((x) => !x.nino).length;
  const quedanNinos = g.maxNinos - r.personas.filter((x) => x.nino).length;
  const puedeAdulto = quedanAdultos > 0;
  const puedeNino = quedanNinos > 0;
  const conDetalles = p.menu || p.alergias || p.intolerancias || p.necesidades;

  useEffect(() => {
    if (!editando && guardadoEn) resumen.current?.focus();
  }, [editando, guardadoEn]);

  const elegir = (i: number, asiste: boolean) => {
    persona(i, { asiste });
    setElegido((e) => e.map((v, j) => (j === i ? true : v)));
  };
  const anadir = (nino: boolean) => {
    setR((y) => ({ ...y, personas: [...y.personas, nueva(nino)] }));
    setElegido((e) => [...e, true]);
  };
  const quitar = (i: number) => {
    setR((y) => ({ ...y, personas: y.personas.filter((_, j) => j !== i) }));
    setElegido((e) => e.filter((_, j) => j !== i));
  };
  const persona = (i: number, parcial: Partial<PersonaRespuesta>) => setR((x) => ({ ...x, personas: x.personas.map((y, j) => (j === i ? { ...y, ...parcial } : y)) }));
  const nombres = r.personas.map((x) => x.nombre.trim()).filter(Boolean);
  const enlace = abierto && token && typeof window !== "undefined" ? `${window.location.origin}/i/${token}` : "";

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    // El autocompletado del móvil puede escribir en la casilla sin avisar a React: se lee lo que se ve.
    const formulario = e.currentTarget as HTMLFormElement;
    const visto = r.personas.map((x, i) => {
      const campo = formulario.querySelector<HTMLInputElement>(`input[data-nombre="${i}"]`);
      return campo && campo.value !== x.nombre ? { ...x, nombre: campo.value } : x;
    });
    if (visto.some((x, i) => x !== r.personas[i])) {
      const actual = { ...r, personas: visto };
      setR(actual);
      return enviarDatos(actual);
    }
    return enviarDatos(r);
  };

  const enviarDatos = async (r: RespuestaEnviada) => {
    if (abierto && !r.personas[0]?.nombre.trim()) return setError("Escribe tu nombre.");
    if (r.personas.some((x) => !x.id && !x.nombre.trim())) return setError("Escribe el nombre de cada acompañante.");
    const sinElegir = r.personas.find((_, i) => !elegido[i]);
    if (sinElegir) return setError(`Indica si ${sinElegir.nombre || "esta persona"} asistirá o no.`);
    if (tieneDatosSalud(r) && !r.consentimiento) return setError("Para guardar alergias o necesidades, marca la casilla de consentimiento.");
    if (prueba) {
      setGuardadoEn(new Date().toISOString());
      setEditando(false);
      return;
    }
    setEnviando(true);
    try {
      const res = abierto && !token ? await enviarRespuestaAbiertaAccion(r) : await enviarRespuestaAccion(token, r);
      if (res.ok) {
        if ("token" in res && typeof res.token === "string" && res.token) {
          setToken(res.token);
          anotarEnviada({ token: res.token, nombres: r.personas.map((x) => x.nombre.trim()).filter(Boolean), fecha: res.fecha });
        }
        setGuardadoEn(res.fecha);
        setEditando(false);
      } else setError(res.error);
    } catch {
      setError("No hemos podido enviar tu respuesta. Revisa la conexión y pulsa otra vez «Enviar respuesta» (no se ha perdido nada de lo que has escrito). Si sigue sin funcionar, recarga la página o escríbenos directamente.");
    } finally {
      setEnviando(false);
    }
  };

  if (cerrado && !g.respuesta)
    return (
      <div className={s.tarjeta}>
        <p className={s.texto}>Las confirmaciones ya están cerradas. Si necesitas decirnos algo, escríbenos directamente.</p>
      </div>
    );

  if (!editando)
    return (
      <div ref={resumen} tabIndex={-1} className={`${s.tarjeta} ${s.resumen}`} role="status" data-testid="rsvp-resumen">
        {prueba && <p className={s.prueba}>Vista previa · no se ha guardado nada</p>}
        <div className={s.cabecera}>
          <p className={s.etiqueta}>{abierto ? nombres.join(" · ") : g.nombre}</p>
          <p className={s.grupo}>{asistentes > 0 ? "¡Gracias! Hemos recibido vuestra respuesta." : "Gracias por avisarnos. Os echaremos de menos."}</p>
        </div>
        <dl>
          {r.personas.map((x, i) => (
            <div key={i} style={{ display: "contents" }}>
              <dt>{x.nombre || "Acompañante"}</dt>
              <dd>
                {x.asiste ? "Asistirá" : "No asistirá"}
                {x.asiste && p.menu && x.menu ? ` · ${x.menu}` : ""}
                {x.asiste && (x.alergias || x.intolerancias) ? " · alergias anotadas" : ""}
              </dd>
            </div>
          ))}
          {r.autobusIdaPlazas > 0 && (
            <>
              <dt>Autobús de ida</dt>
              <dd>
                {r.autobusIdaPlazas} plaza(s){r.paradaIda ? ` · ${r.paradaIda}` : ""}
              </dd>
            </>
          )}
          {r.autobusVueltaPlazas > 0 && (
            <>
              <dt>Autobús de vuelta</dt>
              <dd>
                {r.autobusVueltaPlazas} plaza(s){r.paradaVuelta ? ` · ${r.paradaVuelta}` : ""}
              </dd>
            </>
          )}
        </dl>
        {guardadoEn && !prueba && <p className={s.texto}>Guardada el {new Date(guardadoEn).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" })}.</p>}
        {!cerrado && (
          <>
            {abierto && !prueba ? (
              enlace && (
                <p className={s.texto} data-testid="rsvp-enlace">
                  Si más adelante quieres cambiar tu respuesta{c.rsvp.fechaLimite ? ` (hasta el ${sinDia(c.rsvp.fechaLimite)})` : ""}, guarda este enlace: <a href={enlace}>{enlace}</a>
                </p>
              )
            ) : (
              <p className={s.texto}>Puedes cambiarla cuando quieras con este mismo enlace{c.rsvp.fechaLimite ? `, hasta el ${sinDia(c.rsvp.fechaLimite)}` : ""}.</p>
            )}
            <button type="button" className={s.botonLinea} style={{ justifySelf: "center" }} onClick={() => setEditando(true)} data-testid="rsvp-modificar">
              Modificar mi respuesta
            </button>
          </>
        )}
      </div>
    );

  return (
    <form className={s.tarjeta} onSubmit={enviar} noValidate data-testid="rsvp">
      <div className={s.cabecera}>
        {prueba && <p className={s.prueba}>{abierto ? "Vista previa · no se guarda nada" : "Vista previa con una familia de ejemplo · no se guarda nada"}</p>}
        <p className={s.etiqueta}>Tarjeta de respuesta{c.rsvp.fechaLimite ? ` · antes del ${sinDia(c.rsvp.fechaLimite)}` : ""}</p>
        <p className={s.grupo}>{abierto ? "¿Nos acompañas?" : g.nombre}</p>
      </div>

      {abierto && !token && enviadas.length > 0 && (
        <div className={s.texto} role="note" data-testid="rsvp-ya-enviada">
          {enviadas.map((e) => (
            <p key={e.token} style={{ margin: "0 0 0.4rem" }}>
              Desde este móvil ya nos enviaste la respuesta de <strong>{e.nombres.join(", ") || "tu grupo"}</strong>
              {e.fecha ? ` el ${new Date(e.fecha).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}` : ""}. <a href={`/i/${e.token}`}>Ver o cambiar esa respuesta</a>
            </p>
          ))}
          <p style={{ margin: 0 }}>Si respondes por otra persona, rellena la tarjeta de abajo.</p>
        </div>
      )}

      <div className={s.personas}>
        {r.personas.map((x, i) => {
          const deLista = !!x.id && g.personas.some((y) => y.id === x.id);
          return (
            <div key={x.id ?? `n-${i}`} className={s.persona} data-persona={i}>
              {deLista ? (
                <p className={s.personaNombre}>
                  <span>{x.nombre}</span>
                  {x.nino && <small>Niño o niña</small>}
                </p>
              ) : (
                <div className={s.campos}>
                  <label className={s.campo}>
                    <span>{abierto && i === 0 ? "Tu nombre y apellido" : x.nino ? "Nombre del niño o la niña" : "Nombre del acompañante"}</span>
                    <input data-nombre={i} value={x.nombre} maxLength={80} onChange={(e) => persona(i, { nombre: e.target.value })} autoComplete={abierto && i === 0 ? "name" : "off"} required />
                  </label>
                  {!(abierto && i === 0) && (
                    <p style={{ margin: 0, alignSelf: "end" }}>
                      <button type="button" className={s.botonTexto} onClick={() => quitar(i)}>
                        Quitar
                      </button>
                    </p>
                  )}
                </div>
              )}
              <fieldset className={s.eleccion}>
                <legend>
                  <span className={s.oculto}>{x.nombre || "Esta persona"}: </span>¿Asistirá a la boda?
                </legend>
                <label className={s.opcion}>
                  <input type="radio" name={`asiste-${i}`} checked={elegido[i] === true && x.asiste} onChange={() => elegir(i, true)} />
                  <span>Asistirá</span>
                </label>
                <label className={s.opcion}>
                  <input type="radio" name={`asiste-${i}`} checked={elegido[i] === true && !x.asiste} onChange={() => elegir(i, false)} />
                  <span>No podrá asistir</span>
                </label>
              </fieldset>
              {x.asiste && elegido[i] && conDetalles && (
                <div className={s.detalles}>
                  {p.menu && (
                    <fieldset className={s.menus}>
                      <legend>Menú</legend>
                      {c.rsvp.menus.map((m) => (
                        <label key={m} className={s.opcion}>
                          <input type="radio" name={`menu-${i}`} checked={x.menu === m} onChange={() => persona(i, { menu: m })} />
                          <span>{m}</span>
                        </label>
                      ))}
                    </fieldset>
                  )}
                  <div className={s.campos}>
                    {p.alergias && (
                      <label className={s.campo}>
                        <span>Alergias alimentarias</span>
                        <input value={x.alergias} maxLength={400} placeholder="Ninguna" onChange={(e) => persona(i, { alergias: e.target.value })} />
                      </label>
                    )}
                    {p.intolerancias && (
                      <label className={s.campo}>
                        <span>Intolerancias</span>
                        <input value={x.intolerancias} maxLength={400} placeholder="Ninguna" onChange={(e) => persona(i, { intolerancias: e.target.value })} />
                      </label>
                    )}
                    {p.necesidades && (
                      <label className={s.campo}>
                        <span>Otras necesidades</span>
                        <input value={x.necesidades} maxLength={400} placeholder="Movilidad, trona, menú especial…" onChange={(e) => persona(i, { necesidades: e.target.value })} />
                      </label>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {(puedeAdulto || puedeNino) && (
        <div className={s.anadir}>
          {puedeAdulto && (
            <button type="button" className={s.anadirBoton} onClick={() => anadir(false)}>
              <IconoAnadir nino={false} className={s.anadirIcono} />
              <span className={s.anadirTexto}>
                <strong>Añadir acompañante</strong>
                <small>{abierto ? "Si viene alguien contigo" : quedanAdultos === 1 ? "Puedes traer a 1 persona más" : `Puedes traer hasta ${quedanAdultos} personas más`}</small>
              </span>
            </button>
          )}
          {puedeNino && (
            <button type="button" className={s.anadirBoton} onClick={() => anadir(true)}>
              <IconoAnadir nino className={s.anadirIcono} />
              <span className={s.anadirTexto}>
                <strong>Añadir niño o niña</strong>
                <small>{abierto ? "Si vienes con peques" : quedanNinos === 1 ? "Queda 1 plaza infantil" : `Quedan ${quedanNinos} plazas infantiles`}</small>
              </span>
            </button>
          )}
        </div>
      )}

      {asistentes > 0 && paradas.length > 0 && (p.autobus || p.vuelta) && (
        <div className={s.bloque}>
          <p className={s.bloqueTitulo}>Autobús</p>
          <div className={s.campos}>
            {p.autobus && (
              <label className={s.campo}>
                <span>Plazas a la ida</span>
                <select value={r.autobusIdaPlazas} onChange={(e) => setR((y) => ({ ...y, autobusIdaPlazas: Number(e.target.value) }))}>
                  {Array.from({ length: asistentes + 1 }, (_, n) => (
                    <option key={n} value={n}>
                      {n === 0 ? "No lo necesitamos" : n}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {p.autobus && r.autobusIdaPlazas > 0 && (
              <label className={s.campo}>
                <span>Parada de subida</span>
                <select value={r.paradaIda} onChange={(e) => setR((y) => ({ ...y, paradaIda: e.target.value }))}>
                  <option value="">Elige una parada</option>
                  {paradas.map((x) => (
                    <option key={x.id} value={x.nombre}>
                      {x.nombre}
                      {x.horaIda ? ` · ${x.horaIda}` : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {p.vuelta && (
              <label className={s.campo}>
                <span>Plazas a la vuelta</span>
                <select value={r.autobusVueltaPlazas} onChange={(e) => setR((y) => ({ ...y, autobusVueltaPlazas: Number(e.target.value) }))}>
                  {Array.from({ length: asistentes + 1 }, (_, n) => (
                    <option key={n} value={n}>
                      {n === 0 ? "No lo necesitamos" : n}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {p.vuelta && r.autobusVueltaPlazas > 0 && (
              <label className={s.campo}>
                <span>Parada de bajada</span>
                <select value={r.paradaVuelta} onChange={(e) => setR((y) => ({ ...y, paradaVuelta: e.target.value }))}>
                  <option value="">Elige una parada</option>
                  {paradas.map((x) => (
                    <option key={x.id} value={x.nombre}>
                      {x.nombre}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      )}

      {(c.rsvp.personalizadas.length > 0 || (p.cancion && asistentes > 0) || p.comentarios) && (
        <div className={s.campos}>
          {c.rsvp.personalizadas.map((q) => (
            <label key={q.id} className={s.campo} style={{ gridColumn: "1 / -1" }}>
              <span>{q.texto}</span>
              {q.tipo === "sino" ? (
                <select value={r.extra[q.id] === true ? "si" : r.extra[q.id] === false ? "no" : ""} onChange={(e) => setR((y) => ({ ...y, extra: { ...y.extra, [q.id]: e.target.value === "si" } }))}>
                  <option value="" disabled>
                    Elige
                  </option>
                  <option value="si">Sí</option>
                  <option value="no">No</option>
                </select>
              ) : (
                <input value={typeof r.extra[q.id] === "string" ? (r.extra[q.id] as string) : ""} maxLength={500} onChange={(e) => setR((y) => ({ ...y, extra: { ...y.extra, [q.id]: e.target.value } }))} />
              )}
            </label>
          ))}
          {p.cancion && asistentes > 0 && (
            <label className={s.campo} style={{ gridColumn: "1 / -1" }}>
              <span>Una canción que no puede faltar</span>
              <input value={r.cancion} maxLength={200} placeholder="Opcional" onChange={(e) => setR((y) => ({ ...y, cancion: e.target.value }))} />
            </label>
          )}
          {p.comentarios && (
            <label className={s.campo} style={{ gridColumn: "1 / -1" }}>
              <span>Unas palabras para los novios</span>
              <textarea value={r.comentarios} rows={3} maxLength={1500} placeholder="Opcional" onChange={(e) => setR((y) => ({ ...y, comentarios: e.target.value }))} />
            </label>
          )}
        </div>
      )}

      {/* trampa para programas automáticos: invisible para las personas */}
      <label aria-hidden className={s.trampa}>
        Web
        <input tabIndex={-1} autoComplete="off" value={r.web} onChange={(e) => setR((y) => ({ ...y, web: e.target.value }))} />
      </label>

      {tieneDatosSalud(r) && (
        <label className={s.consentimiento}>
          <input type="checkbox" checked={r.consentimiento} onChange={(e) => setR((y) => ({ ...y, consentimiento: e.target.checked }))} />
          <span>
            Doy mi consentimiento para que {c.privacidad.responsable || `${c.novios.nombreA} y ${c.novios.nombreB}`} usen las alergias, intolerancias y necesidades indicadas solo para organizar la boda.{" "}
            <a href="/privacidad" target="_blank" rel="noopener">
              Información de privacidad
            </a>
          </span>
        </label>
      )}

      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      <button ref={botonEnviar} type="submit" className={s.enviar} disabled={enviando}>
        {enviando ? "Enviando…" : g.respuesta ? "Guardar los cambios" : "Enviar respuesta"}
      </button>
    </form>
  );
}

/** Figura de línea (adulto o niño) dentro de un círculo, con un «+» pequeño */
function IconoAnadir({ nino, className }: { nino: boolean; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="22" fill="currentColor" opacity="0.12" />
      <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.55" />
      {nino ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22" cy="20" r="4.2" />
          <path d="M14.5 34c0-4.6 3.4-8 7.5-8s7.5 3.4 7.5 8" />
          <path d="M18.5 16.5c1-1.6 2.3-2.4 3.5-2.4" />
        </g>
      ) : (
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22" cy="17.5" r="5" />
          <path d="M12 35c0-5.8 4.5-10 10-10s10 4.2 10 10" />
        </g>
      )}
      <circle cx="35" cy="33" r="6.5" fill="currentColor" />
      <path d="M35 30v6M32 33h6" stroke="#fffdf8" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
