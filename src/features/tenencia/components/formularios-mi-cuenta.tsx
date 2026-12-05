'use client'

import { useActionState } from 'react'
import { estadoInicial } from '@/shared/lib/formulario'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { cambiarMiContrasena, guardarMisDatos } from '../actions/mi-cuenta'

function Guardado({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="text-sm text-exito">
      {children}
    </p>
  )
}

export function FormularioMisDatos({
  nombreCompleto,
  telefono,
}: {
  nombreCompleto: string
  telefono: string
}) {
  const [estado, enviar] = useActionState(guardarMisDatos, estadoInicial)

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="nombreCompleto"
        etiqueta="Nombre y apellido"
        defaultValue={nombreCompleto}
        autoComplete="name"
        ayuda="Como te conocen en la escuela. Es lo que ven las demás personas."
        required
        errores={estado.errores?.nombreCompleto}
      />
      <Campo
        id="telefono"
        etiqueta="Teléfono (opcional)"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="+56 9 1234 5678"
        defaultValue={telefono}
        ayuda="Solo lo ve quien gestiona la escuela. No lo ven las otras familias."
        errores={estado.errores?.telefono}
      />

      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      {estado.ok && <Guardado>Guardado.</Guardado>}

      <BotonEnvio esperando="Guardando...">Guardar mis datos</BotonEnvio>
    </form>
  )
}

export function FormularioMiContrasena() {
  const [estado, enviar] = useActionState(cambiarMiContrasena, estadoInicial)

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="actual"
        etiqueta="Contraseña actual"
        type="password"
        autoComplete="current-password"
        required
        errores={estado.errores?.actual}
      />
      <Campo
        id="password"
        etiqueta="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        ayuda="Al menos 10 caracteres. Mejor una frase que recuerdes."
        required
        errores={estado.errores?.password}
      />
      <Campo
        id="confirmacion"
        etiqueta="Repítela"
        type="password"
        autoComplete="new-password"
        required
        errores={estado.errores?.confirmacion}
      />

      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      {estado.ok && <Guardado>Contraseña cambiada. La próxima vez entra con la nueva.</Guardado>}

      <BotonEnvio esperando="Guardando...">Cambiar la contraseña</BotonEnvio>
    </form>
  )
}
