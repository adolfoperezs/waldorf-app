-- =====================================================================
-- 0015 — Valores nuevos de los enums de roles
-- Blueprint: .claude/PRPs/PRP-006-roles-y-equipo-del-grupo.md
--
-- Solo los valores. Postgres no deja USAR un valor de enum en la misma
-- transaccion que lo crea, asi que las funciones y politicas que los usan
-- van en 0016.
-- =====================================================================

-- Los estamentos de gestion de la escuela.
alter type public.rol_escuela add value if not exists 'admin_master';
alter type public.rol_escuela add value if not exists 'gestion';
alter type public.rol_escuela add value if not exists 'secretaria';

-- El equipo de un grupo: ademas de la maestra principal (guia) y los
-- especialistas, otra maestra del curso y los reemplazos.
alter type public.tipo_maestro add value if not exists 'curso';
alter type public.tipo_maestro add value if not exists 'reemplazo';
