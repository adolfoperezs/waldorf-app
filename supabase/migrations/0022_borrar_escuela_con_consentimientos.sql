-- =====================================================================
-- 0022 — Borrar una escuela que tiene consentimientos respondidos
-- Blueprint: .claude/PRPs/PRP-008-consentimientos.md
--
-- 0021 protege los textos que ya tienen respuestas: no se editan ni se
-- borran. Pero el candado tambien frenaba el borrado EN CASCADA de la
-- escuela entera (lo hace el seed de la demo, y lo hara la supresion de una
-- escuela que se retira): Postgres borra los textos antes o despues que las
-- respuestas, sin orden garantizado.
--
-- Mismo criterio que app.proteger_informe (0013): si la escuela ya no
-- existe, el borrado viene de su cascada y se deja pasar. Dentro de una
-- escuela viva, nada cambia.
-- =====================================================================

create or replace function app.proteger_texto_respondido()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE'
     and not exists (select 1 from public.escuelas e where e.id = old.escuela_id) then
    return old;
  end if;

  if exists (select 1 from public.consentimientos c where c.texto_id = old.id) then
    raise exception 'Este texto ya tiene respuestas: publica una version nueva'
      using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' then
    if new.tipo_id is distinct from old.tipo_id
       or new.version is distinct from old.version
       or new.escuela_id is distinct from old.escuela_id then
      raise exception 'De un texto solo se corrige el contenido' using errcode = '23514';
    end if;
    return new;
  end if;
  return old;
end;
$$;

revoke execute on function app.proteger_texto_respondido() from public, anon, authenticated;
