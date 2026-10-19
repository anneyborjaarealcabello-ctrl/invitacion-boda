# Plan de mejora del catálogo (D-6)

> Fecha: 19/10/2026 · Base: commit `cca3d3a` · **Propuesta; D-6 sigue abierta.**
> Principio: subir la calidad visual **sin romper** RF-03 (un solo `InvitationDoc` para todas las plantillas), la accesibilidad (AA) ni el rendimiento medido. No se copia ningún diseño, texto, ilustración ni asset de la competencia; las referencias se usan solo para identificar *tipos* de recursos (fotografía, ilustración, apertura), nunca su forma concreta.

## 1. Diagnóstico del catálogo actual (verificado en código)

| Aspecto | Estado | Límite |
|---|---|---|
| Composiciones | 4 (`dev-*`) × 2 paletas = 8 diseños | Marcados como datos de desarrollo |
| Layouts de portada | `centered`, `framed`, `arch`, `split` | Solo afectan a la portada |
| Ornamentos | SVG `line`, `sprig`, `wave`, `star` | Trazos simples, sin ilustración |
| Tipografía | Lista cerrada de 7 familias OFL, auto-alojadas, mayoritariamente peso 400 (INC-13) | Poca jerarquía (sin 600/700, cursivas parciales) |
| Color | Tokens por paleta; acento solo en SVG/bordes (contraste AA) | Paletas muy contenidas |
| Fotos | No hay subida; portada sin imagen | Mayor diferencia frente a competidores (auditoría §4) |
| Secciones | Mismo estilo para todas dentro de una plantilla | Ritmo visual plano en invitaciones largas |
| Vista previa | Renderizador real en tarjetas (bien) | Datos de ejemplo poco evocadores |
| Rendimiento | Galería 328 ms (desktop) / 385 ms (móvil CPU×4), 9 fuentes 207 kB | Margen limitado si se añaden fuentes |

## 2. Ejes de mejora

| Eje | Objetivo | Medida de éxito |
|---|---|---|
| Estética | Que cada diseño parezca terminado, no un esqueleto | Evaluación con 5–8 parejas: ≥ 70 % elegiría al menos uno sin cambios |
| Variedad de composición | Diseños distinguibles a tamaño miniatura | Ningún par de diseños confundible en una prueba de 5 s |
| Tipografía | Jerarquía (título/subtítulo/cuerpo) y pares probados | Pesos 400/600 + cursiva donde se use; tamaño total de fuentes ≤ presupuesto (§5) |
| Paletas | 4–6 paletas por composición, todas AA | Test de contraste automatizado por paleta |
| Móvil | Lectura cómoda a 360–390 px | e2e en Pixel 7 y 375×667; sin texto < 14 px de cuerpo |
| Personalización | La pareja cambia color/tipografía sin romper el diseño | Combinaciones válidas por construcción (listas cerradas) |
| Coherencia | Todas las secciones respetan el lenguaje de la plantilla | Revisión visual con capturas de las 11 secciones por plantilla |
| Calidad de vista previa | Datos de ejemplo verosímiles y foto de muestra con licencia | Miniaturas con portada completa sin recortes raros |

## 3. Mejoras dentro del motor actual (sin cambio de arquitectura)

Afectan solo a `packages/templates` (datos y tokens) y al renderizador; el esquema `InvitationDoc` no cambia.

| # | Mejora | Esfuerzo | Riesgo | Prioridad |
|---|---|---|---|---|
| E-1 | Más paletas por composición (de 2 a 4–6), con test de contraste AA automático | Bajo | Bajo | P1 |
| E-2 | Pares tipográficos curados (título + cuerpo) y pesos 600/700 + cursivas que falten (cierra INC-13) | Bajo | Peso de fuentes → presupuesto §5 | P1 |
| E-3 | Variantes de ritmo por sección (fondo alterno, separadores, alineación) definidas como tokens de plantilla | Medio | Coherencia | P1 |
| E-4 | Más layouts de portada (p. ej. tipográfico a sangre, marco doble, portada con foto) | Medio | Cada layout × móvil × a11y | P1 |
| E-5 | Más ornamentos SVG originales, con grosor y escala por token | Medio | Diseño propio necesario | P2 |
| E-6 | Datos de ejemplo de la vista previa más realistas (horarios, lugares y texto creíbles, ficticios) | Bajo | — | P1 |
| E-7 | Retirar el prefijo `dev-` y los datos de desarrollo solo cuando D-6 esté aprobada (los ids actuales se migran por tabla de alias, no se reutilizan) | Bajo | Invitaciones existentes con `templateId` antiguo | Al cerrar D-6 |

## 4. Cambios de arquitectura (requieren decisión y fase propia)

| # | Cambio | Qué implica | Depende de | Prioridad |
|---|---|---|---|---|
| A-1 | **Foto de portada y galería** | Subida, `Asset`, procesado (redimensionar, WebP/AVIF, eliminar EXIF/GPS), almacenamiento (D-10), moderación mínima | D-10, C-4 | P1 (Fase 4/5) |
| A-2 | Capas de ilustración/acuarela por plantilla | Assets raster/SVG por plantilla, pipeline de optimización, licencias propias o de stock con licencia comercial verificada | Presupuesto de diseño | P2 |
| A-3 | Apertura animada (sobre/telón) | Componente en la página pública (Fase 8, F-120) con alternativa `prefers-reduced-motion` y "saltar" | Fase 8 | P2 |
| A-4 | Componentes de sección específicos por plantilla | Rompe la uniformidad del renderizador; solo si E-3 no basta. Mantener el mismo `InvitationDoc` | Evaluación tras E-3 | P3 |
| A-5 | Flujo de diseñador (alta de plantillas sin desplegar código) | Formato declarativo validado (Zod) + revisión + pruebas visuales | Volumen de catálogo | P3 |

## 5. Salvaguardas (no negociables)

- **RF-03**: cualquier diseño renderiza cualquier `InvitationDoc` válido; test que recorre todas las plantillas × un documento máximo y uno mínimo.
- **Accesibilidad**: texto con contraste AA en todas las paletas (test), `axe` 0 violaciones en galería y página pública.
- **Rendimiento**: presupuesto de fuentes en la galería ≤ 300 kB y galería ≤ 500 ms en móvil CPU×4 (hoy 207 kB / 385 ms); página pública LCP móvil < 2,5 s. Carga diferida de fuentes por plantilla si el catálogo crece.
- **Licencias**: solo OFL o licencia comercial verificada; registro de licencia por asset.
- **Originalidad**: diseños propios; nada calcado de competidores.
- **Regresión visual**: capturas por plantilla (Playwright) como referencia en CI antes de ampliar el catálogo.

## 6. Proceso propuesto

1. **Brief visual** (estilos objetivo por mercado: clásico, minimalista, floral, rústico, moderno…) — decisión del propietario, sin copiar.
2. **Diseño** de 6–10 composiciones (propio o diseñador contratado; D-6).
3. **Implementación** E-1…E-6 + A-1, con las salvaguardas de §5.
4. **Prueba con parejas** (5–8) de miniaturas y vista completa.
5. **Aprobación D-6** y retirada de `dev-*` (E-7).

Puede avanzar **en paralelo** a las Fases 4–9: E-1, E-2 y E-6 no tocan el editor; E-3/E-4 conviene hacerlas después de la Fase 5 (cuando las secciones son editables) para revisarlas con contenido real. Objetivo: catálogo comercial antes de la beta abierta.
