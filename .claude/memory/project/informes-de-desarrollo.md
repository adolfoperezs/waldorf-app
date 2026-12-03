# Informes de desarrollo: nivel Sensible (0013)

**Decidido:** 2026-12-03, a pedido del usuario ("los profesores generan informes con
fecha; los padres los siguen en una linea de tiempo a traves de los anios").

- Tabla `informes_desarrollo`. Estados: borrador → emitido → compartido (`en_revision`
  existe en el enum por DOMAIN, sin flujo todavia).
- **Quien:** escribe un maestro vigente del grupo ACTUAL del nino; edita y emite solo el
  autor; leen los maestros del grupo y el colegio de maestros; la familia, solo lo
  compartido. **La administracion NO** (tabla de acceso del nivel Sensible en PRIVACY).
- **Inmutable al emitir** (invariante 7): lo garantiza el trigger `app.proteger_informe`,
  no solo las funciones. Corregir = `nueva_version_de_informe` (borrador con
  `reemplaza_a`). A la familia no se le anuncia una correccion hasta que se comparte.
- **Sin privilegios de tabla para la API**: todo por funciones definer que registran la
  lectura (`app.registrar_lectura`). La auditoria de escrituras va en modo `metadatos`:
  el texto del informe nunca se copia a la bitacora.
- `grupo_nombre` se guarda como TEXTO al crear: el grupo se renombra cada anio y el
  informe debe seguir diciendo en que curso estaba el nino. Es la base de la vista
  longitudinal.
- El formulario "Guardar y emitir" va en UN envio: emitir por separado dejaria inmutable
  lo ultimo guardado, no lo que esta en pantalla.
- De paso: `ninos_familia_fk` paso de `restrict` a `no action`, y la escuela ahora se
  borra en cascada de una vez (el trigger deja borrar informes emitidos solo si su
  escuela ya no existe).

**Pendiente de Fase 4:** observaciones, redaccion asistida por IA (exige consentimiento),
encuentros uno a uno. **Pendiente de Fase 3:** consentimiento de la familia.

**How to apply:** una lectura nueva de informes = funcion definer con filtro explicito +
`registrar_lectura` + caso en `supabase/verificacion/informes.sql`. Relacionado:
[[auditoria-de-lecturas]], [[aislamiento-rls]], [[lista-del-curso]].
