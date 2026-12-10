# Puesta en marcha

## 1. Crear el proyecto con SaaS Factory

```bash
mkdir waldorf-os && cd waldorf-os
saas-factory
npm install
```

## 2. Copiar estos archivos encima

```
waldorf-os/
├── CLAUDE.md                  ← FUSIONAR con el del factory (ver nota abajo)
├── docs/
│   ├── DOMAIN.md
│   ├── ARCHITECTURE.md
│   ├── PRIVACY.md
│   └── ROADMAP.md
├── supabase/migrations/
│   ├── 0001_tenencia.sql
│   ├── 0002_ritmo.sql
│   └── 0003_comunidad_economia.sql
└── .claude/skills/
    ├── waldorf-domain/SKILL.md
    └── tenancy-guard/SKILL.md
```

**Sobre `CLAUDE.md`:** el factory trae el suyo (el "Factory OS"). No lo reemplaces.
Pega el contenido de este archivo al final del suyo, o guárdalo como `CLAUDE.md` en la
raíz del proyecto y deja el del factory donde está. Lo importante es que Claude Code lea
ambos y que la sección "Reglas no negociables" quede visible.

## 3. Commit inicial antes de tocar nada

```bash
git init
git add .
git commit -m "Cimientos: dominio, arquitectura, privacidad y capa de tenencia"
```

Esto importa: quieres poder volver al estado limpio si una sesión de Claude Code se
desvía.

## 4. Supabase

Crea el proyecto, configura `.env.local`, y aplica las migraciones **en orden**:

```bash
supabase db push
```

Luego corre las tres consultas de verificación de
`.claude/skills/tenancy-guard/SKILL.md`. Las tres deben devolver cero filas.

### Primer administrador de la plataforma

Desde `0017` solo la administración de la plataforma da de alta escuelas, y en una base
recién creada no hay ninguna: `0012` la siembra desde la escuela más antigua, y todavía no
existe. Nadie puede nombrarse a sí mismo por la API, a propósito. Se siembra **una sola
vez**, como `postgres`, desde el editor SQL del panel de Supabase o la API de gestión:

```sql
-- La persona ya creó su cuenta en /signup con este correo.
insert into app.administradores_plataforma (perfil_id)
select id from auth.users where email = 'CORREO-DE-LA-PERSONA';
```

Desde ahí, esa persona suma al segundo administrador desde Plataforma → Personas y da de
alta la escuela desde Plataforma → Escuelas. Nunca se hace desde la aplicación ni con la
`service_role`.

### Ensayar una migración antes de aplicarla

```bash
npm run db:ensayo -- 0021_algo.sql
```

Aplica la migración, corre todas las pruebas de `supabase/verificacion/` y las consultas
de tenancy-guard, y lo revierte todo: no queda nada en la base. Necesita
`SUPABASE_ACCESS_TOKEN` en el entorno (nunca en un archivo del repositorio) y el proyecto
enlazado con `supabase link`. Sin argumentos, corre solo las pruebas sobre el esquema actual.

### Salud y latido

`/salud` responde 200 si el sitio y la base responden (función `latido()`, 0020). Un
trabajo de GitHub la consulta todos los días (`.github/workflows/latido.yml`): mantiene
despierto el proyecto gratuito de Supabase en vacaciones y avisa por correo si algo se cae.
Al cambiar la dirección del sitio, definir la variable de repositorio `URL_DEL_SITIO`.

## 5. Primeros prompts para Claude Code

En este orden, uno por sesión:

**Sesión 1 — verificar cimientos**
```
Lee CLAUDE.md, docs/DOMAIN.md, docs/ARCHITECTURE.md y docs/PRIVACY.md.
Revisa las migraciones 0001 a 0003 contra el patrón de .claude/skills/tenancy-guard.
Reporta inconsistencias, invariantes del dominio que no estén forzadas por la base
de datos, y cualquier tabla sin política de RLS. No cambies nada todavía:
entrégame el reporte primero.
```

**Sesión 2 — memoria del proyecto**
```
Activa memory-manager. Registra en .claude/memory/project/ las decisiones de
arquitectura de docs/ARCHITECTURE.md: las tres capas, el aislamiento por RLS en
Postgres, la configuración pedagógica como dato, y la separación del plugin país.
```

**Sesión 3 — test de aislamiento (antes que cualquier feature)**
```
Escribe el test de aislamiento entre escuelas descrito en tenancy-guard: dos escuelas
con datos, autenticar como miembro de la primera, verificar que no ve nada de la
segunda. Debe devolver cero filas, no un error de permisos.
```

**Sesión 4 — primer PRP**
```
Usa el skill prp para escribir el blueprint de la Fase 1 (Ritmo) según docs/ROADMAP.md.
No implementes nada: quiero revisar el PRP primero.
```

A partir de ahí, el ciclo es siempre el mismo: PRP → revisión humana → migración →
tipos → server actions → UI → registro de la decisión en memoria.

## 6. Correo propio (SMTP)

Sin esto, Supabase envía los correos (recuperar contraseña, confirmar cuenta) desde su
servidor de prueba, que tiene tres límites:

- **Solo entrega a los correos del equipo del proyecto en Supabase.** Una familia que
  pide recuperar su contraseña no recibe nada.
- Dos correos por hora para todo el proyecto.
- No deja cambiar las plantillas: salen en inglés, y el enlace solo funciona si se abre
  en el mismo navegador donde se pidió.

Pasos cuando haya un dominio (o una cuenta de correo para la escuela):

1. Crear una cuenta en un proveedor de correo transaccional (Resend, Brevo, Postmark...)
   y verificar el dominio con los registros DNS que indique.
2. En Supabase → Authentication → SMTP Settings, cargar host, puerto, usuario y clave
   del proveedor. La clave la escribe una persona en el panel, nunca va al repositorio.
3. Aplicar las plantillas en español: `node supabase/plantillas-correo/aplicar.mjs`
   (con `SUPABASE_ACCESS_TOKEN` en el entorno).
4. Recién ahí activar "Confirm email" (`mailer_autoconfirm = false`). Con eso el correo
   de una invitación queda verificado y la protección por correo se vuelve real.

## 7. Correo del sistema (recordatorios)

Distinto del anterior: el punto 6 es el correo de las cuentas (lo envía Supabase); este
es el que envía la aplicación —hoy, el recordatorio de fichas— y sale de una cola
(`correos`, migración 0027). **Nace apagado**: mientras falte una pieza de las de abajo,
no se envía ni se encola nada, y el panel de avance lo dice.

Cómo viaja: Vercel llama una vez al día a `/tareas/correos` (`vercel.json`, 12:00 UTC).
Esa ruta le pide a la base lo que hay que enviar y lo entrega por SMTP. No usa la llave
de servicio: usa una **clave de tarea** que solo abre la cola de correos, y de la que la
base guarda únicamente la huella.

Para encenderlo, cuando la escuela tenga su cuenta remitente:

1. **Generar la clave de la tarea** (32 caracteres o más) y guardarla en el gestor de
   contraseñas de la escuela. Por ejemplo: `openssl rand -hex 32`.
2. **En Vercel → Settings → Environment Variables (Production)**, cargar:

   | Variable | Qué es |
   |---|---|
   | `CRON_SECRET` | La clave de la tarea. Vercel la manda sola al llamar la ruta. |
   | `SMTP_HOST`, `SMTP_PORT` | El servidor de envío. Gmail: `smtp.gmail.com`, `465`. |
   | `SMTP_USER`, `SMTP_PASS` | La cuenta y su clave. En Gmail, una "contraseña de aplicación", no la de la cuenta. |
   | `CORREO_REMITENTE` | La dirección desde la que sale todo. El nombre que se muestra es el de la escuela. |
   | `NEXT_PUBLIC_SITE_URL` | La dirección pública del sitio: va en los enlaces de los correos. |

   Las escribe una persona en el panel. Nunca van al repositorio ni a un chat.
3. **Cargar la huella en la base** (SQL Editor de Supabase). La huella, no la clave:

   ```sql
   -- En una terminal:  printf %s "LA-CLAVE" | sha256sum
   select app.fijar_clave_de_tarea('correos', 'LA-HUELLA-DE-64-LETRAS');
   ```
4. Volver a desplegar (las variables se leen al desplegar) y probar con una ronda de
   prueba y una sola familia: "Recordar ahora" en Avance de fichas.

Para apagarlo: quitar `CRON_SECRET` de Vercel, o borrar la fila de `app.claves_de_tarea`.

Límites a tener presentes: Gmail entrega unos 500 correos al día; la tarea envía durante
unos 40 segundos por pasada y lo que no alcanza sale en la siguiente. Un correo que no
pudo salir en dos días vence, y a los tres intentos fallidos se deja.

## 8. Asistente (chat con IA)

Un chat para el equipo sobre pedagogía Waldorf y sobre cómo se usa la aplicación
(migración 0028, PRP-015). **Nace apagado**: sin la llave del proveedor no llama a nadie,
y la página lo dice. No lee datos de la escuela y no guarda las conversaciones; lo que
sí sale de la escuela es lo que cada persona escribe y los documentos que la escuela
cargó para él (`docs/PRIVACY.md`, "IA y datos de niños").

Hay dos interruptores, y hacen falta los dos:

- **La plataforma**: la llave de la API en el entorno del servidor.
- **Cada escuela**: la administración lo enciende en Asistente → Configurar.

Para encenderlo:

1. **Antes, lo que no es técnico.** La escuela revisa las condiciones del proveedor
   (cuánto conserva los textos y que no entrena con ellos) y lo nombra en su aviso de
   privacidad. Sin eso no se enciende en una escuela real.
2. **Cuenta en la consola de Anthropic** (console.anthropic.com), a nombre de la escuela,
   con su medio de pago. Ahí mismo, **fijar un límite de gasto mensual**: es el techo de
   verdad. Los máximos de la aplicación acotan el uso; el límite de la consola acota la
   cuenta.
3. **Crear una llave de la API** en la consola y guardarla en el gestor de contraseñas de
   la escuela.
4. **En Vercel → Settings → Environment Variables (Production)**, cargar:

   | Variable | Qué es |
   |---|---|
   | `ANTHROPIC_API_KEY` | La llave. La escribe una persona en el panel. Nunca va al repositorio ni a un chat. |
   | `ASISTENTE_MODELO` | Opcional. Por defecto `claude-haiku-5-5`. |

5. Volver a desplegar y probar con una cuenta del equipo: una pregunta sobre la
   aplicación, una sobre pedagogía, y una sobre un niño concreto (tiene que orientar en
   general y derivar a la maestra).

Para apagarlo en todas las escuelas: quitar `ANTHROPIC_API_KEY` de Vercel. En una sola:
el botón "Apagar" de su configuración.

**Los máximos y quién lo usa** los fija la plataforma, no la escuela, porque son los que
acotan el gasto. Por defecto: 1.500 preguntas al mes por escuela, 30 al día por persona,
y solo el equipo. Se cambian en el SQL Editor de Supabase:

```sql
-- Otro maximo para una escuela
update public.asistente_de_escuela
   set tope_mensual = 3000, tope_diario_por_persona = 40
 where escuela_id = (select id from public.escuelas where slug = 'kimun');

-- Abrirlo a las familias (antes: decision de la escuela y aviso de privacidad)
update public.asistente_de_escuela
   set roles = roles || 'familia'::public.rol_escuela
 where escuela_id = (select id from public.escuelas where slug = 'kimun');
```

Cuánto cuesta: con el modelo por defecto, del orden de unos pocos dólares al mes para una
escuela. Es una estimación: a la semana de encenderlo, comparar con el gasto real en la
consola. Las instrucciones y los documentos se guardan en caché en el proveedor, así que
la segunda pregunta seguida cuesta una fracción de la primera.

El registro de uso (`consultas_al_asistente`) guarda quién, cuándo y cuántos tokens,
nunca el texto, y se borra solo a los 180 días.

## Una advertencia

No corras Claude Code con permisos amplios sobre este repositorio sin revisar qué hace.
Va a contener datos reales de niños. Revisa los `allowed-tools` de cualquier skill que
instales desde catálogos comunitarios, y en particular no instales hooks de terceros:
ejecutan shell.
