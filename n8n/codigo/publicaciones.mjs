// Bloque puro del nodo Code «Pasada de publicaciones» del workflow embudo-publicaciones (Spec RF-58).
// El JSON de n8n/workflows/pruebas/embudo-publicaciones.json lo copia entre las marcas, y
// src/lib/publicaciones-n8n.test.ts verifica que ambas copias sean idénticas. Solo transporta: pide a la app las
// publicaciones que ella ya eligió, sube cada video con la API Graph de Meta y confirma el resultado. Qué se publica y
// cuándo lo decide la app (RN-15); LinkedIn no pasa por aquí: lo resuelve la app con un aviso al dueño (TBD-18).

// <bloque-puro publicaciones>
/** Encabezado X-Iapro-Firma: `t=<unix>,v1=<hex>` sobre `<t>.<cuerpo>`, igual que src/lib/firma.ts. */
function firmar(crypto, cuerpo, secreto, ahoraMs) {
  const t = Math.floor(ahoraMs / 1000);
  const v1 = crypto.createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

const GRAPH = "https://graph.facebook.com/v21.0";
/** Espera entre dos consultas del contenedor del Reel, y cuántas consultas se hacen como máximo. */
const ESPERA_CONTENEDOR_MS = 10000;
const MAX_CONSULTAS_CONTENEDOR = 30;

/** Video de la página de Facebook (ruta sin host ni versión, y cuerpo). */
function videoFacebook(publicacion) {
  return { ruta: "/me/videos", cuerpo: { file_url: publicacion.video, description: publicacion.texto } };
}

/** Contenedor del Reel de Instagram en la cuenta `cuentaIg`. */
function contenedorInstagram(cuentaIg, publicacion) {
  return {
    ruta: `/${cuentaIg}/media`,
    cuerpo: { media_type: "REELS", video_url: publicacion.video, caption: publicacion.texto },
  };
}

/** Publicación del contenedor ya procesado. */
function publicarInstagram(cuentaIg, contenedorId) {
  return { ruta: `/${cuentaIg}/media_publish`, cuerpo: { creation_id: contenedorId } };
}

/**
 * Pasada de cada hora: pide a la app las publicaciones vencidas, sube cada una a Meta y confirma cada una con su id o
 * con un error corto (solo el estado HTTP de Meta, nunca su respuesta ni el token). Si alguna confirmación no llega,
 * sigue con las demás y al final lanza, para que la ejecución de n8n termine en error: esa fila sigue `programada` y
 * la pasada siguiente puede volver a publicarla. Las firmas parten de `ahoraMs` y suman el tiempo que lleva la pasada.
 */
async function pasadaPublicaciones({ httpRequest, crypto, app, secreto, token, ahoraMs, esperar }) {
  const inicio = Date.now();
  const reloj = () => ahoraMs + (Date.now() - inicio);
  const leer = (res) => (typeof res === "string" ? JSON.parse(res || "{}") : res || {});
  const estadoHttp = (e) => (e && (e.httpCode || (e.response && e.response.status))) || null;
  const propio = (mensaje) => Object.assign(new Error(mensaje), { propio: true });

  const pedirApp = async (ruta, cuerpo) =>
    leer(
      await httpRequest({
        method: "POST",
        url: app + ruta,
        headers: { "Content-Type": "application/json", "X-Iapro-Firma": firmar(crypto, cuerpo, secreto, reloj()) },
        body: cuerpo,
      }),
    );

  const meta = async (method, ruta, cuerpo) => {
    const peticion = { method, url: GRAPH + ruta, headers: { Authorization: "Bearer " + token }, json: true };
    if (cuerpo !== undefined) {
      peticion.headers["Content-Type"] = "application/json";
      peticion.body = cuerpo;
    }
    return leer(await httpRequest(peticion));
  };

  let datos;
  try {
    datos = await pedirApp("/api/publicaciones/pendientes", "");
  } catch (e) {
    throw new Error(`La app no entregó las publicaciones (estado ${estadoHttp(e) || "sin dato"})`);
  }
  const lista = Array.isArray(datos.publicaciones) ? datos.publicaciones : [];
  if (lista.length === 0) return { publicaciones: 0 };

  let cuentaIg = null;
  const cuentaInstagram = async () => {
    if (!cuentaIg) {
      const res = await meta("GET", "/me?fields=instagram_business_account");
      const cuenta = res.instagram_business_account && res.instagram_business_account.id;
      if (!cuenta) throw propio("Meta no devolvió la cuenta de Instagram de la página");
      cuentaIg = String(cuenta);
    }
    return cuentaIg;
  };

  // Transporte por red (tabla, no un nodo Switch): cada uno devuelve el id que da Meta.
  const transporte = {
    facebook: async (publicacion) => {
      const p = videoFacebook(publicacion);
      return (await meta("POST", p.ruta, p.cuerpo)).id;
    },
    instagram: async (publicacion) => {
      const cuenta = await cuentaInstagram();
      const c = contenedorInstagram(cuenta, publicacion);
      const contenedor = (await meta("POST", c.ruta, c.cuerpo)).id;
      if (!contenedor) throw propio("Meta no devolvió el contenedor del video");
      let listo = false;
      for (let consulta = 0; consulta < MAX_CONSULTAS_CONTENEDOR && !listo; consulta++) {
        if (consulta > 0) await esperar(ESPERA_CONTENEDOR_MS);
        const { status_code } = await meta("GET", `/${contenedor}?fields=status_code`);
        if (status_code === "ERROR" || status_code === "EXPIRED") throw propio("Meta no pudo procesar el video");
        listo = status_code === "FINISHED";
      }
      if (!listo) throw propio("Meta no terminó de procesar el video");
      const p = publicarInstagram(cuenta, contenedor);
      return (await meta("POST", p.ruta, p.cuerpo)).id;
    },
  };

  const resultados = [];
  let sinConfirmar = 0;
  for (const publicacion of lista) {
    const via = transporte[publicacion.red];
    let confirmacion;
    try {
      if (!via) throw propio("Red sin transporte en n8n");
      const idExterno = await via(publicacion);
      if (!idExterno) throw propio("Meta no devolvió el id de la publicación");
      confirmacion = { id: publicacion.id, idExterno: String(idExterno) };
    } catch (e) {
      const estado = estadoHttp(e);
      const error = e && e.propio ? e.message : estado ? `Meta respondió ${estado}` : "Meta no respondió";
      confirmacion = { id: publicacion.id, error };
    }
    let confirmada = true;
    try {
      await pedirApp("/api/publicaciones/hecha", JSON.stringify(confirmacion));
    } catch {
      confirmada = false;
      sinConfirmar++;
    }
    resultados.push({ id: publicacion.id, publicada: !confirmacion.error, confirmada });
  }
  if (sinConfirmar > 0) {
    const cuantas = sinConfirmar === 1 ? "1 publicación" : `${sinConfirmar} publicaciones`;
    throw new Error(`La pasada de publicaciones terminó con ${cuantas} sin confirmar`);
  }
  return { publicaciones: lista.length, resultados };
}
// </bloque-puro>

export { contenedorInstagram, firmar, pasadaPublicaciones, publicarInstagram, videoFacebook };
