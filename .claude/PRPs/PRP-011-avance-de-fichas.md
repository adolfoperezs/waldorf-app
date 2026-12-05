# PRP-011: Avance de fichas

> **Estado**: HECHO (0025 aplicada el 2026-12-05). Aprobado dentro de la Etapa 2 de `docs/PLAN-MVP-2027.md`; quedan por confirmar en el taller las "Decisiones mías"
> **Fecha**: 2026-12-05
> **Requerimientos**: la primera mitad de RF-B05 (el panel). El recordatorio por correo va
> en su propio PRP, porque con él nace el correo del sistema.

## Objetivo

Que antes de marzo gestión sepa, **curso por curso, qué le falta a cada familia**: la
ficha, los consentimientos o el cuidado de sus hijos. Y que la escuela pueda decir "este
año se revisa todo de nuevo" sin borrar lo que las familias ya confirmaron.

## Modelo

| Tabla | Qué es | Nivel |
|---|---|---|
| `rondas_de_fichas` | Una vuelta de revisión: nombre ("Fichas 2027"), desde qué día cuentan las confirmaciones y, si la escuela quiere, un plazo | Institucional |

- **Ronda vigente**: la de `desde` más reciente que ya empezó. Una con `desde` futuro
  está programada.
- **Sin ronda, cuenta cualquier confirmación**, por antigua que sea: es como funciona
  hoy, y una escuela que no abre rondas no pierde nada.
- Las confirmaciones (`confirmaciones_de_ficha`, `confirmaciones_de_cuidado`) no se
  tocan: siguen siendo solo-agregar. La ronda decide cuáles **cuentan**, no cuáles existen.
- Los consentimientos no dependen de la ronda: ya tienen su propia renovación (una
  versión nueva del texto los deja "por renovar").

## Qué significa "al día"

Una familia está al día cuando:

1. Confirmó su ficha dentro de la ronda vigente.
2. No tiene consentimientos pendientes ni por renovar. Un "no acepto" es una respuesta.
3. Si la escuela pide datos de cuidado y la familia los autorizó: confirmó el cuidado de
   cada uno de sus hijos vigentes dentro de la ronda. Si no los autorizó, no hay nada que
   confirmar.

Lo calcula la base, en un solo lugar: `avance_de_fichas(escuela)`. Quien ve familias
recibe todas; un apoderado, solo la suya (para los avisos de su portada).

## Reglas

- **Abren y corrigen rondas** administración y gestión. Secretaría mira el panel.
- **El panel no muestra nada de salud**: solo si el cuidado de un niño está confirmado.
- **Recordar por WhatsApp** es un texto general para el grupo del curso, sin nombres:
  nadie queda señalado delante de las demás familias.
- Auditoría completa en las rondas.

## Pantallas

- **`/[slug]/fichas`** (quien ve familias): la ronda vigente y, por curso, cuántas
  familias están al día y qué le falta a cada una de las otras, con enlace a su ficha.
  Texto para WhatsApp por curso.
- **Portada de la familia**: los avisos pasan a depender de la ronda (dicen el plazo) y
  se suma el del cuidado.
- **Ficha y Salud y cuidado**: si la confirmación es anterior a la ronda, lo dicen y
  piden confirmar de nuevo.
- **Familias**: la etiqueta de cada familia mira la ronda.

## Decisiones mías, para confirmar en el taller

1. **Una ronda vale para toda la escuela**, no por curso. El piloto con un solo curso
   (decisión 6 del plan) se resuelve invitando primero a esas familias.
2. **Abrir una ronda no avisa a nadie por sí sola**: el aviso es la portada de cada
   familia, el texto para WhatsApp y, cuando exista, el correo.
3. **El plazo no bloquea nada**: pasado el plazo la familia sigue pudiendo confirmar. Es
   una fecha para comunicar, no un cierre.

## Fases

1. `0025_avance_de_fichas.sql` + `supabase/verificacion/avance-de-fichas.sql` (prefijo 25).
2. Tipos, consultas, acciones con Zod.
3. El panel, los avisos de la portada, ficha, cuidado y Familias; navegación, auditoría,
   matriz.
4. Seed de la demo: una ronda abierta, con familias al día y otras a medio camino.

## Fuera de este PRP

Recordatorio automático por correo (cola de envíos y tarea diaria): PRP propio. Perfil del
niño (RF-B06). Anamnesis (RF-B03).
