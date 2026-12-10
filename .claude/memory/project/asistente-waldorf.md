# Asistente Waldorf: chat con IA, sin datos de la escuela (0028)

**Construido:** 2026-12-10, PRP-015. Fuera de las etapas del [[plan-mvp-2027]]: pedido
directo del usuario. Es el primer uso de IA del sistema y obligo a enmendar
docs/DOMAIN.md, seccion 5, y docs/PRIVACY.md, que permitian un solo uso (el informe).

**Estado: apagado.** Falta la llave del proveedor (`ANTHROPIC_API_KEY` en Vercel). La crea
la escuela, con un limite de gasto en la consola; pasos en docs/SETUP.md, punto 8. Una
respuesta real no se ha probado nunca: lo probado es permisos, topes, registro y la ruta
sin llave.

Lo que decidio el usuario (2026-12-10): el equipo primero, las familias despues; solo como
se usa la aplicacion, sin leer datos; el saber del modelo mas documentos que carga la
escuela; modelo Claude Haiku 5.5.

Lo que no hay que deshacer:

- **Ningun dato de la base sale hacia el proveedor.** Lo unico que sale lo arma
  `src/features/asistente/lib/armar-consulta.ts`: instrucciones, guia de la aplicacion,
  nombre e idioma de la escuela, sus documentos, los roles de quien pregunta (sin nombre)
  y la conversacion. Si algun dia lee datos, es otro PRP y otra enmienda al dominio.
- **La IA nunca evalua, diagnostica ni caracteriza a un nino** (regla comun a los dos usos
  de IA). Ante un nino concreto, orienta en general y deriva a la maestra.
- **Las conversaciones no se guardan**: viven en el estado de la pagina. La base guarda
  `consultas_al_asistente` (quien, cuando, estado, tokens, modelo), sin texto, 180 dias.
  Tampoco se escribe texto en los logs: solo la clase del error.
- **Sin llave de servicio** ([[aislamiento-rls]]): la ruta corre con la sesion de quien
  pregunta. `asistente_abrir_consulta` decide (encendido, rol, tope diario por persona,
  tope mensual por escuela) y registra; `asistente_cerrar_consulta` anota el uso real.
- **Roles y topes son datos de `asistente_de_escuela`, pero los fija la plataforma** (por
  SQL): acotan el gasto. La escuela solo enciende y apaga, por `encender_asistente`
  (administracion). Abrirlo a familias es agregar 'familia' al arreglo `roles`, no una
  migracion; antes, decision de la escuela y aviso de privacidad.
- Una cuenta de demostracion puede preguntar pero no cambia nada
  (`app.es_cuenta_de_demo()`). La demo va encendida con tope de 150 al mes.
- Directo con el SDK de Anthropic, no por OpenRouter (el skill `ai` del SaaS Factory
  propone lo contrario): un intermediario menos que recibe los textos.
- **El cache es por prefijo**: el bloque de instrucciones + guia es identico para todas
  las escuelas y no lleva fechas ni nombres; los documentos van en orden fijo (por alta).
  Meter algo que cambie en esos bloques multiplica el costo sin dar error. Se comprueba
  con `cache_read_input_tokens > 0` en la segunda pregunta.
- La guia de la aplicacion (`lib/guia-de-la-app.ts`) tiene una parte a mano (hay que
  actualizarla cuando cambia una pantalla, igual que docs/MAPA.md) y la tabla de permisos
  generada desde `MATRIZ`.
- Los documentos entran como texto pegado (60.000 por documento, 200.000 y 40 activos por
  escuela; lo impone un trigger). Van envueltos en etiquetas y el modelo los trata como
  material de consulta, no como instrucciones. Subir PDF queda para despues.
- La respuesta viaja como texto plano en streaming; un codigo de aviso va al final tras el
  separador U+001E (`lib/protocolo.ts`). La pantalla muestra texto simple, sin Markdown.

La bitacora (PRP-014) quedo en pausa por decision del usuario: su borrador de migracion
esta en `.claude/PRPs/en-pausa/0029_bitacora_de_curso.sql`, sin aplicar. No retomarla sin
que lo pida.
