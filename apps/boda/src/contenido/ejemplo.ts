/**
 * Textos de ejemplo para la vista previa de los novios («Ver con textos de ejemplo»): rellenan SOLO
 * los apartados que aún están vacíos, para que puedan ver cómo queda cada composición antes de
 * escribir lo suyo. Nunca se guardan ni los ven los invitados. Lo que ya han escrito no se toca, y
 * las fotos son siempre las suyas (si no han subido ninguna, los apartados se ven sin foto).
 */
import { estadoApartado, type Contenido, type RefFoto } from "./modelo";

export function conEjemplo(original: Contenido): Contenido {
  const c: Contenido = structuredClone(original);
  const vacio = (id: Parameters<typeof estadoApartado>[1]) => !estadoApartado(c, id).completo;
  const fotos: RefFoto[] = [c.portada, c.diseno.foto, ...c.fotos.lista, ...c.historia.capitulos.map((x) => x.foto)].filter((x): x is RefFoto => !!x).filter((x, i, a) => a.findIndex((y) => y.clave === x.clave) === i);
  const foto = (i: number) => (fotos.length ? fotos[i % fotos.length]! : null);

  if (vacio("presentacion"))
    c.presentacion = { titulo: c.presentacion.titulo || "Queridos familia y amigos", texto: "Después de tantos años juntos, por fin ha llegado el momento de celebrarlo con las personas que más queremos.\nNos haría muchísima ilusión que estuvierais a nuestro lado en un día tan especial.", firma: c.presentacion.firma, foto: c.presentacion.foto };
  if (vacio("historia"))
    c.historia = {
      antes: c.historia.antes || "Cómo empezó todo",
      capitulos: [
        { id: "ej-h1", anio: "2016", titulo: "El primer encuentro", texto: "Una cena de amigos y una conversación que no terminaba nunca.", foto: c.historia.capitulos[0]?.foto ?? foto(0) },
        { id: "ej-h2", anio: "2021", titulo: "Nuestra casa", texto: "Las primeras llaves, las primeras plantas y muchas cenas en el balcón.", foto: foto(1) },
        { id: "ej-h3", anio: "2026", titulo: "La pregunta", texto: "Un atardecer, un anillo y un sí que se escuchó desde lejos.", foto: foto(2) },
      ],
    };
  if (vacio("fotos") && fotos.length) c.fotos = { texto: c.fotos.texto || "Algunos de nuestros momentos favoritos.", lista: fotos.slice(0, 6) };
  if (vacio("ceremonia")) c.ceremonia = { ...c.ceremonia, nombre: c.ceremonia.nombre || "Lugar de la ceremonia", direccion: c.ceremonia.direccion || "Dirección de ejemplo", hora: c.ceremonia.hora || "17:00", foto: c.ceremonia.foto ?? foto(0) };
  if (vacio("banquete")) c.banquete = { ...c.banquete, nombre: c.banquete.nombre || "Lugar de la celebración", direccion: c.banquete.direccion || "Dirección de ejemplo", hora: c.banquete.hora || "19:00", foto: c.banquete.foto ?? foto(1) };
  if (vacio("programa"))
    c.programa = {
      momentos: [
        { id: "ej-p1", hora: "16:30", titulo: "Recepción de invitados", detalle: "" },
        { id: "ej-p2", hora: "17:00", titulo: "Ceremonia", detalle: "" },
        { id: "ej-p3", hora: "18:30", titulo: "Cóctel de bienvenida", detalle: "" },
        { id: "ej-p4", hora: "21:00", titulo: "Cena", detalle: "" },
        { id: "ej-p5", hora: "23:30", titulo: "Fiesta", detalle: "" },
        { id: "ej-p6", hora: "03:00", titulo: "Autobús de vuelta", detalle: "" },
      ],
    };
  if (vacio("vestimenta"))
    c.vestimenta = {
      codigo: "Formal de verano",
      texto: "Os proponemos tonos suaves y tejidos ligeros.",
      // los colores los elegís vosotros: el ejemplo no propone ninguno
      colores: [],
      coloresEvitar: [],
      mostrarColores: true,
      evitar: "",
    };
  // regalos: solo el texto (nunca una cuenta de ejemplo que pueda parecer real)
  if (vacio("regalos"))
    c.regalos = c.regalos.texto.trim() || c.regalos.listaUrl.trim() ? { ...c.regalos, iban: "" } : { texto: "Vuestra presencia es nuestro mejor regalo.", listaNombre: "", listaUrl: "", titular: "", iban: "", concepto: "" };
  if (vacio("alojamiento"))
    c.alojamiento = {
      texto: "Algunos alojamientos cerca de la celebración.",
      lugares: [
        { id: "ej-a1", nombre: "Hotel de ejemplo", tipo: "Hotel", distancia: "A 5 minutos en coche", nota: "", codigo: "BODA", url: "" },
        { id: "ej-a2", nombre: "Casa rural de ejemplo", tipo: "Casa rural", distancia: "A 10 minutos", nota: "", codigo: "", url: "" },
      ],
    };
  if (vacio("transporte"))
    c.transporte = {
      texto: "Habrá autobuses para que nadie tenga que conducir.",
      paradas: [
        { id: "ej-t1", nombre: "Parada de ejemplo 1", direccion: "", horaIda: "16:00" },
        { id: "ej-t2", nombre: "Parada de ejemplo 2", direccion: "", horaIda: "16:20" },
      ],
      horaVuelta: "03:00",
      aparcamiento: "Aparcamiento gratuito en la finca.",
      taxi: "",
    };
  if (vacio("playlist")) c.playlist = { texto: "Ayudadnos a que no pare nadie de bailar: añadid vuestras canciones.", url: "https://example.com" };
  if (vacio("album")) c.album = { texto: "Subid aquí vuestras fotos del día para que no se pierda ningún momento.", url: "https://example.com" };
  if (vacio("preguntas"))
    c.preguntas = {
      lista: [
        { id: "ej-q1", pregunta: "¿Pueden venir niños?", respuesta: "¡Claro! Habrá menú infantil y una zona para ellos." },
        { id: "ej-q2", pregunta: "¿Hasta cuándo puedo confirmar?", respuesta: "Hasta un mes antes de la boda." },
      ],
    };
  return c;
}
