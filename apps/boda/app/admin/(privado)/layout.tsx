import type { Metadata } from "next";
import { salirAccion } from "@/acciones/acceso";
import { Navegacion } from "@/editor/navegacion";
import { obtenerInvitacion } from "@/servidor/invitacion";
import { exigirAdmin } from "@/servidor/sesion";
import s from "@/editor/editor.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Editor · Borja & Anne", robots: { index: false, follow: false } };

export default async function LayoutPrivado({ children }: { children: React.ReactNode }) {
  await exigirAdmin();
  const inv = await obtenerInvitacion();
  return (
    <div className={s.raiz}>
      <header className={s.cabecera}>
        <p className={s.marcaCasa} style={{ margin: 0 }}>
          <span>
            {inv.contenido.novios.nombreA} & {inv.contenido.novios.nombreB}
          </span>
          <span className={s.estadoPublicacion} data-estado={inv.estado} data-testid="estado-publicacion">
            {inv.estado === "PUBLICADA" ? "Publicada" : "Borrador"}
          </span>
        </p>
        <Navegacion>
          <form action={salirAccion}>
            <button type="submit">Salir</button>
          </form>
        </Navegacion>
      </header>
      {children}
    </div>
  );
}
