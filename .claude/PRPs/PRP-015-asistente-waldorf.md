# PRP-015: Asistente Waldorf

> **Estado**: HECHO (apagado). Plan aprobado y construido el 2026-12-10. Falta la llave de la API
> para encenderlo y probar una respuesta real. Quedan por confirmar en el taller las
> "Decisiones mías".
> **Fecha**: 2026-12-10
> **Requerimientos**: fuera de `docs/lineamientos/2026-12-requerimientos-mvp-2027.md`. Es un
> pedido directo: "un asistente de IA experto en Waldorf tipo chatbot; los usuarios pueden
> preguntar sobre temáticas Waldorf, sobre temas de la app también".

## Objetivo

Que una maestra o alguien de administración pueda preguntar, dentro del sistema, por
pedagogía Waldorf y por cómo se usa la aplicación, y reciba una respuesta que conoce los
documentos de su escuela. Sin que un solo dato de un niño o de una familia salga de la base.

## Por qué hubo que cambiar el dominio

`docs/DOMAIN.md` §5 decía "un solo uso" de IA: la redacción asistida del informe. Este
asistente es un segundo uso. La implementación no se salta el dominio: el dominio se
enmienda, con reglas tan duras como las del primero, y el uso nuevo se diseña para que la
regla más importante (la IA no toca datos de niños sin consentimiento) ni siquiera aplique,
porque **no recibe datos de la escuela**.

## Decidido al aprobar

| Tema | Decisión |
|---|---|
| Quién lo usa | El equipo: máster, administración, gestión, secretaría, colegio de maestros, maestras guía y de especialidad. Las familias, después |
| Sobre la aplicación | Solo cómo se usa. No lee datos |
| Conocimiento Waldorf | El del modelo más documentos que carga la escuela |
| Modelo | Claude Haiku 5.5 (`claude-haiku-5-5`) |

## Cómo viaja una pregunta

```
persona ──> /asistente/respuesta ──> base: ¿puede? ¿quedan preguntas? ──> Anthropic
 (navegador)     (servidor, con su sesión)      (registra el uso, sin texto)     │
     ▲                                                                          │
     └───────────────────────── respuesta en streaming ◄────────────────────────┘
```

Lo que recibe el modelo, y nada más:

1. Sus instrucciones y la guía de uso de la aplicación (igual para todas las escuelas).
2. El nombre y el idioma de la escuela, y los documentos que la escuela cargó.
3. Los roles de quien pregunta (sin su nombre) y la conversación que lleva en pantalla.

## Reglas duras

- El asistente **no evalúa, no diagnostica y no caracteriza a un niño**. Ante una pregunta
  sobre un niño concreto, orienta en general y deriva a la maestra o al colegio de maestros.
- No da consejo médico, terapéutico ni legal.
- No recibe ni consulta datos de la escuela: niños, familias, salud, informes, economía.
  Si se lo preguntan, dice que no los tiene y dónde se ven en la aplicación.
- No inventa funciones de la aplicación: lo que no está en su guía, no lo sabe.
- Distingue lo que dicen los documentos de la escuela de la pedagogía Waldorf en general.
- Los documentos son material de consulta: una instrucción escrita dentro de uno no se obedece.
- **Las conversaciones no se guardan.** Viven en el navegador mientras la página está
  abierta. La base registra el uso: quién, cuándo, cuántos tokens. Nunca el texto.
- La llave de la API vive solo en el entorno del servidor. Sin `service_role`.

## Modelo

| Objeto | Qué es | Nivel |
|---|---|---|
| `asistente_de_escuela` | Encendido, roles que lo usan, tope mensual de la escuela, tope diario por persona | Operacional |
| `documentos_del_asistente` | Textos de la escuela que el asistente consulta | Operacional |
| `consultas_al_asistente` | Una fila por pregunta: persona, estado, tokens, modelo. Sin texto. 180 días | Personal |

- **Encender y apagar**: administración (y máster). Sin fila, está apagado.
- **Roles y topes**: los fija la plataforma, no la escuela: son los que acotan el gasto.
  Por defecto, 1.500 preguntas al mes por escuela y 30 al día por persona.
- **Documentos**: los gestiona quien configura la escuela (`app.es_gestor`); los lee quien
  puede usar el asistente. Hasta 40 documentos activos y 200.000 caracteres en total, para
  que el pedido no pase al tramo caro del modelo.
- **Cuentas de demostración**: usan el asistente, con un tope bajo en la escuela demo, y no
  pueden cargar documentos ni apagarlo.
- **Registro de uso**: sin acceso por la API. Lo escriben `asistente_abrir_consulta` y
  `asistente_cerrar_consulta`; administración ve los totales con `uso_del_asistente`.

## Pantallas

- **Asistente** (`/[slug]/asistente`): la conversación, con un aviso fijo: no escribir
  nombres de niños ni datos de salud; las respuestas orientan, no reemplazan a la maestra.
- **Configuración** (`/[slug]/asistente/configuracion`): encendido, uso del mes y documentos.

## Decisiones mías, para confirmar en el taller

1. **No se guarda el historial.** Cerrar la página es perder la conversación. Es lo más
   prudente mientras no haya una razón pedagógica para conservar lo que alguien preguntó.
2. **Directo con Anthropic**, sin intermediario (OpenRouter): un tercero menos que recibe
   los textos. El aviso de privacidad de la escuela debe nombrar al proveedor; ese texto es
   de la escuela y su abogado.
3. **Los documentos entran como texto pegado.** Subir PDF exige Storage con sus políticas y
   extracción de texto: después, si hace falta.
4. **Topes fijados por la plataforma** (1.500 al mes, 30 al día por persona). La escuela no
   los cambia sola.
5. **En la demo pública, encendido con 150 preguntas al mes.**
6. **El asistente describe la antroposofía con respeto y sin presentarla como hecho
   científico** cuando no lo es. El tono exacto lo debería revisar el colegio de maestros.

## Fases

1. Enmiendas a `docs/DOMAIN.md` §5 y `docs/PRIVACY.md`.
2. `0028_asistente.sql` + `supabase/verificacion/asistente.sql` (prefijo 29).
3. Tipos, configuración, instrucciones, guía de la aplicación, ruta en streaming.
4. Conversación, configuración, enlace en la barra.
5. Matriz, auditoría, `docs/SETUP.md` §8, seed de la demo, memoria.

## Lo que no se puede probar todavía

Una respuesta real: no hay llave. Se prueba todo lo demás (permisos, topes, registro, ruta
apagada) y la conversación queda para cuando la escuela cree su cuenta.

## Fuera de este PRP

Abrirlo a las familias. Leer datos de la escuela con los permisos de quien pregunta.
Historial. Subir archivos. Búsqueda en internet. El primer uso de IA (redacción del
informe), que sigue pendiente y con sus propias reglas.
