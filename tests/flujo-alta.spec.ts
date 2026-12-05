import { expect, test } from '@playwright/test'
import { hacerAdminDePlataforma } from './ayuda/plataforma'
import { createClient } from '@supabase/supabase-js'

/**
 * Humo del flujo de entrada, en navegador y en ventana de telefono.
 *
 * Cubre lo que el test de aislamiento no toca: que las server actions, el
 * refresco de sesion de proxy.ts y el layout de escuela funcionen de verdad
 * desde el navegador, no solo contra la API.
 *
 * Requiere el stack local: `npm run db:start`.
 */

const CORRIDA = Date.now().toString(36)
const CORREO = `humo.${CORRIDA}@ejemplo.cl`
const CLAVE = 'una-frase-larga-de-prueba'
const SLUG = `kimun-${CORRIDA}`

test('sin sesion, una ruta de escuela lleva al login', async ({ page }) => {
  await page.goto('/una-escuela-cualquiera')

  await expect(page).toHaveURL(/\/login\?volver=/)
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
})

test('alta de cuenta, alta de escuela y entrada a la escuela', async ({ page }) => {
  await page.goto('/signup')

  await page.getByLabel('Nombre y apellido').fill('Maestra de Prueba')
  await page.getByLabel('Correo').fill(CORREO)
  await page.getByLabel('Contraseña').fill(CLAVE)
  await page.getByRole('button', { name: 'Crear cuenta' }).click()

  // Recien registrada y sin escuelas todavia.
  await expect(
    page.getByRole('heading', { name: 'Todavía no tienes escuelas' }),
  ).toBeVisible()

  // 0017: las escuelas las da de alta la administracion de la plataforma.
  hacerAdminDePlataforma(CORREO)
  await page.reload()
  await page.getByRole('link', { name: 'Dar de alta una escuela' }).click()

  await page.getByLabel('Nombre de la escuela').fill('Escuela Waldorf Kimun')
  await page.getByLabel('Identificador en la dirección').fill(SLUG)
  await page.getByRole('button', { name: 'Crear la escuela' }).click()

  // B1 + B2: quien crea la escuela queda como su administracion.
  await expect(page).toHaveURL(`/${SLUG}`)
  await expect(
    page.getByRole('heading', { name: 'Escuela Waldorf Kimun' }),
  ).toBeVisible()

  // La escuela nace sin anio escolar. Quien no tiene hijos en la escuela ve el
  // calendario como portada, y el calendario lo dice y ofrece crearlo. Ese
  // boton solo se renderiza para gestores, asi que su presencia prueba el rol
  // mejor que una etiqueta.
  await expect(page.getByText('Todavía no hay un año escolar activo')).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Crear el año escolar' }),
  ).toBeVisible()

  // Y el equipo tiene a mano su curso y el calendario completo. En el
  // telefono la navegacion vive en un menu que se abre desde la barra.
  await page.getByRole('button', { name: 'Abrir el menú' }).click()
  const menu = page.getByRole('dialog', { name: 'Menú' })
  await expect(menu.getByRole('link', { name: 'Mi curso' })).toBeVisible()
  await expect(menu.getByRole('link', { name: 'Calendario' })).toBeVisible()
})

test('cerrar sesion y volver a entrar', async ({ page }) => {
  await page.goto('/login')

  await page.getByLabel('Correo').fill(CORREO)
  await page.getByLabel('Contraseña').fill(CLAVE)
  await page.getByRole('button', { name: 'Entrar' }).click()

  // Con una sola escuela se entra directo: es el caso mayoritario.
  await expect(page).toHaveURL(`/${SLUG}`)

  await page.getByRole('button', { name: 'Salir' }).click()
  await expect(page).toHaveURL(/\/login/)
})

test('un slug de escuela ajena responde 404, no 403', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Correo').fill(CORREO)
  await page.getByLabel('Contraseña').fill(CLAVE)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL(`/${SLUG}`)

  // Quien no es miembro no tiene por que distinguir "no existe" de
  // "existe pero no es tuya".
  const respuesta = await page.goto('/escuela-que-no-es-suya')
  expect(respuesta?.status()).toBe(404)
})

test('el alta clona la plantilla base', async () => {
  // La plantilla es la capa configurable de docs/ARCHITECTURE.md: lo que cada
  // escuela hace distinto vive como dato en supabase/seed/plantillas/, nunca
  // como constante en el codigo.
  const cliente = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } },
  )

  const { error: errorSesion } = await cliente.auth.signInWithPassword({
    email: CORREO,
    password: CLAVE,
  })
  expect(errorSesion).toBeNull()

  const { data: comisiones, error } = await cliente
    .from('comisiones')
    .select('nombre')
    .order('nombre')

  expect(error).toBeNull()
  expect(comisiones!.map((c) => c.nombre)).toEqual([
    'Construcción',
    'Cultura',
    'Economía',
    'Festividades',
    'Huerto',
  ])
})
