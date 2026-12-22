import type { Metadata } from "next";
import { obtenerInvitacion } from "@/servidor/invitacion";
import s from "@/editor/editor.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Privacidad", robots: { index: false, follow: false } };

/**
 * Información de privacidad del formulario (RGPD y LOPDGDD). BORRADOR PARA REVISAR antes de publicar:
 * no es asesoramiento jurídico. Usa los datos de responsable y contacto del editor.
 */
export default async function Page() {
  const { contenido: c } = await obtenerInvitacion();
  const responsable = c.privacidad.responsable || `${c.novios.nombreA} y ${c.novios.nombreB}`;
  const contacto = c.privacidad.contacto;
  return (
    <main className={s.acceso} style={{ alignItems: "start" }}>
      <article className={s.tarjetaAcceso} style={{ width: "min(760px, 100%)", fontSize: 18, lineHeight: 1.5 }}>
        <p className={s.antetitulo}>Información de privacidad</p>
        <h1 className={s.tituloAcceso}>Cómo tratamos vuestros datos</h1>
        <p>
          <strong>Responsables:</strong> {responsable}
          {contacto ? (
            <>
              {" "}
              · <a href={`mailto:${contacto}`}>{contacto}</a>
            </>
          ) : null}
          .
        </p>
        <p>
          <strong>Para qué:</strong> organizar nuestra boda: saber quién viene, preparar los menús y las mesas, las plazas de autobús y atender vuestras necesidades. No usamos los datos para nada más, no los vendemos ni los cedemos, salvo al restaurante o al catering lo
          estrictamente necesario (por ejemplo, el número de menús y las alergias, sin más datos de lo imprescindible).
        </p>
        <p>
          <strong>Qué datos:</strong> los nombres de las personas de cada invitación, si asisten, el menú, las plazas de autobús y la parada, y lo que queráis contarnos en los comentarios. Las <strong>alergias, intolerancias y necesidades</strong> son datos de salud: solo se
          guardan si marcáis la casilla de consentimiento, cifrados, y solo los vemos nosotros.
        </p>
        <p>
          <strong>Base legal:</strong> vuestro consentimiento al enviar el formulario (y, para los datos de salud, vuestro consentimiento expreso). Podéis retirarlo cuando queráis escribiéndonos.
        </p>
        <p>
          <strong>Cuánto tiempo:</strong> hasta un máximo de tres meses después de la boda. Después borraremos las respuestas.
        </p>
        <p>
          <strong>Dónde:</strong> en servidores de proveedores ubicados en la Unión Europea, con conexión cifrada (HTTPS). No usamos cookies de publicidad ni de seguimiento.
        </p>
        <p>
          <strong>Vuestros derechos:</strong> podéis pedirnos ver, corregir o borrar vuestros datos, o limitar su uso{contacto ? ` escribiendo a ${contacto}` : ""}. También podéis corregir vuestra respuesta con vuestro enlace personal. Si creéis que no los tratamos bien, podéis
          reclamar ante la Agencia Española de Protección de Datos (aepd.es).
        </p>
        <p className={s.nota}>Si el invitado que responde lo hace también por otras personas de su familia, entendemos que cuenta con su permiso para darnos sus datos.</p>
      </article>
    </main>
  );
}
