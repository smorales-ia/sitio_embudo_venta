# Bibliotecario · tarea #82 (borrador para el barrido, no decisión)

| ítem | firma | ¿existe? | destino propuesto | evidencia |
|---|---|---|---|---|
| redactor-spec-01 | spec/oferta-diagnostico-explicita | nueva | captura; la decisión ya entra en la Spec por C7 (no hay regla RO: es un dato de producto) | 01-redactor-spec.json:36 |
| redactor-spec-02 | factory/respuestas-issue-sin-refrescar | nueva | captura; buzón (alcance factory) cuando traiga prevención | 01-redactor-spec.json:60 |
| redactor-spec-03 | factory/criterios-sin-archivos-ciegos | nueva | ninguno (regla aplicada, cuenta como cita) | 01-redactor-spec.json:73 |
| probador-rojo-01 | tests/guardas-verdes-en-rojo | nueva | captura (1 ocurrencia, costo bajo) | 02-probador-rojo.json:22 |
| constructor-01 | factory/spec-en-ruta-fija-del-candado | nueva; probable duplicado de director-01 | buzón a la fábrica (factory); una sola firma | 03-constructor-vuelta1.json:48 |
| constructor-02 | metodo/buscar-lectores-antes-de-cambiar | nueva | ninguno (regla aplicada, FA-125/FA-51) | 03-constructor-vuelta1.json:70 |
| constructor-03 | factory/candado-no-se-rodea | nueva | ninguno (regla aplicada) | 03-constructor-vuelta1.json:84 |
| director-01 | spec/archivos-bajo-candado-en-paragrafo-4 | nueva; alias sugerido de factory/spec-en-ruta-fija-del-candado | fusionar firma y enviar al buzón; la vía a código (alcance.mjs avisa filas de §4 bajo FIJAS) es de la fábrica | 09-director.json:30 |

Grep de síntomas en docs/brain/reglas: ninguna regla RO menciona «candado» ni «docs/_md» para este caso; en el registro solo hay firmas de candado ajenas (comandos/candado-grep-carpeta, plataforma/candado-redireccion-devnull).

Capturas inválidas: ninguna revisada contra el esquema con validador (leídas a mano, forma v3 correcta).

lecturas.no_encontrado:
- recepcion: dónde se define flujoDiagnostico → hallado en src/lib/embudo.ts; propuesta de corrección del índice (INDICE.md) + pregunta de batería.
- redactor-spec: respuesta de Sergio a RF-46 · P1 solo estaba en el issue #82; la copia de #74 trae «Respuestas» vacía.

Nota: la tarea quedó BLOQUEADA (C7 pide editar la Spec, bajo candado). Los números salen de recolectar-senales.mjs en el barrido.
