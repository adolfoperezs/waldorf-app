# PRP-014: Bitácora de curso

> **Estado**: EN PAUSA desde el 2026-12-10 (lo pidió el usuario; no retomar sin que lo pida). Aprobado dentro de la Etapa 3 de `docs/PLAN-MVP-2027.md`; quedan por confirmar en el taller las "Decisiones mías"
> **Fecha**: 2026-12-05
> **Requerimientos**: RF-C01 (bitácora de curso), RF-C03 (entrada rápida), RF-C05 en su
> primera mitad (formato configurable), RF-C06 ("en qué está el grupo hoy") y RF-C07
> (materia por entrada).
>
> La Etapa 3 va en tres PRP: este; las observaciones por niño y su carta de navegación
> (RF-C04, RF-C05); y la bitácora individual (RF-C02), que depende de la decisión 3.

## Objetivo

Que el "alma grupal" deje de vivir en la libreta de una sola persona: el equipo del
curso anota cada día qué se hizo y cómo estuvo el grupo, en menos de dos minutos desde
el teléfono, y quien llega mañana —una maestra nueva, un reemplazo— lee la historia.

## Modelo

| Tabla | Qué es | Nivel |
|---|---|---|
| `campos_de_bitacora` | El formato de la escuela: qué se anota en cada entrada ("Clase principal", "Objetivos"…) y la guía de cada campo | Operacional |
| `entradas_de_bitacora` | Una entrada: grupo, día, quién la escribió, materia, y el texto de cada campo. O "sin novedad" | **Sensible** |

- **El formato es dato de la escuela** (regla 6): no hay ningún campo fijo en el código.
  Una escuela sin formato definido no puede anotar todavía, y la página se lo dice a
  quien puede definirlo.
- Los campos no se borran: se dejan de usar. Así una entrada antigua sigue diciendo a
  qué respondía cada texto.
- La **época** no se escribe: sale de la fecha y del grupo (`epocas`).
- La **materia** es texto libre con sugerencias (las del equipo y las ya usadas), igual
  que en el ritmo de la semana. Sirve para filtrar: es el "cuaderno por materia".
- Una entrada es **sensible** aunque hable del grupo: en texto libre aparecen niños.

## Quién

| | Lee | Escribe |
|---|---|---|
| Equipo vigente del grupo: guía, otra maestra, especialista, **reemplazo** | Todo el historial | Sus propias entradas |
| Colegio de maestros | Todo el historial | — |
| Administración, máster, gestión, secretaría, familias | — | — |

- Quien deja el equipo deja de leer; quien entra lee todo. El acceso es por el equipo
  de hoy, no por quién escribió.
- Toda lectura queda en la auditoría (quién, cuándo, qué grupo), sin el contenido.
- La API no tiene privilegios sobre la tabla de entradas: todo pasa por funciones.
- **El formato** lo definen administración, gestión y el colegio de maestros.

## Reglas

- Se anota el día de hoy o hasta 14 días atrás. Nunca a futuro.
- "Sin novedad" es una entrada sin texto: una por persona, grupo y día.
- **Se corrige durante 7 días**, solo quien la escribió. Después es registro: no se
  edita ni se borra.
- Hasta 12 campos en uso por escuela; hasta 2.000 caracteres por campo.

## Pantallas

- **`/[slug]/bitacora`** (equipo y colegio): arriba, **"En qué está el grupo"** —la
  época vigente, lo de hoy en el ritmo de la semana y las últimas entradas—, que es lo
  que necesita un reemplazo. Debajo, el historial por día, con filtro por materia.
- **Anotar**: un panel con los campos de la escuela, la guía de cada uno bajo su
  nombre, y un botón "Sin novedad" que no pide escribir nada.
- **`/[slug]/bitacora/formato`** (quien define el formato): los campos, su guía y su
  orden.

## Decisiones mías, para confirmar en el taller

1. **El reemplazo lee toda la bitácora de curso** mientras dura su reemplazo: es lo que
   dice la tabla de roles del requerimiento. No leerá las observaciones por niño ni la
   bitácora individual (PRP siguientes).
2. **El administrador máster no la lee** (decisión 1 del plan).
3. **Siete días para corregir**, y después no se toca.
4. **La materia es texto libre**, no un catálogo. Si los nombres se desordenan, se pasa
   a catálogo.

## Fases

1. `0029_bitacora_de_curso.sql` + `supabase/verificacion/bitacora-de-curso.sql` (prefijo 28).
   El borrador, sin aplicar, quedó en `.claude/PRPs/en-pausa/0029_bitacora_de_curso.sql`: el
   0028 lo tomó el asistente (PRP-015). Tiene un arreglo pendiente en el `insert ... returning`
   de la función que crea la entrada (`as e` y `returning e.id`).
2. Tipos, consultas, acciones con Zod.
3. Las tres pantallas; navegación, auditoría y matriz.
4. Seed de la demo: un formato de ejemplo y dos semanas de entradas.

## Fuera de este PRP

Observaciones por niño (RF-C04). Bitácora individual (RF-C02). Fotos (RF-C08, Etapa 6).
Borrador de informes desde la bitácora (F2 del requerimiento).
