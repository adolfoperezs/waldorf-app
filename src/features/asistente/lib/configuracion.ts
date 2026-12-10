import 'server-only'

/**
 * La configuracion del asistente (0028, PRP-015). Vive en el entorno del
 * servidor, nunca en el repositorio ni en el navegador.
 *
 * Sin llave, el asistente esta apagado en toda la plataforma: la pagina lo
 * dice y la ruta no llama a nadie. Se enciende cuando la escuela crea su
 * cuenta con el proveedor (docs/SETUP.md). Ademas, cada escuela lo enciende
 * o no desde su configuracion.
 */
export type ConfiguracionDelAsistente = {
  llave: string
  /** Configuracion tecnica, no vocabulario de la escuela: por eso es entorno y no tabla. */
  modelo: string
}

const MODELO_POR_DEFECTO = 'claude-haiku-5-5'

export function configuracionDelAsistente(): ConfiguracionDelAsistente | null {
  const { ANTHROPIC_API_KEY, ASISTENTE_MODELO } = process.env
  if (!ANTHROPIC_API_KEY) return null

  const modelo = ASISTENTE_MODELO?.trim() || MODELO_POR_DEFECTO
  // La misma forma que exige la base en consultas_al_asistente.modelo.
  if (!/^[a-z0-9.-]{3,60}$/.test(modelo)) return null

  return { llave: ANTHROPIC_API_KEY, modelo }
}

export function asistenteConfigurado(): boolean {
  return configuracionDelAsistente() !== null
}
