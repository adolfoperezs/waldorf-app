# Consentimientos: solo se agregan, y la lista del curso depende de uno (0021)

**Construido:** 2026-12-05, PRP-008, Etapa 2 del [[plan-mvp-2027]].

Tres tablas: `tipos_consentimiento` (dato de la escuela, no enum), `textos_consentimiento`
(versiones; la vigente es la de numero mas alto) y `consentimientos` (las respuestas).

Lo que no hay que deshacer:

- **Las respuestas solo se agregan.** `authenticated` no tiene INSERT, UPDATE ni DELETE
  sobre `consentimientos`: se escribe solo por `responder_consentimiento` (la familia) y
  `registrar_consentimiento_en_papel` (administracion). Revocar es responder que no; el
  estado es la ULTIMA respuesta. No agregar una columna `revocado_en` ni un "editar".
- **Un texto respondido es inmutable** (trigger `app.proteger_texto_respondido`). Cambiarlo
  es publicar una version nueva; lo aceptado antes queda "por renovar" y SIGUE VALIENDO
  hasta que la familia responda otra vez (`app.consiente` mira la ultima respuesta, no la
  version).
- **`efecto` es lo unico que el codigo conoce de un tipo.** Hoy solo `lista_del_curso`.
  Es comportamiento del sistema, no vocabulario pedagogico, por eso es un check y no una
  tabla. Un solo tipo activo por efecto y escuela.
- **Sin tipo activo con efecto `lista_del_curso`, la lista esta apagada** para toda la
  escuela (`companeros_de_curso` no devuelve nada). Una escuela nueva nace con la lista
  apagada; la demo la enciende en su seed.
- `respondido_en` usa `clock_timestamp()`, no `now()`: con `now()` dos respuestas de la
  misma transaccion empatan y "la ultima" queda al azar.
- Un compromiso (`es_compromiso`) solo se acepta en linea; retirarlo es hablar con la
  escuela (administracion puede registrar el no en papel).

**Decisiones mias, por confirmar en el taller de estamentos** (estan en el PRP): ver la
lista no exige aparecer en ella; el consentimiento es por familia, no por nino; los
textos reales los escribe la escuela y los revisa un abogado (la demo tiene textos
inventados y la plantilla de Kimun no trae ninguno).

**How to apply:** un modulo nuevo que dependa de un permiso de la familia (imagen en
fotos, redaccion asistida) suma un valor a `efecto` y consulta `app.consiente(familia,
efecto)` dentro de la base, nunca en TypeScript. Pantallas: `/[slug]/consentimientos`
(familia) y `/[slug]/consentimientos/escuela` (quien ve familias; administracion edita).
Relacionado: [[lista-del-curso]], [[auditoria-de-lecturas]], [[configuracion-pedagogica-como-dato]].

**Escollo (0022):** un candado "no se borra" en un trigger BEFORE DELETE tambien frena la
cascada al borrar la escuela entera (el seed de la demo la borra y la vuelve a crear).
Todo candado de ese tipo deja pasar el DELETE cuando la escuela ya no existe, como
`app.proteger_informe` (0013). Probarlo borrando la escuela en el archivo de verificacion.
