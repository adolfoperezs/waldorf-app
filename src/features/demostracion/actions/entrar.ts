'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'

const identificador = z
  .string()
  .max(48)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)

const entradaSchema = z.object({ slug: identificador, papel: identificador })

/**
 * Entrar a la escuela de demostracion con una de sus vistas, sin usuario ni
 * contrasena.
 *
 * entrar_a_demo (0014) le pone una clave nueva a la cuenta sintetica de esa
 * vista y la devuelve; aqui se inicia la sesion con ella. La clave no sale
 * del servidor ni se guarda en ninguna parte: la siguiente entrada la
 * reemplaza. Por eso, si dos personas entran a la misma vista en el mismo
 * instante, una puede quedarse con una clave ya vencida: se intenta de nuevo.
 *
 * Sin service_role: la sesion que se abre es la de una cuenta comun, y lo
 * que puede ver lo decide la RLS como con cualquier otra.
 */
export async function entrarALaDemo(formData: FormData) {
  const analisis = entradaSchema.safeParse({
    slug: formData.get('slug'),
    papel: formData.get('papel'),
  })
  if (!analisis.success) redirect('/demostracion?aviso=no-disponible')

  const { slug, papel } = analisis.data
  const supabase = await crearClienteServidor()

  for (let intento = 0; intento < 3; intento++) {
    const { data } = await supabase.rpc('entrar_a_demo', { p_slug: slug, p_papel: papel })
    const cuenta = data?.[0]
    if (!cuenta) break

    const { error } = await supabase.auth.signInWithPassword({
      email: cuenta.email,
      password: cuenta.clave,
    })
    if (!error) {
      revalidatePath('/', 'layout')
      redirect(`/${slug}`)
    }
  }

  redirect('/demostracion?aviso=no-disponible')
}
