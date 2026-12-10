/**
 * Como se le cuenta a una persona un renglon de la auditoria.
 *
 * Solo traduce: tabla y operacion a una frase. No hay aqui ningun dato de
 * nadie, y a proposito: el visor muestra que algo paso, nunca el contenido.
 */

/** Lo que se toco, dicho como complemento: "creo UNA FAMILIA". */
const OBJETO: Record<string, string> = {
  escuelas: 'los datos de la escuela',
  membresias: 'un rol de una persona',
  invitaciones: 'una invitación',
  perfiles: 'un perfil',
  anios_escolares: 'un año escolar',
  epocas: 'una época',
  festividades: 'una festividad',
  minutas: 'la minuta',
  eventos: 'un encuentro',
  evento_inscripciones: 'una inscripción a un encuentro',
  ciclos: 'un ciclo',
  grupos: 'un grupo',
  grupo_maestros: 'el equipo de un grupo',
  ritmos_semanales: 'el ritmo de una semana',
  ritmo_dias: 'un día del ritmo',
  familias: 'una familia',
  familia_miembros: 'un integrante de una familia',
  ninos: 'la ficha de un niño',
  comisiones: 'una comisión',
  comision_miembros: 'un integrante de una comisión',
  campanas: 'una campaña',
  tramos_aporte: 'un tramo de aporte',
  acuerdos_aporte: 'un acuerdo de aporte',
  aportes: 'un aporte',
  informes_desarrollo: 'un informe de desarrollo',
  tipos_consentimiento: 'un consentimiento que pide la escuela',
  textos_consentimiento: 'el texto de un consentimiento',
  consentimientos: 'la respuesta de una familia a un consentimiento',
  familia_contactos: 'una persona de la ficha de una familia',
  confirmaciones_de_ficha: 'la confirmación de la ficha de una familia',
  antecedentes_de_cuidado: 'un antecedente de cuidado de un niño',
  confirmaciones_de_cuidado: 'la confirmación del cuidado de un niño',
  rondas_de_fichas: 'una ronda de revisión de fichas',
  enlaces_de_nino: 'un enlace a una carpeta de un niño',
  correos: 'un correo del sistema',
  asistente_de_escuela: 'la configuración del asistente',
  documentos_del_asistente: 'un documento del asistente',
  consultas_al_asistente: 'una consulta al asistente',
}

/** Las lecturas auditadas (app.registrar_lectura): que se consulto. */
const CONSULTA: Record<string, string> = {
  ninos: 'los datos de un niño',
  ninos_de_grupo: 'la lista de niños de un grupo',
  companeros_de_curso: 'la lista de un curso',
  ninos_egresados: 'la lista de niños egresados',
  informes_desarrollo: 'un informe de desarrollo',
  informes_de_grupo: 'los informes de un grupo',
  informes_de_familia: 'los informes de sus hijos',
  cuidado_de_familia: 'el cuidado de los niños de una familia',
  emergencia_de_grupo: 'la vista de emergencia de un curso',
  perfil_de_nino: 'el perfil de un niño',
}

const VERBO: Record<string, string> = { INSERT: 'creó', UPDATE: 'cambió', DELETE: 'borró' }

/** Lo que hace la administracion de la plataforma sobre esta escuela (0012). */
const DE_PLATAFORMA: Record<string, string> = {
  EXPORTAR_ESCUELA: 'descargó el respaldo de la escuela',
  ASIGNAR_ROL: 'asignó un rol desde la plataforma',
  QUITAR_ROL: 'quitó un rol desde la plataforma',
  DAR_DE_BAJA_ESCUELA: 'dio de baja la escuela',
  REACTIVAR_ESCUELA: 'reactivó la escuela',
}

export type TipoDeMovimiento = 'cambio' | 'consulta' | 'acceso'

const sinEsquema = (tabla: string) => tabla.replace(/^public\./, '')

export function tipoDeMovimiento(tabla: string, operacion: string): TipoDeMovimiento {
  if (operacion === 'SELECT') return 'consulta'
  const nombre = sinEsquema(tabla)
  if (nombre === 'membresias' || nombre === 'invitaciones' || operacion in DE_PLATAFORMA) {
    return 'acceso'
  }
  return 'cambio'
}

/** "creó una familia", "consultó los informes de un grupo". Sin sujeto. */
export function fraseDeMovimiento(tabla: string, operacion: string): string {
  if (operacion in DE_PLATAFORMA) return DE_PLATAFORMA[operacion]
  const nombre = sinEsquema(tabla)
  if (operacion === 'SELECT') return `consultó ${CONSULTA[nombre] ?? nombre}`
  return `${VERBO[operacion] ?? operacion.toLowerCase()} ${OBJETO[nombre] ?? nombre}`
}

export const FILTROS_DE_AUDITORIA = ['todo', 'cambios', 'consultas', 'accesos'] as const
export type FiltroDeAuditoria = (typeof FILTROS_DE_AUDITORIA)[number]

export const NOMBRE_FILTRO: Record<FiltroDeAuditoria, string> = {
  todo: 'Todo',
  cambios: 'Cambios',
  consultas: 'Consultas de datos de niños',
  accesos: 'Roles y accesos',
}
