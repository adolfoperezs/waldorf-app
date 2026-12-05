# Perfil del nino: una pagina que compone, no una tabla nueva (0026)

**Construido:** 2026-12-05, PRP-012, Etapa 2 del [[plan-mvp-2027]]. RF-B06 y RF-B09.

`perfil_de_nino(nino)` + tabla `enlaces_de_nino`. Pagina `/[slug]/ninos/[id]`.

Lo que no hay que deshacer:

- **El perfil no guarda nada nuevo del nino.** Compone lo que ya existe
  ([[ficha-de-familia]], [[consentimientos]], [[cuidado]], informes). Si una seccion
  necesita un dato nuevo, ese dato va en su modulo, con su permiso; no en `ninos`.
- **La base dice quien mira**: `perfil_de_nino` devuelve banderas (es_mi_familia,
  ve_familias, administra, es_equipo, le_ensena, es_colegio) y pone en null los datos que
  no tocan (el equipo ve nombre y grupo, no nacimiento ni familia). La pagina usa las
  banderas solo para no pedir lo que volveria vacio: cada seccion vuelve a pasar por su
  consulta de siempre.
- **No copia datos de salud.** La seccion "Salud y cuidado" son enlaces a /cuidado, a
  /familias/[id]/cuidado o a la vista de emergencia, que ya auditan. No agregar ahi los
  antecedentes "para ahorrar un clic".
- Abrir un perfil queda en la auditoria ('perfil_de_nino').
- **Enlaces**: `seccion` in (administrativa, pedagogica) y cada enlace hereda el permiso
  de su seccion (el criterio que RF-B07 pide para documentos). Administrativos: lee quien
  ve familias, escribe administracion. Pedagogicos: lee quien ensena en el grupo actual
  del nino (`app.ensena_al_nino`, sin reemplazos) y el colegio; escribe quien le ensena.
  La familia no ve ninguno. Nadie escribe en la seccion que no lee.
- Auditoria 'metadatos' en los enlaces: una carpeta compartida "con quien tenga el enlace"
  hace de la direccion una llave.
- Solo https, sin lista de proveedores (regla 5: no atarse a Drive).
- `perfil_de_nino` no devuelve la escuela: `perfilDeNino(escuelaId, ninoId)` comprueba
  que el nino sea de la escuela de la pagina por su grupo (o por `ninos` si no tiene).
- Postgres no acepta repeticiones de regex mayores a 255: el largo de la url se valida
  con char_length, no con `{4,490}`.

Decisiones mias pendientes del taller: terapias complementarias no se guarda (dato de
salud, misma decision que la anamnesis); la administracion no agrega enlaces pedagogicos.
