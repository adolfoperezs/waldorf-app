import { asistenteDisponible } from '@/features/asistente/queries/asistente'
import { AvisoDeDemo } from '@/features/demostracion/components/aviso-de-demo'
import { miFamilia, misComisiones } from '@/features/economia/queries/economia'
import { soyAdminPlataforma } from '@/features/plataforma/queries/plataforma'
import { cerrarSesion } from '@/features/tenencia/actions/auth'
import { cargarEscuela } from '@/features/tenencia/queries/contexto'
import { misEscuelas } from '@/features/tenencia/queries/escuela'
import { crearClienteServidor } from '@/shared/supabase/cliente-servidor'
import { BarraLateral, type EnlaceDeBarra, type GrupoDeBarra } from '@/shared/ui/barra-lateral'

/**
 * Marco de todo lo autenticado. La escuela va en la ruta para que el contexto
 * de tenant sea explicito y cambiar de escuela sea trivial.
 *
 * Aqui se comprueba la MEMBRESIA, no en proxy.ts: `cargarEscuela` consulta con
 * la sesion del usuario y la politica escuelas_select devuelve cero filas si
 * no pertenece.
 *
 * La navegacion va en una barra lateral, agrupada por lo que cada persona
 * viene a hacer. Cada rol ve sus grupos; esconder un enlace es cortesia:
 * quien autoriza cada lectura y escritura es la RLS.
 */
export default async function LayoutEscuela({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { escuela, roles, esMaster, esGestor, esAdministracion, veFamilias } =
    await cargarEscuela(slug)
  const escuelas = await misEscuelas()

  // El nombre sale de los metadatos de la cuenta: sin otra consulta a la base.
  const supabase = await crearClienteServidor()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  const nombreCompleto = user?.user_metadata?.nombre_completo
  const primerNombre =
    typeof nombreCompleto === 'string' ? nombreCompleto.trim().split(/\s+/)[0] : null
  // La marca la pone entrar_a_demo (0014) en app_metadata, que el usuario no
  // puede escribir. Solo decide si se muestra el aviso: no concede nada.
  const esCuentaDeDemo = user?.app_metadata?.demo === true

  // Dos consultas livianas para saber que secciones de familia y economia mostrar.
  const [familia, comisiones, adminPlataforma, asistente] = user
    ? await Promise.all([
        miFamilia(escuela.id, user.id),
        misComisiones(escuela.id, user.id),
        soyAdminPlataforma(),
        // La base dice si la escuela lo tiene encendido para alguno de sus roles (0028).
        asistenteDisponible(escuela.id),
      ])
    : [null, [], false, false]
  const veEconomia = esAdministracion || comisiones.some((c) => c.veEconomia)

  const tieneCurso =
    esGestor || roles.some((rol) => rol === 'maestro_guia' || rol === 'maestro_especialidad')

  const ensena = roles.some((rol) => rol === 'maestro_guia' || rol === 'maestro_especialidad')

  const escribeInformes = roles.some(
    (rol) => rol === 'maestro_guia' || rol === 'maestro_especialidad' || rol === 'colegio_maestros',
  )

  const base = `/${escuela.slug}`
  const si = (condicion: unknown, enlace: EnlaceDeBarra) => (condicion ? [enlace] : [])

  const todos: GrupoDeBarra[] = [
    {
      titulo: null,
      enlaces: [
        { href: base, texto: 'Inicio', icono: 'inicio', exacto: true },
        // Quien configura la escuela llega aunque este apagado, para encenderlo.
        ...si(asistente || esGestor, {
          href: `${base}/asistente`,
          texto: 'Asistente',
          icono: 'asistente',
        }),
      ],
    },
    {
      titulo: 'Mi familia',
      enlaces: [
        ...si(familia, { href: `${base}/desarrollo`, texto: 'Su desarrollo', icono: 'desarrollo' }),
        ...si(familia, { href: `${base}/curso`, texto: 'El curso', icono: 'companeros' }),
        ...si(familia, { href: `${base}/mi-aporte`, texto: 'Nuestro aporte', icono: 'aporte' }),
        ...si(familia, { href: `${base}/ficha`, texto: 'Nuestra ficha', icono: 'ficha' }),
        ...si(familia, { href: `${base}/cuidado`, texto: 'Salud y cuidado', icono: 'cuidado' }),
        ...si(familia, {
          href: `${base}/consentimientos`,
          texto: 'Consentimientos',
          icono: 'consentimientos',
          exacto: true,
        }),
      ],
    },
    {
      titulo: 'Día a día',
      enlaces: [
        ...si(tieneCurso, { href: `${base}/ritmo`, texto: 'Mi curso', icono: 'curso' }),
        // La lista la decide la base: quien no es del equipo de ningun grupo
        // ni de la administracion no encuentra la pagina.
        ...si(ensena || esAdministracion, {
          href: `${base}/emergencia`,
          texto: 'Emergencia',
          icono: 'emergencia',
        }),
        // Los informes son de quien ensena y del colegio de maestros: ni el
        // master ni la administracion los ven (nivel Sensible, docs/PRIVACY.md).
        ...si(escribeInformes, { href: `${base}/informes`, texto: 'Informes', icono: 'informes' }),
        { href: `${base}/calendario`, texto: 'Calendario', icono: 'calendario' },
        { href: `${base}/eventos`, texto: 'Encuentros', icono: 'encuentros' },
        { href: `${base}/campanas`, texto: 'Campañas', icono: 'campanas' },
      ],
    },
    {
      titulo: 'Comunidad',
      enlaces: [
        ...si(veFamilias, { href: `${base}/familias`, texto: 'Familias', icono: 'familias' }),
        ...si(veFamilias, { href: `${base}/fichas`, texto: 'Avance de fichas', icono: 'fichas' }),
        ...si(esGestor, { href: `${base}/grupos`, texto: 'Grupos', icono: 'grupos' }),
        ...si(esGestor, { href: `${base}/comisiones`, texto: 'Comisiones', icono: 'comisiones' }),
        ...si(veFamilias, {
          href: `${base}/consentimientos/escuela`,
          texto: 'Consentimientos',
          icono: 'consentimientos',
        }),
        ...si(veFamilias, { href: `${base}/miembros`, texto: 'Miembros', icono: 'miembros' }),
      ],
    },
    {
      titulo: 'Economía',
      enlaces: [
        ...si(esAdministracion, {
          href: `${base}/economia`,
          texto: 'Acuerdos y aportes',
          icono: 'economia',
        }),
        ...si(veEconomia, {
          href: `${base}/panel-economico`,
          texto: 'Panel económico',
          icono: 'panel',
        }),
      ],
    },
    {
      titulo: 'Año escolar',
      enlaces: [
        ...si(esGestor, { href: `${base}/epocas`, texto: 'Épocas', icono: 'epocas' }),
        ...si(esGestor, { href: `${base}/anios`, texto: 'Años', icono: 'anios' }),
      ],
    },
    {
      titulo: 'Escuela',
      enlaces: [
        ...si(esMaster, { href: `${base}/auditoria`, texto: 'Auditoría', icono: 'bitacora' }),
      ],
    },
    {
      titulo: 'Plataforma',
      enlaces: [
        ...si(adminPlataforma, { href: '/plataforma', texto: 'Administración', icono: 'plataforma' }),
      ],
    },
  ]
  const grupos = todos.filter((grupo) => grupo.enlaces.length > 0)

  return (
    <div className="min-h-screen lg:pl-64">
      <BarraLateral
        escuela={{ nombre: escuela.nombre, href: base }}
        otrasEscuelas={escuelas
          .filter((otra) => otra.slug !== escuela.slug)
          .map((otra) => ({ nombre: otra.nombre, href: `/${otra.slug}` }))}
        grupos={grupos}
        usuario={primerNombre}
        hrefCuenta={`${base}/mi-cuenta`}
        salir={cerrarSesion}
      />

      <main className="mx-auto w-full max-w-5xl px-6 py-8 lg:px-10 lg:py-10">
        {esCuentaDeDemo && <AvisoDeDemo />}
        {children}
      </main>
    </div>
  )
}
