# Para pegar en GitHub (2 pasos de Sergio · 22-dic-2026)

Dos escrituras que **ninguna sesión de Claude Code puede hacer**, ni la de la nube ni la del PC: el guardia de
comandos (`.claude/hooks/guardia-comandos.mjs`) deja la API de GitHub en solo lectura y solo permite tres escrituras
(abrir el PR a `dev`, poner la etiqueta `revision-responsable` y reemplazar el texto de un PR). Probado el 22-dic-2026,
los tres intentos murieron en el guardia:

- editar el cuerpo del issue 119 (`PATCH .../issues/119`) → «la API de GitHub es solo lectura aquí (método PATCH)»
- crear el issue de la tanda D (`POST .../issues`) → «la API de GitHub es solo lectura aquí (método POST)»
- poner la etiqueta de disparo (`POST .../issues/119/labels`) → «la API de GitHub es solo lectura aquí (método POST)»

Se hace desde la **web de GitHub o la app del celular**, o desde una terminal normal fuera de Claude Code. Son dos
minutos: copiar y pegar.

---

## Paso 1 · Responder el issue #119 (el aviso de Supabase)

El issue está bloqueado esperando tu decisión: si el flujo de n8n puede llevar un IF que mire la respuesta de
`/api/salud`, o si el aviso sale solo cuando la llamada falla. **La respuesta ya está decidida y verificada: opción B,
sin IF** (el análisis completo está arriba del cuerpo del PR #121).

En `https://github.com/smorales-ia/sitio_embudo_venta/issues/119` → botón «...» arriba a la derecha del cuerpo →
**Edit** → anda al final, debajo del `## Respuestas` que ya está, y pega esto. **No borres nada de lo que ya tiene.**

```markdown
**Decisión: opción B, sin IF.** El flujo no lleva ningún nodo IF, Switch ni Filter. El aviso sale por la salida de error del nodo HTTP (`onError: continueErrorOutput`), tal como ya está armado en `n8n/workflows/pruebas/supabase-despierto.json`. RN-15 y el innegociable 5 quedan como están: no se toca la Spec, ni `src/lib/n8n-sin-negocio.test.ts`, ni la skill `plataforma-automatizacion`.

Retiren de las Notas la «excepción justificada al innegociable 5»: no hace falta ninguna excepción.

**Por qué basta sin IF:** `GET /api/salud` ya responde **503** cuando Supabase no contesta (`src/app/api/salud/route.ts`), así que el nodo HTTP falla por sí solo y el correo sale por la rama de error. Distinguir éxito de error es el código HTTP, no una regla de negocio, así que n8n no está decidiendo nada. El nodo ya trae `retryOnFail` con 3 intentos y 5 s de espera, que es lo que evita avisos falsos.

**Corrección al alcance (esto sí toca la app):** hoy, si faltan `SUPABASE_URL` o `SUPABASE_SECRET_KEY`, `leerConfigSupabase` devuelve `null` y `/api/salud` responde `{"ok":true,"supabase":"sin_configurar"}` con **200**. Con eso el aviso no saldría: es el mismo silencio que motivó este issue. Cambien ese caso para que también responda **503**, con su prueba. Esto reemplaza al «No se toca /api/salud ni código de la app» de las Notas.

**La hora del chequeo:** 8:00 de Chile, la del modelo. El brain queda al día con esa hora.
```

### Y después, el desbloqueo (lo corre una sesión, no vos)

La tarea sigue en `bloqueada` hasta que alguien la desbloquee en su rama. **Primero el texto en el issue, después
esto**, nunca al revés: la etapa de recepción relee el issue cada vez, así que desbloquear antes la vuelve a bloquear
y gasta uno de los 3 desbloqueos que admite una tarea (`MAX_DESBLOQUEOS` en `scripts/fabrica/estado.mjs`).

El comando es `node scripts/fabrica/estado.mjs desbloquear 119 "<qué se arregló>"` sobre la rama
`fabrica/119-chequeo-salud-supabase-n8n`, y después commitear y subir ese cambio a esa misma rama. **No cierres el
PR #121** (cerrarlo borra lo avanzado) **ni lo mergees**.

---

## Paso 2 · Crear el issue de la tanda D

En `https://github.com/smorales-ia/sitio_embudo_venta/issues/new`.

**Título** (exacto):

```
Tanda: escritura D · cierre en línea (contrato embudo → SaaS)
```

**Cuerpo:**

```markdown
Requisitos: RF-54, RF-55, RN-21

Orden sugerido (opcional): 1 el token `l` del enlace al SaaS en `src/lib/enlaces-saas.ts` (RF-54) · 2 `POST /api/conversion` firmado, idempotente, con etapas y salida al CRM (RF-55, RN-21) · integración

Notas (opcional): **RF-56 y RN-22 ya están construidos y en producción** (issue #106, PR #107, publicado el 22-dic-2026): `/escritura/videos` existe y el desvío provisorio de `/escritura/videos` ya se retiró de `next.config.ts`. NO los vuelvas a construir ni vuelvas a poner el desvío. La Spec §6.8 todavía los marca «pendiente»: corrige ese estado, no la página.

De RF-54 ya está hecha la parte anónima: `src/lib/enlaces-saas.ts` arma la URL del SaaS con los UTM y lo usan la landing, el descarte, `/escritura/gracias`, los correos SE y `src/lib/ofertas/escritura.ts`. Falta solo el token `l`: agregar `"saas"` a `USOS_TOKEN` de `src/lib/email/token.ts` y firmar `lead.id` con ese uso, como ya se hace con `agendar` y `baja`. Nunca el email ni el nombre en la URL.

La tabla `conversiones` ya existe y está aplicada en producción desde el 16-dic-2026 (`supabase/migrations/20261214120000_embudo_escritura.sql`): esta tanda no necesita migración nueva ni toca la base.

Para buscar el lead por email cuando no venga token, usa la función `lead_por_email` que ya existe (`supabase/migrations/20261216120000_lead_por_email.sql`).

Ojo con la tolerancia de tiempo: `TOLERANCIA_FIRMA_S` de `src/lib/firma.ts` son 180 s y RF-55 pide 5 minutos para esta ruta. Parametrízala para esta ruta en vez de cambiar la constante compartida, que la usan Calendly y n8n.

`CONVERSION_HMAC_SECRET` es un secreto nuevo (RNF-07): solo variables del servidor, nunca en el repo ni en los tests (usa un valor de prueba generado en el test). Sergio lo pone en Railway production; déjalo escrito como paso suyo.

Diseño en docs/embudo-escritura/01-diseno-construccion.md §9 y §10. El embudo nunca cobra ni crea cuentas: solo el enlace de entrada y el webhook de conversión. La etiqueta de Google Ads NO se construye (TBD-19). El lado del SaaS se construye en smorales-ia/SASS con su propio issue.

## Respuestas
```

**Y antes de crear, la etiqueta:** en «Labels», a la derecha, elige **`fabrica`**. Esa es la que dispara la rutina;
sin ella el issue queda ahí quieto.

> **Ojo:** este cuerpo está recortado a propósito. El que figura en
> [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md) §5 incluye además RF-56 y RN-22, que ya están en
> producción; si usas aquel, la fábrica rehace la página de videos desde cero y repone un desvío ya retirado. Usa el
> de arriba tal cual.
