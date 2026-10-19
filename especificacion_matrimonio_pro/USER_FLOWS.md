# USER_FLOWS.md — Flujos de usuario

Convenciones: `[V]` verificado, `[O]` observado en DOM/código/marketing, `[I]` inferido. Los nombres de pantalla coinciden con UI_UX_SPEC.md (S-xx).

---

## Flujo 1 — Primera visita → diseño elegido (pareja, sin cuenta)

```
S-01 Landing ──"Crear nuestra invitación"──▶ S-02 Carga (%)
   ──▶ S-03 Wizard
        1. ¿Cómo se llaman?  [Nombre1] & [Nombre2]  → Continuar
        2. ¿Cuándo es el gran día? [fecha] → Continuar | "Todavía no tenemos fecha"
        3. ¿Cómo imaginan su boda? [8 estilos] → "Ver sus diseños ✨" | "Todavía no lo sabemos"
   ──▶ S-04 Reveal: 1 diseño completo personalizado, deslizable
        ├─ "Me gusta este diseño 🤍" ──▶ S-06 Editor
        ├─ "Quiero ver otro ♥" ──▶ S-04 (siguiente propuesta)
        └─ "Ver los +50 diseños" ──▶ S-05 Galería
   S-05 Galería: filtros (categoría/color/favoritos), vistas (mosaico/carrusel/compacto),
        "cargar más", tarjeta ──▶ S-06 Editor con esa plantilla
```

Ejemplo verificable [V]: nombres "Lucía" y "Tomás", fecha 18/09/2027 → todas las tarjetas muestran "L & T" o "Lucía & Tomás" y "18 · 09 · 2027". Al tocar la plantilla "Bordado" el editor abre la portada con "Lucía & Tomás · 18 · 09 · 2027 · Lago de Como · Italia" (el lugar es contenido por defecto de la plantilla).

Estados alternativos:

- **Borrador previo en el navegador** → modal S-15 "Encontramos la invitación de X & Y…" → *Seguir donde la dejamos* (abre S-06 con el borrador) | *Empezar de nuevo* (borra el borrador local, conserva nombres). [V]
- **Usuario ya cliente** → "¿Ya tienen su invitación? Entrar a su panel" → S-20 Login. [V]
- **Ningún diseño gusta** → bloque "¿Ninguno es el suyo?" → modal S-16 Diseño a medida. [V]

## Flujo 2 — Edición de la invitación

```
S-06 Editor
 ├─ (primera vez) Tour 4 pasos: Su invitación → Las secciones → Sin miedo (deshacer) → Cuando quieran (Ver resultado)
 ├─ Tocar texto en la preview → edición in-place + barra (B, I, A−, %, A+, alineación) → clic fuera = commit (habilita Deshacer)
 ├─ Panel Secciones:
 │     ├─ Globales: Música · Tipografía · Colores · Animación de entrada  → ✎ → S-07 Hoja de edición
 │     ├─ Portada (fija) → ✎
 │     └─ 17 secciones: [▲▼] [toggle] [✎]
 ├─ S-07 Hoja de edición de sección: formulario + "🎨 Colores y fondo de esta sección" → Cancelar | Aplicar cambios ✓
 ├─ Checklist 0/6 → clic en ítem abre su sección
 ├─ Deshacer / Rehacer
 ├─ "Cambiar plantilla" → S-05 (conserva datos)
 └─ "Ver resultado" → S-08
```

Ejemplos verificables:

| # | Entrada / acción | Resultado esperado | Evidencia |
|---|---|---|---|
| E2.1 | Tocar "Lucía" en portada, escribir "X", clic fuera | Portada muestra "LucíaX"; botón Deshacer habilitado | [V] |
| E2.2 | Clic en Deshacer | Vuelve a "Lucía"; Rehacer habilitado | [V] |
| E2.3 | ✎ Música → elegir "— Sin música —" → Cancelar | No cambia nada | [V] (Cancelar) |
| E2.4 | Apagar toggle "Fiesta" | La sección desaparece de la preview y aparece toast "Sección apagada… Abrir Secciones" | [O] |
| E2.5 | ▲ en "Cuenta regresiva" | Se mueve una posición arriba en `secciones[]` y en la preview | [I] |
| E2.6 | Agenda la fecha con fecha 26/06/0027 | Texto "Ahora mismo se agenda: 0027-06-26 18:00" (bug a no replicar: validar año) | [V] |

## Flujo 3 — Vista previa y "Muéstrale a tu pareja"

```
S-08 Resultado (marca de agua) ─ tocar sobre → abre ─ música opcional
   ├─ ← volver al editor
   ├─ "Muéstrale a tu pareja" → S-09 modal "¿Les guardamos el diseño?"
   │      ├─ email + "Guardar y compartir →" → guardar.php → navigator.share(texto + URL preview)
   │      └─ "Ahora no, solo compartir" → navigator.share(...) (o fallback copiar/WhatsApp [I])
   └─ "Publicar invitación" → S-10
```

Texto de compartir (ES): *"Mira cómo va quedando nuestra invitación de boda 🤍 {url}"* (localizado en IT/PT/EN). [O]

## Flujo 4 — Publicación y pago

```
S-10 "ÚLTIMO PASO · ¿Adónde les mandamos su invitación?"
   email* · prefijo país + WhatsApp (opc.) · ☐ Privacidad* · ☐ Inicio inmediato / pierdo desistimiento* · ☐ Novedades
   "Continuar →" (deshabilitado hasta email válido + 2 casillas)
      └─▶ guardarBorrador() → POST /motor/guardar.php → {slug, clave, link, link_edicion, estado, ediciones_restantes, ilimitadas}
S-11 Pago "Su invitación está lista 🤍"
   precio (tachado + actual) · beneficios · reseñas · "Volver a ver su invitación 👁"
   código de descuento → POST codigo.php
   ☐ Necesitamos factura → nombre, dirección, CF (IT), P.IVA/CUIT/NIF, SDI/PEC
   "🔒 Pagar y recibir el link →" (Stripe | MercadoPago) · "o pagar con PayPal"
   errores de tarjeta → ayuda WhatsApp / PayPal
   "← Volver a editar antes de pagar"
      └─▶ checkout → confirmar-pago.php
S-12 "🎉 ¡Su invitación está en línea!"
   link + Copiar · Compartir por WhatsApp · Recibe el link en tu WhatsApp
   upsell dominio (dominio.php → "Reservar mi dominio" → dominio-pedido.php)
   link privado de edición (+ por email) · aviso: acceso al panel enviado por email
```

Validaciones verificadas [V]: con email "prueba-invalida" y ambas casillas marcadas, el botón "Continuar" permanece `disabled` (input `type=email` inválido).

## Flujo 5 — Invitado abre la invitación

```
Link (WhatsApp) ─▶ Pantalla monograma "Toca para abrir"
   ─▶ Sobre lacrado/puertas (tocar) ─▶ [video intro opcional]
   ─▶ Modal música: "Entrar con música" | "Entrar en silencio"  (o autoplay si la pareja lo configuró)
   ─▶ Invitación: navbar ☰ + secciones activas en orden
        ├─ Cuenta regresiva en vivo (variante: raspar para revelar fecha)
        ├─ Mapas: "Cómo llegar" / "Abrir en Google Maps ↗"
        ├─ Regalo: Copiar datos · "Regalar esto" → aviso {nombre*, mensaje, ☑ transferencia hecha*}
        ├─ Playlist: nombre + canción → playlist.php
        ├─ Agendar en calendario
        └─ RSVP → enviar.php → mensaje de éxito / WhatsApp prellenado
```

Ejemplo con la demo pública `/motor/demo.php` [V]: "Alma & Ricardo", ceremonia 16:30 Capilla…, 6 regalos simbólicos ("Una cena romántica…", "Monto libre"), RSVP con "Sí, ahí estaré / Lamentablemente no puedo", "Por favor confirma antes del 24 de marzo".

### Variantes del RSVP

| Canal configurado | Comportamiento | Evidencia |
|---|---|---|
| Correo | POST `/enviar.php`; la pareja recibe email; registro en panel; si el invitado dejó email recibe confirmación con botón de calendario | [O] |
| WhatsApp | Se registra en panel con `sendBeacon` (origen "whatsapp") y se abre `wa.me` con el mensaje formateado `Etiqueta: valor` por línea | [O] |
| Honeypot `website` relleno | Rechazo silencioso [I] | [O] campo |

## Flujo 6 — Panel privado (NA, reconstruido)

```
S-20 Login (email + clave) ──▶ S-21 Panel
   resumen (días, confirmados, estado, link) · confirmaciones (filtros, Excel) · links por invitado
   regalos avisados · fotos de invitados (activar, QR, ZIP) · playlist · mesas (add-on) · textos email · editar invitación
S-20 "¿Olvidaron su clave?" → email → nueva clave/enlace [I]
```

## Flujo 7 — Diseño a medida

```
Galería "Quiero el diseño a medida →" ─▶ S-16 modal estilos (multi) ─▶ "Quiero mi invitación a medida →"
   ─▶ lead (amedida.php) / WhatsApp ─▶ seña 57 € (30 %) ─▶ propuesta 24–72 h
   ─▶ ¿gusta? sí → iteración → plantilla privada (aparece en catálogo solo para ellos, `priv:true`) → saldo 133 € al publicar
            no  → reembolso 100 % de la seña (respondiendo al email de la propuesta)
```

## Flujo 8 — Partner

```
/partners/ → registro (nombre, email, WhatsApp, opcionales) → link con ?ref=<codigo>
Pareja entra con ?ref → mp_ref (90 días) → guardar.php incluye partner_ref → pago → comisión US$ 12 → resumen + pago mensual
```

## Flujo 9 — Ciclo de vida de una invitación

```
[borrador local] --email--> [borrador servidor] --pago--> [publicada] --fecha evento + 30 d--> fotos invitados borradas
        |                         |                                   --fecha evento + 12 meses--> [archivada/offline]
        └-- abandono --> eliminado tras "breve periodo" (no especificado)
```
