import type { Rol } from '../queries/escuela'

/**
 * Los roles de una membresia.
 *
 * Es uno de los pocos `enum` legitimos: son estructurales, no vocabulario
 * pedagogico configurable (ver waldorf-domain).
 *
 * Las descripciones dicen lo que el rol abre HOY, y lo que no: un rol dice que
 * es la persona en la escuela, pero el acceso a ninos lo dan las relaciones
 * (grupo_maestros, familia_miembros), no la etiqueta. Ver docs/MAPA.md.
 */

/** Orden del selector: lo mas frecuente primero. Invita el administrador master. */
export const ROLES_INVITABLES = [
  'familia',
  'maestro_guia',
  'maestro_especialidad',
  'colegio_maestros',
  'comision',
  'secretaria',
  'gestion',
  'administracion',
  'admin_master',
] as const satisfies readonly Rol[]

/** Los que se dan a alguien que ya esta en la escuela: todos menos familia,
 *  que nace al vincular a la persona con su familia. */
export const ROLES_ASIGNABLES = ROLES_INVITABLES.filter(
  (rol): rol is Exclude<(typeof ROLES_INVITABLES)[number], 'familia'> => rol !== 'familia',
)

export const NOMBRE_ROL: Record<Rol, string> = {
  admin_master: 'Administrador máster',
  administracion: 'Administración',
  gestion: 'Gestión',
  secretaria: 'Secretaría',
  colegio_maestros: 'Colegio de maestros',
  maestro_guia: 'Maestro guía',
  maestro_especialidad: 'Maestro de especialidad',
  comision: 'Comisión',
  familia: 'Familia',
}

export const DESCRIPCION_ROL: Record<Rol, string> = {
  familia:
    'Ve el calendario y los encuentros. Verá a sus hijos cuando se la vincule a su familia.',
  maestro_guia:
    'Ve el calendario. Verá a los niños de su grupo cuando se la sume al equipo de uno.',
  maestro_especialidad:
    'Ve el calendario. Verá a los niños de los grupos donde enseña cuando se la sume a su equipo.',
  colegio_maestros:
    'Configura el ritmo del año y lee los informes de desarrollo de todos los grupos.',
  comision:
    'Ve el calendario. Gestiona campañas cuando se la sume a una comisión.',
  secretaria:
    'Consulta familias, niños, contactos y miembros. No modifica nada ni ve la economía.',
  gestion:
    'Configura el año, los grupos, las comisiones y las campañas, y consulta familias y contactos. No ve la economía.',
  administracion:
    'Familias, niños, acuerdos y aportes. Invita familias, pero no asigna roles al equipo.',
  admin_master:
    'Todo lo de administración, gestión y secretaría, y además los roles del equipo, la auditoría y el respaldo. No lee los informes de desarrollo. La escuela necesita al menos dos.',
}
