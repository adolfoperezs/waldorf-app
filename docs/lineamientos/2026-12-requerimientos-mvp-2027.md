# Requerimientos MVP 2027 — Sistema de gestión Kimun

Dec 4, 2026 · @Adolfo Pérez

## Propósito y alcance

El sistema inicial 2027 de Kimun debe resolver cuatro urgencias: el perfil completo de cada niño, la bitácora compartida del grupo, los avisos a familias y el reparto de tareas entre estamentos. Este documento traduce el levantamiento del 04-12-2026 en requerimientos con ID, para cruzarlos con la app Gestión Waldorf ya construida y desarrollar solo lo que falta.

- **Fuente:** reuniones de levantamiento con el equipo de Kimun (04-12-2026) y la matriz de levantamiento (Claude Sheets).
- **Alcance:** fase F1 (MVP 2027) en detalle; F2 y F3 solo como referencia.
- **Cómo usarlo:** para cada requerimiento, marcar en la matriz de match si ya existe, existe en parte o falta. Lo que falta pasa al backlog de desarrollo.

## Contexto y principios de diseño

Kimun opera hoy sobre Google Drive, Excel, papel, correo y WhatsApp, y gran parte del conocimiento vive en las personas. De 29 ámbitos levantados, 3 no tienen ninguna herramienta (contabilidad propia, compras y proveedores, comisiones) y solo 2 usan un servicio pagado propio del colegio.

Problemas que el MVP debe atacar:

- **Dependencia de personas:** se perdieron los correos con familias al quedar ligados a una persona; Canva, CapCut y el sitio web dependen de cuentas personales; gestión sostiene casi toda la operación.
- **Información del niño dispersa:** carpetas administrativas y pedagógicas separadas, fichas en papel que se pierden y datos sensibles sin control de acceso.
- **Lo pedagógico en papel:** bitácoras personales y de curso ("alma grupal") sin formato común ni acceso compartido.
- **Comunicación irregular con familias:** el correo semanal sale en días distintos y los avisos de materiales llegan tarde.

Principios que el sistema debe respetar:

1. **Cada rol ve solo lo que necesita.** Criterio explícito del equipo: no se trata de esconder, sino de dar a cada uno la información que su función requiere.
2. **Nada depende de una persona.** Cuentas, datos y procesos pertenecen a Kimun.
3. **Más fácil que el papel.** Pensado para el celular; si a la maestra le cuesta más que su libreta, no se usará.
4. **Digitalizar lo que ya funciona, no reemplazarlo:** revisión de acuerdos al inicio de cada reunión, bitácora grupal, entrevistas con formato tipo, declaración a conciencia en becas.
5. **Convivir con lo existente:** Drive, Gmail, WhatsApp y la plataforma de firma electrónica siguen operando mientras el sistema crece.
6. **Comunicar desde el cuidado:** la información sobre un niño se comparte primero con su familia y luego con la comunidad.

## Roles y permisos

El MVP necesita siete roles con acceso por módulo y por tipo de dato; la matriz final se define en el taller de estamentos (ver Supuestos y pendientes).

| Rol | Quién es | Ve y hace | No ve |
| --- | --- | --- | --- |
| Administrador máster | Al menos 2 personas de dirección o gestión | Todo; gestiona usuarios, roles y cuentas | — |
| Gestión | Encargada de gestión | Mesa de gestión completa, calendario, materiales, compras operativas, avisos a familias | Acuerdos económicos individuales y documentos legales, salvo que se le asigne |
| Administración | Encargada de finanzas y contratos | Datos de familias, contratos, acuerdos económicos, becas, documentos legales | Bitácoras y observaciones pedagógicas |
| Secretaría | Apoyo administrativo y académico | Certificados, informes, respuestas de correo, envíos por curso y a la comunidad, datos de contacto | Acuerdos económicos, anamnesis, documentos legales |
| Maestra de curso | Maestra a cargo de un grupo | Perfil pedagógico, ficha, alergias, contactos de emergencia y permisos de sus niños; bitácora individual y de curso; publica en "lo que vive el grupo" | Acuerdos económicos, documentos legales, niños de otros grupos (salvo reemplazo asignado) |
| Equipo pedagógico del grupo | Especialistas y reemplazos | Bitácora de curso y datos de emergencia del grupo asignado | Lo mismo que la maestra, más la bitácora individual de otra maestra |
| Familia | Apoderados | Ficha y permisos de sus hijos (edita), calendario, avisos, "lo que vive el grupo", informes y planificación de su curso | Datos de otras familias, salvo el listado de compañeros si el colegio lo habilita |

Tipos de dato sensibles que requieren permiso explícito: anamnesis, alergias y tratamientos, documentos de identidad, temas legales entre los padres, acuerdos económicos y becas.

## Requerimientos funcionales del MVP 2027

El MVP tiene 6 bloques y 36 requerimientos: 27 imprescindibles (Must) y 9 deseables (Should). La columna Origen remite a las necesidades de la matriz de levantamiento.

### A. Base: colegio, usuarios y cuentas

| ID | Requerimiento | Prioridad | Criterio de aceptación | Origen |
| --- | --- | --- | --- | --- |
| RF-A01 | Registro del colegio, niveles y cursos (incluye Grupo Semilla y multigrados, ej. 3°-4°-5°) | Must | Un curso puede agrupar varios niveles y tener más de una maestra | N-02 |
| RF-A02 | Usuarios con roles y permisos por módulo y por tipo de dato (ver Roles y permisos) | Must | Un usuario sin permiso no ve ni descarga el dato, ni por búsqueda ni por exportación | N-02, N-17 |
| RF-A03 | Al menos dos administradores máster; ninguna función crítica queda asignada a una sola persona | Must | El sistema impide dejar un módulo sin responsable de respaldo | N-16 |
| RF-A04 | Registro de quién accedió o modificó datos sensibles | Should | Bitácora de auditoría consultable por el administrador máster | N-17 |
| RF-A05 | Inventario de herramientas externas del colegio (nombre, costo, titular de la cuenta, administradores) | Should | Lista exportable; alerta si una cuenta tiene un solo administrador o es personal | N-16 |

### B. Perfil del niño y fichas en línea (M-01)

| ID | Requerimiento | Prioridad | Criterio de aceptación | Origen |
| --- | --- | --- | --- | --- |
| RF-B01 | Ficha de familia: un grupo familiar con uno o más hijos, apoderados y quién puede retirar | Must | Una familia con varios hijos se registra una sola vez | N-02, N-25 |
| RF-B02 | Formulario en línea para que las familias completen ficha familiar, contactos de emergencia, alergias y tratamientos | Must | Funciona en celular; se puede guardar a medias y retomar | N-25 |
| RF-B03 | Anamnesis en línea con acceso restringido | Must | Solo la ven los roles autorizados en la matriz de permisos | N-25, N-17 |
| RF-B04 | Consentimientos y compromisos con aceptación digital: redes sociales, salidas pedagógicas, compromisos de la familia | Must | Queda registro de quién aceptó, cuándo y qué versión del texto | N-25 |
| RF-B05 | Panel de avance de fichas por curso con recordatorio automático a familias pendientes | Must | Antes de marzo, gestión ve qué fichas faltan y el sistema envía recordatorios | N-25 |
| RF-B06 | Perfil único del niño con secciones: administrativa, pedagógica, fichas, permisos, terapias complementarias | Must | Cada sección respeta los permisos del rol que la mira | N-02 |
| RF-B07 | Carga de documentos al perfil: informes de terapias, certificados, documentos de identidad, contratos y anexos | Must | Cada documento hereda el permiso de su sección | N-02 |
| RF-B08 | Vista rápida de emergencia por curso: alergias, tratamientos y teléfonos | Must | Accesible desde el celular por la maestra y su equipo en menos de 3 toques | N-25 |
| RF-B09 | Enlace a la carpeta de Drive existente de cada niño mientras dura la migración | Should | El perfil muestra el enlace a sus carpetas actuales | N-02 |

### C. Bitácora del grupo (M-03)

| ID | Requerimiento | Prioridad | Criterio de aceptación | Origen |
| --- | --- | --- | --- | --- |
| RF-C01 | Bitácora de curso ("alma grupal") compartida con el equipo pedagógico del grupo | Must | Una nueva maestra asignada al curso lee toda la historia del grupo | N-11 |
| RF-C02 | Bitácora individual de la maestra, privada por defecto y compartible | Must | La maestra decide qué entradas comparte | N-10 |
| RF-C03 | Entrada diaria rápida desde el celular: clase principal, objetivos, época, observaciones del grupo | Must | Una entrada se registra en menos de 2 minutos; acepta "sin novedad" | N-10 |
| RF-C04 | Observaciones por niño vinculadas a una entrada (ej. cómo llegó, cómo vivió la actividad) | Must | Desde el perfil del niño se ve su historial de observaciones | N-10, N-12 |
| RF-C05 | Formato mínimo configurable por el colegio (base: propuesta de Silvia) y "carta de navegación" de qué observar | Must | El colegio edita campos y guía sin programar | N-10 |
| RF-C06 | Vista "en qué está el grupo hoy" para reemplazos: época, contenidos, materiales | Must | Un reemplazo asignado la ve sin acceso a la bitácora individual | N-14 |
| RF-C07 | Cuaderno del profesor por materia | Should | Entradas filtrables por materia | N-10 |
| RF-C08 | Fotos y adjuntos en las entradas | Should | Se sube una foto desde el celular en la misma entrada | N-10 |

### D. Calendario y avisos a familias (M-02 y M-07)

| ID | Requerimiento | Prioridad | Criterio de aceptación | Origen |
| --- | --- | --- | --- | --- |
| RF-D01 | Calendario anual con hitos, festividades y épocas por curso, cargado desde la planificación | Must | Reemplaza al PDF de Canva; vista por curso y por familia | N-22 |
| RF-D02 | Época o festividad en curso visible para cada familia (ej. Adviento en Semilla) | Must | La familia ve qué vive el grupo hoy y lo que viene | N-22 |
| RF-D03 | Avisos automáticos a familias por correo y notificación, programados con anticipación (ej. 15 o 30 días) | Must | Disfraces, materiales y festividades se avisan sin intervención manual | N-22 |
| RF-D04 | Correo semanal de la maestra con plantilla y día fijo de envío | Must | El sistema recuerda a la maestra y programa el envío el mismo día cada semana | N-07 |
| RF-D05 | Archivo de los correos semanales por curso | Must | Los informes semanales quedan consultables fuera del correo | N-07 |
| RF-D06 | Espacio "lo que vive el grupo" con plantilla de dos partes: qué está pasando y cómo acompañar desde la casa | Must | Permite comunicaciones anticipadas y posteriores; la maestra revisa antes de publicar | N-26 |
| RF-D07 | Historial de informes y planificación anual del curso para la familia | Should | La familia ve informes de años anteriores de su hijo | N-22 |
| RF-D08 | Listado de compañeros del curso visible para familias, si el colegio lo habilita | Should | Configurable por el colegio | N-22 |

### E. Mesa de gestión (M-16)

| ID | Requerimiento | Prioridad | Criterio de aceptación | Origen |
| --- | --- | --- | --- | --- |
| RF-E01 | Catálogo de procesos por estamento (secretaría, gestión, administración) con responsable y respaldo | Must | Cada proceso tiene un dueño y un respaldo | N-27 |
| RF-E02 | Tareas con responsable, fecha y estado, asignables entre estamentos | Must | Un traspaso entre estamentos queda visible para ambos | N-27 |
| RF-E03 | Vista de conjunto para gestión: tareas abiertas por estamento y vencidas | Must | Gestión ve toda la operación en una pantalla | N-27 |
| RF-E04 | Plantillas de procesos con pasos y recordatorios (ej. envío de fichas, correo semanal, compras de inicio de año) | Must | Al iniciar un proceso, el sistema crea sus tareas y avisa el siguiente paso | N-27, N-16 |
| RF-E05 | Registro de proveedores operativos con su canal de contacto (ej. solo teléfono) | Should | La información operativa no queda solo en una persona | N-27, N-04 |

### F. Asistencia del equipo (opcional, M-15)

| ID | Requerimiento | Prioridad | Criterio de aceptación | Origen |
| --- | --- | --- | --- | --- |
| RF-F01 | Registro de entrada y salida del equipo desde el celular (QR o formulario) con horas extra | Should | Reporte mensual por persona; antes de reemplazar el libro, validar con un asesor laboral que cumpla lo exigido por la Dirección del Trabajo | N-19 |

## Requerimientos no funcionales

| ID | Requerimiento | Criterio |
| --- | --- | --- |
| RNF-01 | Uso desde el celular | Todas las funciones de maestras y familias funcionan en el celular; la carga de bitácora y fichas se prueba en celulares de gama media |
| RNF-02 | Simplicidad | Una maestra registra una entrada de bitácora sin capacitación de más de 15 minutos |
| RNF-03 | Cuentas institucionales | Todo servicio externo (correo, almacenamiento, envío de correos) queda a nombre de Kimun, nunca de una persona |
| RNF-04 | Protección de datos sensibles | Cifrado en tránsito y en reposo; permisos aplicados en el servidor, no solo en la interfaz |
| RNF-05 | Respaldo y exportación | Respaldo automático diario; el colegio puede exportar todos sus datos en formatos abiertos (CSV, PDF) |
| RNF-06 | Integración con lo existente | Enlaces a Google Drive; envío de correo desde una cuenta institucional; compatibilidad con la plataforma de firma electrónica en F2 |
| RNF-07 | Multicolegio | Datos separados por colegio, coherente con la visión de ofrecer la app a otros establecimientos |
| RNF-08 | Idioma y tono | Interfaz en español, con vocabulario Waldorf (épocas, festividades, alma grupal, Grupo Semilla) |
| RNF-09 | Costo | Costo de operación mensual conocido y menor que el de las herramientas que reemplaza (por levantar: hoy no hay costos registrados) |

## Matriz de match con la app Gestión Waldorf

Con lo que muestra la portada pública de la app, la base del colegio, las familias y el ritmo del año probablemente ya existen en parte; la bitácora, la mesa de gestión y los avisos programados no aparecen. La columna Estado debe confirmarse contra el código o la demostración antes de planificar el desarrollo.

| Bloque | Requerimientos | Qué indica hoy la app | Estado (a confirmar) | Brecha probable |
| --- | --- | --- | --- | --- |
| A. Base: colegio, usuarios y cuentas | RF-A01 a RF-A05 | Registro de colegio, cursos y miembros; configuración; visión multicolegio | Parcial | Permisos por tipo de dato sensible, regla de dos administradores, auditoría, inventario de herramientas |
| B. Perfil del niño y fichas | RF-B01 a RF-B09 | "Las familias" en la portada | Parcial | Fichas en línea completadas por familias, anamnesis restringida, consentimientos digitales, panel de avance, vista de emergencia, documentos |
| C. Bitácora del grupo | RF-C01 a RF-C08 | No aparece | Falta | Módulo completo |
| D. Calendario y avisos | RF-D01 a RF-D08 | "El ritmo del año" en la portada | Parcial | Época en curso por grupo, avisos automáticos programados, correo semanal con día fijo, archivo, "lo que vive el grupo" |
| E. Mesa de gestión | RF-E01 a RF-E05 | No aparece | Falta | Módulo completo |
| F. Asistencia del equipo | RF-F01 | No aparece | Falta | Módulo completo (opcional) |

La app ya cubre dos frentes que este plan dejó para la fase 2: aportes (contabilidad) y comisiones. Conviene aprovecharlos: si están operativos, se pueden ofrecer a Kimun en 2027 sin esperar a F2.

Para completar el match, revisar en la app cada requerimiento y marcar uno de tres estados: Existe (cumple el criterio de aceptación), Parcial (existe pero no cumple el criterio) o Falta.

## Fases y lo que viene después del MVP

El MVP se construye entre febrero y junio de 2027, después de una preparación sin desarrollo; admisión, finanzas y comisiones siguen en el segundo semestre.

| Fase | Período (propuesto) | Contenido | Condición para avanzar |
| --- | --- | --- | --- |
| F0.5 Preparación | Dic 2026 – feb 2027 | Cuentas institucionales con dos administradores; botón de donación a la cuenta 2; taller de estamentos; matriz de quién ve qué; formato mínimo de bitácora; calendario 2027 con fechas fijas de envío | Roles, permisos y formato de bitácora definidos por escrito |
| F1 MVP | Feb – jun 2027 | Bloques A a F de este documento. Orden: fichas en línea (feb), bitácora y calendario con avisos (mar), mesa de gestión (abr) | 100% de fichas completas en marzo; uso semanal de la bitácora; correo semanal siempre el mismo día |
| F2 | Jul – dic 2027 | Admisión con etapas y seguimiento automático, base de no matriculados; formulario guiado de apoyo fraterno (varios hijos, aporte en dones); donaciones y presupuesto vs. gasto; comisiones con delegado, presupuesto y actas; asistencia de alumnos con alertas; borrador de informes desde la bitácora | Admisión 2028 corre completa en la plataforma |
| F3 | 2028 | Kit de bienvenida y guías por grado para familias; perfiles y selección de maestras; asistente IA (biblioteca, traducción desde el alemán, informes); inventario y consumo por niño; memoria anual con rendición de cuentas; voluntariado | Datos de F1 y F2 limpios y en uso |

## Supuestos y pendientes

Supuestos:

- El año escolar parte en marzo; por eso las fichas en línea deben estar listas en febrero.
- La priorización del MVP se basa en lo que cada grupo marcó como urgente (maestra, familia, gestión); las necesidades aún no tienen puntaje formal.
- El estado de la app se infiere de su portada pública y de su descripción; no se revisó el código ni la demostración.
- Fechas y fases son propuestas; dependen del equipo y presupuesto de desarrollo, que no se conocen.

Pendientes antes de desarrollar:

- [ ] Revisar la app requerimiento por requerimiento y completar la matriz de match
- [ ] Taller de estamentos: qué hace secretaría, gestión y administración y qué se traspasan
- [ ] Matriz de quién ve qué dato de cada niño, validada por dirección
- [ ] Formato mínimo de bitácora acordado con el equipo pedagógico
- [ ] Costos de las herramientas actuales (Squarespace, Google, firma electrónica, Canva, CapCut, contabilidad externa)
- [ ] Validar con un asesor laboral el registro digital de asistencia del equipo

Preguntas abiertas:

- ¿El listado de compañeros del curso se muestra a las familias, y con qué datos?
- ¿Quién envía los avisos de gestión a familias: gestión directamente o secretaría?
- ¿Qué plataforma de firma electrónica usa hoy el colegio y tiene integración disponible?
