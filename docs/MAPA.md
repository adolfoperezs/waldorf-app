# Mapa del sistema

Cómo está construida la aplicación y cómo conviven dentro de ella una escuela, sus
maestras, sus familias y sus comisiones.

Este documento describe **lo que está construido y desplegado hoy**, no lo que está
planeado. Para el modelo completo del dominio, ver `DOMAIN.md`; para el orden de
construcción, `ROADMAP.md`.

---

## 1. Las piezas y por dónde viaja la información

```mermaid
flowchart LR
    T["Teléfono de una maestra<br/>o de una familia"]

    subgraph VER["Vercel · Washington (iad1)"]
        P["proxy.ts<br/>refresca la sesión<br/>y exige haber entrado"]
        L["Marco de la escuela<br/>¿eres miembro de ella?"]
        PG["Páginas<br/>ritmo de cada niño · mi curso<br/>calendario · grupos · familias"]
        SA["Acciones del servidor<br/>validan con Zod"]
    end

    subgraph SUP["Supabase · Virginia (us-east-1)"]
        AU["Auth<br/>cuentas y sesiones"]
        DB[("Postgres<br/>tablas con RLS")]
        FN["Funciones<br/>crear_escuela · activar_anio<br/>materializar_plantilla<br/>aceptar_invitacion · sumar_familia<br/>ninos_de_mi_familia · ninos_de_escuela"]
        AUD[("auditoria")]
    end

    W["WhatsApp<br/>solo se copia texto"]
    GH["GitHub<br/>waldorf-app"]

    T -->|"cada visita"| P
    P --> L
    L --> PG
    T -->|"formularios"| SA
    P -.->|"¿la sesión sigue viva?"| AU
    PG -->|"lecturas con la sesión<br/>de quien mira"| DB
    SA -->|"escrituras"| DB
    SA --> FN
    FN --> DB
    DB -->|"triggers"| AUD
    PG -->|"texto listo para pegar"| W
    GH -->|"push a main"| VER
```

**La idea central:** la aplicación nunca decide qué datos puede ver cada persona. Cada
consulta viaja a Postgres **con la sesión de quien mira**, y es Postgres —con sus
políticas de RLS— el que devuelve solo las filas permitidas. Un error en el código de la
aplicación no puede mostrar datos de otra escuela, porque el filtro no está ahí.

**WhatsApp es solo salida.** La aplicación genera textos para pegar en los grupos de la
comunidad; nunca lee ni guarda mensajes de WhatsApp.

---

## 2. Cómo convive la gente dentro de una escuela

Una persona existe **una sola vez** en el sistema (su *perfil*), aunque pertenezca a varias
escuelas. Lo que la conecta con cada escuela son dos cosas distintas, y conviene no
confundirlas:

```mermaid
flowchart TB
    PER["Persona<br/>(perfil)"]

    subgraph ESC["Una escuela"]
        MEM["Membresía con un rol<br/><b>= puede entrar a la escuela</b>"]

        subgraph REL["Relaciones concretas = a qué datos llega"]
            GM["grupo_maestros<br/>es maestra de ESE grupo<br/>→ carga su ritmo semanal"]
            FM["familia_miembros<br/>pertenece a ESA familia<br/>→ ve a sus hijos y sus aportes"]
            CM["comision_miembros<br/>integra ESA comisión<br/>→ gestiona sus campañas"]
        end
    end

    PER --> MEM
    PER --> GM
    PER --> FM
    PER --> CM
```

- **El rol dice qué es la persona en la escuela.** Administración, colegio de maestros,
  maestro guía, maestro de especialidad, comisión, familia. Una misma persona puede tener
  varios: una maestra que además es madre tiene dos membresías.
- **Las relaciones dicen a qué datos concretos llega.** Invitar a alguien como *maestro
  guía* le abre la escuela, pero **no le muestra ningún niño** hasta que se la asigna a un
  grupo. Invitar a alguien como *familia* le abre el calendario, pero no le muestra a sus
  hijos hasta que se la vincula a su familia. Por eso "Sumar familia" crea la invitación
  **ya atada a la familia**: al aceptarla, la persona queda en `familia_miembros`.

Esto es deliberado: el acceso a datos de niños nunca se deduce de una etiqueta, siempre de
un vínculo explícito y con vigencia.

### La escuela y sus datos

```mermaid
flowchart LR
    E["Escuela<br/>(el tenant)"]

    subgraph RIT["Ritmo — construido"]
        A["Año escolar<br/>uno activo a la vez"]
        EP["Épocas<br/>no se solapan"]
        FE["Festividades"]
        MI["Minuta<br/>por época y día"]
        EV["Encuentros<br/>públicos o internos"]
        IN["Inscripciones<br/>y asistencia"]
    end

    subgraph COM["Comunidad — construido (comisiones sin pantallas)"]
        CI["Ciclos<br/>jardín o escolar"]
        G["Grupos<br/>persisten varios años"]
        RS["Ritmo semanal<br/>por grupo, borrador o publicado"]
        FA["Familias"]
        NI["Niños"]
        CO["Comisiones"]
    end

    subgraph ECO["Economía — tablas listas, sin pantallas"]
        TR["Tramos de aporte"]
        AC["Acuerdos<br/>dinero y horas"]
        AP["Aportes"]
        CA["Campañas"]
    end

    E --> A
    A --> EP
    A --> FE
    EP --> MI
    E --> EV
    EV --> IN
    E --> CI
    CI --> G
    G --> RS
    E --> G
    E --> FA
    FA --> NI
    G --> NI
    E --> CO
    A --> TR
    FA --> AC
    FA --> AP
    CO --> CA
```

Todas estas tablas llevan la columna `escuela_id`, y **cada vínculo entre ellas exige que
las dos filas sean de la misma escuela** (llaves foráneas compuestas). Es imposible, a nivel
de base de datos, que una época de una escuela cuelgue del año de otra.

---

## 3. Quién ve y quién cambia qué

Leído de las políticas de seguridad aplicadas hoy en producción.

✏️ lee y cambia · 👁️ solo lee · 🔸 solo lo suyo · — nada

La columna **Administración** vale también para el **administrador máster**, que además es
el único que da roles al equipo, invita a cualquier rol, ve la auditoría y descarga el
respaldo. Los otros dos estamentos de gestión (0016) se leen así:

| | Gestión | Secretaría |
|---|:-:|:-:|
| Año, épocas, encuentros, grupos y su equipo, comisiones, campañas | ✏️ | 👁️ |
| Encuentros internos del equipo | ✏️ | — |
| Familias, niños, miembros, correo y teléfono | 👁️ | 👁️ |
| Acuerdos, aportes y panel económico | — | — |
| Informes de desarrollo | — | — |

La tabla completa, con los nueve roles, está en la aplicación: Plataforma → Roles y
permisos (`src/features/plataforma/lib/matriz.ts`).

| Dato | Administración | Colegio de maestros | Maestras | Familia |
|---|:-:|:-:|:-:|:-:|
| Datos de la escuela | ✏️ | ✏️ | 👁️ | 👁️ |
| Años, épocas, festividades, minuta | ✏️ | ✏️ | 👁️ | 👁️ |
| Encuentros públicos | ✏️ | ✏️ | 👁️ | 👁️ |
| Encuentros internos del equipo | ✏️ | ✏️ | — | — |
| Inscribirse a un encuentro | 🔸 | 🔸 | 🔸 | 🔸 |
| Ciclos, grupos y su equipo ¹⁰ | ✏️ | ✏️ | 👁️ | 👁️ |
| Ritmo semanal en borrador | ✏️ | ✏️ | ✏️ de su grupo | — |
| Ritmo semanal publicado | ✏️ | ✏️ | ✏️ de su grupo, 👁️ el resto | 👁️ |
| Comisiones y sus integrantes | ✏️ | ✏️ | 👁️ | 👁️ |
| Campañas | ✏️ | ✏️ | 👁️ ¹ | 👁️ ¹ |
| Miembros de la escuela | ✏️ solo el máster ⁹ | 👁️ | 🔸 | 🔸 |
| Nombres de otras personas | 👁️ | 👁️ | — | 🔸 su familia y las del curso de su hijo ⁷ |
| Correo y teléfono de otras personas | 👁️ ⁴ | — | — | — |
| Invitaciones | ✏️ ⁹ | — | — | — |
| Familias | ✏️ | — | — | 🔸 |
| Niños | ✏️ | — | 🔸 de su grupo ² | 🔸 sus hijos ³ y los nombres de sus compañeros ⁷ |
| Informes de desarrollo | — (tampoco el máster) | 👁️ | ✏️ de su grupo ⁸ ¹⁰ | 🔸 los compartidos de sus hijos |
| Tramos de aporte | ✏️ | 👁️ | 👁️ | 👁️ |
| Acuerdos y aportes | ✏️ | — | — | 🔸 ⁵ |
| Panel económico (sumas, sin familias) | 👁️ | — ⁶ | — ⁶ | — ⁶ |
| Avance de las campañas | 👁️ | 👁️ | 👁️ | 👁️ |
| Auditoría | 👁️ solo el máster | — | — | — |

1. Quien integra una comisión puede además gestionar las campañas de **esa** comisión. Lo
   da la relación `comision_miembros`, no el rol.
2. La maestra ve que la fila existe (el identificador), no el nombre ni la fecha de
   nacimiento: esas columnas no se leen por la API desde 0008. Cuando las necesite
   (Fase 4) será por una función que deje la lectura en la auditoría.
3. La aplicación no lee `ninos` directo: pasa por `ninos_de_mi_familia` (solo los hijos de
   quien pregunta) y `ninos_de_escuela` (todos, solo administración). Las dos dejan cada
   lectura en la auditoría, como exige el nivel Menor. Desde 0008 no hay otro camino:
   las columnas con datos del niño no son legibles por la API. Corregir a un niño,
   cambiarlo de grupo o registrar su egreso también va por funciones (0019), y solo
   responde a administración. Nada se borra: un niño egresa con una fecha y una familia
   se da de baja; los dos se pueden deshacer desde Familias.
4. Por `contactos_de_escuela`, que solo responde a administración. Las columnas `email`
   y `telefono` de `perfiles` no son legibles por la API, ni siquiera las propias.
   Cada persona lee y corrige lo suyo en Mi cuenta (`mi_perfil`, `actualizar_mi_perfil`,
   0018): nombre y teléfono, nunca el correo. `perfiles` no se escribe por la API.
5. La familia además **registra sus propias horas**, siempre "por confirmar"; la
   administración las confirma o las anula. El dinero lo registra solo la administración.
6. Lo ven, además de la administración, los integrantes de la comisión marcada con
   `ve_economia`, sea cual sea su rol: por `resumen_economico`, que devuelve sumas por mes
   y nunca una familia.
8. Nivel Sensible (0013). La maestra escribe y edita SU borrador; al emitirlo queda
   inmutable y una corrección es una versión nueva. La administración no los ve. Toda
   lectura pasa por funciones que la dejan en la auditoría, sin copiar el texto. Para eso
   la maestra ve los nombres de los niños de su grupo (`ninos_de_mi_grupo`).
7. La lista del curso (`companeros_de_curso`, 0011): solo nombres de los niños del grupo y
   de sus apoderados, solo para familias con un hijo en ese grupo. Ver la excepción en
   `PRIVACY.md`.

9. Desde 0016 los roles del equipo los da y los quita solo el administrador máster. La
   administración suma y quita familias, e invita solo a familias. Una escuela no puede
   quedar sin máster, ni bajar de dos una vez que los tiene.
10. El equipo de un grupo: la guía (principal, una sola), otras maestras del curso,
   especialistas y reemplazos. Todos ven a los niños del grupo y su ritmo; el reemplazo no
   lee ni escribe informes.

Además, **solo la administración de la plataforma da de alta una escuela** (0017), y queda
como su primer administrador máster hasta que la escuela tenga los suyos. `crear_escuela`
es el único punto del sistema que se salta la RLS, a propósito.

---

## 4. Qué pasa cuando alguien abre la aplicación

```mermaid
sequenceDiagram
    autonumber
    actor F as Familia (teléfono)
    participant P as proxy.ts
    participant L as Marco de la escuela
    participant C as Página del calendario
    participant S as Postgres (RLS)

    F->>P: abre /kimun-algarrobo
    P->>S: ¿la sesión sigue viva?
    S-->>P: sí, es la persona X
    P->>L: adelante
    L->>S: la escuela con slug kimun
    Note over S: escuelas_select<br/>¿X es miembro vigente?
    S-->>L: la fila, o nada y la página responde 404
    L->>C: dibuja
    C->>S: ninos_de_mi_familia
    Note over S: solo los hijos de X<br/>y cada lectura queda en la auditoría
    S-->>C: Isidora (Grupo Semilla) · Mateo (4° básico)
    C->>S: ritmo publicado de sus grupos, época vigente, minuta, avisos
    Note over S: ritmos_semanales_select oculta<br/>los borradores de la maestra
    S-->>C: solo lo que X puede ver
    C-->>F: selector de hijos y el ritmo de cada uno según su ciclo
```

Si X no pertenece a la escuela, la respuesta es **404, no 403**: quien no es miembro no
tiene por qué saber siquiera que esa escuela existe.

Quien no tiene hijos en la escuela (el equipo) ve en la portada el calendario, que para
todos vive además en `/calendario`.

### El ritmo según el ciclo

El ciclo del grupo (`ciclos.modalidad`) decide qué ve la familia. Los nombres ("Grupo
Semilla", "Básica") son de cada escuela; la modalidad es la diferencia pedagógica real.

| | Jardín (primer septenio) | Escolar (básica y media) |
|---|---|---|
| Arriba | Cuento, ronda o arquetipo de la semana | Época activa con su avance (semana 2 de 4) y tema de la semana |
| Cada día | Cereal y actividad | Cereal, clase principal y materias especiales |
| Abajo | Qué llevar y recordar | Materiales, recordatorio y avisos del curso |
| Nunca | Asignaturas, épocas académicas | — |

El cereal del día sale de la minuta de la época, salvo que la maestra escriba otro.

## 5. Qué pasa cuando alguien guarda algo

```mermaid
flowchart LR
    F["Formulario"] --> Z{"Zod<br/>¿datos válidos?"}
    Z -->|no| E1["Errores junto<br/>a cada campo"]
    Z -->|sí| Q["Supabase, con la<br/>sesión de quien guarda"]
    Q --> R{"RLS<br/>¿puede escribir aquí?"}
    R -->|no| E2["Rechazo"]
    R -->|sí| C{"Reglas de la base<br/>solapes · vínculos · checks"}
    C -->|choca| E3["Mensaje en palabras<br/>de persona"]
    C -->|bien| OK["Guardado<br/>+ auditoría<br/>+ la página se refresca"]
```

Las reglas del dominio las hace cumplir la base de datos (que dos épocas no se solapen,
que haya un solo año activo, que un vínculo no cruce de escuela). La aplicación solo
traduce el rechazo a un mensaje que una maestra entienda; **nunca muestra el error crudo
de Postgres**.

---

## 6. La vida de una escuela

### El alta y el año

```mermaid
flowchart TB
    A["La administración de la plataforma"] --> B["Da de alta la escuela<br/>crear_escuela"]
    B --> C["Queda como<br/>administrador máster"]
    B --> D["Se clonan las comisiones<br/>de la plantilla"]
    C --> E["Crea el año escolar"]
    E --> F["Lo activa<br/>activar_anio"]
    F --> G["Carga la plantilla<br/>materializar_plantilla"]
    G --> H["Épocas repartidas en el año<br/>festividades · minuta semanal"]
    C --> I["Invita al equipo y a dos másters<br/>de la escuela, desde Miembros"]
    C --> J["Carga ciclos y grupos<br/>y asigna maestras guía"]
    J --> K["Suma familias con sus niños<br/>sumar_familia"]
```

La plantilla (`supabase/seed/plantillas/kimun-cl.json`) es **dato, no código**: cuántas
épocas hay y cómo se llaman, qué festividades se celebran, qué comisiones existen. Cada
escuela parte de ella y la ajusta.

### Invitar a alguien

No enviamos correos: la administración recibe un **enlace** y lo manda por WhatsApp,
que es donde la comunidad ya vive.

```mermaid
sequenceDiagram
    autonumber
    actor A as Administración
    participant App as Aplicación
    participant DB as Postgres
    actor M as Persona invitada

    A->>App: invitar con un rol y, si quiere, un correo
    App->>App: genera un código aleatorio
    App->>DB: guarda SOLO la huella del código
    App-->>A: el enlace, que se muestra una sola vez
    A->>M: lo manda por WhatsApp
    M->>App: abre el enlace
    M->>App: crea su cuenta o entra con la que tiene
    App->>DB: ver_invitacion con el código
    DB-->>App: Escuela Kimün · Familia · vigente
    M->>App: Aceptar
    App->>DB: aceptar_invitacion con el código
    Note over DB: sirve una sola vez<br/>caduca a los 7 días<br/>si lleva correo, tiene que coincidir
    DB-->>App: membresía creada
    App-->>M: entra al calendario de la escuela
```

- La base guarda **la huella del código, nunca el código**. Aunque alguien leyera la tabla,
  no podría usar una invitación.
- Si la administración pone un correo, solo quien entre con **ese** correo puede aceptarla.
  Sin correo, la acepta quien tenga el enlace: conviene no mandarlo a un grupo abierto.
- `aceptar_invitacion` es el segundo punto que se salta la RLS, y por la misma razón que
  `crear_escuela`: quien acepta todavía no es miembro y no podría crearse la membresía.

### Sumar una familia

```mermaid
sequenceDiagram
    autonumber
    actor A as Administración
    participant App as Aplicación
    participant DB as Postgres
    actor M as Apoderada

    A->>App: + Sumar familia: nombre, niños con su grupo, hermanos
    App->>DB: sumar_familia (una transacción, con la RLS de administración)
    Note over DB: familia + niños + invitación<br/>atada a esa familia
    App-->>A: mensaje de bienvenida con el enlace
    A->>M: Enviar por WhatsApp (abre la app con el texto escrito)
    M->>App: abre el enlace y crea su cuenta
    M->>App: Aceptar
    App->>DB: aceptar_invitacion
    Note over DB: membresía de familia<br/>+ familia_miembros
    App-->>M: entra viendo el ritmo de sus hijos
```

Cada enlace sirve a una sola persona. El segundo apoderado recibe el suyo desde la tarjeta
de la familia ("Invitar a alguien más").

### Publicar el ritmo de la semana

La maestra abre **Mi curso**, toca cada día para cargarlo (panel lateral) y pulsa
**Publicar ritmo para familias**. Antes de publicar es un borrador que solo ven ella y los
gestores. Después, la aplicación deja listo el resumen para mandarlo al grupo de WhatsApp
del curso: no enviamos notificaciones, integramos con lo que la comunidad ya usa.

---

### La economía de la escuela

Dos monedas, dinero y horas de trabajo comunitario, y un **acuerdo** por familia y año
(nunca una deuda: lo que falta es "por completar").

```mermaid
flowchart LR
    T["Tramos del año<br/>sugieren monto y horas"] --> A["Acuerdo de la familia<br/>monto y horas al mes, desde un mes"]
    A --> M["Mes a mes<br/>comprometido vs aportado"]
    D["Dinero<br/>lo registra administración"] --> M
    H["Horas<br/>las registra la familia"] -->|"administración confirma"| M
    D -.->|"con campaña"| C["Campaña<br/>meta y avance"]
    H -.->|"con campaña: cuentan<br/>para las dos"| C
    M --> F["Nuestro aporte<br/>la familia ve lo suyo"]
    M --> P["Panel económico<br/>sumas por mes, sin familias"]
```

- El dinero dado a una campaña **no completa el acuerdo** mensual: se ve en la campaña.
  Las horas sí cuentan, sean de una comisión o de una campaña.
- Los meses del acuerdo van del mes de inicio al de fin del año escolar; una familia que
  llega a mitad de año empieza a contar desde su mes.
- Anular no borra: el registro económico se conserva y la auditoría guarda quién anuló.

### Los informes de desarrollo

```mermaid
flowchart LR
    B["Borrador<br/>lo escribe la maestra del grupo"] -->|"Guardar y emitir"| E["Emitido<br/>inmutable"]
    E -->|"Compartir"| C["Compartido<br/>lo ve la familia"]
    E -.->|"Corregir"| V["Versión nueva<br/>(borrador que lo reemplaza)"]
    C -.->|"Corregir"| V
    V --> E
    C --> L["Línea de tiempo del niño<br/>año tras año, con enlace a cada informe"]
```

- Cada informe guarda su fecha, quién lo escribió y **en qué curso estaba el niño**, aunque
  el grupo después cambie de nombre.
- La línea de tiempo de la familia muestra solo lo compartido. Una versión corregida
  reemplaza a la anterior, que queda marcada pero no desaparece.
- Es el dato más delicado del sistema: no lo ve la administración, y cada lectura queda
  registrada.

### El asistente

Un chat para el equipo, sobre pedagogía Waldorf y sobre cómo se usa la aplicación
(0028, PRP-015). Es la única pieza que habla con un servicio de IA.

```mermaid
sequenceDiagram
    autonumber
    actor P as Persona del equipo
    participant App as Aplicación
    participant DB as Postgres
    participant IA as Proveedor del modelo

    P->>App: escribe una pregunta
    App->>DB: asistente_abrir_consulta
    Note over DB: ¿encendido? ¿su rol lo usa?<br/>¿quedan preguntas hoy y este mes?
    DB-->>App: el id de la consulta, o el motivo del rechazo
    App->>DB: documentos de la escuela y roles de quien pregunta
    App->>IA: instrucciones + guía de la app + documentos + la conversación
    IA-->>App: la respuesta, de a poco
    App-->>P: el texto mientras llega
    App->>DB: asistente_cerrar_consulta con los tokens usados
```

- **No sale ningún dato de la base** hacia el proveedor: ni niños, ni familias, ni salud,
  ni informes, ni dinero. Sale lo que la persona escribe, los documentos que la escuela
  cargó para esto y el nombre de la escuela.
- **La conversación no se guarda.** Vive en la página; al cerrarla se pierde. La base
  anota quién preguntó, cuándo y cuántos tokens, nunca el texto, y lo borra a los 180 días.
- **Nunca evalúa a un niño**: ante una pregunta por un niño concreto orienta en general y
  deriva a la maestra o al colegio de maestros (`docs/DOMAIN.md`, sección 5).
- Qué roles lo usan y los máximos son datos de la escuela que fija la plataforma. La
  administración de la escuela solo lo enciende y lo apaga.
- Nace apagado: falta la llave del proveedor (`docs/SETUP.md`, punto 8).

### La administración de la plataforma

Un nivel por encima de las escuelas: quien opera el sistema. Vive en `/plataforma`.

```mermaid
flowchart LR
    AP["Administración<br/>de plataforma"]
    F["Funciones plataforma_*<br/>comprueban el rol<br/>y registran la acción"]
    ST[("Esquema app<br/>administradores · cuentas suspendidas<br/>sin API")]
    ESC["Escuelas<br/>conteos · baja · respaldo"]
    PER["Personas<br/>roles · suspensión"]
    AUD[("auditoria<br/>la de la escuela afectada")]

    AP --> F
    F --> ST
    F --> ESC
    F --> PER
    F --> AUD
```

- **No hay puerta trasera.** La administración de plataforma ve cuentas, roles y conteos,
  no el contenido de una escuela. Para entrar a una se asigna un rol en ella, y eso queda
  en la auditoría de esa escuela, a la vista de su administración.
- **Suspender una cuenta** la deja sin ninguna escuela (y sin poder crear una), aunque
  pueda iniciar sesión. **Dar de baja una escuela** la vuelve invisible para sus miembros.
  Ninguna de las dos borra nada.
- **Respaldo**: un archivo JSON con todas las tablas de una escuela. Lo descarga la
  plataforma y también la administración de la propia escuela (desde Miembros).
- Los permisos de cada rol **se muestran, no se editan**: son políticas de la base.

## 7. Discrepancias detectadas al hacer este mapa

Cosas que el sistema hacía y que no calzaban con `PRIVACY.md`. **Corregidas en
`0008_privacidad.sql` (2026-09-23)**; se dejan aquí como registro.

| # | Qué pasa hoy | Qué dice `PRIVACY.md` |
|---|---|---|
| P1 | El **colegio de maestros ve todas las familias y todos los niños** de la escuela, porque las políticas usan `es_gestor`, que incluye al colegio. | Niños (nivel Menor): administración, maestro **del grupo** y su familia. Familias (nivel Personal): administración y el propio titular. |
| P2 | **Cualquier miembro puede leer nombre, correo y teléfono de todos los demás miembros** de su escuela (`perfiles_select_companeros`). Una familia puede ver el teléfono de otra. | Datos personales: administración y el propio titular. |

Cómo se corrigieron: P1 cambiando las políticas de `familias`, `familia_miembros` y
`ninos` de `es_gestor` a administración; P2 limitando qué perfiles ve cada quien y, además,
con **privilegios por columna**: la RLS decide qué filas, la columna decide qué datos de
esas filas. De paso, una familia a la que se le quita la membresía deja de ver a sus hijos
aunque siga en `familia_miembros`. Verificación: `supabase/verificacion/privacidad.sql`.

---

## 8. Qué está construido

| Módulo | Base de datos | Pantallas |
|---|:-:|:-:|
| Tenencia: cuentas, escuelas, membresías | ✅ | ✅ |
| Invitaciones | ✅ | ✅ |
| Ritmo: año, épocas, festividades, minuta, encuentros | ✅ | ✅ |
| Ritmo semanal por grupo y vista por niño | ✅ | ✅ |
| Comunidad: ciclos, grupos, familias, niños | ✅ | ✅ |
| Comunidad: comisiones | ✅ | ✅ |
| Economía: tramos, acuerdos, aportes, paneles, campañas | ✅ | ✅ |
| Desarrollo: informes y línea de tiempo | ✅ | ✅ |
| Desarrollo: observaciones, redacción asistida | — | — |
| Comunidad: ficha de familia (quién retira, emergencia) | ✅ | ✅ |
| Comunidad: avance de fichas por curso y rondas de revisión | ✅ | ✅ |
| Comunidad: recordatorio de fichas por correo (cola y tarea diaria) | ✅ | ✅ apagado: falta la cuenta remitente |
| Asistente: chat sobre pedagogía Waldorf y uso de la aplicación, con documentos de la escuela | ✅ | ✅ apagado: falta la llave del proveedor |
| Comunidad: perfil del niño por secciones y carpetas enlazadas | ✅ | ✅ |
| Comunidad: documentos en el perfil, terapias | — | — |
| Cuidado: alergias, tratamientos, vista de emergencia del curso | ✅ | ✅ |
| Cuidado: anamnesis | — | — |
| Privacidad: consentimientos y compromisos | ✅ | ✅ |
| Privacidad: derechos del titular | auditoría de escrituras | — |
| Plataforma: escuelas, personas, roles, respaldo, bitácora | ✅ | ✅ |
