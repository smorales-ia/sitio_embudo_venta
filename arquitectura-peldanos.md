# Arquitectura del embudo de iapro por peldaños

Embudo de captación para la Oferta 1 (Diagnóstico) de iapro. Los tres peldaños corren sobre la misma app Next.js en Railway; cada uno añade piezas al anterior.

Referencia funcional: el embudo de `go.institutowebinar.com/empezar`. Se replica la estructura y el funcionamiento, no sus textos, vídeos, logos ni código.

| | Peldaño 1: MVP | Peldaño 2: embudo propio | Peldaño 3: optimización |
|---|---|---|---|
| Objetivo | Recibir diagnósticos agendados y leads en HubSpot | Controlar la agenda y medir cada paso | Subir la conversión y sumar el vídeo de ventas |
| Agenda | Widget de Calendly incrustado | Calendario propio con la API de Calendly | Igual, con variantes A/B |
| Lead a HubSpot | Directo desde el endpoint | A través de N8N | Igual |
| Piezas nuevas del Core | Supabase, Doppler, Sentry | N8N, Upstash | Ninguna |

---

## Peldaño 1: MVP

### Diagrama

```mermaid
flowchart TD
    V["Navegador del visitante"]

    subgraph APP["App Next.js en Railway (go.iapro.cl)"]
        P1["/empezar<br/>formulario por pasos"]
        P2["Pantallas de descarte"]
        P3["Paso de hora<br/>widget de Calendly"]
        P4["/gracias<br/>video de YouTube y logos"]
        P5["/legal/privacidad<br/>/legal/cookies"]
        E1["POST /api/lead"]
    end

    subgraph CORE["Core Platform"]
        SB[("Supabase<br/>tabla leads")]
        DP["Doppler<br/>secretos"]
        SE["Sentry<br/>errores"]
    end

    HS["HubSpot<br/>contactos"]
    CA["Calendly<br/>Diagnostico Gratuito iapro"]
    GC["Calendario y videollamada<br/>del anfitrion"]
    MD["Medicion<br/>GA4 y Meta Pixel"]
    YT["YouTube"]

    V --> P1
    P1 --> E1
    P1 --> P2
    P1 --> P3
    P3 --> P4
    E1 --> SB
    E1 --> HS
    P3 --> CA
    CA --> GC
    GC -->|"invitacion por correo"| V
    P4 --> YT
    V --> MD
    DP -.-> APP
    APP -.-> SE
```

### Componentes

| Pieza | Función |
|---|---|
| `/empezar` | Titular, subtítulo, etiquetas de público y formulario: datos de contacto y 4 preguntas |
| Descarte | Pantallas "no es para ti" y "todavía no es el momento", resueltas en el navegador |
| `POST /api/lead` | Guarda el lead en Supabase al terminar el primer paso y lo crea en HubSpot |
| Widget de Calendly | Reserva sobre el evento existente, precargado con nombre y email |
| `/gracias` | Vídeo previo a la llamada y logos de clientes; dispara el evento `Schedule` |
| Legales y consentimiento | Privacidad, cookies, banner y casilla aparte para email marketing |
| Campo trampa | Protección básica contra spam |

### Requisitos previos

- Textos, logo, colores y regla de descarte.
- Vídeo previo a la llamada y logos de clientes.
- Textos legales.
- IDs de GA4 y Meta Pixel.
- Cuentas de Doppler y Sentry.
- Proyecto de producción en Supabase.
- Clave de HubSpot.
- Calendly conectado a un calendario con videollamada.

---

## Peldaño 2: embudo propio

### Diagrama

```mermaid
flowchart TD
    V["Navegador del visitante<br/>UTM guardados 30 dias"]

    subgraph APP["App Next.js en Railway"]
        P1["/empezar<br/>formulario por pasos"]
        P3["Paso de hora<br/>calendario propio"]
        P4["/gracias"]
        A1["POST /api/reservar<br/>lead parcial y reserva"]
        A2["POST /api/paso"]
        A3["GET /api/huecos"]
        A4["GET /api/estado"]
    end

    subgraph CORE["Core Platform"]
        SB[("Supabase<br/>leads, pasos, reservas")]
        UP["Upstash<br/>reintentos y limite por IP"]
        N8["N8N en Elestio"]
        DP["Doppler"]
        SE["Sentry"]
    end

    TS["Cloudflare Turnstile"]
    CA["API de Calendly"]
    GC["Calendario y videollamada"]
    HS["HubSpot"]
    AV["Aviso interno<br/>de cada reserva"]
    MD["Medicion<br/>CompleteRegistration y Schedule"]

    V --> P1
    P1 --> A1
    P1 --> A2
    P1 --> P3
    P3 --> A3
    P3 --> A1
    P3 --> P4
    P4 --> A4
    A1 --> TS
    A1 --> SB
    A2 --> SB
    A3 --> CA
    A1 --> CA
    A4 --> SB
    CA --> GC
    GC -->|"invitacion por correo"| V
    A1 --> UP
    UP --> N8
    N8 --> HS
    N8 --> AV
    V --> MD
    DP -.-> APP
    APP -.-> SE
```

### Qué cambia respecto al peldaño 1

| Pieza | Cambio |
|---|---|
| Agenda | El widget se reemplaza por un calendario propio: tira de días y horas en la zona del visitante |
| `/api/reservar` | Sustituye a `/api/lead`: guarda el lead parcial y, al confirmar, crea la cita en Calendly |
| `/api/huecos` | Devuelve las horas libres del evento |
| `/api/estado` | La página de gracias comprueba que la reserva quedó confirmada |
| `/api/paso` | Registra cada pantalla para medir dónde abandonan |
| Turnstile | Verificación antispam en el servidor |
| UTM | Se guardan 30 días en el navegador y se envían con el lead |
| N8N | Recibe un webhook por cada lead, lo pasa a HubSpot y avisa de cada reserva |
| Upstash | Reintenta si Calendly o N8N fallan y limita envíos por IP |
| Medición | Se añade `CompleteRegistration` al guardar el lead |

### Requisitos previos

- Token de API de Calendly (puede requerir plan de pago).
- Claves de Turnstile.
- N8N en Elestio.
- Cuenta de Upstash.

---

## Peldaño 3: optimización

### Diagrama

```mermaid
flowchart TD
    V["Navegador del visitante"]

    subgraph APP["App Next.js en Railway"]
        P0["/video-sistema<br/>video de ventas, testimonios, logos"]
        P1["/empezar<br/>variantes A/B"]
        P3["Calendario propio<br/>tira o mes"]
        P4["/gracias"]
        A5["GET /api/experimentos"]
        API["Endpoints del peldano 2"]
    end

    subgraph CORE["Core Platform"]
        SB[("Supabase<br/>leads, pasos, reservas, variantes")]
        N8["N8N en Elestio"]
        UP["Upstash"]
    end

    VD["Alojamiento del video de ventas"]
    CA["API de Calendly"]
    HS["HubSpot<br/>contactos y secuencias de email"]
    GTM["Google Tag Manager<br/>con Consent Mode"]
    M1["GA4"]
    M2["Google Ads"]
    M3["Meta Pixel"]
    M4["Clarity"]

    V --> P0
    P0 --> VD
    P0 --> P1
    V --> P1
    P1 --> A5
    A5 --> SB
    P1 --> P3
    P3 --> P4
    P1 --> API
    P3 --> API
    API --> SB
    API --> CA
    API --> UP
    UP --> N8
    N8 --> HS
    HS -->|"secuencia a quien no agendo"| V
    V --> GTM
    GTM --> M1
    GTM --> M2
    GTM --> M3
    GTM --> M4
```

### Qué cambia respecto al peldaño 2

| Pieza | Cambio |
|---|---|
| `/api/experimentos` | Asigna variantes por visitante: calendario en tira o mes, variante móvil con botón |
| `/video-sistema` | Página nueva con el vídeo de ventas, tres testimonios y logos, que lleva a `/empezar` |
| Google Tag Manager | Centraliza GA4, Google Ads, Meta Pixel y Clarity, con Consent Mode |
| HubSpot | Secuencias de email para los leads que no agendaron |
| Supabase | Guarda la variante asignada junto a cada lead y paso |

### Requisitos previos

- Vídeo de ventas y dónde alojarlo.
- Tres testimonios con foto y permiso.
- Cuentas de Google Tag Manager y Google Ads.
- Cuenta de Clarity.

---

## Cuentas y organizaciones

Una sola cuenta personal por servicio y, dentro de ella, organizaciones o workspaces. El mismo criterio vale para GitHub, Railway y Supabase.

| Dónde | Qué va ahí |
|---|---|
| Organización o workspace `iapro` | Lo propio: este embudo, el Core Platform y los proyectos de clientes que opera iapro |
| Organización o workspace del cliente | Solo cuando el cliente paga la infraestructura, es dueño del código o su equipo necesita acceso |

En Railway y Supabase la separación importa más que en GitHub, porque la factura y los datos de producción son por workspace.

Este embudo es de iapro: repo en la organización `iapro-cl` de GitHub (el nombre `iapro` ya estaba ocupado), y proyecto en el workspace `iapro` de Railway y de Supabase.

---

## Decisiones pendientes

1. Sacar de la carpeta del proyecto el archivo de credenciales y la planilla antes del primer commit.
2. Duración de la llamada: 30 minutos (evento actual) o 45.

## Piezas del Core Platform que no se usan

Clerk (la landing es pública, sin inicio de sesión), AI Gateway, Carbone y Evolution.
