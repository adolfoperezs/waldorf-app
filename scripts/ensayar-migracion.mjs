// Ensayo de migraciones y verificacion del esquema, sin dejar rastro.
//
//   node scripts/ensayar-migracion.mjs
//       Corre todas las pruebas de supabase/verificacion/ sobre el esquema
//       que la base tiene hoy, y las tres consultas de tenancy-guard.
//
//   node scripts/ensayar-migracion.mjs 0021_algo.sql [0022_otra.sql ...]
//       Lo mismo, aplicando antes esas migraciones. Es el ensayo previo a
//       `supabase db push`.
//
// Todo va en UNA transaccion que termina en `rollback`: ni la migracion ni
// los datos de prueba quedan en la base. Un valor nuevo de un enum no se
// puede usar en la transaccion que lo crea: esa migracion se aplica aparte.
//
// Necesita, en el entorno y nunca en un archivo del repositorio:
//   SUPABASE_ACCESS_TOKEN   token personal de la API de gestion de Supabase
//   SUPABASE_PROJECT_REF    opcional: por defecto, el proyecto de `supabase link`
//
// Contra que proyecto: el ambiente de prueba. Mientras produccion y prueba
// sean el mismo proyecto (docs/PLAN-MVP-2027.md, Etapa 0), el rollback es lo
// que protege los datos.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase')
const leer = (ruta) => readFileSync(ruta, 'utf8').replace(/\r\n/g, '\n')

const token = process.env.SUPABASE_ACCESS_TOKEN
const archivoRef = join(raiz, '.temp', 'project-ref')
const ref =
  process.env.SUPABASE_PROJECT_REF ||
  (existsSync(archivoRef) ? leer(archivoRef).trim() : '')

if (!token || !ref) {
  console.error(
    'Falta SUPABASE_ACCESS_TOKEN en el entorno, o el proyecto (SUPABASE_PROJECT_REF o `supabase link`).',
  )
  process.exit(2)
}

async function consultar(query) {
  const respuesta = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
  const texto = await respuesta.text()
  let cuerpo
  try {
    cuerpo = JSON.parse(texto)
  } catch {
    cuerpo = texto
  }
  return { ok: respuesta.ok, cuerpo }
}

// --- 1. Las pruebas: los archivos con formato begin ... rollback -------------
// Los que usan metacomandos de psql (\echo, \set) no pasan por la API: se
// corren a mano con psql, como dice su cabecera.

const pruebas = []
const omitidos = []
for (const archivo of readdirSync(join(raiz, 'verificacion')).filter((a) => a.endsWith('.sql')).sort()) {
  const texto = leer(join(raiz, 'verificacion', archivo))
  const inicio = texto.indexOf('\nbegin;\n')
  const fin = texto.lastIndexOf('\nrollback;')
  if (inicio < 0 || fin < 0 || /^\\/m.test(texto)) {
    omitidos.push(archivo)
    continue
  }
  pruebas.push({ archivo, cuerpo: texto.slice(inicio + '\nbegin;\n'.length, fin) })
}

const migraciones = process.argv.slice(2).map((nombre) => {
  const ruta = join(raiz, 'migrations', nombre)
  if (!existsSync(ruta)) {
    console.error(`No existe supabase/migrations/${nombre}`)
    process.exit(2)
  }
  return leer(ruta)
})

console.log(`Proyecto ${ref}`)
console.log(`Migraciones a ensayar: ${process.argv.slice(2).join(', ') || 'ninguna (esquema actual)'}`)
console.log(`Pruebas: ${pruebas.map((p) => p.archivo).join(', ')}`)
if (omitidos.length) console.log(`Solo con psql: ${omitidos.join(', ')}`)

// Cada archivo termina con `reset role`, o lo hace el siguiente al empezar:
// se fuerza aqui para que ninguno herede el rol del anterior.
const ensayo = await consultar(
  [
    'begin;',
    ...migraciones,
    ...pruebas.flatMap((p) => ['reset role;', p.cuerpo]),
    'reset role;',
    // Las tres consultas de tenancy-guard, con las migraciones aplicadas.
    `do $$
     declare v text;
     begin
       select string_agg(c.relname, ', ') into v
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r'
         and c.relname not in ('escuelas','perfiles','auditoria')
         and not exists (select 1 from pg_attribute a
                         where a.attrelid = c.oid and a.attname = 'escuela_id' and a.attnum > 0);
       if v is not null then raise exception 'FALLO: tablas de dominio sin escuela_id: %', v; end if;

       select string_agg(c.relname, ', ') into v
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
       if v is not null then raise exception 'FALLO: tablas sin RLS: %', v; end if;

       select string_agg(c.relname, ', ') into v
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
         and not exists (select 1 from pg_policies p
                         where p.schemaname = 'public' and p.tablename = c.relname);
       if v is not null then raise exception 'FALLO: tablas con RLS y sin politicas: %', v; end if;
     end $$;`,
    "select 'OK' as resultado;",
    'rollback;',
  ].join('\n'),
)

if (!ensayo.ok) {
  // El mensaje trae la prueba que fallo ('FALLO: ...') o el error de SQL.
  // Los datos de las pruebas son inventados: no hay nada personal que filtrar.
  console.error('\nNO PASO')
  console.error(typeof ensayo.cuerpo === 'string' ? ensayo.cuerpo : (ensayo.cuerpo.message ?? JSON.stringify(ensayo.cuerpo)))
  process.exit(1)
}

// --- 2. Que no quedo nada -----------------------------------------------------

const rastro = await consultar(
  `select (select count(*) from public.escuelas where slug like 'prueba-%') as escuelas,
          (select count(*) from auth.users where email like '%-00__@ejemplo.cl') as cuentas`,
)
const fila = rastro.ok && Array.isArray(rastro.cuerpo) ? rastro.cuerpo[0] : null
if (!fila || Number(fila.escuelas) !== 0 || Number(fila.cuentas) !== 0) {
  console.error('\nLas pruebas pasaron, pero quedaron datos de prueba en la base:', rastro.cuerpo)
  process.exit(1)
}

console.log('\nOK: todas las pruebas pasaron y la base quedo como estaba.')
