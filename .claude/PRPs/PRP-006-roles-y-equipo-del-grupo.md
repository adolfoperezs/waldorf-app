# PRP-006: Roles de gestión y equipo del grupo

> **Estado**: APROBADO (plan MVP 2027, 2026-12-05; el usuario pidió desarrollar sin esperar revisión por PRP)
> **Fecha**: 2026-12-05
> **Requerimientos**: RF-A01, RF-A02, RF-A03 de `docs/lineamientos/2026-12-requerimientos-mvp-2027.md`

## Objetivo

Que el sistema distinga los estamentos que Kimün tiene de verdad (administrador máster,
gestión, administración, secretaría) y que un grupo pueda tener varias maestras con una
sola principal.

## Decisiones ya tomadas

- **El máster gestiona todo y no lee lo pedagógico** (decisión 1 del plan). Los informes de
  desarrollo siguen siendo de quien enseña y del colegio de maestros.
- **Reglas fijas en la base, no una matriz editable** (decisión 5).
- **Un grupo, una maestra principal, y más maestras** (corrección del usuario al aprobar).
  El invariante 4 del dominio no cambia: `guia` sigue siendo única.

## Modelo

### Roles (`rol_escuela`, tres valores nuevos)

| Rol | Qué abre |
|---|---|
| `admin_master` | Todo lo de administración, gestión y secretaría. Y solo él: membresías y roles del equipo, invitaciones de cualquier rol, auditoría de la escuela, respaldo |
| `administracion` | Familias y niños (escribe), acuerdos y aportes, invitar familias. Ya no asigna roles al equipo |
| `gestion` | Lo que hoy es "gestor": calendario, épocas, festividades, encuentros, grupos, comisiones, campañas. Lee familias, niños y contactos. No ve economía |
| `secretaria` | Lee familias, niños, contactos y miembros. No escribe ni ve economía |

Sin cambios: `colegio_maestros`, `maestro_guia`, `maestro_especialidad`, `comision`, `familia`.

**Cómo se implementa sin tocar las 57 políticas:** todas pasan por `app.tiene_rol` o
`app.es_gestor`. `tiene_rol` aprende que `admin_master` vale donde se pide
`administracion`, `gestion` o `secretaria` (nunca donde se pide un rol pedagógico), y
`es_gestor` suma `gestion`. Solo se reescriben las políticas cuyo alcance cambia:
membresías, invitaciones, auditoría, lectura de familias y niños.

**Migración de datos:** quien hoy es `administracion` pasa a `admin_master`. No pierde nada.

### Al menos dos másters (RF-A03)

Un trigger sobre `membresias`: una escuela nunca queda sin máster, y una vez que tiene dos
no puede bajar de dos. Con uno solo, la pantalla de Miembros avisa que falta el respaldo.

### Equipo del grupo (`tipo_maestro`, dos valores nuevos)

| Tipo | Quién | Reglas |
|---|---|---|
| `guia` | La maestra principal | Una vigente por grupo (invariante 4, sin cambios) |
| `curso` | Otra maestra del curso | Mismo acceso que la principal |
| `especialidad` | Especialista | Con materia |
| `reemplazo` | Reemplazo | Exige fecha de término. Ve el curso y su ritmo; no escribe informes |

`grupos.niveles text[]`: los niveles que reúne un grupo multigrado ("3°", "4°", "5°").
Es dato de la escuela, no un enum.

## Fases

1. `0015`: solo los valores nuevos de los dos enums (Postgres no deja usarlos en la misma
   transacción que los crea).
2. `0016`: funciones, políticas, trigger de másters, `grupos.niveles`, datos.
   Verificación: `supabase/verificacion/roles.sql` + todas las anteriores.
3. TypeScript: capacidades en `cargarEscuela`, navegación, Miembros, Grupos (equipo y
   niveles), matriz de permisos, seed de la demo.

## Fuera de este PRP

- Cerrar `crear_escuela` a la plataforma (migración propia: toca todas las pruebas).
- Qué ve cada rol de los datos que aún no existen (salud, anamnesis, bitácora): va en el
  PRP de cada módulo, con la matriz del taller de estamentos.
- "Informes" en la fila de Secretaría del requerimiento: si se refiere a los informes de
  desarrollo, contradice la decisión 1. Queda como pregunta para el taller.
