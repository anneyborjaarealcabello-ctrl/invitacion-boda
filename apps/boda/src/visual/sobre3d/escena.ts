/**
 * Prueba 3D · «Sobre de lujo» (aislada, solo local).
 *
 * Todo es geometría real iluminada por una luz física (Three.js):
 *  - Mesa de piedra clara y una luz de ventana rasante (arriba a la izquierda) con sombras suaves.
 *  - Sobre de algodón: trasera, forro de lino, bolsillo con grosor (tres pestañas que se solapan)
 *    y una solapa de malla flexible que se dobla según su inercia mientras gira.
 *  - Lacre de cera con relieve (malla desplazada) y monograma estampado, pegado a la punta de la solapa.
 *  - Tarjeta de algodón con impresión en relieve, físicamente dentro del bolsillo.
 *
 * Movimiento: muelles amortiguados integrados en cada fotograma (no animaciones CSS ni curvas fijas):
 *  1. Toque: el lacre se hunde un instante.
 *  2. La solapa gira sobre su pliegue; la punta se queda atrás por la inercia y el papel se curva.
 *     Al apoyarse, el lacre impide que quede plana del todo.
 *  3. La tarjeta sube rozando el bolsillo y se eleva para pasar por encima de la solapa abierta.
 *  4. La tarjeta se acerca a la cámara hasta quedar de frente.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { caraDesdeLienzo, caraTarjeta, forroLino, lacre, mesaPiedra, papelAlgodon, siluetaSolapa, type TextosTarjeta } from "./texturas";

export type FaseSobre3D = "cargando" | "cerrado" | "abriendo" | "abierto";

export interface OpcionesSobre3D {
  textos: TextosTarjeta;
  iniciales: string;
  /** Calidad: sombras y resolución menores en móviles modestos */
  calidad: "alta" | "media";
  onFase: (fase: FaseSobre3D) => void;
  /** Se llama de forma SÍNCRONA en el gesto que abre el sobre (para iniciar la música) */
  onToque?: () => void;
  /** Fotogramas por segundo medidos (para la evaluación) */
  onRendimiento?: (fps: number) => void;
  /**
   * Cara de la tarjeta dibujada fuera (opcional, proporción 1 : 1,414). Solo cambia lo impreso en
   * la tarjeta; el sobre, su apertura y la luz son los mismos. Sin ella, la tarjeta de siempre.
   */
  cara?: () => Promise<HTMLCanvasElement & { oro?: HTMLCanvasElement; relieve?: HTMLCanvasElement }>;
}

// Medidas en «unidades» (1 ≈ 10 cm): sobre vertical, solapa en el lado corto superior
const W = 1.5;
const H = 2.1;
const HF = 1.2; // largo de la solapa: su punta cubre el cruce de las pestañas
const Z_TARJETA = 0.008;
const Z_LATERALES = 0.019;
const Z_INFERIOR = 0.024;
const Z_SOLAPA = 0.03;
const FILAS = 48;
const COLUMNAS = 24;
const ABIERTA = Math.PI - 0.07; // el lacre (por debajo) impide que quede plana del todo

/** Muelle amortiguado: rigidez k, amortiguación c */
class Muelle {
  v = 0;
  constructor(
    public x: number,
    public objetivo: number,
    public k: number,
    public c: number,
  ) {}
  paso(dt: number) {
    const a = -this.k * (this.x - this.objetivo) - this.c * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
  }
  get quieto() {
    return Math.abs(this.x - this.objetivo) < 0.0008 && Math.abs(this.v) < 0.002;
  }
}

const suave = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export async function crearSobre3D(canvas: HTMLCanvasElement, op: OpcionesSobre3D) {
  op.onFase("cargando");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, op.calidad === "alta" ? 2 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const escena = new THREE.Scene();
  escena.background = new THREE.Color("#e4ded3");
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.16;

  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  // ── luz de ventana ──
  // rasante (≈ 30° sobre la mesa) para que los pliegues, el grosor y el relieve dibujen sombras
  const sol = new THREE.DirectionalLight("#fff4e6", 3.0);
  sol.position.set(-3.6, 2.2, 2.4);
  sol.target.position.set(0, 0.4, 0);
  sol.castShadow = true;
  const tamSombra = op.calidad === "alta" ? 2048 : 1024;
  sol.shadow.mapSize.set(tamSombra, tamSombra);
  sol.shadow.radius = 12;
  sol.shadow.blurSamples = 14;
  sol.shadow.bias = -0.0005;
  sol.shadow.normalBias = 0.004;
  const sc = sol.shadow.camera;
  sc.left = -3.2;
  sc.right = 3.2;
  sc.top = 4;
  sc.bottom = -2.6;
  sc.near = 0.5;
  sc.far = 12;
  escena.add(sol, sol.target);
  // relleno cálido: las sombras de papel no son grises, recogen el color de la habitación
  escena.add(new THREE.HemisphereLight("#fbf6ee", "#c8bfb2", 0.95));

  // ── materiales ──
  const papel = papelAlgodon([241, 236, 227]);
  const matPapel = new THREE.MeshPhysicalMaterial({
    map: papel.color,
    normalMap: papel.relieve,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.9,
    sheen: 0.35,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color("#ffffff"),
  });
  const forro = forroLino([176, 196, 214]);
  const matForro = new THREE.MeshStandardMaterial({ map: forro.color, normalMap: forro.relieve, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.85 });
  const mesa = mesaPiedra();
  const matMesa = new THREE.MeshStandardMaterial({ map: mesa.color, normalMap: mesa.relieve, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.95 });

  // ── mesa ──
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), matMesa);
  suelo.position.z = -0.004;
  suelo.receiveShadow = true;
  escena.add(suelo);

  const sobre = new THREE.Group();
  sobre.rotation.z = -0.035; // apoyado con naturalidad, no perfectamente recto
  escena.add(sobre);

  // ── trasera y forro ──
  const trasera = new THREE.Mesh(new THREE.PlaneGeometry(W, H), matPapel);
  trasera.receiveShadow = true;
  trasera.castShadow = true;
  sobre.add(trasera);
  const forroFondo = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.93, H * 0.5), matForro);
  forroFondo.position.set(0, H / 2 - H * 0.25 - 0.035, 0.0008);
  forroFondo.receiveShadow = true;
  sobre.add(forroFondo);

  // ── tarjeta (dentro del bolsillo) ──
  const lienzoCara = op.cara ? await op.cara() : null;
  const cara = lienzoCara ? caraDesdeLienzo(lienzoCara, lienzoCara.oro, lienzoCara.relieve) : { ...(await caraTarjeta(op.textos)), metal: undefined };
  const matCara = new THREE.MeshStandardMaterial({ map: cara.color, normalMap: cara.relieve, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.86 });
  if (cara.metal) {
    // estampado en oro: metálico y pulido, refleja la habitación y destella al moverse la tarjeta
    matCara.roughness = 1;
    matCara.metalness = 1;
    matCara.roughnessMap = cara.metal;
    matCara.metalnessMap = cara.metal;
    matCara.envMap = escena.environment;
    matCara.envMapIntensity = 2.4;
  }
  matCara.emissive = new THREE.Color("#ffffff");
  matCara.emissiveMap = cara.color;
  matCara.emissiveIntensity = 0;
  const matCanto = new THREE.MeshStandardMaterial({ color: "#efe9df", roughness: 0.9 });
  const HC = H - 0.16;
  const WC = HC / 1.414;
  const tarjeta = new THREE.Mesh(new THREE.BoxGeometry(WC, HC, 0.009), [matCanto, matCanto, matCanto, matCanto, matCara, matCanto]);
  const Y_TARJETA = -0.05;
  tarjeta.position.set(0, Y_TARJETA, Z_TARJETA);
  tarjeta.castShadow = true;
  tarjeta.receiveShadow = true;
  sobre.add(tarjeta);

  // ── bolsillo: pestañas laterales e inferior con grosor real ──
  const extruir = (forma: THREE.Shape, z: number) => {
    const g = new THREE.ExtrudeGeometry(forma, { depth: 0.0024, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0012, bevelSegments: 1, curveSegments: 12 });
    const m = new THREE.Mesh(g, matPapel);
    m.position.z = z;
    m.castShadow = true;
    m.receiveShadow = true;
    sobre.add(m);
    return m;
  };
  // pestañas laterales: triángulos desde las esquinas hasta cerca del centro (con la punta apenas redondeada)
  const lateral = (lado: 1 | -1) => {
    const f = new THREE.Shape();
    f.moveTo((lado * W) / 2, H / 2 - 0.004);
    f.lineTo(lado * 0.045, 0.02);
    f.quadraticCurveTo(lado * 0.012, 0.0, lado * 0.045, -0.02);
    f.lineTo((lado * W) / 2, -H / 2 + 0.004);
    f.closePath();
    return f;
  };
  const bolsillo = [extruir(lateral(-1), Z_LATERALES), extruir(lateral(1), Z_LATERALES)];
  // pestaña inferior: sube en pico suave por encima de las laterales
  const inferior = new THREE.Shape();
  inferior.moveTo(-W / 2, -H / 2);
  inferior.lineTo(W / 2, -H / 2);
  inferior.lineTo(W / 2, -H / 2 + 0.05);
  inferior.lineTo(0.03, 0.105);
  inferior.quadraticCurveTo(0, 0.122, -0.03, 0.105);
  inferior.lineTo(-W / 2, -H / 2 + 0.05);
  inferior.closePath();
  bolsillo.push(extruir(inferior, Z_INFERIOR));

  // ── solapa: malla flexible (fuera papel, dentro forro) ──
  const geoSolapa = new THREE.PlaneGeometry(W, HF, COLUMNAS, FILAS);
  geoSolapa.translate(0, -HF / 2, 0);
  const silueta = siluetaSolapa();
  const matSolapaFuera = matPapel.clone();
  matSolapaFuera.alphaMap = silueta;
  matSolapaFuera.alphaTest = 0.5;
  matSolapaFuera.side = THREE.FrontSide;
  const matSolapaDentro = matForro.clone();
  matSolapaDentro.alphaMap = silueta;
  matSolapaDentro.alphaTest = 0.5;
  matSolapaDentro.side = THREE.BackSide;
  // sombra de contacto de la solapa: su silueta desenfocada, algo desplazada lejos de la ventana
  const sombraSilueta = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    x.filter = "blur(5px)";
    x.drawImage(silueta.image as CanvasImageSource, 8, 6, 240, 240);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    return t;
  })();
  const matSombraSolapa = new THREE.MeshBasicMaterial({ color: "#3a2c1f", alphaMap: sombraSilueta, transparent: true, opacity: 0.2, depthWrite: false });
  const sombraSolapa = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.015, HF * 1.02), matSombraSolapa);
  sombraSolapa.position.set(0.008, H / 2 - (HF * 1.02) / 2 - 0.006, Z_SOLAPA - 0.0012);
  sobre.add(sombraSolapa);

  const solapa = new THREE.Group();
  solapa.position.set(0, H / 2, Z_SOLAPA);
  const solapaFuera = new THREE.Mesh(geoSolapa, matSolapaFuera);
  solapaFuera.castShadow = true;
  solapaFuera.receiveShadow = true;
  solapaFuera.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: silueta, alphaTest: 0.5 });
  const solapaDentro = new THREE.Mesh(geoSolapa, matSolapaDentro);
  solapaDentro.receiveShadow = true;
  solapa.add(solapaFuera, solapaDentro);
  sobre.add(solapa);

  // ── lacre ──
  const cera = await lacre(op.iniciales);
  const matCera = new THREE.MeshPhysicalMaterial({
    color: "#7d95ad",
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.45,
    sheen: 0.2,
    sheenColor: new THREE.Color("#dce7f1"),
    normalMap: cera.relieve,
    normalScale: new THREE.Vector2(0.9, 0.9),
    displacementMap: cera.alturas,
    displacementScale: 0.032,
    alphaMap: cera.recorte,
    alphaTest: 0.5,
  });
  const sello = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4, 128, 128), matCera);
  sello.castShadow = true;
  sello.receiveShadow = true;
  sello.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: cera.recorte, alphaTest: 0.5, displacementMap: cera.alturas, displacementScale: 0.032 });
  const soporteSello = new THREE.Group();
  soporteSello.add(sello);
  solapa.add(soporteSello);
  const D_SELLO = HF - 0.13;

  // ── estado físico ──
  const giro = new Muelle(0, 0, 22, 4.6); // ángulo de la solapa en su pliegue
  const sale = new Muelle(0, 0, 16, 7.2); // la tarjeta sale del bolsillo (0 → 1)
  const acerca = new Muelle(0, 0, 11, 6.4); // la tarjeta se acerca a la cámara (0 → 1)
  let presion = 0; // hundimiento del lacre al tocarlo
  let fase: FaseSobre3D = "cerrado";
  let lento = 1;
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // destino opcional de la tarjeta en pantalla (el sitio exacto de la tarjeta de la portada) y el
  // avance hacia él (0 → 1): la tarjeta 3D llega ahí y la de la página la releva sin moverse
  let objetivo: { cx: number; cy: number; h: number } | null = null;
  let hacia = 0;
  let acercamiento: { t: number; ms: number; fin: () => void } | null = null;
  let tiempoToque = -1;

  /** Dobla la solapa: cada fila gira un poco menos que el pliegue según la velocidad (la punta se queda atrás) */
  const posiciones = geoSolapa.attributes.position as THREE.BufferAttribute;
  const filasY = new Float32Array(FILAS + 1);
  const filasZ = new Float32Array(FILAS + 1);
  const filasAng = new Float32Array(FILAS + 1);
  function doblarSolapa() {
    const theta = giro.x;
    const retraso = THREE.MathUtils.clamp(giro.v * 0.085, -0.9, 0.9);
    const paso = HF / FILAS;
    let y = 0;
    let z = 0;
    for (let f = 0; f <= FILAS; f++) {
      const d = f / FILAS;
      // curvatura por inercia + una memoria leve del pliegue cuando está abierta
      const ang = theta - retraso * Math.pow(d, 1.6) - Math.sin(Math.min(theta, Math.PI)) * 0.06 * d;
      filasY[f] = y;
      filasZ[f] = z;
      filasAng[f] = ang;
      y += -Math.cos(ang) * paso;
      z += Math.sin(ang) * paso;
    }
    for (let f = 0; f <= FILAS; f++)
      for (let c = 0; c <= COLUMNAS; c++) {
        const i = f * (COLUMNAS + 1) + c;
        posiciones.setY(i, filasY[f]!);
        posiciones.setZ(i, filasZ[f]!);
      }
    posiciones.needsUpdate = true;
    geoSolapa.computeVertexNormals();
    geoSolapa.computeBoundingSphere();
    // el lacre sigue a la punta, sobre la cara exterior
    const fs = (D_SELLO / HF) * FILAS;
    const f0 = Math.floor(fs);
    const t = fs - f0;
    const yS = filasY[f0]! + (filasY[f0 + 1]! - filasY[f0]!) * t;
    const zS = filasZ[f0]! + (filasZ[f0 + 1]! - filasZ[f0]!) * t;
    const aS = filasAng[f0]! + (filasAng[f0 + 1]! - filasAng[f0]!) * t;
    soporteSello.position.set(0, yS + Math.sin(aS) * 0.0015, zS + Math.cos(aS) * 0.0015);
    // la solapa gira en sentido negativo sobre X (su punta sube hacia la cámara)
    soporteSello.rotation.x = -aS;
    sello.scale.z = 1 - presion * 0.35;
    matSombraSolapa.opacity = 0.2 * (1 - suave(0.02, 0.35, theta));
  }

  // posición de la tarjeta: sale rozando el bolsillo y se eleva para pasar sobre la solapa abierta
  const finalPos = new THREE.Vector3();
  const finalQuat = new THREE.Quaternion();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const quatSalida = new THREE.Quaternion();
  function colocarTarjeta() {
    const s = sale.x;
    const elevar = suave(0.3, 0.8, s);
    tarjeta.position.set(0, Y_TARJETA + s * (HC + 0.12), Z_TARJETA + elevar * 0.16);
    // al tirar de ella, el borde superior se levanta un poco
    tarjeta.rotation.set(0.18 * elevar * (1 - suave(0.85, 1, s)) + Math.sin(Math.PI * s) * 0.05, 0, 0);
    if (acerca.x > 0.0001) {
      // de la salida a la cámara (en coordenadas del mundo)
      tarjeta.updateMatrixWorld();
      tarjeta.getWorldPosition(tmpPos);
      tarjeta.getWorldQuaternion(quatSalida);
      const p = acerca.x;
      const pos = tmpPos.clone().lerp(finalPos, p);
      tmpQuat.copy(quatSalida).slerp(finalQuat, Math.min(1, p));
      // pasar de mundo a local del sobre
      const inv = new THREE.Matrix4().copy(sobre.matrixWorld).invert();
      tarjeta.position.copy(pos.applyMatrix4(inv));
      const qSobre = new THREE.Quaternion();
      sobre.getWorldQuaternion(qSobre);
      tarjeta.quaternion.copy(qSobre.invert().multiply(tmpQuat));
      // ya en la mano: respira con un vaivén lento y se inclina hacia el dedo o el ratón
      // (se aquieta del todo al llegar a su sitio en la portada)
      const vida = suave(0.6, 1, p) * (1 - hacia);
      vaiven.set(
        (Math.sin(tiempo * 0.7) * 0.035 - punteroSuave.y * 0.1) * vida,
        (Math.sin(tiempo * 0.5 + 1.3) * 0.05 + punteroSuave.x * 0.14) * vida,
        Math.sin(tiempo * 0.37) * 0.012 * vida,
      );
      tarjeta.quaternion.multiply(tmpQuat.setFromEuler(vaiven));
      tarjeta.position.z += Math.sin(tiempo * 0.9) * 0.01 * vida;
    }
  }
  const vaiven = new THREE.Euler();
  let tiempo = 0;

  // ── cámara: encuadre que acompaña a la apertura ──
  const puntero = new THREE.Vector2();
  const punteroSuave = new THREE.Vector2();
  let ancho = 1;
  let alto = 1;
  function encuadrar(dt: number) {
    const aspecto = ancho / alto;
    const progreso = Math.max(suave(0.2, Math.PI, giro.x) * 0.5, sale.x * 0.85);
    const horizontal = aspecto > 1;
    const objetivoY = THREE.MathUtils.lerp(horizontal ? -0.05 : -0.04, 1.0, progreso);
    const altoVisible = THREE.MathUtils.lerp(horizontal ? 3.3 : 2.9, 4.3, progreso);
    const anchoVisible = W * 1.5;
    const vfov = THREE.MathUtils.degToRad(camara.fov);
    const dist = Math.max(altoVisible / 2 / Math.tan(vfov / 2), anchoVisible / 2 / (Math.tan(vfov / 2) * aspecto));
    punteroSuave.lerp(puntero.clone().multiplyScalar(1 - hacia), Math.min(1, dt * 4));
    const inclinacion = 0.2; // mirada algo inclinada, como al sostener el móvil sobre la mesa
    camara.position.set(punteroSuave.x * 0.18, objetivoY - dist * Math.sin(inclinacion) - punteroSuave.y * 0.12, dist * Math.cos(inclinacion));
    camara.lookAt(0, objetivoY, 0);
    // destino de la tarjeta al acercarse: de frente a la cámara, ocupando ~78 % del alto
    const dTarjeta = (HC / 0.78) / 2 / Math.tan(vfov / 2);
    const dAncho = (WC / 0.86) / 2 / (Math.tan(vfov / 2) * aspecto);
    const d = Math.max(dTarjeta, dAncho);
    const frente = new THREE.Vector3(0, 0, -1).applyQuaternion(camara.quaternion);
    finalPos.copy(camara.position).addScaledVector(frente, d);
    finalQuat.copy(camara.quaternion);
    if (objetivo && hacia > 0) {
      // la misma tarjeta, a la distancia y el desplazamiento que la ponen en el rectángulo de la portada
      const t = Math.tan(vfov / 2);
      const D = (HC * alto) / (2 * t * objetivo.h);
      const medio = D * t;
      const dx = ((objetivo.cx - ancho / 2) / (alto / 2)) * medio;
      const dy = -((objetivo.cy - alto / 2) / (alto / 2)) * medio;
      const derecha = new THREE.Vector3(1, 0, 0).applyQuaternion(camara.quaternion);
      const arriba = new THREE.Vector3(0, 1, 0).applyQuaternion(camara.quaternion);
      destino.copy(camara.position).addScaledVector(frente, D).addScaledVector(derecha, dx).addScaledVector(arriba, dy);
      finalPos.lerp(destino, hacia);
    }
  }

  const destino = new THREE.Vector3();

  // ── interacción ──
  const raycaster = new THREE.Raycaster();
  const tocables = [sello, solapaFuera, ...bolsillo, trasera];
  function alTocar(ev: PointerEvent) {
    if (fase !== "cerrado") return;
    const r = canvas.getBoundingClientRect();
    const v = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(v, camara);
    if (raycaster.intersectObjects(tocables, false).length) abrir();
  }
  function alMover(ev: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    puntero.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  }
  canvas.addEventListener("pointerup", alTocar);
  canvas.addEventListener("pointermove", alMover);
  canvas.addEventListener("pointerleave", () => puntero.set(0, 0));

  function abrir() {
    if (fase !== "cerrado") return;
    try {
      op.onToque?.();
    } catch {
      // si la música falla, el sobre se abre igual
    }
    // movimiento reducido (también al tocar directamente el lienzo): la tarjeta aparece sin desplazamientos
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return mostrarAbierto();
    fase = "abriendo";
    op.onFase(fase);
    tiempoToque = 0;
  }

  function repetir() {
    objetivo = null;
    hacia = 0;
    matCara.color.setScalar(1);
    matCara.emissiveIntensity = 0;
    acercamiento = null;
    giro.x = giro.v = 0;
    giro.objetivo = 0;
    sale.x = sale.v = 0;
    sale.objetivo = 0;
    acerca.x = acerca.v = 0;
    acerca.objetivo = 0;
    presion = 0;
    tiempoToque = -1;
    fase = "cerrado";
    op.onFase(fase);
  }

  /** Movimiento reducido: estado final directo, sin desplazamientos */
  function mostrarAbierto() {
    giro.x = giro.objetivo = ABIERTA;
    sale.x = sale.objetivo = 1;
    acerca.x = acerca.objetivo = 1;
    giro.v = sale.v = acerca.v = 0;
    fase = "abierto";
    op.onFase(fase);
  }

  // ── bucle ──
  const reloj = new THREE.Clock();
  let marco = 0;
  let acumulado = 0;
  let cuadros = 0;
  function bucle() {
    marco = requestAnimationFrame(bucle);
    const dtReal = Math.min(reloj.getDelta(), 1 / 30);
    acumulado += dtReal;
    cuadros++;
    if (acumulado > 1) {
      op.onRendimiento?.(Math.round(cuadros / acumulado));
      acumulado = 0;
      cuadros = 0;
    }
    const dt = dtReal * lento;
    if (!quieto) tiempo += dtReal;
    if (fase === "abriendo") {
      tiempoToque += dt;
      // 1 · el lacre se hunde y se recupera
      presion = tiempoToque < 0.14 ? tiempoToque / 0.14 : Math.max(0, 1 - (tiempoToque - 0.14) / 0.12);
      if (tiempoToque > 0.16) giro.objetivo = ABIERTA;
      // 3 · la tarjeta sale cuando la solapa ya ha pasado la vertical
      if (giro.x > 2.1) sale.objetivo = 1;
      // 4 · y se acerca cuando ya está fuera
      if (sale.x > 0.96) acerca.objetivo = 1;
      // subpasos para que los muelles sean estables
      for (let i = 0; i < 4; i++) {
        giro.paso(dt / 4);
        sale.paso(dt / 4);
        acerca.paso(dt / 4);
      }
      if (acerca.objetivo === 1 && acerca.quieto && sale.quieto) {
        fase = "abierto";
        op.onFase(fase);
      }
    }
    if (acercamiento) {
      acercamiento.t = Math.min(1, acercamiento.t + (dt * 1000) / acercamiento.ms);
      // avance lento al principio y al final, como un travelling
      const e = acercamiento.t < 0.5 ? 4 * acercamiento.t ** 3 : 1 - (-2 * acercamiento.t + 2) ** 3 / 2;
      hacia = e;
      tarjeta.castShadow = e < 0.15;
      // al llegar a su sitio, la tarjeta deja de depender de la luz de la mesa y muestra sus colores
      // tal cual (como la tarjeta de la página que la releva): el relevo no cambia ningún tono
      const k = suave(0.35, 1, e);
      matCara.color.setScalar(1 - k);
      matCara.emissiveIntensity = k / renderer.toneMappingExposure;
      if (acercamiento.t >= 1) {
        const fin = acercamiento.fin;
        acercamiento = null;
        fin();
      }
    }
    encuadrar(dtReal);
    doblarSolapa();
    sobre.updateMatrixWorld();
    colocarTarjeta();
    renderer.render(escena, camara);
  }

  function redimensionar() {
    const r = canvas.getBoundingClientRect();
    ancho = Math.max(1, r.width);
    alto = Math.max(1, r.height);
    renderer.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(redimensionar);
  observador.observe(canvas);
  redimensionar();
  op.onFase("cerrado");
  bucle();

  return {
    abrir,
    repetir,
    mostrarAbierto,
    /**
     * Tras la apertura, la tarjeta (de frente, sin girar) viaja hasta ocupar exactamente `rect`
     * (px de la ventana): el sitio de la tarjeta en la portada. Se resuelve al llegar.
     */
    llevarA: (rect: { x: number; y: number; w: number; h: number }, ms: number) =>
      new Promise<void>((ok) => {
        const r = canvas.getBoundingClientRect();
        objetivo = { cx: rect.x - r.left + rect.w / 2, cy: rect.y - r.top + rect.h / 2, h: rect.h };
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || ms <= 0) {
          hacia = 1;
          ok();
          return;
        }
        acercamiento = { t: 0, ms, fin: ok };
      }),
    setLento: (v: boolean) => {
      lento = v ? 0.3 : 1;
    },
    destruir: () => {
      cancelAnimationFrame(marco);
      observador.disconnect();
      canvas.removeEventListener("pointerup", alTocar);
      canvas.removeEventListener("pointermove", alMover);
      renderer.dispose();
      pmrem.dispose();
    },
  };
}

export type Sobre3D = Awaited<ReturnType<typeof crearSobre3D>>;
