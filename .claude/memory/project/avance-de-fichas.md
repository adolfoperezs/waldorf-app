# Avance de fichas: rondas que deciden que confirmaciones cuentan (0025)

**Construido:** 2026-12-05, PRP-011, Etapa 2 del [[plan-mvp-2027]]. Primera mitad de
RF-B05; el recordatorio por correo va en su propio PRP.

`rondas_de_fichas` (nombre, `desde`, `plazo` opcional) y dos funciones:
`ronda_de_fichas_vigente(escuela)` y `avance_de_fichas(escuela)`.

Lo que no hay que deshacer:

- **La ronda no toca las confirmaciones.** `confirmaciones_de_ficha` y
  `confirmaciones_de_cuidado` siguen siendo solo-agregar ([[ficha-de-familia]],
  [[cuidado]]). La ronda vigente (la de `desde` mas reciente que ya empezo) decide cuales
  cuentan: las hechas desde ese dia, en la zona de la escuela. Sin ronda cuenta cualquiera.
- **"Al dia" se calcula en un solo lugar**: `avance_de_fichas`. Ficha confirmada en la
  ronda + cero consentimientos pendientes o por renovar (un "no" es respuesta) + cuidado
  confirmado de cada hijo vigente, solo si la familia autorizo los datos de cuidado. El
  conteo de consentimientos repite en SQL la regla de `estadoDe` (TypeScript,
  [[consentimientos]]): si una cambia, cambia la otra.
- **La funcion no lleva nombres ni salud**, solo ids y booleanos; por eso no registra
  lectura. El panel no pide los nombres de los ninos: dice "Cuidado", no de quien.
- Quien ve familias recibe todas las familias activas; un apoderado, la suya. `miAvance`
  cruza con `familia_miembros` porque una administradora que ademas es apoderada recibe
  toda la escuela.
- Las pantallas que ya tienen la fecha de una confirmacion usan `cuentaEnRonda` con
  `cuenta_desde` (el instante lo calcula Postgres: nada de zonas horarias en TypeScript).
- **Abren rondas administracion y gestion** (no el colegio de maestros, aunque
  `app.es_gestor` lo incluya): la politica usa `app.tiene_rol` con esos dos roles.
- El recordatorio de WhatsApp es general, sin nombres de familias: nadie queda senalado
  ante el curso.
- El plazo es una fecha para comunicar, no un cierre.

Decisiones mias pendientes del taller: una ronda vale para toda la escuela (no por
curso); abrirla no avisa a nadie por si sola.
