'use client'

import { useActionState, useState } from 'react'
import { estadoInicial, type EstadoFormulario } from '@/shared/lib/formulario'
import { AreaTexto } from '@/shared/ui/area-texto'
import { BotonEnvio } from '@/shared/ui/boton-envio'
import { Campo } from '@/shared/ui/campo'
import { useCerrarAlCompletar } from '@/shared/ui/panel-lateral'
import { Seleccion } from '@/shared/ui/seleccion'
import {
  CLASES_DE_CUIDADO,
  EJEMPLO_CLASE,
  NOMBRE_CLASE,
  type Antecedente,
  type ClaseDeCuidado,
} from '../lib/cuidado'

type Accion = (previo: EstadoFormulario, formData: FormData) => Promise<EstadoFormulario>

/**
 * Un antecedente de cuidado: que es, que hacer, y hasta cuando si tiene
 * termino. El texto de ayuda importa: se pide lo que el equipo necesita para
 * cuidar, no un diagnostico (docs/PRIVACY.md).
 */
export function FormularioAntecedente({
  accion,
  antecedente,
  hoy,
}: {
  accion: Accion
  antecedente?: Antecedente
  hoy: string
}) {
  const [estado, enviar] = useActionState(accion, estadoInicial)
  useCerrarAlCompletar(estado)
  const [clase, setClase] = useState<ClaseDeCuidado>(antecedente?.clase ?? 'alergia')
  const e = estado.errores ?? {}
  // Un tratamiento que ya termino se puede corregir sin que la fecha lo impida.
  const vencido = Boolean(antecedente?.hasta && antecedente.hasta < hoy)

  return (
    <form action={enviar} className="space-y-5">
      <p className="text-sm text-texto-suave">
        Anota lo que la maestra necesita saber para cuidarlo en el día a día. No hace
        falta un diagnóstico ni la historia médica.
      </p>

      <Seleccion
        id="clase"
        etiqueta="Qué es"
        value={clase}
        onChange={(ev) => setClase(ev.target.value as ClaseDeCuidado)}
        errores={e.clase}
      >
        {CLASES_DE_CUIDADO.map((c) => (
          <option key={c} value={c}>
            {NOMBRE_CLASE[c]}
          </option>
        ))}
      </Seleccion>

      <Campo
        id="descripcion"
        etiqueta="De qué se trata"
        placeholder={EJEMPLO_CLASE[clase]}
        maxLength={300}
        defaultValue={antecedente?.descripcion}
        required
        errores={e.descripcion}
      />

      <AreaTexto
        id="queHacer"
        etiqueta="Qué hacer (opcional)"
        rows={3}
        maxLength={500}
        defaultValue={antecedente?.que_hacer ?? ''}
        ayuda="Lo que el equipo hace si pasa algo: dónde está el remedio, a quién llamar primero."
        errores={e.queHacer}
      />

      <Campo
        id="hasta"
        etiqueta="Hasta cuándo (opcional)"
        type="date"
        min={hoy}
        defaultValue={vencido ? '' : (antecedente?.hasta ?? '')}
        ayuda="Para un tratamiento con término: después de esa fecha deja de mostrarse solo."
        errores={e.hasta}
      />

      {estado.error && (
        <p role="alert" className="text-sm text-alerta">
          {estado.error}
        </p>
      )}

      <BotonEnvio esperando="Guardando...">{antecedente ? 'Guardar' : 'Anotar'}</BotonEnvio>
    </form>
  )
}
