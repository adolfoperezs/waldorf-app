# Administracion de plataforma: el unico rol que cruza escuelas (0012, PRP-005)

**Decidido:** 2026-12-03, a pedido del usuario.

- Estado en el esquema `app` (sin API, sin privilegios, RLS sin politicas):
  `app.administradores_plataforma` y `app.cuentas_suspendidas`. NO en `perfiles`: cada
  persona actualiza su propia fila y se haria administradora sola. NO en `public`:
  no son tablas de dominio y romperian tenancy-guard.
- Todo por funciones `public.plataforma_*` (definer): comprueban
  `app.es_admin_plataforma()` y registran en `auditoria` (`tabla = 'plataforma'`), con
  `escuela_id` cuando tocan una escuela, para que SU administracion lo vea.
- **Sin puerta trasera:** plataforma ve cuentas, roles y conteos, no el contenido de una
  escuela. Para entrar se asigna un rol (`plataforma_asignar_rol`), auditado. No agregar
  nunca un "o es admin de plataforma" a las politicas de RLS.
- Suspension y baja de escuela se aplican en `app.es_miembro`, `app.tiene_rol` y
  `app.escuelas_del_usuario` (y `crear_escuela`): de ahi cuelgan todas las politicas.
  Suspender no bloquea el login (eso exige service_role): deja a la persona sin escuelas.
- `exportar_escuela` recorre el catalogo: toda tabla de `public` con `escuela_id` entra
  sola al respaldo (menos `auditoria`). Tambien la puede pedir la administracion de la
  propia escuela (portabilidad).
- Los permisos por rol NO son editables: son politicas. La pantalla "Roles y permisos"
  muestra `src/features/plataforma/lib/matriz.ts`, que hay que mantener al dia a mano
  junto con docs/MAPA.md seccion 3 cuando cambie una politica.
- El primer administrador se sembro en la migracion: quien creo la primera escuela.

**Why:** operar el SaaS exige ver entre escuelas; hacerlo con service_role o relajando
RLS habria destruido la garantia de aislamiento que es el producto.

**How to apply:** una capacidad nueva de plataforma = una funcion `plataforma_*` nueva con
`app.exigir_admin_plataforma()`, `app.registrar_plataforma(...)` y su caso en
`supabase/verificacion/plataforma.sql`. Relacionado: [[aislamiento-rls]],
[[rpc-en-public-no-en-app]].
