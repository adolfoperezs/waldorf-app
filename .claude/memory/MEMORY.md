# Memoria del Proyecto - Indice

> Archivos organizados por carpeta (tipo). Max 200 lineas.
> Gestionado por skill memory-manager. Auto-memory de Claude Code DESACTIVADO.

## user/ - Sobre el usuario/equipo
(vacio)

## project/ - Proyectos y decisiones activas

- [tres-capas](project/tres-capas.md) - Nucleo universal, plantilla configurable y
  plugin pais. Si se mezclan, cada cliente nuevo es una rama de codigo.
- [aislamiento-rls](project/aislamiento-rls.md) - El aislamiento entre escuelas lo
  hace Postgres, no el codigo. Reglas no negociables de multi-tenancy.
- [correcciones-migraciones-iniciales](project/correcciones-migraciones-iniciales.md) -
  B1-B4 y ocho hallazgos menores corregidos antes del primer push. No revertir.
- [rpc-en-public-no-en-app](project/rpc-en-public-no-en-app.md) - PostgREST solo ve
  `public`. Que va en cada esquema y por que hay que revocar EXECUTE de PUBLIC.
- [auditoria-de-lecturas](project/auditoria-de-lecturas.md) - Postgres no dispara
  triggers en SELECT. Como se auditan las lecturas de niveles Menor y Sensible.
- [configuracion-pedagogica-como-dato](project/configuracion-pedagogica-como-dato.md) -
  Si sientes ganas de escribir un enum con vocabulario pedagogico, es una tabla.
- [invitaciones-por-enlace](project/invitaciones-por-enlace.md) - Enlace por WhatsApp,
  huella SHA-256, un solo uso. El correo solo protege si "Confirm email" esta activo.
- [stack-y-diseno](project/stack-y-diseno.md) - Tailwind v4, tokens del lineamiento de
  Kimun, panel lateral, React 19 vacia formularios, movil primero.
- [economia](project/economia.md) - Dos monedas, acuerdo no deuda, reglas de calculo
  duplicadas en TS y SQL que deben coincidir, comision ve solo sumas.
- [administracion-de-plataforma](project/administracion-de-plataforma.md) - El unico rol
  que cruza escuelas: estado en `app`, funciones plataforma_*, sin puerta trasera.
- [informes-de-desarrollo](project/informes-de-desarrollo.md) - Nivel Sensible: inmutables al
  emitir, versiones, la administracion no los ve, linea de tiempo de la familia.
- [plan-mvp-2027](project/plan-mvp-2027.md) - Plan aprobado el 2026-12-05, en desarrollo
  continuo. Que esta bloqueado por la escuela y que queda para el taller de estamentos.
- [roles-y-equipo-del-grupo](project/roles-y-equipo-del-grupo.md) - Master, gestion y
  secretaria; el master no lee lo pedagogico; dos masters; una sola maestra principal.
- [demo-publica](project/demo-publica.md) - La demo se recorre sin cuenta: vistas como dato,
  clave nueva en cada entrada, cuentas sinteticas encerradas en su escuela.
- [lista-del-curso](project/lista-del-curso.md) - Las familias ven nombres de companeros
  y apoderados de su curso: excepcion acotada a 0008. Y como reactivar Supabase pausado.
- [consentimientos](project/consentimientos.md) - Respuestas que solo se agregan, texto
  versionado e inmutable al responderse, y la lista del curso apagada sin su consentimiento.
- [ficha-de-familia](project/ficha-de-familia.md) - Contactos sin cuenta, confirmacion que
  solo se agrega, un apoderado no ve el telefono del otro, y nada de salud en la ficha.
- [cuidado](project/cuidado.md) - Salud de menores en modulo aparte: consentimiento
  explicito, nadie lee por la tabla, auditoria solo de metadatos, vista de emergencia.
- [avance-de-fichas](project/avance-de-fichas.md) - Rondas que deciden que confirmaciones
  cuentan sin borrar ninguna; "al dia" se calcula solo en avance_de_fichas.
- [correo-del-sistema](project/correo-del-sistema.md) - Cola `correos` + tarea diaria con
  clave propia (huella en `app`), sin llave de servicio. Nace apagado. Sin datos de ninos.
- [asistente-waldorf](project/asistente-waldorf.md) - Chat con IA para el equipo: no lee
  datos de la escuela, no guarda conversaciones, topes y roles los fija la plataforma.
  Nace apagado (falta la llave). La bitacora quedo en pausa y su borrador es el 0029.
- [perfil-del-nino](project/perfil-del-nino.md) - Una pagina que compone secciones ya
  existentes; la base dice quien mira; enlaces a carpetas con el permiso de su seccion.
- [ritmo-por-nino](project/ritmo-por-nino.md) - Ciclos jardin/escolar, ritmo semanal por
  grupo, y como se reconcilia un lineamiento de UI con el dominio.

## feedback/ - Correcciones y preferencias

- [probar-en-el-sitio](feedback/probar-en-el-sitio.md) - Sin pruebas locales: build limpio,
  push, y el usuario prueba en Vercel. Las tareas operativas las hago yo.
- [token-supabase](feedback/token-supabase.md) - El usuario decidio no rotar el token.
  No insistir. Pero nunca escribirlo en archivos del repositorio.

## reference/ - Donde encontrar cosas

- [verificacion](reference/verificacion.md) - Las tres consultas de tenancy-guard, el
  test de aislamiento y que se corre despues de cada migracion y cada feature.
- [escollos-de-tests](reference/escollos-de-tests.md) - Un UPDATE sin `.select()` miente
  cuando la RLS filtra la fila, y un `.click()` de Playwright no espera a que la pagina
  cambie. Los dos dan sintomas que apuntan al sitio equivocado.
- [escollos-de-dependencias](reference/escollos-de-dependencias.md) - @supabase/ssr y
  supabase-js tienen que ir a la par o todo tabla tipa como `never`. Los tests pasan
  igual: el sintoma solo sale en tsc.
