"use client";

/**
 * Panel privado de organización: cifras, catering, autobuses, comentarios y la lista de personas
 * con buscador y filtros. Se actualiza cada vez que se abre (o con «Actualizar»).
 */
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { Informe, EstadoPersona } from "@/servidor/informe";
import s from "./editor.module.css";

const ESTADO: Record<EstadoPersona, string> = { si: "Asistirá", no: "No asistirá", pendiente: "Pendiente" };

function Cifra({ valor, texto }: { valor: number; texto: string }) {
  return (
    <div className={s.cifra}>
      <strong>{valor}</strong>
      <span>{texto}</span>
    </div>
  );
}

export function Respuestas({ datos, abiertas }: { datos: Informe; abiertas: boolean }) {
  const router = useRouter();
  const { resumen: r, personas, grupos } = datos;
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState<"todos" | EstadoPersona | "alergias" | "ninos">("todos");
  const lista = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    return personas.filter((p) => {
      if (q && !`${p.nombre} ${p.grupo}`.toLowerCase().includes(q)) return false;
      if (filtro === "alergias") return p.estado === "si" && !!(p.alergias || p.intolerancias || p.necesidades);
      if (filtro === "ninos") return p.nino;
      return filtro === "todos" || p.estado === filtro;
    });
  }, [personas, buscar, filtro]);
  const comentarios = grupos.filter((g) => g.comentarios || g.cancion);

  return (
    <div className={s.editor} style={{ gridTemplateColumns: "minmax(0,1fr)", maxWidth: 1200 }}>
      <div className={s.hoja}>
        <header className={s.acciones} style={{ justifyContent: "space-between" }}>
          <div>
            <p className={s.antetitulo}>Respuestas</p>
            <h1 className={s.tituloHoja}>Organización de la boda</h1>
            <p className={s.ayuda}>Confirmaciones {abiertas ? "abiertas" : "cerradas"} · {r.gruposRespondidos} de {r.grupos} grupos han respondido.</p>
          </div>
          <div className={s.acciones}>
            <button type="button" className={s.botonClaro} onClick={() => router.refresh()}>
              Actualizar
            </button>
            <a className={s.botonOscuro} href="/admin/exportar" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} data-exportar>
              Descargar Excel
            </a>
            <a className={s.botonClaro} href="/admin/copia" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} title="Todo lo de la invitación (invitados, respuestas y textos) en un archivo cifrado, para guardarlo vosotros" data-copia>
              Copia de seguridad
            </a>
          </div>
        </header>

        <section className={s.bloque}>
          <h2 className={s.bloqueTitulo}>Resumen</h2>
          <div className={s.cifras} data-testid="cifras">
            <Cifra valor={r.previstos} texto="plazas previstas" />
            <Cifra valor={r.confirmados} texto="confirmados" />
            <Cifra valor={r.noAsisten} texto="no asistirán" />
            <Cifra valor={r.pendientes} texto="pendientes de responder" />
            <Cifra valor={r.adultos} texto="adultos confirmados" />
            <Cifra valor={r.ninos} texto="niños confirmados" />
            <Cifra valor={r.infantiles} texto="menús infantiles" />
            <Cifra valor={r.especiales} texto="menús especiales" />
            <Cifra valor={r.conAlergias} texto="con alergias o intolerancias" />
            <Cifra valor={r.busIda} texto="plazas de autobús (ida)" />
            <Cifra valor={r.busVuelta} texto="plazas de autobús (vuelta)" />
          </div>
        </section>

        {(r.menus.length > 0 || r.paradasIda.length > 0 || r.paradasVuelta.length > 0) && (
          <section className={s.bloque}>
            <div className={s.campos}>
              {r.menus.length > 0 && (
                <div>
                  <h2 className={s.bloqueTitulo}>Menús</h2>
                  <ul>
                    {r.menus.map(([m, n]) => (
                      <li key={m}>
                        {m}: <strong>{n}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {r.paradasIda.length > 0 && (
                <div>
                  <h2 className={s.bloqueTitulo}>Autobús · ida</h2>
                  <ul>
                    {r.paradasIda.map(([p, n]) => (
                      <li key={p}>
                        {p}: <strong>{n}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {r.paradasVuelta.length > 0 && (
                <div>
                  <h2 className={s.bloqueTitulo}>Autobús · vuelta</h2>
                  <ul>
                    {r.paradasVuelta.map(([p, n]) => (
                      <li key={p}>
                        {p}: <strong>{n}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        <section className={s.bloque}>
          <h2 className={s.bloqueTitulo}>Personas</h2>
          <div className={s.acciones} style={{ marginBottom: 12 }}>
            <input type="search" placeholder="Buscar por nombre o grupo" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar por nombre o grupo" style={{ minHeight: 44, padding: "8px 10px", border: "1px solid rgba(43,38,35,.3)", borderRadius: 5, font: "inherit", fontSize: 18, flex: "1 1 220px" }} />
            {(
              [
                ["todos", "Todos"],
                ["si", "Asistirán"],
                ["no", "No asistirán"],
                ["pendiente", "Pendientes"],
                ["alergias", "Con alergias o necesidades"],
                ["ninos", "Niños"],
              ] as const
            ).map(([k, t]) => (
              <button key={k} type="button" className={s.botonClaro} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
                {t}
              </button>
            ))}
          </div>
          {personas.length === 0 ? (
            <p className={s.nota}>Todavía no hay invitados. Cuando añadáis vuestra lista y respondan, aparecerán aquí.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className={s.tabla} data-testid="tabla-personas">
                <thead>
                  <tr>
                    <th>Persona</th>
                    <th>Grupo</th>
                    <th>Estado</th>
                    <th>Menú</th>
                    <th>Alergias e intolerancias</th>
                    <th>Otras necesidades</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((p, i) => (
                    <tr key={`${p.grupoId}-${i}`}>
                      <td>
                        {p.nombre}
                        {p.nino && " (niño/a)"}
                        {p.anadida && <div className={s.nota}>Añadido por el grupo</div>}
                      </td>
                      <td>{p.grupo}</td>
                      <td>
                        <span className={s.etiqueta} data-tipo={p.estado}>
                          {ESTADO[p.estado]}
                        </span>
                      </td>
                      <td>{p.menu}</td>
                      <td>{[p.alergias, p.intolerancias].filter(Boolean).join(" · ")}</td>
                      <td>{p.necesidades}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className={s.nota} style={{ marginTop: 10 }}>
            Para corregir una respuesta, abrid el enlace de ese grupo desde «Publicar» y cambiadla: queda registrado.
          </p>
        </section>

        {comentarios.length > 0 && (
          <section className={s.bloque}>
            <h2 className={s.bloqueTitulo}>Comentarios y canciones</h2>
            <ul className={s.lista}>
              {comentarios.map((g) => (
                <li key={g.id} className={s.elemento}>
                  <strong>{g.nombre}</strong>
                  {g.comentarios && <p style={{ margin: 0 }}>{g.comentarios}</p>}
                  {g.cancion && <p className={s.nota}>♪ {g.cancion}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
