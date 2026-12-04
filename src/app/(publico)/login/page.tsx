import Link from 'next/link'
import { redirect } from 'next/navigation'
import { vistasDeDemo } from '@/features/demostracion/queries/vistas'
import { FormularioLogin } from '@/features/tenencia/components/formulario-login'

export default async function PaginaLogin({
  searchParams,
}: {
  searchParams: Promise<{ volver?: string; aviso?: string }>
}) {
  const { volver, aviso } = await searchParams
  const conVolver = volver ? `?volver=${encodeURIComponent(volver)}` : ''

  // Quien llega aqui rebotado desde la escuela de demostracion no tiene
  // cuenta ni la necesita: va a su entrada, que no pide nada.
  const vistas = await vistasDeDemo()
  const destino = volver?.split('/')[1]
  if (destino && vistas.some((vista) => vista.escuela_slug === destino)) {
    redirect('/demostracion')
  }

  return (
    <div className="space-y-6">
      <h1 className="font-titulo text-2xl text-primario-oscuro">Entrar</h1>

      {aviso === 'enlace-invalido' && (
        <p role="alert" className="rounded-organico border border-ocre-300 bg-ocre-100 p-4 text-sm">
          Ese enlace ya no sirve: caducó o ya se usó. Si querías cambiar tu
          contraseña, pide uno nuevo.
        </p>
      )}

      <FormularioLogin volver={volver} />

      <p className="text-sm">
        <Link href="/recuperar" className="text-acento underline">
          ¿Olvidaste tu contraseña?
        </Link>
      </p>

      <p className="text-sm text-texto-suave">
        ¿Todavía no tienes cuenta?{' '}
        <Link href={`/signup${conVolver}`} className="text-acento underline">
          Crear una
        </Link>
      </p>

      {vistas.length > 0 && (
        <p className="border-t border-borde pt-5 text-sm text-texto-suave">
          ¿Solo quieres conocer el sistema?{' '}
          <Link href="/demostracion" className="text-acento underline">
            Ver la demostración, sin cuenta
          </Link>
        </p>
      )}
    </div>
  )
}
