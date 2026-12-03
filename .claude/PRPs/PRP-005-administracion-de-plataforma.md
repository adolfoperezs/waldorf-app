# PRP-005: Administración de la plataforma

> **Estado**: COMPLETADO (2026-12-03)
> **Fecha**: 2026-12-03
> **Origen**: pedido del usuario: "una vista de administrador de la plataforma: ver todos
> los usuarios, dar de baja, respaldar información, asignar perfiles, dar permisos".
> El pedido cuenta como la revisión humana; las decisiones por defecto van marcadas ⚑.

## Objetivo

Quien opera el SaaS necesita ver y gobernar lo que pasa **entre** escuelas: qué escuelas
hay, quiénes son las personas, quién tiene qué rol, suspender una cuenta, dar de baja una
escuela, sacar un respaldo.

## El riesgo, y la regla que lo contiene

Todo el sistema existe para que nadie cruce de una escuela a otra. Este rol cruza, por
definición. Por eso:

1. **Sin puertas traseras invisibles.** La administración de plataforma NO lee por dentro
   los datos de una escuela (niños, aportes, ritmo). Ve cuentas, roles y conteos. Si
   necesita entrar a una escuela, se asigna un rol en ella como cualquiera, y eso queda en
   la auditoría **de esa escuela**, a la vista de su administración.
2. **Todo pasa por funciones** `plataforma_*` (security definer) que comprueban
   `app.es_admin_plataforma()` y registran cada acción en `auditoria`. Ninguna política de
   RLS se relaja y no se usa la `service_role`.
3. **El estado de plataforma vive en el esquema `app`**, que la API no expone:
   `app.administradores_plataforma` y `app.cuentas_suspendidas`. No son tablas de dominio
   (no llevan `escuela_id`) y nadie las lee ni escribe sin pasar por una función. En
   `perfiles` no podían ir: cada persona puede actualizar su propia fila.

## Qué se construye — `0012_plataforma.sql`

- Administradores de plataforma: agregar y quitar (nadie se quita a sí mismo, así siempre
  queda uno). El primero es quien creó la primera escuela.
- **Suspender una cuenta** ⚑: la persona puede iniciar sesión, pero no ve ninguna escuela
  ni puede crear una. Se aplica en `es_miembro`, `tiene_rol` y `escuelas_del_usuario`, de
  las que cuelgan todas las políticas. Bloquear el inicio de sesión mismo exigiría la
  `service_role`, que el proyecto prohíbe en rutas de usuario.
- **Dar de baja una escuela**: `escuelas.activa = false` la vuelve invisible para todos sus
  miembros. No se borra nada (hay obligaciones de conservación).
- **Asignar y quitar roles** en cualquier escuela.
- **Respaldo**: `exportar_escuela(escuela)` devuelve en JSON todas las tablas de dominio de
  esa escuela. La puede pedir la administración de plataforma y también la administración
  de la propia escuela (portabilidad, `PRIVACY.md`).
- Listados: escuelas con conteos, personas con sus roles y último ingreso, bitácora.

## "Dar permisos a los perfiles" ⚑

Los permisos de cada rol hoy son políticas de Postgres, escritas y probadas una por una
(`supabase/verificacion/`). Hacerlos editables desde una pantalla significa reemplazar
esas políticas por una tabla de permisos que consultan todas: es reescribir la seguridad
entera, y un clic equivocado podría abrirle los datos de los niños a quien no corresponde.

En esta entrega: **la matriz de permisos se muestra, no se edita**. Se asigna *qué rol
tiene cada persona*, que es lo que cambia en el día a día. Lo que ya es configurable sigue
siéndolo (qué comisión ve la economía). Si la escuela necesita permisos a medida, es un
proyecto propio con su PRP.

## Pantallas — `/plataforma`

Resumen · Escuelas (baja, respaldo) · Personas (suspender, roles, administradores) ·
Roles y permisos (matriz) · Bitácora.

## Fuera de alcance

- Respaldos automáticos y restauración: los da Supabase en el plan pago (diarios). El
  respaldo de aquí es una exportación manual descargable.
- Restaurar una escuela desde un respaldo JSON.
- Entrar "como" otra persona.

## Verificación

`supabase/verificacion/plataforma.sql`, ensayada con todas las anteriores en
`begin … rollback` antes del `db push`.
