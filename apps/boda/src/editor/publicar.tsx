"use client";

/**
 * Publicación: borrador ↔ publicada, confirmaciones abiertas ↔ cerradas y los enlaces personales.
 * El mensaje de WhatsApp se abre ya escrito en vuestro móvil u ordenador: lo enviáis vosotros.
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { marcarEnviadoAccion, nuevoEnlaceAccion } from "@/acciones/invitados";
import { confirmacionesAccion, publicarAccion } from "@/acciones/publicacion";
import s from "./editor.module.css";

interface Fila {
  id: string;
  nombre: string;
  token: string;
  telefono: string;
  enviado: boolean;
  respondido: boolean;
}

function Copiar({ texto }: { texto: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button
      type="button"
      className={s.mini}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto);
          setHecho(true);
          setTimeout(() => setHecho(false), 2000);
        } catch {
          window.prompt("Copia el enlace:", texto);
        }
      }}
    >
      {hecho ? "Copiado ✓" : "Copiar enlace"}
    </button>
  );
}

export function Publicar({ base, estado, abiertas, grupos, novios }: { base: string; estado: "BORRADOR" | "PUBLICADA"; abiertas: boolean; grupos: Fila[]; novios: string }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const publicada = estado === "PUBLICADA";
  const accion = async (f: () => Promise<unknown>) => {
    setOcupado(true);
    await f();
    setOcupado(false);
    router.refresh();
  };
  const mensaje = (g: Fila) => `¡Hola! ${novios} nos casamos y nos haría muchísima ilusión que estuvierais. Aquí tenéis vuestra invitación, desde donde también podéis confirmar: ${base}/i/${g.token}`;
  const whatsapp = (g: Fila) => {
    const tel = g.telefono.replace(/[^\d]/g, "");
    return `https://wa.me/${tel}?text=${encodeURIComponent(mensaje(g))}`;
  };

  return (
    <div className={s.editor} style={{ gridTemplateColumns: "minmax(0,1fr)", maxWidth: 1100 }}>
      <div className={s.hoja}>
        <header>
          <p className={s.antetitulo}>Publicar</p>
          <h1 className={s.tituloHoja}>Vuestra invitación está {publicada ? "publicada" : "en borrador"}</h1>
        </header>

        <section className={s.bloque}>
          <h2 className={s.bloqueTitulo}>Estado</h2>
          <p className={s.ayuda}>
            {publicada
              ? "Los invitados con enlace pueden abrirla. Podéis seguir cambiando textos, horarios y fotos: se actualizan al momento, sin cambiar los enlaces ni perder confirmaciones."
              : "Mientras esté en borrador, quien abra el enlace solo verá «Estamos preparando nuestra invitación». Vosotros podéis verla entera en «Vista previa»."}
          </p>
          <div className={s.acciones}>
            {publicada ? (
              <button type="button" className={s.botonClaro} disabled={ocupado} onClick={() => window.confirm("¿Volver a borrador? Los invitados dejarán de verla hasta que la publiquéis de nuevo.") && accion(() => publicarAccion(false))} data-despublicar>
                Volver a borrador
              </button>
            ) : (
              <button type="button" className={s.botonOscuro} disabled={ocupado} onClick={() => window.confirm("¿Publicar la invitación? A partir de ahora, quien tenga un enlace podrá verla.") && accion(() => publicarAccion(true))} data-publicar>
                Publicar la invitación
              </button>
            )}
            <a className={s.botonClaro} href="/admin/vista-previa" target="_blank" rel="noopener" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
              Ver la vista previa
            </a>
          </div>
        </section>

        <section className={s.bloque}>
          <h2 className={s.bloqueTitulo}>Confirmaciones</h2>
          <p className={s.ayuda}>{abiertas ? "Abiertas: cada familia puede confirmar y corregir su respuesta." : "Cerradas: la invitación se sigue viendo, pero ya no se puede confirmar ni cambiar la respuesta."}</p>
          <button type="button" className={abiertas ? s.botonClaro : s.botonOscuro} disabled={ocupado} onClick={() => accion(() => confirmacionesAccion(!abiertas))} data-confirmaciones={abiertas ? "abiertas" : "cerradas"}>
            {abiertas ? "Cerrar las confirmaciones" : "Abrir las confirmaciones"}
          </button>
        </section>

        <section className={s.bloque}>
          <h2 className={s.bloqueTitulo}>Enlaces personales</h2>
          <p className={s.ayuda}>
            Cada familia tiene su enlace: solo ve sus nombres y su respuesta. Si un enlace se comparte por error, «Enlace nuevo» lo sustituye y el anterior deja de funcionar.
            {!publicada && " Podéis prepararlos ya; funcionarán al publicar."}
          </p>
          <p className={s.ayuda}>
            Enlace general (sin formulario): <strong>{base}/</strong> <Copiar texto={`${base}/`} />
          </p>
          {grupos.length === 0 ? (
            <p className={s.nota}>Añadid vuestros invitados en «Invitados» y aquí aparecerán sus enlaces.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className={s.tabla}>
                <thead>
                  <tr>
                    <th>Grupo</th>
                    <th>Enlace</th>
                    <th>Enviado</th>
                    <th>Respuesta</th>
                  </tr>
                </thead>
                <tbody>
                  {grupos.map((g) => (
                    <tr key={g.id} data-enlace-grupo={g.nombre}>
                      <td>
                        <strong>{g.nombre}</strong>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <a className={s.mini} href={whatsapp(g)} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} onClick={() => !g.enviado && void marcarEnviadoAccion(g.id, true).then(() => router.refresh())}>
                          WhatsApp
                        </a>{" "}
                        <Copiar texto={`${base}/i/${g.token}`} />{" "}
                        <a className={s.mini} href={`/i/${g.token}`} target="_blank" rel="noopener" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
                          Abrir
                        </a>{" "}
                        <button type="button" className={s.mini} onClick={() => window.confirm(`¿Crear un enlace nuevo para «${g.nombre}»? El anterior dejará de funcionar.`) && accion(() => nuevoEnlaceAccion(g.id))}>
                          Enlace nuevo
                        </button>
                      </td>
                      <td>
                        <label className={s.acciones} style={{ fontSize: 16 }}>
                          <input type="checkbox" checked={g.enviado} onChange={(e) => accion(() => marcarEnviadoAccion(g.id, e.target.checked))} /> {g.enviado ? "Sí" : "No"}
                        </label>
                      </td>
                      <td>
                        <span className={s.etiqueta} data-tipo={g.respondido ? "si" : "pendiente"}>
                          {g.respondido ? "Respondida" : "Pendiente"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
