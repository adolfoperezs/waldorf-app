# PRP-008: Consentimientos y compromisos

> **Estado**: HECHO (0021 aplicada el 2026-12-05). Aprobado dentro de la Etapa 2 de `docs/PLAN-MVP-2027.md`; quedan por confirmar en el taller las "Decisiones mías"
> **Fecha**: 2026-12-05
> **Requerimientos**: RF-B04, RF-D08. Base de RF-B05 (panel de avance).

## Objetivo

Que cada familia acepte o rechace, desde su teléfono, los consentimientos y compromisos
que la escuela le pide, y que quede registro de **quién, cuándo y qué versión del texto**.
Y que aparecer en la lista del curso dependa de uno de esos consentimientos.

## Modelo

Tres tablas, todas con `escuela_id`, RLS y auditoría completa.

| Tabla | Qué es | Nivel |
|---|---|---|
| `tipos_consentimiento` | Lo que la escuela pide: "Uso de imagen", "Salidas pedagógicas", "Compromisos de la familia". Dato de la escuela, no un enum (regla 6) | Operacional |
| `textos_consentimiento` | Las versiones del texto de cada tipo. La vigente es la de número más alto. Se puede corregir mientras nadie la haya respondido; después es inmutable y un cambio es una versión nueva | Operacional |
| `consentimientos` | Las respuestas. **Solo se agregan**: una respuesta no se edita ni se borra. El estado de una familia frente a un tipo es su última respuesta; revocar es responder "no" | Personal |

- **Consentimiento o compromiso** (`es_compromiso`): un consentimiento se acepta o se
  rechaza y se puede cambiar cuando la familia quiera. Un compromiso solo se acepta (es un
  acuse: "leí y acepto el reglamento"); para retirarlo se habla con la escuela.
- **Efecto** (`efecto`): lo único que el código conoce de un tipo. Hoy existe uno,
  `lista_del_curso`. No es vocabulario pedagógico sino comportamiento del sistema, por eso
  es un valor fijo y no una tabla. Un solo tipo activo por efecto y escuela.
- **Medio**: `en_linea` (lo respondió un integrante de la familia con su sesión) o `papel`
  (lo registró administración desde el anexo firmado de la matrícula, con su fecha).

## Reglas

- Responde cualquier integrante de la familia con membresía vigente. Queda quién fue.
- Administración escribe tipos y textos y registra respuestas en papel. Gestión y
  secretaría ven el avance (`app.ve_familias`). La familia ve solo lo suyo.
- Las respuestas entran solo por dos funciones (`responder_consentimiento`,
  `registrar_consentimiento_en_papel`): la tabla no acepta escrituras por la API.
- Una versión nueva del texto no anula lo aceptado: la familia queda "por renovar" y la
  respuesta anterior sigue valiendo hasta que conteste de nuevo.
- **La lista del curso** (`companeros_de_curso`, 0011): solo existe si la escuela tiene un
  tipo activo con efecto `lista_del_curso` y texto publicado, y solo muestra a las familias
  cuya última respuesta es "sí". Sin ese tipo, la lista está apagada: es la forma en que
  "el colegio la habilita" (RF-D08). Cada familia ve siempre a sus propios hijos.

## Decisiones mías, para confirmar en el taller

- **Ver la lista no exige aparecer en ella.** `docs/PRIVACY.md` condiciona *aparecer*; no
  dice nada de mirar. Condicionar también la vista ("aceptas o no ves") presionaría un
  consentimiento que debe ser libre.
- **El consentimiento es por familia, no por niño.** Es lo que dice `docs/PRIVACY.md` y
  alcanza para el MVP. Si la escuela necesita, por ejemplo, autorizar la imagen de un
  hermano y no del otro, se agrega después.
- **Los textos no vienen en la plantilla.** Son textos legales que debe revisar un abogado
  (Etapa 0): los escribe la escuela en la pantalla. La demo trae textos inventados.

## Pantallas

- `/[slug]/consentimientos` — la familia lee cada texto y responde. Aviso en la portada
  mientras tenga pendientes.
- `/[slug]/consentimientos/escuela` — avance por tipo y familias pendientes (administración,
  gestión, secretaría); tipos, textos y respuestas en papel (administración).
- `/[slug]/curso` — dice si la lista está apagada o si la propia familia no aparece.

## Fuera de este PRP

Recordatorios por correo a las familias pendientes (necesitan el correo propio del
sistema, Etapa 2 más adelante), consentimiento de IA (no hay IA todavía), panel de
derechos del titular.
