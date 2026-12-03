'use client'

import { Search } from 'lucide-react'
import { useActionState, useState } from 'react'
import { NOMBRE_ROL, ROLES_INVITABLES } from '@/features/tenencia/lib/roles'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'
import { Seleccion } from '@/shared/ui/seleccion'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

export function FormularioSuspender({ accion }: { accion: Accion }) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      <p className="text-texto-suave">
        La persona va a poder iniciar sesión, pero no verá ninguna escuela ni podrá crear
        una. No se borra nada, y se puede reactivar cuando quieras.
      </p>
      <Campo
        id="motivo"
        etiqueta="Motivo (opcional)"
        ayuda="Queda solo para la administración de la plataforma."
        maxLength={300}
        errores={estado.errores?.motivo}
      />
      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      <BotonEnvio esperando="Suspendiendo...">Suspender la cuenta</BotonEnvio>
    </form>
  )
}

export function FormularioAsignarRol({
  accion,
  escuelas,
}: {
  accion: Accion
  escuelas: { id: string; nombre: string }[]
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      <Seleccion id="escuelaId" etiqueta="Escuela" errores={estado.errores?.escuelaId}>
        {escuelas.map((e) => (
          <option key={e.id} value={e.id}>
            {e.nombre}
          </option>
        ))}
      </Seleccion>
      <Seleccion
        id="rol"
        etiqueta="Rol"
        ayuda="El rol abre la escuela. A qué niños llega cada quien lo deciden su grupo y su familia, no el rol."
        errores={estado.errores?.rol}
      >
        {ROLES_INVITABLES.map((rol) => (
          <option key={rol} value={rol}>
            {NOMBRE_ROL[rol]}
          </option>
        ))}
      </Seleccion>
      <p className="text-sm text-texto-suave">
        Queda registrado en la auditoría de esa escuela, a la vista de su administración.
      </p>
      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      <BotonEnvio esperando="Asignando...">Asignar el rol</BotonEnvio>
    </form>
  )
}

/**
 * Buscador de personas. Filtra en el navegador lo que ya llego: el texto que
 * se escribe (un nombre, un correo) no viaja en la URL ni vuelve al servidor
 * (docs/PRIVACY.md: sin datos personales en URLs).
 */
export function ListaFiltrable({
  elementos,
  etiqueta,
}: {
  elementos: { id: string; texto: string; nodo: React.ReactNode }[]
  etiqueta: string
}) {
  const [busqueda, setBusqueda] = useState('')
  const aguja = busqueda.trim().toLocaleLowerCase('es')
  const visibles = aguja
    ? elementos.filter((e) => e.texto.toLocaleLowerCase('es').includes(aguja))
    : elementos

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-texto-suave"
        />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label={etiqueta}
          placeholder={etiqueta}
          className="min-h-11 w-full rounded-suave border border-borde bg-superficie pr-3 pl-9 text-base shadow-reposo"
        />
      </div>
      <p className="text-sm text-texto-suave" role="status">
        {visibles.length} de {elementos.length}
      </p>
      <ul className="space-y-3">
        {visibles.map((e) => (
          <li key={e.id}>{e.nodo}</li>
        ))}
      </ul>
    </div>
  )
}
