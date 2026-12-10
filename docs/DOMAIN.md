# Modelo de dominio — Gestión escolar Waldorf

Este documento es la fuente de verdad del producto. Define el lenguaje ubicuo: los
nombres que usamos aquí son los nombres de las tablas, los tipos y las carpetas.

---

## 1. Por qué el modelo es distinto

El software escolar convencional asume esta cadena:

> alumno → curso anual → asignatura → nota → informe semestral

La pedagogía Waldorf no es esa cadena con otros nombres. Es otra estructura:

> familia → niño → grupo que persiste años → época → observación → informe narrativo

Cuatro diferencias estructurales, y de ellas se deriva casi todo lo demás:

**El eje temporal es la época, no el semestre.** El año se organiza en bloques de tres a
cuatro semanas dedicados a un tema. De la época cuelgan los contenidos, las festividades,
la minuta de alimentación, las jornadas y las campañas. La época es la columna vertebral
del sistema.

**El grupo persiste, el curso no.** Una cohorte acompaña al mismo maestro-guía durante
varios años (idealmente ocho). El grupo es una entidad con vida propia y con historia,
no una etiqueta del año escolar. La historia de un niño se lee longitudinalmente.

**La observación es el átomo, no la nota.** No hay calificaciones. La maestra registra
observaciones breves durante la época; el informe de desarrollo se compone después a
partir de ellas. Esto también es el foso competitivo: tres años de observaciones
acumuladas hacen que ninguna escuela se cambie de plataforma.

**La familia es la unidad, no el apoderado.** La familia aporta, participa en comisiones,
asiste a jornadas, tiene encuentros uno a uno. El niño cuelga de la familia.

Y una quinta que es económica más que pedagógica pero igual de estructural: **el aporte
tiene dos monedas, dinero y horas.** Muchas escuelas Waldorf combinan aporte económico
solidario por tramos con trabajo comunitario de las familias. Un sistema que solo modela
pesos no sirve para gestionar una escuela Waldorf real.

---

## 2. Gobierno y roles

No hay director. El gobierno es colegiado: el colegio de maestros toma decisiones
pedagógicas en conjunto, y la administración ejecuta. Las comisiones (huerto, economía,
construcción, festividades, cultura) son mixtas entre familias y equipo.

El modelo de permisos refleja esto: los roles no forman una jerarquía lineal donde uno
contiene al anterior. Son ámbitos distintos.

| Rol | Alcance |
|---|---|
| `admin_master` | Todo lo de administración, gestión y secretaría. Y solo él: roles del equipo, invitaciones de cualquier rol, auditoría y respaldo. **No lee lo pedagógico.** Al menos dos por escuela |
| `administracion` | Aportes, familias y niños. Invita familias; no asigna roles al equipo |
| `gestion` | Configuración de la escuela: año, grupos, comisiones, campañas. Consulta familias y contactos. No ve la economía |
| `secretaria` | Consulta familias, niños, contactos y miembros. No escribe |
| `colegio_maestros` | Configuración pedagógica: años, épocas, grupos, plantillas de informe |
| `maestro_guia` | Su grupo: observaciones, informes, encuentros, asistencia |
| `maestro_especialidad` | Los grupos donde enseña: observaciones acotadas |
| `comision` | Su comisión: tareas, presupuesto, campañas |
| `familia` | Sus propios hijos, sus aportes, el calendario público |

Una misma persona puede tener varios roles en una escuela, y roles en más de una escuela.
La membresía es la relación entre persona y escuela, y siempre lleva un rol.

Los cuatro primeros son los estamentos de gestión (0016, PRP-006). El administrador máster
es la única excepción a "ámbitos distintos": vale donde se pide administración, gestión o
secretaría. Nunca donde se pide un rol pedagógico: los informes de desarrollo son de quien
enseña y del colegio de maestros.

---

## 3. Entidades del núcleo

### Capa de tenencia

**`escuelas`** — el tenant. Slug, nombre, país, zona horaria, idioma, moneda.
Todo dato de dominio pertenece a exactamente una escuela.

**`perfiles`** — una persona. Existe una sola vez aunque pertenezca a varias escuelas.
Ligada a `auth.users`.

**`membresias`** — persona + escuela + rol, con vigencia. Es lo que consultan todas las
políticas de seguridad.

### Ritmo

**`anios_escolares`** — el año lectivo de una escuela. Fechas de inicio y fin. Solo uno
activo a la vez.

**`epocas`** — un bloque de tres a cuatro semanas con un tema. Pertenece a un año escolar.
Puede ser de toda la escuela (`grupo_id` nulo) o específica de un grupo. El orden importa:
las épocas se suceden, no se solapan dentro del mismo grupo.

**`festividades`** — las celebraciones del año: San Miguel, Martinmas, Adviento, Pascua de
Resurrección, la fiesta de la primavera. Cada escuela configura las suyas — esto varía
enormemente por hemisferio y por país, y es exactamente el tipo de cosa que nunca se
hardcodea.

**`eventos`** — jornadas comunitarias, asambleas, encuentros uno a uno, talleres,
reuniones de comisión. Tipado, con inscripción opcional y asistencia.

**`minutas`** — la propuesta de alimentación. Cambia por época y por día de la semana.
Muchas escuelas Waldorf asocian cada día a un cereal y a un ritmo semanal.

### Comunidad y economía

**`grupos`** — la cohorte. Nombre, año de cohorte, etapa. Persiste entre años escolares.
Un grupo multigrado anota los niveles que reúne (`niveles`, texto de la escuela).

**`grupo_maestros`** — el equipo del grupo, con vigencia y tipo. Es la relación plurianual
que caracteriza a Waldorf. Cuatro tipos: `guia` (la maestra principal, una sola), `curso`
(otra maestra del curso, con el mismo acceso), `especialidad` (con su materia) y
`reemplazo` (con fecha de término; ve al curso y su ritmo, no los informes).

**`familias`** — la unidad de participación. Una familia tiene miembros (perfiles) y niños. Su **ficha** dice quién
es cada apoderado para los niños, quién más puede retirarlos y a quién se llama en una
emergencia (`familia_contactos`); la familia la completa y la confirma
(`confirmaciones_de_ficha`). Sin datos de salud: esos van en el módulo de cuidado.

**`rondas_de_fichas`** — una vuelta de revisión ("Fichas 2027"): desde qué día cuentan
las confirmaciones de ficha y de cuidado, y con qué plazo. No borra nada: decide qué
confirmaciones cuentan. Una familia está **al día** cuando confirmó su ficha en la ronda
vigente, respondió sus consentimientos y, si autorizó los datos de cuidado, confirmó el
de cada hijo. Sin ronda, cuenta cualquier confirmación. Si la escuela quiere, la ronda
**recuerda sola** por correo cada tantos días a quien le falte algo.

**`correos`** — la cola y el registro de lo que el sistema envía por correo. No guarda
la dirección ni el texto: a quién, por qué (el *motivo*, que elige la plantilla) y si
salió. Un correo nunca lleva nombres de niños ni nada de salud. La escriben solo las
funciones de la base; la despacha una tarea diaria con su propia clave, sin la llave de
servicio.

**`consentimientos`** — lo que la escuela le pide aceptar a cada familia
(`tipos_consentimiento`), con el texto versionado (`textos_consentimiento`) y las
respuestas, que solo se agregan. Aparecer en la lista del curso depende de uno.

**`antecedentes_de_cuidado`** — lo que el equipo necesita saber para cuidar a un niño:
una alergia, un tratamiento en curso, otro cuidado. Lo anota la familia, con su
consentimiento explícito. **No es parte del registro pedagógico** ni una caracterización
del niño: es un módulo aparte, que solo ven el equipo de su curso (en la vista de
emergencia) y la administración. Ver `docs/PRIVACY.md`.

**`ninos`** — pertenece a una familia y a un grupo. Datos mínimos. Ver `docs/PRIVACY.md`.
Su **perfil** es una página que reúne lo que el sistema ya sabe de él, por secciones, y
muestra a cada quien solo las suyas; no guarda datos nuevos. Las carpetas que la escuela
ya usa se enlazan en `enlaces_de_nino`, y cada enlace hereda el permiso de su sección
(administrativa o pedagógica).

**`comisiones`** y **`comision_miembros`** — el trabajo comunitario organizado.

**`acuerdos_aporte`** — el compromiso de una familia para un año escolar: tramo, monto
mensual, horas mensuales comprometidas. Es un acuerdo, no una deuda: el lenguaje importa
y la UI debe reflejarlo.

**`aportes`** — el registro de lo efectivamente aportado, en dinero o en horas. Un aporte
en horas puede vincularse a una comisión o a una campaña.

**`campanas`** — recolección, ayuda o apoyo con una meta en dinero, en horas o en especies,
usualmente anclada a una época o a una festividad.

### Desarrollo del niño (fase 2)

**`observaciones`** — el átomo. Nota breve de un maestro sobre un niño, en una fecha, con
una época asociada. Texto libre más etiquetas configurables por escuela. Dato sensible:
acceso restringido al maestro del grupo y al colegio de maestros.

**`informes_desarrollo`** — el documento narrativo por período, compuesto a partir de las
observaciones. Tiene estados: borrador, en revisión, emitido, compartido con la familia.

**`encuentros`** — la reunión uno a uno maestra–familia, con acuerdos registrados.

---

## 4. Invariantes del dominio

Reglas que el sistema debe hacer cumplir, en la base de datos donde sea posible:

1. Todo dato de dominio pertenece a exactamente una escuela y nunca cruza esa frontera.
2. Las épocas de un mismo grupo no se solapan en el tiempo.
3. Un niño pertenece a exactamente una familia y a lo sumo un grupo por año escolar.
4. Un grupo tiene a lo sumo un maestro-guía vigente en una fecha dada. Es la maestra
   principal: el grupo puede tener más maestras, pero solo una principal.
5. Un acuerdo de aporte es único por familia y año escolar.
6. Solo un año escolar activo por escuela a la vez.
7. Un informe emitido es inmutable: las correcciones generan una nueva versión.
8. Una observación solo la puede leer un maestro del grupo del niño o el colegio de
   maestros. Nunca otra familia, y tampoco la administración ni el administrador máster
   (nivel Sensible, `docs/PRIVACY.md`).
9. Una escuela nunca queda sin administrador máster, y una vez que tiene dos no baja de dos.

---

## 5. La IA en el producto

Dos usos, y bien acotados. Cualquier otro exige enmendar esta sección primero.

Una regla vale para los dos: **la IA nunca evalúa, diagnostica ni caracteriza a un niño.**

### Asistencia a la redacción del informe narrativo (pendiente)

Redactar informes de desarrollo consume semanas del tiempo de las maestras. El sistema
compone un borrador a partir de las observaciones que la propia maestra registró.

Reglas duras:

- La IA solo reordena y redacta a partir de observaciones ya escritas por un humano.
- La maestra es siempre la autora: el borrador se edita y se aprueba antes de existir.
- Ninguna observación sale de la escuela sin consentimiento explícito y registrado.
- Todo uso queda en la auditoría.

### Asistente de consulta (PRP-015)

Un chat al que el equipo de la escuela le pregunta por pedagogía Waldorf y por cómo se usa
la aplicación. Conoce los documentos que la escuela le cargó (`documentos_del_asistente`).

Reglas duras:

- **No recibe datos de la escuela**: ni niños, ni familias, ni salud, ni informes, ni
  economía. Lo que sabe de la aplicación es cómo se usa, no lo que contiene.
- Ante una pregunta sobre un niño concreto orienta en general y deriva a la maestra o al
  colegio de maestros. No da consejo médico, terapéutico ni legal.
- No inventa funciones de la aplicación, y distingue lo que dicen los documentos de la
  escuela de la pedagogía Waldorf en general.
- Las conversaciones no se guardan. Queda el registro de uso (`consultas_al_asistente`):
  quién, cuándo y cuánto. Nunca el texto.
- Quién lo usa es un dato de cada escuela (`asistente_de_escuela`). Parte con el equipo;
  abrirlo a las familias es una decisión de la escuela, no un cambio de código.

---

## 6. Lo que deliberadamente NO modelamos

- Notas, promedios, rankings o cualquier forma de calificación numérica del niño.
- Perfiles psicológicos, temperamentos o tipologías almacenadas como atributo del niño.
  Es material pedagógico delicado, se presta al etiquetado permanente, y su lugar es la
  observación narrativa contextualizada, no un campo.
- Asistencia como instrumento de control. Si se registra, es para el acompañamiento
  pedagógico, no para sanción.
- Comparaciones entre niños o entre grupos.

Estas ausencias son decisiones de producto, no funcionalidades pendientes.
