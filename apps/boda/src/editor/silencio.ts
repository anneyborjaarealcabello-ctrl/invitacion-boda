/**
 * Mide en el propio navegador del editor dónde empieza a sonar una canción (muchas descargas de
 * vídeos traen segundos de silencio al principio). Así la música ambiental empieza justo al abrir
 * el sobre, sin un hueco mudo. Solo se analizan los primeros 40 s.
 */
export async function detectarInicio(url: string): Promise<number> {
  const datos = await (await fetch(url)).arrayBuffer();
  const Contexto = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ac = new Contexto();
  try {
    const audio = await ac.decodeAudioData(datos);
    const canal = audio.getChannelData(0);
    const ventana = Math.round(audio.sampleRate * 0.05);
    const limite = Math.min(canal.length, audio.sampleRate * 40);
    for (let i = 0; i + ventana < limite; i += ventana) {
      let suma = 0;
      for (let j = i; j < i + ventana; j++) suma += canal[j]! * canal[j]!;
      // umbral muy bajo: cualquier sonido real (también una introducción suave) cuenta
      if (Math.sqrt(suma / ventana) > 0.006) return Math.max(0, Math.floor((i / audio.sampleRate - 0.15) * 10) / 10);
    }
    return 0;
  } finally {
    void ac.close();
  }
}
