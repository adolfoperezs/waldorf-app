# PRP-009: Ficha de familia

> **Estado**: HECHO (0023 aplicada el 2026-12-05). Aprobado dentro de la Etapa 2 de `docs/PLAN-MVP-2027.md`; quedan por confirmar en el taller las "Decisiones mías"
> **Fecha**: 2026-12-05
> **Requerimientos**: RF-B01 y la parte no sanitaria de RF-B02. Base de RF-B05 (panel de
> avance) y RF-B08 (vista de emergencia).

## Objetivo

Que cada familia complete desde su teléfono, una sola vez para todos sus hijos, **quiénes
son sus apoderados, quién más puede retirar a los niños y a quién se llama en una
emergencia**. Se guarda por partes y la familia confirma al final que está al día.

Alergias, tratamientos y anamnesis **no van aquí**: son datos de salud de menores y van
en el módulo de cuidado, con su propio permiso (decisión 2 del plan).

## Modelo

| Qué | Dónde | Nivel |
|---|---|---|
| Parentesco de cada apoderado con cuenta | `familia_miembros.relacion` (ya existía, sin uso) | Personal |
| Personas sin cuenta: quién puede retirar y contactos de emergencia | `familia_contactos` (nueva) | Personal |
| "La ficha está al día" | `confirmaciones_de_ficha` (nueva, solo se agrega) | Personal |

**`familia_contactos`**: nombre, relación con los niños (texto libre: "abuela", "vecina"),
teléfono, `puede_retirar`, `es_emergencia`. Un contacto sirve para al menos una de las dos
cosas, y uno de emergencia lleva teléfono. Tope de 12 por familia.

**`confirmaciones_de_ficha`**: familia, quién confirmó, cuándo y por qué medio (en línea
o en papel). Igual que los consentimientos, **solo se agrega**: la última es el estado, y
la historia sirve para la renovación de cada año (RF-B05 definirá desde qué fecha una
confirmación cuenta como vigente).

## Reglas

- **Escribe la familia y la administración.** Cualquier integrante de la familia (con rol
  familia y familia activa) agrega, corrige y quita contactos, anota el parentesco de los
  apoderados y confirma. La administración puede hacerlo por una familia que entregó la
  ficha en papel. Gestión y secretaría leen.
- **Los apoderados con cuenta retiran y son contacto de emergencia por definición.** No
  se marca: son los responsables. Su teléfono es el de su cuenta (Mi cuenta).
- **Un apoderado no ve el teléfono del otro.** Entre integrantes de la misma familia se
  muestra solo si lo dejó o no; el número lo ve quien ya ve contactos (administración,
  gestión, secretaría). Protege el caso de apoderados separados.
- **Para confirmar** hace falta: el parentesco de cada apoderado y al menos un teléfono a
  quien llamar (de un apoderado o de un contacto de emergencia). La función dice qué falta.
- **Auditoría completa** en contactos y confirmaciones: quién cambió *quién puede retirar
  a un niño* es justamente lo que la escuela necesita poder reconstruir.

## Pantallas

- **`/[slug]/ficha`** (familia): los niños (solo nombre y grupo), los apoderados con su
  parentesco, las otras personas, y el botón de confirmar. Aviso en la portada mientras la
  ficha no esté confirmada.
- **`/[slug]/familias/[id]`** (quien ve familias): la misma ficha con teléfonos. La
  administración la edita y registra la confirmación en papel. En Familias, cada familia
  muestra si confirmó.

## Fases

1. `0023_ficha_de_familia.sql` + `supabase/verificacion/ficha-de-familia.sql` (prefijo 23).
2. Tipos, consultas, acciones con Zod.
3. Las dos pantallas, el aviso de la portada, navegación, auditoría y matriz.
4. Seed de la demo: fichas a medio llenar y confirmadas.

## Decisiones mías, para confirmar en el taller

1. **Sin dirección ni documento de identidad.** El requerimiento no los pide y
   `docs/PRIVACY.md` manda guardar lo mínimo. Si la escuela necesita el domicilio (visitas
   al hogar) o el documento de quien retira, se agrega con esa razón escrita; el documento
   iría en la capa de país, no en el núcleo.
2. **El equipo del grupo todavía no ve estos contactos.** Los verá en la vista de
   emergencia del curso (RF-B08), que sale con el módulo de cuidado y registra cada
   consulta. Hasta entonces los ven administración, gestión y secretaría.
3. **Una ficha por familia, no por niño**: las mismas personas retiran a todos los
   hermanos. Si un caso real necesita distinguir por niño, se resuelve con la escuela.

## Fuera de este PRP

Alergias, tratamientos, anamnesis y vista de emergencia (módulo de cuidado). Panel de
avance y recordatorios (RF-B05). Documentos adjuntos (RF-B07).
