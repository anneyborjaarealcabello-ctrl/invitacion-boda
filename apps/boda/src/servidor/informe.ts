import type { Contenido } from "@/contenido/modelo";
import { descifrar } from "./cifrado";
import { listarGrupos } from "./grupos";

export type EstadoPersona = "si" | "no" | "pendiente";

export interface FilaPersona {
  grupoId: string;
  grupo: string;
  nombre: string;
  nino: boolean;
  anadida: boolean;
  estado: EstadoPersona;
  menu: string;
  alergias: string;
  intolerancias: string;
  necesidades: string;
}

export interface FilaGrupo {
  id: string;
  nombre: string;
  token: string;
  plazas: number;
  telefono: string;
  notas: string;
  enviado: boolean;
  respondido: boolean;
  asistentes: number;
  busIda: number;
  paradaIda: string;
  busVuelta: number;
  paradaVuelta: string;
  cancion: string;
  comentarios: string;
  extra: Record<string, string>;
  actualizada: string;
  ediciones: number;
}

const contar = (m: Map<string, number>, k: string, n = 1) => m.set(k, (m.get(k) ?? 0) + n);

/** Todo lo que necesitan el panel y el Excel, leído de la base de datos (y descifrado) */
export async function informe(c: Contenido) {
  const grupos = await listarGrupos();
  const preguntas = new Map(c.rsvp.personalizadas.map((q) => [q.id, q.texto]));
  const menuGeneral = c.rsvp.menus[0] ?? "";
  const personas: FilaPersona[] = [];
  const filas: FilaGrupo[] = [];
  for (const g of grupos) {
    const resp = g.respuesta;
    const porPersona = new Map(resp?.personas.map((r) => [r.personaId, r]) ?? []);
    for (const p of g.personas) {
      const r = porPersona.get(p.id);
      personas.push({
        grupoId: g.id,
        grupo: g.nombre,
        nombre: p.nombre,
        nino: p.nino,
        anadida: p.anadidaPorInvitado,
        estado: !resp ? "pendiente" : r?.asiste ? "si" : "no",
        menu: r?.asiste ? (r.menu ?? "") : "",
        alergias: r?.asiste ? descifrar(r.alergiasEnc) : "",
        intolerancias: r?.asiste ? descifrar(r.intoleranciasEnc) : "",
        necesidades: r?.asiste ? descifrar(r.necesidadesEnc) : "",
      });
    }
    const extra: Record<string, string> = {};
    for (const [k, v] of Object.entries((resp?.extra ?? {}) as Record<string, string | boolean>)) extra[preguntas.get(k) ?? k] = typeof v === "boolean" ? (v ? "Sí" : "No") : v;
    const listadas = g.personas.filter((p) => !p.anadidaPorInvitado);
    filas.push({
      id: g.id,
      nombre: g.nombre,
      token: g.token,
      plazas: Math.max(g.maxAdultos + g.maxNinos, listadas.length),
      telefono: g.telefono ?? "",
      notas: g.notas ?? "",
      enviado: !!g.enviadoEn,
      respondido: !!resp,
      asistentes: resp?.personas.filter((x) => x.asiste).length ?? 0,
      busIda: resp?.autobusIdaPlazas ?? 0,
      paradaIda: resp?.paradaIda ?? "",
      busVuelta: resp?.autobusVueltaPlazas ?? 0,
      paradaVuelta: resp?.paradaVuelta ?? "",
      cancion: resp?.cancion ?? "",
      comentarios: descifrar(resp?.comentariosEnc),
      extra,
      actualizada: resp?.actualizadaEn.toISOString() ?? "",
      ediciones: resp?.ediciones ?? 0,
    });
  }

  const confirmadas = personas.filter((p) => p.estado === "si");
  const menus = new Map<string, number>();
  for (const p of confirmadas) if (p.menu) contar(menus, p.menu);
  const paradasIda = new Map<string, number>();
  const paradasVuelta = new Map<string, number>();
  for (const f of filas) {
    if (f.busIda) contar(paradasIda, f.paradaIda || "Sin parada indicada", f.busIda);
    if (f.busVuelta) contar(paradasVuelta, f.paradaVuelta || "Sin parada indicada", f.busVuelta);
  }
  // Con el enlace único no hay lista previa: las plazas son el total de invitados que indican los novios
  const respondidas = personas.filter((p) => p.estado !== "pendiente").length;
  const totalAbierto = c.rsvp.abierto && c.rsvp.previstos > 0 ? c.rsvp.previstos : 0;
  const resumen = {
    grupos: filas.length,
    gruposRespondidos: filas.filter((f) => f.respondido).length,
    previstos: totalAbierto || filas.reduce((n, f) => n + f.plazas, 0),
    confirmados: confirmadas.length,
    noAsisten: personas.filter((p) => p.estado === "no").length,
    pendientes: totalAbierto ? Math.max(0, totalAbierto - respondidas) : personas.filter((p) => p.estado === "pendiente").length,
    gruposPendientes: filas.filter((f) => !f.respondido).length,
    adultos: confirmadas.filter((p) => !p.nino).length,
    ninos: confirmadas.filter((p) => p.nino).length,
    menus: [...menus.entries()],
    infantiles: confirmadas.filter((p) => /infantil/i.test(p.menu)).length,
    especiales: confirmadas.filter((p) => p.menu && p.menu !== menuGeneral && !/infantil/i.test(p.menu)).length,
    conAlergias: confirmadas.filter((p) => p.alergias || p.intolerancias).length,
    conNecesidades: confirmadas.filter((p) => p.necesidades).length,
    busIda: filas.reduce((n, f) => n + f.busIda, 0),
    busVuelta: filas.reduce((n, f) => n + f.busVuelta, 0),
    paradasIda: [...paradasIda.entries()],
    paradasVuelta: [...paradasVuelta.entries()],
  };
  return { resumen, personas, grupos: filas };
}

export type Informe = Awaited<ReturnType<typeof informe>>;
