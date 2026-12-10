import { MATRIZ, NOMBRE_ALCANCE, ORDEN_DE_ROLES, type Alcance } from '@/features/plataforma/lib/matriz'
import { NOMBRE_ROL } from '@/features/tenencia/lib/roles'

/**
 * Lo que el asistente sabe de la aplicacion (PRP-015): como se usa, nunca lo
 * que contiene.
 *
 * Dos partes. La primera esta escrita a mano, seccion por seccion, con los
 * nombres del menu: si cambia una pantalla, se actualiza aqui (y en
 * docs/MAPA.md). La segunda sale de la matriz de permisos que la aplicacion
 * ya muestra, para que no se desincronice.
 *
 * El texto es identico en cada pedido: es lo que permite el cache.
 */
const SECCIONES = `Guía de uso de la aplicación

El menú está a la izquierda (en el teléfono, en el botón de arriba). Cada persona ve solo las secciones que su rol abre. Casi todo se edita en un panel que se abre desde el costado.

Inicio
La portada. Cada quien ve lo suyo: la familia, el ritmo de sus hijos y lo que tiene pendiente; el equipo, accesos a su trabajo.

Mi familia (para apoderados)
- Su desarrollo: la línea de tiempo de cada hijo con los informes que la maestra compartió.
- El curso: los nombres de los compañeros y sus apoderados, solo de quienes aceptaron aparecer.
- Nuestro aporte: el acuerdo de la familia, lo aportado en dinero y horas, y lo que queda por completar. La familia registra aquí sus horas; la administración las confirma.
- Nuestra ficha: quién puede retirar a los niños y los contactos de emergencia. Se completa y se confirma.
- Salud y cuidado: alergias y tratamientos de sus hijos, si la familia lo autorizó.
- Consentimientos: lo que la escuela pide autorizar, con su texto. La familia responde cada uno.

Día a día
- Mi curso: el ritmo de la semana del grupo. La maestra toca cada día para cargarlo y pulsa "Publicar ritmo para familias". Antes de publicar es un borrador. Después, la aplicación deja el resumen listo para copiarlo al WhatsApp del curso. Las semanas publicadas quedan guardadas.
- Emergencia: la vista de emergencia del curso, con quién retira, contactos, teléfonos y lo de salud autorizado. La ve el equipo del grupo y la administración. Cada consulta queda registrada.
- Informes: los informes de desarrollo. La maestra escribe un borrador, lo emite (queda inmutable) y lo comparte con la familia. Para corregir un informe emitido se crea una versión nueva que lo reemplaza. Los leen quienes enseñan en el grupo y el colegio de maestros; la administración no.
- Calendario: el año escolar con sus épocas, festividades y encuentros.
- Encuentros: reuniones y actividades. Cada persona se inscribe o se da de baja.
- Campañas: campañas de aporte con su meta y su avance.

Comunidad
- Familias: la lista de familias. "Sumar familia" crea la familia con sus niños y entrega un enlace de invitación para mandar por WhatsApp. Desde la tarjeta de una familia se invita a un segundo apoderado, se ve su ficha y se entra al perfil de cada niño.
- Perfil del niño: reúne lo de un niño por secciones (datos, familia, permisos, salud, desarrollo, carpetas enlazadas). Cada sección la ve quien tiene permiso para ese dato.
- Avance de fichas: qué le falta a cada familia para estar al día, curso por curso. Administración y gestión abren una "ronda" para pedir que todas revisen y confirmen sus datos, con plazo opcional, y pueden recordar por correo o con un texto para el WhatsApp del curso.
- Grupos: ciclos, grupos y el equipo de cada grupo. Un grupo tiene una maestra principal y puede sumar otras maestras, especialistas y reemplazos.
- Comisiones: las comisiones de la escuela y sus integrantes.
- Consentimientos (de la escuela): qué se pide autorizar y con qué texto. Un texto que ya tiene respuestas no se edita: se publica una versión nueva.
- Miembros: las personas de la escuela y sus roles. El administrador máster invita al equipo y da o quita roles; la administración invita solo a familias. Las invitaciones son enlaces que se mandan por WhatsApp, sirven una vez y caducan a los siete días. Desde aquí también se descarga el respaldo de la escuela.

Economía
- Acuerdos y aportes: los tramos del año, el acuerdo de cada familia (monto y horas al mes) y el registro de aportes. El dinero lo registra la administración. Nunca se habla de deuda: lo que falta es "por completar". Anular un aporte no lo borra.
- Panel económico: sumas por mes, sin nombres de familias. Lo ve la administración y la comisión marcada para ver la economía.

Año escolar
- Épocas: las épocas de cada curso dentro del año.
- Años: los años escolares. Se crea el año, se activa y se puede cargar la plantilla de la escuela (épocas, festividades, minuta).

Escuela
- Auditoría: el registro de quién cambió qué. Solo el administrador máster.

Asistente
- Asistente: esta conversación. No se guarda: al cerrar la página se pierde.
- Configuración del asistente: la administración lo enciende o lo apaga; quien configura la escuela carga los documentos que el asistente consulta (pegando el texto) y ve cuánto se usó en el mes.

Mi cuenta
Abajo en el menú, con el nombre de la persona: cambiar la contraseña, el nombre y el teléfono.

Lo que la aplicación no hace
No envía mensajes ni notificaciones: deja textos listos para WhatsApp. No tiene libro de clases oficial, ni contabilidad completa, ni pagos en línea. No se pueden subir archivos: las carpetas del perfil del niño son enlaces.`

const ORDEN_DE_ALCANCES: Alcance[] = ['gestiona', 've', 'propio']

function permisos(): string {
  const lineas: string[] = [
    'Quién puede qué',
    '',
    '"Gestiona" es crear y cambiar; "Ve" es solo leer; "Lo suyo" es ver o cambiar únicamente lo propio (su grupo, su familia). Quien no aparece en una línea no tiene acceso.',
  ]

  for (const { grupo, filas } of MATRIZ) {
    lineas.push('', grupo)
    for (const fila of filas) {
      const partes = ORDEN_DE_ALCANCES.flatMap((alcance) => {
        const roles = ORDEN_DE_ROLES.filter((rol) => fila.alcance[rol] === alcance)
        return roles.length
          ? [`${NOMBRE_ALCANCE[alcance]}: ${roles.map((rol) => NOMBRE_ROL[rol]).join(', ')}`]
          : []
      })
      lineas.push(`- ${fila.que}. ${partes.join('. ')}.${fila.nota ? ` ${fila.nota}` : ''}`)
    }
  }

  return lineas.join('\n')
}

export const GUIA_DE_LA_APP = `${SECCIONES}\n\n${permisos()}`
