# PRP-010: Cuidado — alergias, tratamientos y vista de emergencia

> **Estado**: HECHO (0024 aplicada el 2026-12-05). Aprobado dentro de la Etapa 2 de `docs/PLAN-MVP-2027.md`; quedan por confirmar en el taller y con el abogado las "Decisiones mías"
> **Fecha**: 2026-12-05
> **Requerimientos**: la parte sanitaria de RF-B02, y RF-B08. La anamnesis (RF-B03) va en
> su propio PRP.

## Objetivo

Que la maestra y su equipo sepan, desde el teléfono y en un toque, **qué cuidado necesita
cada niño de su curso y a quién llamar**. Y que eso lo complete la familia, no la escuela
de memoria.

Son datos de salud de menores. `docs/PRIVACY.md` los prohíbe como atributo del niño y
exige módulo separado, acceso propio, consentimiento explícito y retención acotada. Este
PRP es ese módulo (decisión 2 del plan).

## Modelo

| Tabla | Qué es | Nivel |
|---|---|---|
| `antecedentes_de_cuidado` | Un antecedente de un niño: una alergia, un tratamiento en curso u otro cuidado. Qué es, qué hacer, y hasta cuándo si tiene término | Sensible |
| `confirmaciones_de_cuidado` | "Lo de este niño está al día" (también cuando no hay nada que anotar). Solo se agrega | Menor |

- **`clase`** (`alergia`, `tratamiento`, `cuidado`): no es vocabulario pedagógico sino cómo
  se ordena la vista de emergencia; por eso es un valor fijo, como `efecto`.
- **Sin diagnósticos.** Se anota lo que el equipo necesita para cuidar ("alergia a la
  picadura de abeja; lleva autoinyector en la mochila"), no una caracterización del niño.
  Los textos de ayuda lo dicen.
- **`hasta`**: un tratamiento con término deja de mostrarse solo al pasar la fecha.

## Reglas

- **Consentimiento explícito.** El módulo se enciende con un consentimiento de efecto
  `cuidado` (nuevo valor, junto a `lista_del_curso`). Sin él, nadie anota nada. Con él,
  solo se anota para las familias cuya última respuesta es un sí.
- **Si la familia retira el consentimiento**, el equipo deja de ver sus antecedentes de
  inmediato. La familia los sigue viendo y puede borrarlos; no se borran solos, para que
  un toque equivocado no deje a un niño sin su alerta de alergia.
- **Escriben la familia y la administración** (la ficha en papel), solo por funciones de
  la base. Por la API la tabla no se escribe.
- **Leen**: la familia, lo de sus hijos. El equipo vigente del grupo —incluido un
  reemplazo, que es quien más lo necesita— y la administración, **solo por funciones que
  registran cada consulta**. Gestión, secretaría, colegio de maestros y comisiones, no.
- **Auditoría solo de metadatos** en los antecedentes: quién y cuándo, nunca el
  contenido. La bitácora no es un segundo lugar donde vive el dato de salud.
- **Quitar es borrar.** Un antecedente que ya no aplica desaparece: retención acotada.

## Vista de emergencia del curso (RF-B08)

`emergencia_de_grupo(grupo)`: por cada niño vigente, sus antecedentes vigentes, sus
apoderados con parentesco y teléfono, y los contactos de su ficha (quién retira, a quién
llamar). Una consulta auditada por grupo.

Es la **segunda excepción acotada** de privacidad, junto a la lista del curso: el equipo
del grupo no ve teléfonos en ningún otro lugar del sistema. Aquí sí, porque es para lo
que se piden.

Pantalla `/[slug]/emergencia`: en el menú del equipo; con un solo curso abre directo
(menú → Emergencia: dos toques). Los teléfonos son enlaces para llamar.

## Pantallas

- **`/[slug]/cuidado`** (familia): por cada hijo, sus antecedentes, agregar, corregir,
  quitar y confirmar. Si falta el consentimiento, lleva a responderlo.
- **`/[slug]/familias/[id]`** (administración): enlace a la misma pantalla para cargar lo
  que llegó en papel.
- **`/[slug]/emergencia`** (equipo del grupo y administración).

## Decisiones mías, para confirmar en el taller y con el abogado

1. **Quién lee**: equipo del grupo y administración. Si secretaría atiende las
   emergencias, se suma con una línea; preferí partir de menos.
2. **Retirar el consentimiento oculta, no borra.** Un abogado debe decir si la ley pide
   borrado inmediato; el cambio sería un disparador de una línea.
3. **Al egresar un niño** sus antecedentes dejan de mostrarse (la vista es de vigentes),
   pero el borrado definitivo queda para las reglas de retención, que no existen aún.
4. **El texto del consentimiento de cuidado** lo escribe la escuela con su abogado. La
   demo tiene uno inventado.

## Fases

1. `0024_cuidado.sql` + `supabase/verificacion/cuidado.sql` (prefijo 24).
2. Tipos, consultas, acciones con Zod; el formulario de consentimientos aprende el
   segundo efecto.
3. Las tres pantallas, navegación, auditoría, matriz, `docs/PRIVACY.md`.
4. Seed de la demo.

## Fuera de este PRP

Anamnesis (RF-B03). Documentos adjuntos: certificados, informes de terapias (RF-B07).
Panel de avance (RF-B05). Reglas de retención y borrado al egreso.
