import { execFileSync } from 'node:child_process'

/**
 * Nombra administradora de la plataforma a una cuenta de prueba, en el stack
 * LOCAL.
 *
 * Desde 0017 solo la administracion de la plataforma da de alta escuelas, y
 * nadie puede nombrarse por la API, a proposito. En las pruebas se hace lo
 * mismo que en una base recien creada (docs/SETUP.md): una vez, como
 * postgres, directo en la base. Sin service_role.
 *
 * Solo sirve contra el contenedor local de `npm run db:start`.
 */
const CONTENEDOR = process.env.SUPABASE_DB_CONTAINER ?? 'supabase_db_Proyecto_Waldorf'

export function hacerAdminDePlataforma(correo: string) {
  // El correo lo arma la propia prueba; aun asi, solo se acepta uno con forma
  // de correo de prueba antes de ponerlo en la consulta.
  if (!/^[a-z0-9.-]+@ejemplo\.cl$/.test(correo)) {
    throw new Error('Solo cuentas de prueba @ejemplo.cl')
  }
  execFileSync(
    'docker',
    [
      'exec', '-i', CONTENEDOR, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c',
      `insert into app.administradores_plataforma (perfil_id)
       select id from auth.users where email = '${correo}'
       on conflict do nothing`,
    ],
    { stdio: 'pipe' },
  )
}
