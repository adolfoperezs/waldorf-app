'use client'

import { useActionState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { Boton } from '@/shared/ui/boton'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useEnvioConservando } from '@/shared/ui/envio-conservando'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

/** Empezar un informe: titulo y fecha. El texto se escribe en su propia pagina. */
export function FormularioNuevoInforme({
  accion,
  hoy,
  tituloSugerido,
}: {
  accion: Accion
  hoy: string
  tituloSugerido: string
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)

  return (
    <form action={enviar} className="space-y-5">
      <Campo
        id="titulo"
        etiqueta="Título"
        defaultValue={tituloSugerido}
        required
        maxLength={160}
        errores={estado.errores?.titulo}
      />
      <Campo
        id="fecha"
        etiqueta="Fecha del informe"
        type="date"
        defaultValue={hoy}
        ayuda="La fecha con la que queda en la historia del niño."
        required
        errores={estado.errores?.fecha}
      />
      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}
      <BotonEnvio esperando="Creando...">Empezar a escribir</BotonEnvio>
    </form>
  )
}

/**
 * El editor de un borrador. Guarda sin vaciar lo escrito: perder media hora
 * de redaccion por un error de validacion seria imperdonable
 * (useEnvioConservando).
 */
export function EditorDeInforme({
  accion,
  titulo,
  fecha,
  contenido,
}: {
  accion: Accion
  titulo: string
  fecha: string
  contenido: string
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  const { alEnviar, enVuelo } = useEnvioConservando(enviar)

  return (
    <form action={enviar} onSubmit={alEnviar} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
        <Campo
          id="titulo"
          etiqueta="Título"
          defaultValue={titulo}
          required
          maxLength={160}
          errores={estado.errores?.titulo}
        />
        <Campo
          id="fecha"
          etiqueta="Fecha del informe"
          type="date"
          defaultValue={fecha}
          required
          errores={estado.errores?.fecha}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contenido" className="block text-sm text-texto-suave">
          El informe
        </label>
        <textarea
          id="contenido"
          name="contenido"
          defaultValue={contenido}
          rows={18}
          maxLength={30000}
          aria-invalid={estado.errores?.contenido ? true : undefined}
          placeholder="Escribe aquí, con tus palabras, cómo ha sido este período para el niño."
          className="w-full rounded-suave border border-borde bg-superficie px-4 py-3 font-titulo text-lg leading-relaxed"
        />
        {estado.errores?.contenido && (
          <p className="text-sm text-alerta">{estado.errores.contenido.join('. ')}</p>
        )}
      </div>

      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Boton type="submit" name="intencion" value="guardar" variante="suave" disabled={enVuelo}>
          {enVuelo ? 'Guardando...' : 'Guardar el borrador'}
        </Boton>
        <Boton type="submit" name="intencion" value="emitir" disabled={enVuelo}>
          Guardar y emitir
        </Boton>
        {estado.ok && !enVuelo && (
          <p role="status" className="text-sm text-exito">
            Guardado.
          </p>
        )}
      </div>
      <p className="text-sm text-texto-suave">
        Mientras es borrador lo ven solo las maestras del grupo y el colegio de maestros. Al emitirlo queda
        fijo: ya no se puede cambiar, solo corregir con una versión nueva. La familia
        lo ve cuando lo compartas.
      </p>
    </form>
  )
}
