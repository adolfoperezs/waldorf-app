# Ficha de familia: quien retira y a quien llamar (0023)

**Construido:** 2026-12-05, PRP-009, Etapa 2 del [[plan-mvp-2027]].

- `familia_contactos`: personas SIN cuenta (quien puede retirar, contacto de emergencia).
  Los apoderados con cuenta retiran y son contacto por definicion: no se anotan ahi.
- `confirmaciones_de_ficha`: "la ficha esta al dia". Solo se agrega, como los
  [[consentimientos]]; la ultima es el estado. El panel de avance (RF-B05) definira desde
  que fecha cuenta una confirmacion: no agregar un booleano en `familias`.
- `familia_miembros.relacion`: el parentesco, texto libre. Lo anota la familia por
  `anotar_parentesco` (la tabla sigue siendo de administracion).

Lo que no hay que deshacer:

- **Un apoderado no ve el telefono del otro.** `apoderados_de_familia` devuelve el numero
  solo a quien ve contactos (`app.ve_familias`) y a su titular; al resto de la familia,
  `tiene_telefono`. Es por los apoderados separados. No "simplificar" leyendo perfiles.
- **Para escribir se usa `app.integra_familia`**, no `app.familias_del_usuario`: esta no
  mira si la familia sigue activa ni si la membresia esta vigente (sirve para leer).
- **Nada de salud en la ficha.** Alergias, tratamientos y anamnesis van en el modulo de
  cuidado, con su propio permiso y auditoria de lecturas (docs/PRIVACY.md).
- **El equipo del grupo no lee `familia_contactos` por la tabla.** Los vera en la vista
  de emergencia del curso (RF-B08), por una funcion que audita la consulta.
- Auditoria 'completo' a proposito: quien cambio "quien puede retirar a un nino" es lo
  que la escuela necesita reconstruir.

**Decisiones mias, por confirmar en el taller** (en el PRP): sin direccion ni documento de
identidad; una ficha por familia y no por nino.

Pantallas: `/[slug]/ficha` (familia) y `/[slug]/familias/[id]` (quien ve familias); las
dos usan `FichaDeFamilia`. Relacionado: [[aislamiento-rls]], [[lista-del-curso]].
