# PRP-007: Cimientos de operación

> **Estado**: HECHO el 2026-12-05 (0017–0020), salvo las tres pruebas de navegador del punto 7, que esperan un ambiente de prueba
> **Fecha**: 2026-12-05
> **Requerimientos**: RF-A04, RNF-03, RNF-05 y los huecos de operación del plan

## Objetivo

Lo que falta para que una escuela pueda operar sola con datos reales, sin depender de
decisiones que todavía son de la escuela (cuentas propias, correo, textos legales).

## Alcance

| # | Qué | Base de datos | Pantallas |
|---|---|---|---|
| 1 | **Auditoría de la escuela** (RF-A04). El máster ve quién hizo qué y cuándo. Nunca el contenido | Nada: `auditoria_select` ya es del máster (0016) | `/[slug]/auditoria` |
| 2 | **Páginas de error** en español: no encontrado, error, cargando | — | `not-found`, `error`, `loading` |
| 3 | **Cabeceras de seguridad** y quitar `experimental.mcpServer` | — | `next.config.ts` |
| 4 | **Cerrar la creación de escuelas**: solo la administración de plataforma | `0017`: `crear_escuela` exige `app.es_admin_plataforma()` | Inicio y `/nueva-escuela` |
| 5 | **Mi cuenta**: nombre, teléfono y contraseña propios | Función para el teléfono propio (la columna no se escribe por la API desde 0008) | `/[slug]/mi-cuenta` |
| 6 | **Corregir lo que hoy solo se crea**: niños (editar, cambiar de grupo, egreso), familias (renombrar, quitar integrante, dar de baja), encuentros y festividades (editar, borrar), ciclos y comisiones (renombrar) | Funciones auditadas para niños; el resto por RLS existente | Las pantallas de cada uno |
| 7 | **Red de seguridad**: CI (tipos, linter, build), script de verificación en el repositorio (sin el token), ruta de salud | — | `.github/workflows`, `scripts/`, `/salud` |

## Decisiones

- **La auditoría muestra el movimiento, no el dato.** La consulta pide solo tabla,
  operación, actor y fecha: nunca `datos_antes` ni `datos_despues`. Es el mismo criterio
  de la bitácora de plataforma.
- **Cerrar `crear_escuela` no rompe las pruebas**: los archivos de
  `supabase/verificacion/` crean sus escuelas como un administrador de plataforma de
  prueba. El primer administrador de una base vacía se siembra una sola vez por la API de
  gestión, documentado en `docs/SETUP.md`; nunca desde la aplicación.
- **Los cambios sobre niños van por funciones** que dejan el cambio en la auditoría, igual
  que las lecturas (0007, 0008): las columnas de `ninos` no se escriben por la API.
- **Un egreso no borra**: el niño queda con fecha de egreso y sale de las listas. Los
  plazos de conservación son de `docs/PRIVACY.md` y de la Etapa 2.
- **Una baja de familia tampoco borra** (0019): `activa = false`, sus niños egresan ese
  día, sus enlaces pendientes se revocan y sus integrantes dejan de entrar como familia,
  salvo que tengan otra familia activa. Reactivarla devuelve la entrada a sus integrantes;
  los niños se reincorporan uno a uno, porque puede que no vuelvan todos.
- **Las ocho funciones de 0019 son SECURITY DEFINER con permiso explícito**: Postgres pide
  poder leer una columna para filtrar por ella, y las de `ninos` no se leen por la API. Un
  registro ajeno y uno que no existe responden lo mismo (42501).
- **Encuentros y festividades sí se borran**: no son datos de personas. Borrar un
  encuentro se lleva sus inscripciones; queda en la auditoría.

## Fuera de este PRP

Lo que depende de la escuela (Etapa 0): producción a su nombre, respaldo diario cifrado
(necesita sus secretos), correo remitente. Y los consentimientos, que son la Etapa 2.

## Orden

1 → 2 → 3 (solo pantallas), 4 (migración propia), 5, 6, 7. Cada uno se publica solo.
