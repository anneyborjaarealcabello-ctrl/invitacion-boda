"use client";

/**
 * Invitados por familias o grupos. Cada grupo tendrá su enlace personal (se envía desde «Publicar»).
 * Se pueden añadir uno a uno o pegar una lista entera; y modificar después sin perder respuestas.
 */
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { borrarGrupoAccion, guardarGrupoAccion, importarListaAccion } from "@/acciones/invitados";
import type { GrupoEntrada } from "@/servidor/grupos";
import s from "./editor.module.css";

export interface GrupoFila {
  id: string;
  nombre: string;
  maxAdultos: number;
  maxNinos: number;
  telefono: string;
  notas: string;
  respondido: boolean;
  asistentes: number;
  personas: { id: string; nombre: string; nino: boolean }[];
  anadidas: string[];
}

const vacio = (): GrupoEntrada => ({ nombre: "", personas: [{ nombre: "", nino: false }], maxAdultos: 0, maxNinos: 0, telefono: "", notas: "" });

function EditarGrupo({ grupo, onCerrar }: { grupo: GrupoFila | "nuevo"; onCerrar: (cambiado: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [g, setG] = useState<GrupoEntrada>(() =>
    grupo === "nuevo" ? vacio() : { nombre: grupo.nombre, personas: grupo.personas.map((p) => ({ ...p })), maxAdultos: grupo.maxAdultos, maxNinos: grupo.maxNinos, telefono: grupo.telefono, notas: grupo.notas },
  );
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);
  const adultos = g.personas.filter((p) => !p.nino).length;
  const ninos = g.personas.filter((p) => p.nino).length;
  return (
    <dialog ref={ref} className={s.dialogo} onClose={() => onCerrar(false)} aria-label={grupo === "nuevo" ? "Nuevo grupo" : `Editar ${grupo.nombre}`}>
      <form
        style={{ display: "grid", gap: 14 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setGuardando(true);
          setError(null);
          const limpio = { ...g, personas: g.personas.filter((p) => p.nombre.trim()) };
          const r = await guardarGrupoAccion(grupo === "nuevo" ? null : grupo.id, limpio);
          setGuardando(false);
          if (r.ok) {
            ref.current?.close();
            onCerrar(true);
          } else setError(r.error);
        }}
      >
        <h2 className={s.bloqueTitulo}>{grupo === "nuevo" ? "Nuevo grupo" : "Editar grupo"}</h2>
        <label className={s.campo}>
          <span>Nombre del grupo (lo verán en su invitación)</span>
          <input value={g.nombre} maxLength={120} placeholder="Por ejemplo: Familia García" onChange={(e) => setG({ ...g, nombre: e.target.value })} required />
        </label>
        <div style={{ display: "grid", gap: 8 }}>
          <span className={s.campo}>
            <span>Personas</span>
          </span>
          {g.personas.map((p, i) => (
            <div key={p.id ?? `n${i}`} className={s.acciones}>
              <input
                value={p.nombre}
                maxLength={80}
                placeholder="Nombre y apellidos"
                aria-label={`Persona ${i + 1}`}
                onChange={(e) => setG({ ...g, personas: g.personas.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)) })}
                style={{ flex: "1 1 200px", minHeight: 44, padding: "8px 10px", border: "1px solid rgba(43,38,35,.3)", borderRadius: 5, font: "inherit", fontSize: 18 }}
              />
              <label className={s.acciones} style={{ fontSize: 16 }}>
                <input type="checkbox" checked={p.nino} onChange={(e) => setG({ ...g, personas: g.personas.map((x, j) => (j === i ? { ...x, nino: e.target.checked } : x)) })} /> Niño o niña
              </label>
              <button type="button" className={s.mini} aria-label={`Quitar persona ${i + 1}`} onClick={() => setG({ ...g, personas: g.personas.filter((_, j) => j !== i) })}>
                ✕
              </button>
            </div>
          ))}
          <p>
            <button type="button" className={s.botonClaro} onClick={() => setG({ ...g, personas: [...g.personas, { nombre: "", nino: false }] })}>
              + Persona
            </button>
          </p>
        </div>
        <div className={s.campos}>
          <label className={s.campo}>
            <span>Plazas de adultos (incluidos acompañantes sin nombre)</span>
            <input type="number" min={adultos} max={30} value={Math.max(g.maxAdultos, adultos)} onChange={(e) => setG({ ...g, maxAdultos: Number(e.target.value) })} />
          </label>
          <label className={s.campo}>
            <span>Plazas de niños</span>
            <input type="number" min={ninos} max={30} value={Math.max(g.maxNinos, ninos)} onChange={(e) => setG({ ...g, maxNinos: Number(e.target.value) })} />
          </label>
          <label className={s.campo}>
            <span>Teléfono para WhatsApp (opcional)</span>
            <input type="tel" value={g.telefono} maxLength={30} placeholder="+34 600 000 000" onChange={(e) => setG({ ...g, telefono: e.target.value })} />
          </label>
          <label className={`${s.campo} ${s.campoAncho}`}>
            <span>Notas privadas (solo las veis vosotros)</span>
            <input value={g.notas} maxLength={500} onChange={(e) => setG({ ...g, notas: e.target.value })} />
          </label>
        </div>
        <p className={s.nota}>Si alguien ya ha respondido, sus respuestas se conservan al cambiar los datos del grupo.</p>
        {error && <p className={s.error}>{error}</p>}
        <div className={s.acciones}>
          <button type="submit" className={s.botonOscuro} disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar"}
          </button>
          <button type="button" className={s.botonClaro} onClick={() => ref.current?.close()}>
            Cancelar
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function Invitados({ grupos }: { grupos: GrupoFila[] }) {
  const router = useRouter();
  const [editando, setEditando] = useState<GrupoFila | "nuevo" | null>(null);
  const [lista, setLista] = useState("");
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [buscar, setBuscar] = useState("");
  const total = useMemo(() => grupos.reduce((n, g) => n + Math.max(g.maxAdultos + g.maxNinos, g.personas.length), 0), [grupos]);
  const filtrados = grupos.filter((g) => !buscar.trim() || `${g.nombre} ${g.personas.map((p) => p.nombre).join(" ")}`.toLowerCase().includes(buscar.trim().toLowerCase()));

  return (
    <div className={s.editor} style={{ gridTemplateColumns: "minmax(0,1fr)", maxWidth: 1100 }}>
      <div className={s.hoja}>
        <header>
          <p className={s.antetitulo}>Invitados</p>
          <h1 className={s.tituloHoja}>Familias y grupos</h1>
          <p className={s.ayuda}>
            {grupos.length} grupos · {total} plazas previstas. Cada grupo recibirá su propio enlace para confirmar (en «Publicar»).
          </p>
        </header>

        <section className={s.bloque}>
          <h2 className={s.bloqueTitulo}>Añadir</h2>
          <div className={s.acciones} style={{ marginBottom: 14 }}>
            <button type="button" className={s.botonOscuro} onClick={() => setEditando("nuevo")} data-nuevo-grupo>
              + Nuevo grupo
            </button>
          </div>
          <details>
            <summary style={{ cursor: "pointer", fontSize: 18 }}>Pegar una lista entera</summary>
            <p className={s.ayuda} style={{ marginTop: 10 }}>
              Un grupo por línea: el nombre del grupo, dos puntos y las personas separadas por comas. Marcad a los menores con «(niño)» o «(niña)» y añadid «+1» si pueden traer un acompañante.
              <br />
              Por ejemplo: <em>Familia García: Luis García, Marta López, Pablo (niño)</em>
            </p>
            <label className={`${s.campo} ${s.campoAncho}`}>
              <span>Lista</span>
              <textarea value={lista} rows={6} onChange={(e) => setLista(e.target.value)} placeholder={"Familia García: Luis García, Marta López, Pablo (niño)\nAmigos de la universidad: Ana Ruiz +1"} data-lista />
            </label>
            <p style={{ marginTop: 10 }}>
              <button
                type="button"
                className={s.botonClaro}
                disabled={!lista.trim()}
                onClick={async () => {
                  const r = await importarListaAccion(lista);
                  if (r.ok) {
                    setAviso({ tipo: "ok", texto: `${r.creados} grupos añadidos.` });
                    setLista("");
                    router.refresh();
                  } else setAviso({ tipo: "error", texto: r.error });
                }}
                data-importar
              >
                Añadir estos grupos
              </button>
            </p>
          </details>
          {aviso && <p className={aviso.tipo === "ok" ? s.exito : s.error}>{aviso.texto}</p>}
        </section>

        <section className={s.bloque}>
          <div className={s.acciones} style={{ justifyContent: "space-between", marginBottom: 10 }}>
            <h2 className={s.bloqueTitulo}>Lista</h2>
            <label className={s.campo} style={{ minWidth: 240 }}>
              <span className="sr-only" style={{ position: "absolute", left: -9999 }}>
                Buscar
              </span>
              <input type="search" placeholder="Buscar por nombre" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar por nombre" />
            </label>
          </div>
          {grupos.length === 0 ? (
            <p className={s.nota}>Todavía no hay invitados. Podéis añadirlos cuando tengáis la lista; nada más se pierde.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className={s.tabla}>
                <thead>
                  <tr>
                    <th>Grupo</th>
                    <th>Personas</th>
                    <th>Plazas</th>
                    <th>Respuesta</th>
                    <th>
                      <span style={{ position: "absolute", left: -9999 }}>Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((g) => (
                    <tr key={g.id} data-grupo={g.nombre}>
                      <td>
                        <strong>{g.nombre}</strong>
                        {g.notas && <div className={s.nota}>{g.notas}</div>}
                      </td>
                      <td>
                        {g.personas.map((p) => `${p.nombre}${p.nino ? " (niño/a)" : ""}`).join(", ")}
                        {g.anadidas.length > 0 && <div className={s.nota}>+ {g.anadidas.join(", ")} (añadidos por el grupo)</div>}
                      </td>
                      <td>
                        {g.maxAdultos} adultos{g.maxNinos ? ` · ${g.maxNinos} niños` : ""}
                      </td>
                      <td>
                        {g.respondido ? (
                          <span className={s.etiqueta} data-tipo={g.asistentes ? "si" : "no"}>
                            {g.asistentes ? `${g.asistentes} asistirán` : "No asistirán"}
                          </span>
                        ) : (
                          <span className={s.etiqueta} data-tipo="pendiente">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button type="button" className={s.mini} onClick={() => setEditando(g)}>
                          Editar
                        </button>{" "}
                        <button
                          type="button"
                          className={s.mini}
                          onClick={async () => {
                            if (!window.confirm(`¿Borrar «${g.nombre}»${g.respondido ? " y su respuesta" : ""}? No se puede deshacer.`)) return;
                            await borrarGrupoAccion(g.id);
                            router.refresh();
                          }}
                        >
                          Borrar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
      {editando && (
        <EditarGrupo
          key={editando === "nuevo" ? "nuevo" : editando.id}
          grupo={editando}
          onCerrar={(cambiado) => {
            setEditando(null);
            if (cambiado) router.refresh();
          }}
        />
      )}
    </div>
  );
}
