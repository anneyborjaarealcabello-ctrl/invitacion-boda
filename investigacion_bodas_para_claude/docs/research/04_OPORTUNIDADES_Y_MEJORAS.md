# 04 OPORTUNIDADES Y MEJORAS

> Documento reorganizado a partir del informe recuperado, NO el archivo original. Auditoría de código referida a 99232bf; validar nuevamente 3693491.

## Mejoras prioritarias y criterios de aceptación

| Prioridad | Mejora | Esfuerzo | Dependencias | Motivo / test de aceptación |
|---|---|---:|---|---|
| **P0** | Auditoría independiente de `99232bf` | Bajo | Acceso real al repo | Auth, editKey, verificación, transacciones, migraciones y tests revisados por código, no por resumen |
| **P0** | Política de privacidad + matriz de retención | Medio | D-3/legal | Prod no arranca sin política; borradores, RSVP, logs y tokens tienen TTL/retención documentada; delete/export probado |
| **P0** | Rate limit distribuido/trusted proxy | Medio | D-10 | Dos instancias comparten límites; headers falsos no permiten evadir IP; email/destinatario siguen limitados |
| **P0** | WCAG 2.2 AA como quality gate | Medio | UI estable | axe + keyboard + focus + zoom + targets + screen-reader manual sin blockers |
| **P1** | Editor estructurado + live preview | Alto | template-engine | Todo cambio se refleja en preview; cambiar template conserva `InvitationDoc`; undo/conflictos definidos |
| **P1** | Publicación real | Alto | editor, storage | URL pública estable; preview = publicación; `editKey` nunca aparece en HTML, analytics ni referrer |
| **P1** | RSVP móvil sin cuenta | Alto | publicación, RSVP DB | party/acompañantes/dieta/preguntas; respuesta idempotente; no enumeration; <60 s en test UX |
| **P1** | Guest list import/export | Medio | RSVP | CSV/XLSX con preview, validación, dedupe, households y export reversible |
| **P1** | Recordatorios y comunicación | Medio | email prod | segmento “sin respuesta”; idempotencia; logs; unsubscribe/legitimación según mensaje |
| **P1** | Catálogo comercial | Alto de diseño | D-6 | 8–12 familias o 4 excepcionalmente fuertes; responsive, contraste AA y variantes útiles |
| **P1** | WhatsApp + QR | Bajo | publicación | URL compartida no contiene secretos; QR reproducible; funciona sin login/app |
| **P1** | Performance budgets | Bajo/medio | render público | LCP/INP/CLS definidos y medidos; imágenes responsive; no regresión en CI |
| **P2** | Multi-evento y visibilidad por grupo | Alto | guest groups | un invitado solo ve eventos que le corresponden; tests de aislamiento |
| **P2** | Idioma por invitado | Medio/alto | i18n | es/en primero; emails, web y RSVP mantienen idioma; fallback documentado |
| **P2** | Tracking de apertura/RSVP | Medio | mail/analytics | funnel sin recopilar PII innecesaria; consentimiento/base jurídica revisados |
| **P2** | Intro/sobre animado accesible | Medio | templates | skip disponible, `prefers-reduced-motion`, no degrada métricas |
| **P2** | Galería de invitados con QR | Alto | storage D-10 | upload móvil, límites MIME/tamaño, auth/ownership, retención y descarga |
| **P3** | Seating/transporte/hoteles avanzados | Alto | guest model | Solo después de uso real del RSVP |
| **P3** | App nativa | Muy alto | PMF | No desarrollar salvo evidencia cuantitativa de necesidad |
| **P3** | Registry/fondos | Muy alto | legal/pagos | No antes de PMF; aumenta mucho superficie financiera |
| **P3** | IA de planning/contenido | Medio/alto | métricas/guardrails | Opt-in, coste controlado y sin presentar invenciones como datos |

Hay tres conclusiones especialmente importantes detrás de esta priorización.

Primero, **WhatsApp/QR vale más para nuestro segmento que una app nativa** en el corto plazo. YesLovey pone explícitamente el enlace de WhatsApp en su propuesta y WataBoda ha tenido que cuidar la fricción de acceso móvil. Segundo, **el RSVP necesita ser una capacidad operativa, no solo un formulario**. Greenvelope combina respuesta con reminders y tracking; Zola la combina con guest list, meals y export; Bodas.net con la lista central; WataBoda con alergias, transporte y Excel. Tercero, **el multilingüe puede ser un diferenciador real para Europa**, pero no necesita convertirse ahora en 13 idiomas. Say I do demuestra la demanda; nuestra estrategia razonable sería primero perfeccionar es/en y diseñar el modelo “idioma de invitación/idioma por invitado” para poder escalar sin reescribir. ## Roadmap recomendado y decisión sobre la Fase 3

```mermaid
timeline
    title Roadmap competitivo recomendado
    Ahora : Gate P0 corto
          : Auditoría real de 99232bf
          : Privacidad y retención
          : Rate limit de producción
          : WCAG 2.2 AA baseline
    Fase 3 : Editor estructurado
           : Preview en tiempo real
           : Catálogo comercial
           : Render público responsive
    Núcleo MVP : Publicar
               : WhatsApp y QR
               : RSVP móvil sin cuenta
               : Guest list import/export
               : Recordatorios
    Antes de cobrar : D-4 y D-5
                    : Stripe
                    : Email de producción
                    : Legal y observabilidad
                    : Performance budgets
    Diferenciación : Multi-evento
                   : Visibilidad por grupo
                   : Idioma por invitado
                   : Analytics RSVP
                   : Animación accesible
    Post-MVP : Galería QR
             : Custom domains
             : Seating/transporte/hoteles
             : Planner B2B o IA solo con demanda
```

**Decisión recomendada: comenzar la Fase 3, pero no exactamente “a ciegas”.**

No veo evidencia que justifique introducir una nueva fase enorme entre las Fases 2 y 3. Sí veo cuatro gates P0 que deben quedar resueltos o explícitamente planificados: auditoría de código, política/retención, rate limiting de producción y accesibilidad sistemática.

Después:

**Si `docs/ARQUITECTURA_Y_PLAN.md` define la Fase 3 como editor, render de plantilla, preview o una capacidad directamente relacionada con producir la invitación final, debería seguir adelante.** La investigación valida esa dirección.

**Si la Fase 3 prioriza una función periférica antes de que una pareja pueda terminar, publicar y compartir su invitación, recomiendo ajustar el orden**, no aumentar el alcance.

No adelantaría seating, app nativa, marketplace, registry, IA, hoteles o CRM de wedding planners. WataBoda y los grandes ecosistemas demuestran que esas funciones pueden crear valor, pero también evidencian que pertenecen a una fase de expansión, no al corazón mínimo que tenemos que ganar. También mantendría **D-4 a D-9 como provisionales**, tal como se ha acordado. La investigación no justifica cerrar unilateralmente esos puntos. Sí aporta señales:

**D-4:** UE/EUR + LatAm/USD es técnicamente razonable, pero implica fiscalidad, términos y proveedor de pago.

**D-5:** priorizar precio total transparente. La competencia directa va desde ~59 € de YesLovey —con la inconsistencia indicada— hasta 129–169 € de WataBoda, mientras WedSites utiliza $39/$99/$199. No recomiendo elegir un precio simplemente tomando la media. **D-6:** 4 composiciones × 2 paletas sirve como base técnica, no necesariamente como catálogo comercial.

**D-7:** YouTube-only reduce almacenamiento y complejidad, pero cualquier reproducción debe respetar restricciones del navegador y `prefers-reduced-motion`/control del usuario.

**D-8:** 30 días puede ser razonable para borradores, pero el RGPD aconseja diseñar retención por finalidad; un borrador anónimo no tiene por qué tener el mismo TTL que una invitación publicada, un RSVP o un audit log. **D-9:** mantener magic links; la auditoría debe confirmar consumo atómico, TTL, cookies y redirects.

