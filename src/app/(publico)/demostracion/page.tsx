import Link from 'next/link'
import { BotonDeVista } from '@/features/demostracion/components/vista-de-demo'
import { vistasDeDemo } from '@/features/demostracion/queries/vistas'

/**
 * La entrada publica a la escuela de demostracion: se elige con que ojos
 * mirarla y se entra, sin usuario ni contrasena.
 *
 * Las vistas son dato (app.cuentas_demo, 0014), no una lista en el codigo.
 * Donde no hay demostracion cargada, la pagina lo dice y nada mas.
 */
export default async function PaginaDemostracion({
  searchParams,
}: {
  searchParams: Promise<{ aviso?: string }>
}) {
  const { aviso } = await searchParams
  const vistas = await vistasDeDemo()

  if (vistas.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="font-titulo text-2xl text-primario-oscuro">Demostración</h1>
        <p className="text-texto-suave">Por ahora no hay una demostración disponible.</p>
        <p className="text-sm">
          <Link href="/login" className="text-acento underline">
            Entrar con mi cuenta
          </Link>
        </p>
      </div>
    )
  }

  const escuelas = [...new Set(vistas.map((vista) => vista.escuela_slug))]

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-titulo text-2xl text-primario-oscuro">Demostración</h1>
        <p className="text-texto-suave">
          Una escuela inventada, con familias, cursos y aportes de mentira, para recorrer el
          sistema por dentro. Elige con qué ojos mirarla: puedes volver aquí y cambiar de
          vista cuando quieras.
        </p>
      </header>

      {aviso === 'no-disponible' && (
        <p role="alert" className="rounded-organico border border-ocre-300 bg-ocre-100 p-4 text-sm">
          No pudimos entrar a esa vista. Inténtalo de nuevo en un momento.
        </p>
      )}

      {escuelas.map((slug) => {
        const suyas = vistas.filter((vista) => vista.escuela_slug === slug)
        return (
          <section key={slug} aria-label={suyas[0].escuela_nombre} className="space-y-3">
            {escuelas.length > 1 && (
              <h2 className="font-titulo text-lg">{suyas[0].escuela_nombre}</h2>
            )}
            {suyas.map((vista) => (
              <BotonDeVista key={vista.papel} vista={vista} />
            ))}
          </section>
        )
      })}

      <p className="text-sm text-texto-suave">
        No hace falta cuenta. Lo que cambies lo ven las demás personas que estén mirando.
      </p>

      <p className="text-sm text-texto-suave">
        ¿Eres de una escuela que ya usa el sistema?{' '}
        <Link href="/login" className="text-acento underline">
          Entrar con mi cuenta
        </Link>
      </p>
    </div>
  )
}
