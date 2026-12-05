# Roles de gestion y equipo del grupo (0015-0016, PRP-006)

**Decidido:** 2026-12-05, al aprobar `docs/PLAN-MVP-2027.md`.

## Roles

- Tres roles nuevos: `admin_master`, `gestion`, `secretaria`. Reglas fijas en la base, no
  una matriz editable (decision 5 del plan).
- **El master gestiona todo y no lee lo pedagogico** (decision 1). Implementado en UN solo
  lugar: `app.tiene_rol` hace valer `admin_master` donde se pide `administracion`,
  `gestion` o `secretaria`, y nunca donde se pide un rol pedagogico. Por eso no hubo que
  tocar las 57 politicas: solo las siete cuyo alcance cambia.
- Solo el master escribe membresias del equipo e invitaciones de cualquier rol, ve la
  auditoria de la escuela y exporta el respaldo. `administracion` conserva familias,
  ninos, acuerdos y aportes, y solo suma/invita `familia`.
- `app.ve_familias` (administracion, gestion, secretaria): leer familias, ninos,
  contactos y miembros. `app.es_gestor` suma `gestion`.
- **Al menos dos masters**: trigger `membresias_cuidar_masters`. Nunca cero; con dos o mas,
  nunca menos de dos. Con uno solo se permite (escuela recien creada) y Miembros avisa.
- Quien era `administracion` paso a `admin_master` en la migracion. `crear_escuela` deja al
  creador como master.

## Equipo del grupo

- El usuario corrigio la recomendacion de co-guias: **"un curso o grupo tiene mas maestras
  pero solo una maestra principal"**. El invariante 4 no cambio: `guia` sigue unica.
- `tipo_maestro` suma `curso` (otra maestra, mismo acceso que la guia) y `reemplazo`
  (exige `hasta`; ve ninos y ritmo, no informes: `app.ensena_en_grupo`).
- `grupos.niveles text[]`: los niveles de un multigrado. Texto de la escuela, no enum.

## En TypeScript

`cargarEscuela` entrega `esMaster`, `esAdministracion`, `esGestor`, `veFamilias`. Cada una
replica una funcion de la base; solo deciden que mostrar.

**How to apply:** un permiso nuevo se expresa con `app.tiene_rol` / `app.es_gestor` /
`app.ve_familias` / `app.es_master`, no comparando `rol = 'administracion'` a mano: asi el
master queda bien resuelto solo. Nunca incluir `admin_master` en una lista de roles
pedagogicos. Si cambia una regla: migracion, `supabase/verificacion/roles.sql`,
`src/features/plataforma/lib/matriz.ts` y `docs/MAPA.md` seccion 3.

**Escollo:** Postgres no deja usar un valor de enum en la transaccion que lo crea. Los
valores van en una migracion (0015) y su uso en la siguiente (0016).

Relacionado: [[plan-mvp-2027]], [[informes-de-desarrollo]], [[aislamiento-rls]].
