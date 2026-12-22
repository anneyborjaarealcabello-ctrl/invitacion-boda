import s from "@/editor/editor.module.css";

/** Lo que ve cualquiera mientras la invitación está en borrador: nada de su contenido */
export function Proximamente() {
  return (
    <main className={s.acceso}>
      <div className={s.tarjetaAcceso} style={{ textAlign: "center" }}>
        <p className={s.antetitulo}>Próximamente</p>
        <h1 className={s.tituloAcceso}>Estamos preparando nuestra invitación</h1>
        <p className={s.ayuda}>Muy pronto podrás abrirla aquí.</p>
      </div>
    </main>
  );
}
