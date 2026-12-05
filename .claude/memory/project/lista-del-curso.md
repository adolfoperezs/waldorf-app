# La lista del curso es una excepcion acotada de privacidad (0011)

**Decidido por el usuario:** 2026-11-26. "Los apoderados deben poder ver los nombres de
las personas del curso de su hijo: los companeros y los apoderados."

0008 habia cerrado `ninos` y `perfiles` (una familia solo veia a su propia familia). Esto
abre UNA ventana, por la funcion definer `public.companeros_de_curso(escuela)`:

- solo nombres (nino: nombre preferido + apellidos; apoderados: nombre completo);
- solo del grupo donde quien pregunta tiene un hijo vigente;
- exige membresia vigente de quien mira y de cada apoderado mostrado;
- audita una lectura por GRUPO (`tabla = 'companeros_de_curso'`, `registro_id = grupo`),
  no una por nino.

Las tablas siguen cerradas: no relajar `ninos_select`, `perfiles_select_escuela` ni los
privilegios por columna para "simplificar" esto. La pagina es `/[slug]/curso`; la consulta
NO va en el marco ni en la portada, porque cada llamada escribe en la auditoria.

**Why:** la comunidad se organiza por curso; sin saber quien es quien no funciona.

**How to apply:** si piden mostrar mas (telefonos, correos, cumpleanos), es otra decision
de privacidad: preguntar y dejarla escrita en docs/PRIVACY.md antes de tocar la funcion.
Desde 0021 depende de un consentimiento de la familia: ver [[consentimientos]].
Relacionado: [[aislamiento-rls]], [[auditoria-de-lecturas]].

Nota operativa: el proyecto de Supabase (plan gratis) se pausa tras una semana sin uso.
Si la API responde "Database is possibly not accessible", revisar
`GET /v1/projects/{ref}` (status INACTIVE) y reactivar con `POST .../restore` (~4 min).
