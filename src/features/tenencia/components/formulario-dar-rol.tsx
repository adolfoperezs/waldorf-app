'use client'

import { useActionState, useState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'
import { Seleccion } from '@/shared/ui/seleccion'
import { DESCRIPCION_ROL, NOMBRE_ROL, ROLES_ASIGNABLES } from '../lib/roles'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>
type RolAsignable = (typeof ROLES_ASIGNABLES)[number]

/** Sumarle un rol a alguien que ya esta en la escuela. Solo el master. */
export function FormularioDarRol({
  accion,
  yaTiene,
}: {
  accion: Accion
  yaTiene: string[]
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  const disponibles = ROLES_ASIGNABLES.filter((rol) => !yaTiene.includes(rol))
  const [rol, setRol] = useState<RolAsignable | undefined>(disponibles[0])

  if (!rol) {
    return <p className="text-texto-suave">Esta persona ya tiene todos los roles del equipo.</p>
  }

  return (
    <form action={enviar} className="space-y-5">
      <Seleccion
        id="rol"
        etiqueta="Rol que se suma"
        value={rol}
        onChange={(e) => setRol(e.target.value as RolAsignable)}
        ayuda={DESCRIPCION_ROL[rol]}
        errores={estado.errores?.rol}
      >
        {disponibles.map((r) => (
          <option key={r} value={r}>
            {NOMBRE_ROL[r]}
          </option>
        ))}
      </Seleccion>

      <p className="text-sm text-texto-suave">
        Los roles se suman: la persona conserva los que ya tiene. El cambio queda en la
        auditoría de la escuela.
      </p>

      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}

      <BotonEnvio esperando="Guardando...">Dar este rol</BotonEnvio>
    </form>
  )
}
