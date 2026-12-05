# PRP-013: Correo del sistema y recordatorio de fichas

> **Estado**: HECHO, apagado (0027 aplicada el 2026-12-05; falta la cuenta remitente para encenderlo y probar el envío real). Aprobado dentro de la Etapa 2 de `docs/PLAN-MVP-2027.md`; quedan por confirmar en el taller las "Decisiones mías"
> **Fecha**: 2026-12-05
> **Requerimientos**: la segunda mitad de RF-B05 (recordatorios). Deja lista la pieza
> "correo y tareas programadas" que el plan pide resolver aquí y que después usan los
> avisos (RF-D03) y el correo semanal (RF-D04).

## Objetivo

Que a la familia que todavía no completa su ficha le llegue un correo, sin que gestión
tenga que perseguir a nadie uno por uno. Y que eso se haga **sin la llave de servicio**:
una tarea diaria no atiende a ningún usuario, y aun así no es excusa para saltarse la RLS.

## Cómo viaja un correo

```
ronda con recordatorios ─┐
                         ├─> cola `correos` ──> tarea ──> servidor de correo ──> persona
botón "Recordar ahora" ──┘        (base)      (Vercel)     (cuenta de la escuela)
```

1. **Encolar** lo hace la base: mira `avance_de_fichas`, y por cada persona con cuenta de
   una familia con pendientes deja una fila en `correos`. La fila no guarda la dirección
   ni el texto: guarda a quién, por qué y qué le falta (ficha, consentimientos, cuidado).
2. **La tarea** (`/tareas/correos`, una vez al día) pide a la base lo pendiente, lo envía
   por SMTP y le cuenta a la base cómo le fue. La dirección se lee recién ahí, de la
   cuenta de la persona: si la cambió, llega a la nueva.
3. **El texto** lo arma el código (una plantilla por motivo), no la base.

## La tarea, sin llave de servicio

- La tarea habla con la base por tres funciones (`tarea_recordatorios`,
  `tarea_correos_tomar`, `tarea_correos_marcar`) que exigen una **clave de tarea**. La
  base guarda solo su huella (sha-256) en `app.claves_de_tarea`; la clave vive en Vercel
  (`CRON_SECRET`) y es la misma que Vercel manda al llamar la ruta programada.
- Lo que esa clave permite: leer la cola (dirección y nombre de quien tiene un correo
  pendiente) y marcar envíos. Nada más. No lee fichas, ni niños, ni economía.
- Sin clave cargada en la base, las tres funciones rechazan todo. Sin servidor de correo
  configurado, la ruta no hace nada. **El sistema nace apagado** y se enciende cuando la
  escuela entrega la cuenta remitente (Etapa 0).

## Modelo

| Objeto | Qué es | Nivel |
|---|---|---|
| `correos` | La cola y el registro de envíos: persona, motivo, estado, quién lo pidió | Personal |
| `rondas_de_fichas.recordar_cada_dias` | Cada cuántos días recordar por correo. Vacío: no se recuerda sola | Institucional |
| `app.claves_de_tarea` | La huella de la clave de cada tarea programada | Plataforma |

Estados de un correo: `pendiente` → `enviando` → `enviado`; o `fallido` (tres intentos),
`vencido` (dos días sin poder salir) o `cancelado` (la familia se puso al día, o cambió
la ronda, antes de que saliera).

## Reglas

- **Recordatorio automático**: solo si la ronda lo pide. El primero sale cuando pasaron
  esos días desde el inicio de la ronda; después, cada tantos días, mientras falte algo.
  Tope de 6 por persona y ronda: pasado eso, es conversación y no correo.
- **Recordar ahora**: administración y gestión, desde el panel de avance. A lo más uno
  por persona al día.
- **A quién**: a cada persona con cuenta de la familia, miembro vigente de la escuela,
  no suspendida. **Nunca a una cuenta de demostración.**
- **Qué dice**: qué pasos le faltan a su familia y dónde hacerlos. Sin nombres de niños y
  sin nada de salud ("confirmar los datos de cuidado" es lo más que dice).
- **Quién ve la cola**: administración y gestión de esa escuela. Nadie la escribe por la
  API: solo las funciones.
- Justo antes de enviar se vuelve a mirar: si la familia ya se puso al día, se cancela.
- Los envíos se borran a los 180 días. En la auditoría queda que se pidió, no el contenido.

## Pantallas

- **Ronda**: un campo más, "Recordar por correo cada … días" (opcional).
- **Avance de fichas**: bloque "Recordatorios por correo" con lo enviado en la ronda y el
  botón "Recordar ahora". Si el correo no está configurado, lo dice y no ofrece el botón.

## Decisiones mías, para confirmar en el taller

1. **El recordatorio es parte de la relación con la escuela, no publicidad**: no lleva
   "darse de baja". Quien no quiere correos se pone al día o habla con la escuela. El
   abogado debe confirmar que no hace falta un consentimiento aparte.
2. **Un remitente para toda la plataforma** (el de la escuela, mientras haya una sola).
   El nombre que se muestra es el de la escuela de cada correo.
3. **La hora es una sola** (12:00 UTC: 9 de la mañana en Chile en verano). Por escuela,
   cuando haya otra en otro huso.
4. **Tope de 6 recordatorios automáticos** por persona y ronda, fijo.

## Fases

1. `0027_correo.sql` + `supabase/verificacion/correo.sql` (prefijo 27).
2. Tipos, plantilla, despacho por SMTP (`nodemailer`), ruta `/tareas/correos` y
   `vercel.json` con la tarea diaria.
3. Ronda y panel de avance; auditoría y matriz.
4. `docs/SETUP.md`: cómo se enciende (cuenta remitente, variables, clave).

## Lo que no se puede probar todavía

El envío real: no hay cuenta remitente. Se prueba todo lo demás (cola, permisos, clave,
ruta apagada) y el envío queda para el día en que la escuela entregue la cuenta.

## Fuera de este PRP

Avisos (RF-D03) y correo semanal (RF-D04): usan esta misma cola, cada uno con su motivo.
Remitente por escuela. Preferencias de notificación por persona.
