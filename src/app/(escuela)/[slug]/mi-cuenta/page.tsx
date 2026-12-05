import { notFound } from 'next/navigation'
import {
  FormularioMiContrasena,
  FormularioMisDatos,
} from '@/features/tenencia/components/formularios-mi-cuenta'
import { NOMBRE_ROL } from '@/features/tenencia/lib/roles'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { miPerfil } from '@/features/tenencia/queries/mi-perfil'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { Tarjeta } from '@/shared/ui/tarjeta'

/**
 * Mi cuenta: lo que cada persona puede corregir de si misma.
 *
 * El nombre y el telefono; el correo es el de la cuenta y no se cambia desde
 * aqui. Los roles se muestran, no se editan: los da la escuela.
 */
export default async function PaginaMiCuenta({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, roles } = await cargarEscuela(slug)

  const supabase = await crearClienteServidor()
  const [
    perfil,
    {
      data: { user },
    },
  ] = await Promise.all([miPerfil(), supabase.auth.getUser()])
  if (!perfil || !user) notFound()

  const esCuentaDeDemo = user.app_metadata?.demo === true

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-titulo text-3xl">Mi cuenta</h1>
        <p className="text-texto-suave">
          Tus datos y tu contraseña. Entras con el correo {perfil.email ?? user.email}.
        </p>
      </header>

      {esCuentaDeDemo ? (
        <Tarjeta>
          <p className="text-texto-suave">
            Esta es una cuenta de la demostración, compartida con todas las personas que
            la visitan: aquí no se cambian el nombre ni la contraseña. En una escuela de
            verdad, cada persona corrige sus datos en esta pantalla.
          </p>
        </Tarjeta>
      ) : (
        <>
          <Tarjeta className="space-y-5">
            <h2 className="font-titulo text-xl">Mis datos</h2>
            <FormularioMisDatos
              nombreCompleto={perfil.nombre_completo}
              telefono={perfil.telefono ?? ''}
            />
          </Tarjeta>

          <Tarjeta className="space-y-5">
            <h2 className="font-titulo text-xl">Contraseña</h2>
            <FormularioMiContrasena />
          </Tarjeta>
        </>
      )}

      <Tarjeta className="space-y-3">
        <h2 className="font-titulo text-xl">En {escuela.nombre}</h2>
        {roles.length === 0 ? (
          <p className="text-texto-suave">No tienes un rol en esta escuela.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {roles.map((rol) => (
              <li
                key={rol}
                className="rounded-full bg-crema-200 px-3 py-1 text-sm font-medium text-texto"
              >
                {NOMBRE_ROL[rol]}
              </li>
            ))}
          </ul>
        )}
        <p className="text-sm text-texto-suave">
          Los roles los da la escuela. Si alguno no corresponde, avisa a quien la administra.
        </p>
      </Tarjeta>
    </div>
  )
}
