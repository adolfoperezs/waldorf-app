# Cuidado: salud de menores en un modulo aparte (0024)

**Construido:** 2026-12-05, PRP-010, Etapa 2 del [[plan-mvp-2027]]. Es el "modulo separado
con acceso propio, consentimiento explicito y retencion acotada" que exige docs/PRIVACY.md.

`antecedentes_de_cuidado` (alergia | tratamiento | cuidado; que es, que hacer, hasta
cuando) y `confirmaciones_de_cuidado` (solo se agrega; tambien "nada que anotar").

Lo que no hay que deshacer:

- **Nadie lee los antecedentes por la tabla salvo la propia familia.** No hay politica de
  SELECT para administracion ni para maestros, a proposito: entran por
  `cuidado_de_familia` y `emergencia_de_grupo`, que registran la consulta. No agregar una
  politica "para simplificar una pantalla".
- **No se escribe por la API**: solo `anotar_cuidado`, `corregir_cuidado`, `quitar_cuidado`
  y `confirmar_cuidado`, que exigen familia vigente o administracion.
- **Consentimiento explicito**, via [[consentimientos]]: efecto `cuidado`. Sin tipo activo
  con ese efecto el modulo esta apagado; sin el si de la familia no se anota, ni siquiera
  la administracion. Si la familia lo retira, el equipo deja de ver de inmediato
  (`cuidado` viene null en la emergencia: "no autorizo" != "no tiene nada"); la familia
  sigue viendo lo suyo y puede borrarlo.
- **Auditoria 'metadatos'**: el contenido de salud nunca entra a la bitacora. Hay una
  prueba que lo comprueba.
- **Quitar es DELETE de verdad.** Es el unico dato del sistema que se borra asi: retencion
  acotada.
- **La vista de emergencia incluye al reemplazo** (`app.es_maestro_de_grupo`, no
  `app.ensena_en_grupo`), y es el unico lugar donde el equipo ve telefonos: segunda
  excepcion acotada de privacidad, junto a [[lista-del-curso]].
- `clase` es un check y no una tabla: ordena la vista de emergencia, no es vocabulario
  pedagogico (igual que `efecto`).

**Decisiones mias, por confirmar en el taller y con un abogado** (en el PRP): leen equipo
del grupo y administracion, no secretaria; retirar el consentimiento oculta y no borra;
el borrado al egreso espera las reglas de retencion.

**Pendiente:** anamnesis (RF-B03), con permiso mas estrecho y cuestionario de la escuela.

Pantallas: `/[slug]/cuidado` (familia), `/[slug]/familias/[id]/cuidado` (administracion,
papel) y `/[slug]/emergencia` (equipo). Codigo en `src/features/cuidado/`.
Relacionado: [[ficha-de-familia]], [[auditoria-de-lecturas]].
