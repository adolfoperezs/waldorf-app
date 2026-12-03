import { notFound } from 'next/navigation'
import { soyAdminPlataforma } from '@/features/plataforma/queries/plataforma'
import { cerrarSesion } from '@/features/tenencia/actions/auth'
import { misEscuelas } from '@/features/tenencia/queries/escuela'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { BarraLateral, type GrupoDeBarra } from '@/shared/ui/barra-lateral'

/**
 * Marco de la administracion de plataforma: lo que pasa ENTRE escuelas.
 *
 * Un 404 para quien no lo es, igual que una escuela ajena: no tiene por que
 * saber que esto existe. Esconder la pagina es cortesia; cada funcion
 * plataforma_* comprueba el rol por dentro (0012).
 */
export default async function LayoutPlataforma({ children }: { children: React.ReactNode }) {
  if (!(await soyAdminPlataforma())) notFound()

  const supabase = await crearClienteServidor()
  const [
    escuelas,
    {
      data: { user },
    },
  ] = await Promise.all([misEscuelas(), supabase.auth.getUser()])
  const nombreCompleto = user?.user_metadata?.nombre_completo
  const primerNombre =
    typeof nombreCompleto === 'string' ? nombreCompleto.trim().split(/\s+/)[0] : null

  const grupos: GrupoDeBarra[] = [
    {
      titulo: null,
      enlaces: [{ href: '/plataforma', texto: 'Resumen', icono: 'resumen', exacto: true }],
    },
    {
      titulo: 'Gobierno',
      enlaces: [
        { href: '/plataforma/escuelas', texto: 'Escuelas', icono: 'escuelas' },
        { href: '/plataforma/personas', texto: 'Personas', icono: 'personas' },
        { href: '/plataforma/roles', texto: 'Roles y permisos', icono: 'roles' },
      ],
    },
    {
      titulo: 'Control',
      enlaces: [{ href: '/plataforma/bitacora', texto: 'Bitácora', icono: 'bitacora' }],
    },
  ]

  return (
    <div className="min-h-screen lg:pl-64">
      <BarraLateral
        escuela={{ nombre: 'Plataforma', href: '/plataforma' }}
        otrasEscuelas={escuelas.map((e) => ({ nombre: e.nombre, href: `/${e.slug}` }))}
        grupos={grupos}
        usuario={primerNombre}
        salir={cerrarSesion}
      />
      <main className="mx-auto w-full max-w-5xl px-6 py-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  )
}
