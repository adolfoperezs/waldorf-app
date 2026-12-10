# Plan MVP 2027 — lo que falta

**Escrito:** 5 de diciembre de 2026. **Estado:** aprobado el 5 de diciembre de 2026, con las
recomendaciones de la sección 3 y un ajuste en la decisión 4 (ver ahí). En desarrollo:
el avance se anota en cada etapa.

Contrasta `docs/lineamientos/2026-12-requerimientos-mvp-2027.md` (36 requerimientos, RF-A01
a RF-F01) con lo que el sistema tiene hoy, revisado contra el esquema (migraciones 0001 a
0014) y las pantallas, no contra la portada. Absorbe el plan de puesta en operación que
quedó pendiente: sus cimientos son ahora la Etapa 1.

## 1. Resultado del contraste

| | Existe | Parcial | Falta | Total |
|---|---|---|---|---|
| Imprescindibles (Must) | 2 | 6 | 19 | 27 |
| Deseables (Should) | 1 | 2 | 6 | 9 |
| **Total** | **3** | **8** | **25** | **36** |

El documento de requerimientos acertó en el diagnóstico grueso y se quedó corto en dos
puntos: el calendario está más completo de lo que suponía, y de "las familias" hoy solo
existen los nombres, no la ficha.

**Lo que ya está y el documento no pide para el MVP** (se puede ofrecer en 2027 sin
desarrollo nuevo): acuerdos y aportes en dinero y horas, panel económico sin nombres,
campañas, comisiones, informes de desarrollo con versiones y línea de tiempo para la
familia, lista del curso, invitación por WhatsApp, administración de plataforma, respaldo
descargable y la demostración pública. Falta validar la economía contra un mes real de la
planilla.

## 2. Matriz de match, requerimiento por requerimiento

### A. Base: colegio, usuarios y cuentas

| ID | Estado | Qué hay hoy | Qué falta |
|---|---|---|---|
| RF-A01 | Parcial | Escuela, ciclos (jardín y escolar), grupos, maestra guía y especialistas | El multigrado solo cabe como nombre del grupo. Y un grupo admite **una** sola guía vigente (invariante 4 del dominio): una segunda maestra a cargo hoy entra como "especialidad" |
| RF-A02 | Parcial | Seis roles, con permisos aplicados en la base (RLS y privilegios por columna), no en la interfaz | Roles de Gestión y Secretaría. Los tipos de dato sensibles de la tabla de roles todavía no existen como datos |
| RF-A03 | Falta | — | Nada impide quedar con un solo administrador. No existe el concepto de responsable y respaldo |
| RF-A04 | Parcial | Se registra toda escritura, y también las lecturas de datos de niños e informes | La escuela no tiene dónde consultarlo: el visor es solo de plataforma |
| RF-A05 | Falta | — | Inventario de herramientas externas |

### B. Perfil del niño y fichas en línea

| ID | Estado | Qué hay hoy | Qué falta |
|---|---|---|---|
| RF-B01 | Parcial | Una familia, varios hijos, varios apoderados, registrada una vez | Quién puede retirar; parentesco |
| RF-B02 | Falta | Las familias hoy no editan nada | Formulario de ficha, contactos de emergencia, alergias y tratamientos |
| RF-B03 | Falta | — | Anamnesis |
| RF-B04 | Falta | — | Consentimientos con versión del texto |
| RF-B05 | Falta | — | Panel de avance y recordatorios |
| RF-B06 | Falta | Del niño se guarda nombre, fecha de nacimiento, familia y grupo. Los informes viven aparte | Perfil con secciones |
| RF-B07 | Falta | No se usa almacenamiento de archivos | Carga de documentos |
| RF-B08 | Falta | La maestra ve solo los nombres de su grupo | Vista de emergencia |
| RF-B09 | Falta | — | Enlace a Drive |

### C. Bitácora del grupo

| ID | Estado | Qué hay hoy | Qué falta |
|---|---|---|---|
| RF-C01 a C05 | Falta | El ritmo semanal es lo **planificado**; no hay registro de lo vivido | Módulo completo |
| RF-C06 | Parcial | "Mi curso" muestra época, tema y ritmo de la semana al equipo del grupo | Asignar un reemplazo por unos días; materiales |
| RF-C07, C08 | Falta | — | Materia por entrada; fotos |

### D. Calendario y avisos a familias

| ID | Estado | Qué hay hoy | Qué falta |
|---|---|---|---|
| RF-D01 | Existe | Año, épocas por curso, festividades, encuentros; calendario por familia | Editar festividades y encuentros (hoy solo alta y baja). Confirmar con el calendario 2027 real |
| RF-D02 | Existe | Época activa por niño en la portada de la familia; lo que viene en el calendario | — |
| RF-D03 | Falta | El sistema no envía correos propios ni tiene tareas programadas | Avisos automáticos |
| RF-D04 | Parcial | La maestra publica el ritmo de la semana y lo copia a WhatsApp | Correo, día fijo, recordatorio a la maestra |
| RF-D05 | Parcial | Las semanas publicadas quedan guardadas y la maestra las recorre | Archivo visible para la familia |
| RF-D06 | Falta | Lo más cercano es el tema y el recordatorio de la semana | "Lo que vive el grupo" en dos partes, con revisión antes de publicar |
| RF-D07 | Existe | Línea de tiempo de informes año tras año; épocas del curso | — |
| RF-D08 | Parcial | La lista del curso existe (solo nombres, auditada) | Que la escuela la habilite o no, y el consentimiento de cada familia |

### E. Mesa de gestión y F. Asistencia del equipo

| ID | Estado | Qué falta |
|---|---|---|
| RF-E01 a E05 | Falta | Módulo completo. Las comisiones existen, pero no tienen procesos ni tareas |
| RF-F01 | Falta | Módulo completo |

### No funcionales

| ID | Estado | Nota |
|---|---|---|
| RNF-01, 08 | Cumple | Móvil primero y vocabulario Waldorf. Falta probar en teléfonos reales |
| RNF-04, 07 | Cumple | Permisos en la base; aislamiento entre escuelas probado |
| RNF-03 | Falta | GitHub, Vercel y Supabase están a nombre personal |
| RNF-05 | Parcial | Respaldo manual en JSON. Falta el diario automático y CSV o PDF |
| RNF-06 | Falta | Sin enlaces a Drive ni correo institucional |
| RNF-02, 09 | Pendiente | Se miden con la bitácora en uso y con los costos actuales levantados |

## 3. Decisiones que hay que tomar antes de construir

Seis puntos donde el requerimiento choca con cómo está hecho el sistema o con
`docs/PRIVACY.md`. Van al taller de estamentos; mi recomendación en cada uno.

| # | Tema | El choque | Recomendación |
|---|---|---|---|
| 1 | **El administrador máster "ve todo"** | Hoy nadie de administración lee los informes de desarrollo, y es deliberado. Contradice además el principio 1 del propio documento | Que gestione todo (usuarios, roles, cuentas) y no lea lo pedagógico. Si necesita entrar, se asigna el acceso y queda registrado |
| 2 | **Alergias, tratamientos y anamnesis** | `docs/PRIVACY.md` prohíbe guardar salud como atributo del niño: exige módulo separado, consentimiento explícito y plazo de conservación | Construirlo así, como módulo aparte. La matriz debe decir quién lee la anamnesis, y un abogado debe revisarlo: son datos de salud de menores |
| 3 | **Bitácora individual "privada"** | Son observaciones sobre niños dentro del sistema de la escuela. Si solo la maestra las lee, ¿qué pasa cuando se va, o cuando una familia pide ver lo que se guarda de su hijo? | Privada frente a colegas y administración, pero dato de la escuela: con procedimiento escrito para esos dos casos |
| 4 | **Multigrado y dos maestras** | El dominio dice un grupo, una guía | **Decidido al aprobar:** un grupo tiene varias maestras pero **una sola principal**. El invariante 4 no cambia: se suman "otra maestra del curso" y "reemplazo" al equipo del grupo, y el grupo declara los niveles que reúne |
| 5 | **Permisos "por módulo y por tipo de dato"** | Se puede hacer como reglas fijas en la base o como una matriz que la escuela edita | Reglas fijas, acordadas en el taller y mostradas en pantalla. Una matriz editable sobre datos de niños es el lugar más fácil para una filtración |
| 6 | **Fichas para todas las familias en febrero** | Lo conversado antes era partir con un curso piloto | Mandar la ficha primero a un curso, una semana, y después al resto. El consentimiento y el soporte tienen que estar listos en febrero, no en marzo |

Además: los avisos salen por **correo**; la notificación en el teléfono queda para
después. La asistencia del equipo (RF-F01) depende de una norma laboral chilena y de un
asesor: va al final y en la capa de Chile, no en el núcleo.

## 4. El plan

Sigue el orden del documento: fichas en febrero, bitácora y avisos en marzo, mesa de
gestión en abril. Los tamaños son estimaciones mías de desarrollo, no compromisos.

| Etapa | Cuándo | Cubre | Tamaño |
|---|---|---|---|
| 0. Preparación (escuela) | Dic – feb | Cuentas, taller, matriz, formato de bitácora, calendario 2027 | — |
| 1. Cimientos | Dic – ene | RNF-03, RNF-05, RF-A02, A03, A04 | 2 a 3 semanas |
| 2. Fichas en línea | Ene – feb | RF-B01 a B06, B08, B09, D08 | 3 a 4 semanas |
| 3. Bitácora | Marzo | RF-C01 a C07 | 3 semanas |
| 4. Avisos | Marzo – abril | RF-D03 a D06 | 2 semanas |
| 5. Mesa de gestión | Abril | RF-E01 a E05, A05 | 2 a 3 semanas |
| 6. Documentos y fotos | Mayo | RF-B07, C08, exportación en CSV y PDF | 2 semanas |
| Después | Segundo semestre | RF-F01, notificaciones en el teléfono | — |

**La fecha que manda es febrero.** Para que las fichas salgan entonces, las decisiones 1, 2
y 5 tienen que estar tomadas a mediados de enero.

### Etapa 0 — Preparación (escuela, sin desarrollo)

Es la fase F0.5 del documento más lo que ya estaba pendiente:

- Cuentas de la escuela para GitHub, Vercel, Supabase y el correo remitente, con dos
  administradores y verificación en dos pasos.
- Taller de estamentos y matriz de quién ve qué, validada por dirección (decisiones 1 a 5).
- Formato mínimo de bitácora y "carta de navegación".
- Calendario 2027 con las fechas fijas de envío.
- Textos del aviso de privacidad y de los consentimientos, revisados por un abogado.
- Anexo en la matrícula 2027, antes de que cierre el año.

### Etapa 1 — Cimientos

Lo que hace falta para que haya datos reales, sea cual sea el módulo.

- **Producción nueva a nombre de la escuela**; el proyecto actual queda como ambiente de
  prueba, con la demostración. Las 14 migraciones desde cero.
- Respaldo diario cifrado y un ensayo de restauración (espera la clave de la escuela).
- [x] Latido para que la base no se pause: ruta `/salud` (0020) consultada todos los días
  por `.github/workflows/latido.yml`, que además avisa si el sitio o la base se caen.
- [x] Red de seguridad para cada cambio: CI en GitHub (tipos, linter, build) y
  `npm run db:ensayo`, que ensaya una migración con todas las pruebas de
  `supabase/verificacion/` y las consultas de tenancy-guard en una transacción que se
  revierte. Faltan las tres pruebas de navegador, que necesitan un ambiente de prueba.
- Correo de recuperación de contraseña desde una cuenta de la escuela.
- [x] Cerrar la creación de escuelas (0017) y páginas de error, cargando y no encontrado.
  Cabeceras de seguridad. PRP-007.
- [x] "Mi cuenta": nombre, teléfono y contraseña propios (0018). De paso, `perfiles` deja
  de escribirse por la API: una persona podía reescribir el correo de su perfil.
- [x] Corregir lo que solo se podía crear (0019, PRP-007): niños (editar, cambiar de grupo,
  egreso, reincorporar, sumar un hermano), familias (renombrar, quitar a una persona, dar
  de baja y reactivar), encuentros y festividades (editar y borrar; las festividades
  tienen página propia), ciclos y comisiones (editar). Nada de niños ni familias se borra.
- [x] **Roles** (RF-A02): Gestión y Secretaría, y separar del rol de administración la
  gestión de usuarios, que pasa al administrador máster. El equipo del grupo (principal,
  otras maestras, especialistas, reemplazos con fecha de término) va sobre
  `grupo_maestros`. Hecho en 0015–0016, PRP-006.
- [x] **Dos administradores** (RF-A03): la base impide quedar sin máster y bajar de dos.
  Con uno solo, Miembros avisa que falta el respaldo. Hecho en 0016.
- [x] **Visor de auditoría de la escuela** (RF-A04): el máster ve quién hizo qué y cuándo,
  sin el contenido. PRP-007.

### Etapa 2 — Fichas en línea

- [x] **Consentimientos** (RF-B04): tipo, versión del texto, quién y cuándo; en línea o
  desde el papel. La lista del curso depende de que la escuela la habilite y de la
  respuesta de cada familia (RF-D08). Hecho en 0021, PRP-008. En vez de pedirlos dentro
  de la invitación, la portada de la familia avisa lo que falta responder: así también le
  llegan los que la escuela agregue después. Faltan los textos reales (Etapa 0).
- [x] **Ficha de familia** (RF-B01, B02): parentesco, quién retira, contactos de emergencia.
  La familia edita lo suyo desde el teléfono, se guarda por partes y confirma al final;
  la administración carga la que llega en papel. Hecho en 0023, PRP-009. Sin dirección ni
  documento de identidad hasta que la escuela diga para qué los necesita.
- [x] **Módulo de cuidado: alergias, tratamientos y vista de emergencia** (RF-B02, B08),
  aparte del registro pedagógico, con consentimiento explícito de cada familia y auditoría
  de cada consulta. Hecho en 0024, PRP-010. Falta el texto real del consentimiento, y que
  un abogado lo revise: son datos de salud de niños.
- **Anamnesis** (RF-B03): módulo propio, con un permiso más estrecho. Necesita el
  cuestionario de la escuela y la decisión del taller sobre quién la lee.
- [x] **Perfil del niño** (RF-B06): una página con secciones; cada sección se pide por
  separado a la base, que decide si quien mira puede verla. Con los enlaces a las carpetas
  de Drive (RF-B09), que heredan el permiso de su sección. Hecho en 0026, PRP-012. La
  sección de terapias complementarias espera la misma decisión que la anamnesis.
- [x] **Panel de avance** (RF-B05, primera mitad): qué le falta a cada familia, curso por
  curso, y rondas de revisión ("Fichas 2027") que dicen desde qué día cuentan las
  confirmaciones. La portada de cada familia le avisa lo que le falta y el plazo; para el
  grupo del curso hay un texto de WhatsApp sin nombres. Hecho en 0025, PRP-011.
- [x] **Recordatorio por correo** (RF-B05, segunda mitad): aquí nace el correo propio del
  sistema, con una cola de envíos (`correos`) y una tarea diaria que no usa la llave de
  servicio, sino una clave propia que solo abre esa cola. La ronda puede recordar sola
  cada tantos días, y gestión puede "recordar ahora". Sirve después para los avisos.
  Hecho en 0027, PRP-013. **Está apagado**: se enciende cuando la escuela entregue la
  cuenta remitente (Etapa 0; pasos en `docs/SETUP.md`, punto 7). El envío real no se ha
  podido probar.

### Aparte de las etapas — Asistente

No está en los requerimientos del MVP: lo pidió la escuela el 2026-12-10.

- [x] **Asistente Waldorf**: un chat para el equipo sobre pedagogía Waldorf y sobre cómo
  se usa la aplicación, con los documentos que la escuela le cargue. No lee datos de la
  escuela ni guarda conversaciones; registra el uso (quién, cuándo, tokens) y tiene
  máximos por persona y por escuela. Obligó a enmendar `docs/DOMAIN.md` §5 y
  `docs/PRIVACY.md`, que permitían un solo uso de IA. Hecho en 0028, PRP-015. **Está
  apagado**: se enciende cuando la escuela cree su cuenta con el proveedor y cargue la
  llave (`docs/SETUP.md`, punto 8). Una respuesta real no se ha podido probar.

### Etapa 3 — Bitácora

En pausa desde el 2026-12-10. El borrador de la migración está en
`.claude/PRPs/en-pausa/0029_bitacora_de_curso.sql`, sin aplicar.

Es la "observación" que `docs/DOMAIN.md` define como el átomo del sistema y que estaba
prevista para más adelante: se adelanta.

- **Bitácora de curso** (RF-C01): entradas por día, del equipo del grupo. Una maestra
  nueva lee toda la historia.
- **Entrada rápida** (RF-C03): una pantalla, pensada para el pulgar, con "sin novedad".
- **Observaciones por niño** (RF-C04) ligadas a la entrada, visibles desde su perfil.
- **Bitácora individual** (RF-C02), según la decisión 3.
- **Formato configurable** (RF-C05): los campos y la carta de navegación son datos de la
  escuela, no código.
- **"En qué está el grupo hoy"** (RF-C06) para reemplazos, y materia por entrada (RF-C07).

### Etapa 4 — Avisos

- **"Lo que vive el grupo"** (RF-D06): dos partes, borrador y publicación.
- **Correo semanal** (RF-D04, D05): plantilla sobre el ritmo ya publicado, día fijo,
  recordatorio a la maestra, y archivo por curso para la familia.
- **Avisos programados** (RF-D03): cada festividad o encuentro puede llevar avisos con
  anticipación configurable. WhatsApp sigue por copiar y pegar.

### Etapa 5 — Mesa de gestión

- Procesos por estamento con responsable y respaldo (RF-E01).
- Tareas con responsable, fecha y estado; el traspaso entre estamentos lo ven ambos (RF-E02).
- Vista de conjunto para gestión (RF-E03).
- Plantillas de proceso que crean sus tareas y recuerdan el paso siguiente (RF-E04).
- Proveedores y herramientas externas, con alerta si una cuenta es personal o tiene un
  solo administrador (RF-E05, RF-A05).

### Etapa 6 — Documentos y fotos

Va al final a propósito: documentos de identidad, contratos y fotos de niños son lo más
delicado de todo el plan, y conviene que los permisos y el respaldo ya estén probados en
uso. Mientras tanto, el enlace a Drive cubre la necesidad. Las fotos exigen el
consentimiento de imagen.

## 5. Cómo se construye cada etapa

El flujo de `CLAUDE.md`, sin atajos: PRP revisado por ti, migración con RLS y auditoría,
ensayo contra el ambiente de prueba con todos los archivos de `supabase/verificacion/`,
tipos generados, acciones con validación, interfaz. Cada tabla nueva declara su nivel de
clasificación; las de cuidado y bitácora auditan también las lecturas. Cada etapa cierra
con su prueba de aislamiento entre dos escuelas.

Dos piezas de arquitectura nuevas, a resolver en su PRP:

- **Correo y tareas programadas.** Una tarea diaria no atiende a ningún usuario, y aun así
  no debe ser la excusa para usar la llave de servicio en la aplicación.
- **Archivos.** Cada carpeta de almacenamiento con una política equivalente a la de su
  tabla.

## 6. Riesgos

- **Febrero es apretado.** Las fichas dependen de tres cosas que no son código: la matriz
  de permisos, la revisión legal y las cuentas de la escuela.
- **Plan gratuito.** Alcanza para fichas, bitácora y avisos de 40 familias. El límite
  aparece con los archivos (1 GB) y con la falta de restauración a un punto en el tiempo:
  antes de cargar anamnesis conviene decidir si se paga Supabase Pro.
- **Adopción de la bitácora.** Si cuesta más que la libreta no se usa. Se prueba con dos
  maestras antes de abrirla a todas.
- **La economía no está validada** contra la planilla real.
