'use client'

import { ArrowRight } from 'lucide-react'
import { useFormStatus } from 'react-dom'
import { entrarALaDemo } from '../actions/entrar'
import type { VistaDeDemo } from '../queries/vistas'

function Tarjeta({ vista }: { vista: VistaDeDemo }) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex w-full items-center gap-4 rounded-organico border border-borde bg-crema-50 p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-tierra-300 hover:bg-superficie hover:shadow-elevado focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocre-500 disabled:cursor-wait disabled:opacity-60"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-titulo text-lg text-primario-oscuro">
          {pending ? 'Entrando...' : vista.etiqueta}
        </span>
        <span className="mt-1 block text-sm text-texto-suave">{vista.descripcion}</span>
      </span>
      <ArrowRight
        aria-hidden
        className="size-5 shrink-0 text-tierra-300 transition group-hover:translate-x-0.5 group-hover:text-primario"
      />
    </button>
  )
}

/** Una vista de la demostracion: un boton que entra, sin usuario ni contrasena. */
export function BotonDeVista({ vista }: { vista: VistaDeDemo }) {
  return (
    <form action={entrarALaDemo}>
      <input type="hidden" name="slug" value={vista.escuela_slug} />
      <input type="hidden" name="papel" value={vista.papel} />
      <Tarjeta vista={vista} />
    </form>
  )
}
