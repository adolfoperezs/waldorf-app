# Correo del sistema: cola en la base, tarea con clave propia (0027)

**Construido:** 2026-12-05, PRP-013, Etapa 2 del [[plan-mvp-2027]]. Segunda mitad de
RF-B05. Es la pieza "correo y tareas programadas" que despues usan avisos (RF-D03) y el
correo semanal (RF-D04): cada uno agrega su `motivo` y su plantilla.

**Estado: apagado.** Falta la cuenta remitente de la escuela. Pasos para encenderlo en
docs/SETUP.md, punto 7. El envio real (SMTP) no se ha probado nunca: lo probado es la
cola, los permisos, la clave y la plantilla.

Lo que no hay que deshacer:

- **Sin llave de servicio** ([[aislamiento-rls]]). La tarea diaria (`/tareas/correos`,
  Vercel Cron en vercel.json) habla con la base con la anon key y una **clave de tarea**
  (`CRON_SECRET`). La base guarda solo su huella sha-256 en `app.claves_de_tarea`
  (`app.fijar_clave_de_tarea` recibe la huella, no la clave). Esa clave solo abre
  `tarea_recordatorios`, `tarea_correos_tomar` y `tarea_correos_marcar`.
- Esas tres funciones estan concedidas a `anon` a proposito (como `latido` y la demo): la
  tarea no tiene sesion. Lo que abre la puerta es la clave.
- **La cola no guarda direccion ni texto**: perfil, motivo, referencia y `datos` minimos.
  La direccion se lee de `auth.users` al tomar; el texto lo arma
  `src/features/correo/lib/plantillas.ts`. La base decide a quien; el codigo, como se dice.
- **Un correo nunca lleva nombres de ninos ni salud.** Viaja sin cifrar a bandejas que la
  escuela no controla.
- **Nunca a una cuenta de demostracion** (`app.recibe_correo`): sus direcciones no existen
  y los rebotes danan al remitente. Tampoco a suspendidas ni a membresias vencidas.
- Justo antes de tomar, la cola se ordena sola: cancela recordatorios que ya no hacen falta
  (familia al dia, cambio la ronda), vence los de mas de 2 dias, devuelve los que quedaron
  "enviando" mas de 30 min, y borra lo de mas de 180 dias.
- `error` es un codigo corto (`smtp_rechazo`...), nunca el mensaje del servidor de correo:
  suele traer la direccion.
- Auditoria solo del alta y en 'metadatos'; los cambios de estado viven en la fila.
- `app.avance_de_familias` es el calculo de [[avance-de-fichas]] sin mirar quien llama;
  `avance_de_fichas` lo envuelve y sigue decidiendo a quien le muestra que. Si cambia que
  es "al dia", se cambia ahi.
- "Recordar ahora" despacha con `after()` de next/server; por eso la pagina de fichas
  declara `maxDuration = 60`. Lo que no alcanza sale con la tarea diaria.
- En las pruebas: dentro de una transaccion now() no avanza; las filas se distinguen por
  estado, no por fecha. Y hay que vaciar `request.jwt.claims` antes de simular la tarea.

Decisiones mias pendientes del taller: sin "darse de baja" (es parte de la relacion con la
escuela; confirmar con el abogado), un remitente para toda la plataforma, una sola hora
(12:00 UTC), tope fijo de 6 recordatorios automaticos por persona y ronda.

No hice: crear la clave ni cargar variables en Vercel. Es una credencial: la crea la
escuela (o el usuario lo pide expresamente).
