# Roadmap

> **Lo que sigue está en `docs/PLAN-MVP-2027.md`**, aprobado el 5 de diciembre de 2026: el
> contraste con los requerimientos de la escuela para marzo de 2027 y las etapas para
> cubrirlos. Este documento queda como la historia de las fases ya construidas.

## Principio de corte

Se construye primero lo que se usa **todos los meses**, no lo que se usa una vez al año.

Los aportes se mueven mensualmente y son el dolor real de la administración. Los informes
de desarrollo se escriben una o dos veces al año y requieren adopción de las maestras, que
es una venta más difícil. Por eso el orden es economía primero, informes después: cuando
llegue la fase 2, las maestras ya están dentro del sistema por el calendario.

---

## Fase 0 — Cimientos

- [x] Migración `0001_tenencia` aplicada y verificada con las tres consultas de
      `tenancy-guard` — las tres devuelven cero filas
- [x] Test de aislamiento entre dos escuelas pasando — `tests/aislamiento.spec.ts`
- [x] Auth con email y contraseña (nada de OAuth todavía)
- [x] Onboarding de escuela: crear tenant, primer administrador, clonar plantilla
      — la clonación cubre hoy las comisiones; épocas, festividades, tramos y minuta
      cuelgan de un año escolar y se materializan en la Fase 1
- [x] Tokens de diseño Waldorf en `src/shared/design/waldorf.ts`
- [x] Layout base con la escuela en la ruta y selector para quien pertenece a varias

Criterio de salida: dos escuelas coexisten en la base y ninguna ve datos de la otra.

**Cumplido el 2026-08-28.** Además se corrigieron cuatro defectos bloqueantes de las
migraciones antes del primer `db push`; ver
`.claude/memory/project/correcciones-migraciones-iniciales.md`.

## Fase 1 — Ritmo

- [x] Migración `0002_ritmo` — más `0004_ritmo_rpc` con `activar_anio` y
      `materializar_plantilla`, que existen por atomicidad
- [x] Año escolar: crear, activar, cerrar
- [x] Épocas: crear, editar, reordenar, validar solapamiento
- [x] Festividades y calendario anual
- [x] Eventos con inscripción y asistencia
- [x] Minuta por época y día
- [x] Vista de calendario para familias, móvil primero
- [x] Exportación a texto para pegar en WhatsApp

Criterio de salida: Kimün planifica su año completo en el sistema.

**Cumplido el 2026-08-30.** La plantilla de la escuela se materializa en un año con un
clic: épocas repartidas a lo largo del año, festividades resueltas de mes/día a fecha y
minuta semanal. Desde ahí la escuela lo ajusta todo.

Pendientes conscientes, para cuando aparezca la necesidad real: las festividades móviles
(Pascua) se ajustan a mano, porque no se pueden fijar por mes y día; las épocas de grupo
se pueden crear, pero los grupos todavía no se administran (llegan en la Fase 2); y de
festividades y eventos hay alta y baja, no edición.

## Fase 2 — Comunidad y economía

- [x] Migración `0003_comunidad_economia`
- [x] Familias, miembros y niños — "Sumar familia" con invitación atada a la familia (0007)
- [x] Grupos y relación plurianual con maestros — ciclos, grupos y maestra guía (0007)
- [x] Ritmo por niño: selector de hijos, vista según ciclo y "Mi curso" para la maestra.
      No estaba en el plan original: lo pidió la escuela en
      `docs/lineamientos/2026-09-especificacion-ux-kimun.md` (PRP-002)
- [x] Comisiones y sus integrantes
- [x] Tramos y acuerdos de aporte (0009, PRP-004)
- [x] Registro de aportes en dinero y en horas — la familia registra sus horas y la
      administración las confirma
- [x] Panel de la familia: su acuerdo, lo aportado, lo por completar ("Nuestro aporte")
- [x] Panel de la comisión de economía: agregados, familias al día, proyección — sin el
      detalle de ninguna familia
- [x] Campañas ancladas a época o comisión, con meta y avance
- [ ] Validar contra la planilla real de Kimün: un mes completo de aportes debe cuadrar

Criterio de salida: la Comisión de Economía deja de usar planillas.

## Fase 3 — Privacidad y cumplimiento

- [x] Consentimientos: modelo, captura, revocación — `0021`, PRP-008. La lista del curso
      ya depende de uno
- [ ] Panel de derechos del titular: acceso, rectificación, portabilidad, supresión
- [x] Exportación completa de la escuela — `exportar_escuela` (0012), descargable por su
      administración desde Miembros y por la plataforma
- [ ] Reglas de retención configurables por país
- [ ] Visor de auditoría para administración
- [ ] Revisión jurídica externa antes de comercializar

Esta fase no es opcional ni postergable más allá de aquí: es requisito para vender a la
segunda escuela.

## Fase 4 — Desarrollo del niño

- [ ] Observaciones con etiquetas configurables
- [ ] Composición asistida del informe narrativo
- [x] Informes de desarrollo escritos por la maestra, con estados y versionado: un
      informe emitido es inmutable y se corrige con una versión nueva (0013)
- [ ] Encuentros uno a uno con acuerdos
- [x] Vista longitudinal: la línea de tiempo de la familia con los informes
      compartidos de cada hijo, año tras año

Es la funcionalidad que hace el producto irremplazable. Llega cuarta a propósito.

## Fase 5 — Escala multi-cliente

- [ ] Plantillas pedagógicas por región y hemisferio
- [ ] Internacionalización completa de la interfaz
- [ ] Plugin Chile: RBD, SEP, subvención, documentos tributarios
- [ ] Onboarding autoservicio
- [ ] Landing y material para los seminarios Waldorf

---

## Fuera de alcance, con intención

| Qué | Por qué |
|---|---|
| Libro de clases oficial | Alcance regulatorio enorme, específico por país, poco diferenciador |
| Contabilidad completa | Se integra con lo que la escuela ya usa; no competimos con software contable |
| Mensajería en tiempo real | Las escuelas viven en WhatsApp y no lo van a dejar. Integramos, no competimos |
| App móvil nativa | Web bien hecha y móvil primero cubre el caso. Nativo cuando haya demanda real |
| Notas y calificaciones | Contradice el modelo pedagógico. No es una omisión, es el producto |
| Pasarela de pago propia | Fase posterior, y probablemente vía integración local |

Cuando una escuela pida algo de esta lista, la conversación es de producto, no un ticket.
