"use client";

import { useActionState } from "react";
import { altaAccion, entrarAccion, type EstadoForm } from "@/acciones/acceso";
import s from "@/editor/editor.module.css";

export function FormAcceso({ alta, pideCodigo }: { alta: boolean; pideCodigo: boolean }) {
  const [estado, accion, enviando] = useActionState<EstadoForm, FormData>(alta ? altaAccion : entrarAccion, {});
  return (
    <main className={s.acceso}>
      <form action={accion} className={s.tarjetaAcceso}>
        <p className={s.antetitulo}>Borja & Anne · 26 de junio de 2027</p>
        <h1 className={s.tituloAcceso}>{alta ? "Crea vuestra cuenta" : "Editor de la invitación"}</h1>
        {alta && <p className={s.ayuda}>Es la primera vez: elegid un usuario y una contraseña. Con ellos entraréis siempre al editor y al panel de respuestas.</p>}
        <label className={s.campo}>
          <span>Usuario</span>
          <input name="usuario" autoComplete="username" required />
        </label>
        <label className={s.campo}>
          <span>Contraseña</span>
          <input name="contrasena" type="password" autoComplete={alta ? "new-password" : "current-password"} required minLength={alta ? 10 : undefined} />
        </label>
        {alta && (
          <label className={s.campo}>
            <span>Repite la contraseña</span>
            <input name="repetir" type="password" autoComplete="new-password" required />
          </label>
        )}
        {pideCodigo && (
          <label className={s.campo}>
            <span>Código de alta</span>
            <input name="codigo" autoComplete="off" required />
          </label>
        )}
        {estado.error && (
          <p className={s.error} role="alert">
            {estado.error}
          </p>
        )}
        <button type="submit" className={s.botonOscuro} disabled={enviando}>
          {enviando ? "Un momento…" : alta ? "Crear la cuenta" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
