'use client'

import {
  ClipboardCheck,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ChartColumn,
  CircleUserRound,
  Contact,
  FileText,
  HandCoins,
  Handshake,
  HeartHandshake,
  HeartPulse,
  House,
  IdCard,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessagesSquare,
  Milestone,
  Network,
  NotebookPen,
  School,
  ScrollText,
  Shapes,
  ShieldCheck,
  Siren,
  Sprout,
  UserCog,
  Users,
  UsersRound,
  Wallet,
  X,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef } from 'react'
import { cn } from '@/shared/lib/utils'

/**
 * La navegacion de la escuela: una barra a la izquierda, con las secciones
 * agrupadas por lo que la persona viene a hacer.
 *
 * En pantallas anchas esta siempre visible. En el telefono queda una barra
 * arriba con el nombre de la escuela y un boton que abre este mismo menu
 * desde el borde izquierdo (un <dialog> nativo, como el panel lateral).
 *
 * Los iconos viajan por NOMBRE: el marco es un componente de servidor y no
 * puede pasarle componentes a este, que corre en el navegador.
 */
const ICONOS = {
  inicio: House,
  asistente: MessagesSquare,
  curso: NotebookPen,
  calendario: CalendarDays,
  encuentros: Handshake,
  campanas: HeartHandshake,
  companeros: UsersRound,
  aporte: HandCoins,
  familias: Contact,
  grupos: Shapes,
  comisiones: Network,
  miembros: UserCog,
  economia: Wallet,
  panel: ChartColumn,
  epocas: BookOpen,
  anios: CalendarRange,
  informes: FileText,
  consentimientos: ClipboardCheck,
  ficha: IdCard,
  fichas: ListChecks,
  cuidado: HeartPulse,
  emergencia: Siren,
  desarrollo: Milestone,
  // Administracion de la plataforma
  plataforma: ShieldCheck,
  resumen: LayoutDashboard,
  escuelas: School,
  personas: Users,
  roles: KeyRound,
  bitacora: ScrollText,
} as const

export type EnlaceDeBarra = {
  href: string
  texto: string
  icono: keyof typeof ICONOS
  /** Para la portada, que si no quedaria activa en todas las rutas. */
  exacto?: boolean
}

export type GrupoDeBarra = {
  /** Sin titulo, los enlaces van sueltos arriba. */
  titulo: string | null
  enlaces: EnlaceDeBarra[]
}

type Props = {
  escuela: { nombre: string; href: string }
  otrasEscuelas: { nombre: string; href: string }[]
  grupos: GrupoDeBarra[]
  usuario: string | null
  /** Donde corrige sus datos. Sin el, el nombre no lleva a ninguna parte. */
  hrefCuenta?: string
  salir: () => Promise<void>
}

const FOCO = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocre-300'

function Contenido({
  escuela,
  otrasEscuelas,
  grupos,
  usuario,
  hrefCuenta,
  salir,
  alNavegar,
}: Props & { alNavegar?: () => void }) {
  const ruta = usePathname()

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pr-12 pb-4 lg:pr-5">
        <Link
          href={escuela.href}
          onClick={alNavegar}
          className={cn('flex items-start gap-2.5 rounded-suave font-titulo text-lg leading-snug text-white', FOCO)}
        >
          <Sprout aria-hidden className="mt-0.5 size-5 shrink-0 text-salvia-300" />
          {escuela.nombre}
        </Link>

        {otrasEscuelas.length > 0 && (
          <ul aria-label="Cambiar de escuela" className="mt-3 space-y-1 pl-7">
            {otrasEscuelas.map((otra) => (
              <li key={otra.href}>
                <Link
                  href={otra.href}
                  onClick={alNavegar}
                  className={cn('rounded-suave text-sm text-tierra-200 underline hover:text-white', FOCO)}
                >
                  {otra.nombre}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <nav
        aria-label="Secciones"
        className="flex-1 space-y-5 overflow-y-auto px-3 pb-6 [scrollbar-color:var(--color-barra-suave)_transparent] [scrollbar-width:thin]"
      >
        {grupos.map((grupo, i) => (
          <div key={grupo.titulo ?? i} className="space-y-1">
            {grupo.titulo && (
              <p className="px-3 pt-1 pb-1 text-xs font-semibold tracking-wider text-tierra-300 uppercase">
                {grupo.titulo}
              </p>
            )}
            <ul className="space-y-0.5">
              {grupo.enlaces.map((enlace) => {
                const Icono = ICONOS[enlace.icono]
                const activo = enlace.exacto
                  ? ruta === enlace.href
                  : ruta === enlace.href || ruta.startsWith(`${enlace.href}/`)
                return (
                  <li key={enlace.href}>
                    <Link
                      href={enlace.href}
                      onClick={alNavegar}
                      aria-current={activo ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 items-center gap-3 rounded-suave border-l-[3px] px-3 text-sm transition-colors duration-150',
                        FOCO,
                        activo
                          ? 'border-ocre-500 bg-barra-suave font-semibold text-white'
                          : 'border-transparent text-crema-200 hover:bg-barra-suave hover:text-white',
                      )}
                    >
                      <Icono
                        aria-hidden
                        className={cn('size-[1.125rem] shrink-0', activo ? 'text-ocre-300' : 'text-tierra-300')}
                      />
                      {enlace.texto}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="flex items-center justify-between gap-3 border-t border-barra-suave px-5 py-4">
        {hrefCuenta ? (
          <Link
            href={hrefCuenta}
            onClick={alNavegar}
            title="Mi cuenta"
            className={cn(
              'flex min-h-11 min-w-0 items-center gap-2 rounded-suave text-sm text-crema-200 transition-colors hover:text-white',
              FOCO,
            )}
          >
            <CircleUserRound aria-hidden className="size-5 shrink-0 text-tierra-300" />
            <span className="truncate">{usuario ?? 'Mi cuenta'}</span>
          </Link>
        ) : (
          <span className="flex min-w-0 items-center gap-2 text-sm text-crema-200">
            <CircleUserRound aria-hidden className="size-5 shrink-0 text-tierra-300" />
            <span className="truncate">{usuario ?? 'Mi cuenta'}</span>
          </span>
        )}
        <form action={salir}>
          <button
            type="submit"
            className={cn(
              'inline-flex min-h-11 items-center gap-1.5 rounded-suave px-2 text-sm text-crema-200 transition-colors hover:text-white',
              FOCO,
            )}
          >
            <LogOut aria-hidden className="size-4" />
            Salir
          </button>
        </form>
      </div>
    </div>
  )
}

export function BarraLateral(props: Props) {
  const menu = useRef<HTMLDialogElement>(null)
  const cerrar = () => menu.current?.close()

  return (
    <>
      {/* Escritorio: fija a la izquierda. */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 bg-barra lg:block">
        <Contenido {...props} />
      </aside>

      {/* Telefono: barra arriba y el menu en un dialogo. */}
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-barra px-3 py-2 lg:hidden">
        <button
          type="button"
          onClick={() => menu.current?.showModal()}
          aria-haspopup="dialog"
          aria-label="Abrir el menú"
          className={cn('inline-flex size-11 items-center justify-center rounded-suave text-white', FOCO)}
        >
          <Menu aria-hidden className="size-6" />
        </button>
        <Link
          href={props.escuela.href}
          className={cn('truncate rounded-suave font-titulo text-lg text-white', FOCO)}
        >
          {props.escuela.nombre}
        </Link>
      </header>

      <dialog
        ref={menu}
        aria-label="Menú"
        className="menu-lateral lg:hidden"
        // Un toque en el velo, fuera del menu, lo cierra.
        onClick={(e) => {
          if (e.target === e.currentTarget) cerrar()
        }}
      >
        <button
          type="button"
          onClick={cerrar}
          aria-label="Cerrar el menú"
          className={cn(
            'absolute top-3 right-2 inline-flex size-11 items-center justify-center rounded-suave text-crema-200 hover:text-white',
            FOCO,
          )}
        >
          <X aria-hidden className="size-5" />
        </button>
        <Contenido {...props} alNavegar={cerrar} />
      </dialog>
    </>
  )
}
