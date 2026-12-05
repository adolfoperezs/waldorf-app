'use client'

import { useActionState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'
import { Seleccion } from '@/shared/ui/seleccion'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

type Grupo = { id: string; nombre: string }

function ErrorGeneral({ estado }: { estado: EstadoFormulario }) {
  if (!estado.error) return null
  return (
    <p role="alert" className="text-sm text-alerta">
      {estado.error}
    </p>
  )
}

/**
 * Sumar un nino a una familia que ya existe, o corregir a uno. Con `nino`,
 * edita: ahi aparece tambien el nombre con que lo llaman.
 */
export function FormularioNino({
  accion,
  grupos,
  nino,
  hoy,
}: {
  accion: Accion
  grupos: Grupo[]
  nino?: {
    nombre: string
    apellidos: string
    nombre_preferido: string | null
    fecha_nacimiento: string
    grupo_id: string | null
  }
  hoy: string
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)
  const e = estado.errores ?? {}

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="nombre"
        etiqueta="Nombre"
        defaultValue={nino?.nombre}
        required
        errores={e.nombre}
      />
      <Campo
        id="apellidos"
        etiqueta="Apellidos"
        defaultValue={nino?.apellidos}
        required
        errores={e.apellidos}
      />
      {nino && (
        <Campo
          id="nombrePreferido"
          etiqueta="Cómo le dicen (opcional)"
          defaultValue={nino.nombre_preferido ?? ''}
          ayuda="Si en la escuela lo llaman de otra forma. Es el nombre que verán las maestras."
          errores={e.nombrePreferido}
        />
      )}
      <Campo
        id="fechaNacimiento"
        etiqueta="Fecha de nacimiento"
        type="date"
        max={hoy}
        defaultValue={nino?.fecha_nacimiento}
        required
        errores={e.fechaNacimiento}
      />
      <Seleccion
        id="grupoId"
        etiqueta="Grupo"
        defaultValue={nino?.grupo_id ?? ''}
        ayuda={nino ? 'Al cambiarlo, pasa a verse en el ritmo del grupo nuevo.' : undefined}
        errores={e.grupoId}
      >
        <option value="">Sin grupo</option>
        {grupos.map((grupo) => (
          <option key={grupo.id} value={grupo.id}>
            {grupo.nombre}
          </option>
        ))}
      </Seleccion>

      <ErrorGeneral estado={estado} />

      <BotonEnvio esperando="Guardando...">{nino ? 'Guardar' : 'Sumar'}</BotonEnvio>
    </form>
  )
}

/** Registrar que un nino dejo la escuela. No se borra nada. */
export function FormularioEgreso({ accion, hoy }: { accion: Accion; hoy: string }) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      <p className="text-sm text-texto-suave">
        Sale de las listas de su grupo y su familia deja de verlo. Sus datos no
        se borran: queda entre los egresados, desde donde se puede reincorporar.
      </p>
      <Campo
        id="fecha"
        etiqueta="Último día en la escuela"
        type="date"
        max={hoy}
        defaultValue={hoy}
        required
        errores={estado.errores?.fecha}
      />

      <ErrorGeneral estado={estado} />

      <BotonEnvio esperando="Guardando...">Registrar el egreso</BotonEnvio>
    </form>
  )
}

export function FormularioNombreDeFamilia({ accion, nombre }: { accion: Accion; nombre: string }) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="nombre"
        etiqueta="Familia"
        defaultValue={nombre}
        ayuda="Los nombres de los padres, o como conoce la escuela a esta familia."
        required
        errores={estado.errores?.nombre}
      />

      <ErrorGeneral estado={estado} />

      <BotonEnvio esperando="Guardando...">Guardar</BotonEnvio>
    </form>
  )
}
