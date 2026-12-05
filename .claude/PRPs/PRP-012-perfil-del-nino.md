# PRP-012: Perfil del niño

> **Estado**: HECHO (0026 aplicada el 2026-12-05). Aprobado dentro de la Etapa 2 de `docs/PLAN-MVP-2027.md`; quedan por confirmar en el taller las "Decisiones mías"
> **Fecha**: 2026-12-05
> **Requerimientos**: RF-B06 (perfil con secciones) y RF-B09 (enlace a las carpetas de Drive).

## Objetivo

Una sola página por niño que reúne lo que el sistema ya sabe de él, **mostrando a cada
quien solo sus secciones**. No guarda datos nuevos sobre el niño, salvo los enlaces a las
carpetas que la escuela ya usa.

## Las secciones y quién las ve

| Sección | Qué trae | Quién |
|---|---|---|
| Datos | Nacimiento, ingreso, grupo, familia | Quien ve familias; su familia |
| Familia y quién retira | Apoderados y contactos de la ficha | Quien ve familias; su familia. El equipo del curso va a la vista de emergencia |
| Permisos | Las respuestas de la familia a cada consentimiento | Quien ve familias; su familia |
| Salud y cuidado | Solo el acceso: a la página de cuidado (familia, administración) o a la vista de emergencia (equipo) | Según cada página |
| Desarrollo | Sus informes, sin el texto | Quien enseña en su grupo y el colegio de maestros; su familia, los compartidos |
| Carpetas | Enlaces a Drive u otro lugar, por sección | Los administrativos, quien ve familias. Los pedagógicos, quien enseña en su grupo y el colegio |

- **La base decide.** `perfil_de_nino(niño)` dice quién es quien mira frente a ese niño
  (su familia, quien ve familias, administración, equipo vigente, quien le enseña,
  colegio) y devuelve solo los datos que le tocan. Cada sección se pide después por las
  mismas consultas de siempre, que vuelven a comprobar por su cuenta.
- **El equipo del curso ve el nombre y el grupo**, no la fecha de nacimiento ni la
  familia: lo mismo que ya ve hoy (`ninos_de_mi_grupo`).
- **El perfil no copia datos de salud**: lleva a donde ya se leen, con su auditoría.
- Abrir un perfil queda en la auditoría.

## Enlaces a carpetas (RF-B09)

`enlaces_de_nino`: niño, sección (`administrativa` o `pedagogica`), título y dirección
`https://`. Nivel Menor.

- **Cada enlace hereda el permiso de su sección**, que es el criterio que RF-B07 pide
  para los documentos: así, cuando llegue la carga de archivos (Etapa 6), el modelo ya
  está.
- Los administrativos los escribe la administración; los pedagógicos, quien enseña en el
  grupo del niño. Nadie escribe en la sección que no lee.
- La familia no los ve: son carpetas internas de la escuela.
- No se limita a Drive: una escuela puede usar otra cosa (regla 5 de `CLAUDE.md`).
- **El enlace no protege la carpeta.** El formulario lo dice: hay que compartirla solo
  con las cuentas que deben verla. Por eso la auditoría guarda quién y cuándo, no la
  dirección.
- Tope de 10 por niño.

## Pantalla

`/[slug]/ninos/[id]`. Se llega desde Familias, desde Informes, desde la vista de
emergencia y desde la ficha de la propia familia. Un 404 para quien no puede abrirlo.

## Decisiones mías, para confirmar en el taller

1. **"Terapias complementarias" no se guarda todavía.** Que un niño va a una terapia es
   un dato de salud: necesita la misma decisión que la anamnesis (quién lo lee, con qué
   consentimiento). Mientras tanto, la carpeta enlazada cubre los informes de terapia.
2. **La administración no agrega enlaces pedagógicos**, porque no lee esa sección. Si en
   la migración conviene que los cargue ella, se cambia una política.
3. **Secretaría y gestión ven los enlaces administrativos**, igual que ven la ficha.

## Fases

1. `0026_perfil_del_nino.sql` + `supabase/verificacion/perfil-del-nino.sql` (prefijo 26).
2. Tipos, consultas, acciones con Zod.
3. La página y sus entradas; auditoría y matriz.
4. Seed de la demo: un par de enlaces de ejemplo.

## Fuera de este PRP

Carga de documentos (RF-B07, Etapa 6). Anamnesis y terapias (RF-B03). Observaciones por
niño (RF-C04, Etapa 3): cuando existan, entran a la sección Desarrollo.
