-- =====================================================================
-- 0011 — La lista del curso para las familias
--
-- Pedido de la escuela (2026-11-26): un apoderado tiene que poder ver
-- quienes son los companeros de su hijo y quienes son sus apoderados. Una
-- comunidad Waldorf se organiza por curso: turnos, cumpleanos, mingas.
--
-- Es una EXCEPCION deliberada y acotada a lo que 0008 cerro, y queda
-- escrita en docs/PRIVACY.md:
--
-- - Solo NOMBRES. Ni fecha de nacimiento, ni correo, ni telefono, ni a que
--   familia pertenece cada nino mas alla de los nombres de sus apoderados.
-- - Solo del grupo donde quien pregunta tiene un hijo vigente. Una familia
--   de 3° basico no ve la lista de 5°.
-- - Exige membresia vigente, de quien pregunta y de cada apoderado que se
--   muestra: quien fue dado de baja ni ve ni aparece.
-- - Las tablas siguen cerradas (0008): esto no abre `ninos` ni `perfiles`
--   por la API. El unico camino es esta funcion.
--
-- Auditoria (nivel Menor, lecturas): una fila por grupo consultado, con
-- quien y cuando. No una por nino: lo que se leyo es "la lista del grupo",
-- y 25 filas por visita llenarian la bitacora sin decir nada mas.
-- =====================================================================

create or replace function public.companeros_de_curso(p_escuela uuid)
returns table (
  grupo_id    uuid,
  nino_id     uuid,
  nombre      text,
  apellidos   text,
  es_mio      boolean,
  apoderados  text[]
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_grupo uuid;
begin
  if not app.es_miembro(p_escuela) then
    return;
  end if;

  for v_grupo in
    select distinct n.grupo_id
    from public.ninos n
    where n.escuela_id = p_escuela
      and n.egreso is null
      and n.grupo_id is not null
      and n.familia_id in (select app.familias_del_usuario(p_escuela))
  loop
    perform app.registrar_lectura('companeros_de_curso', v_grupo, p_escuela);

    return query
      select
        n.grupo_id,
        n.id,
        coalesce(n.nombre_preferido, n.nombre),
        n.apellidos,
        n.familia_id in (select app.familias_del_usuario(p_escuela)),
        coalesce(
          (select array_agg(p.nombre_completo order by fm.principal desc, p.nombre_completo)
           from public.familia_miembros fm
           join public.perfiles p on p.id = fm.perfil_id
           where fm.familia_id = n.familia_id
             and exists (
               select 1 from public.membresias m
               where m.perfil_id = fm.perfil_id
                 and m.escuela_id = p_escuela
                 and m.activa
             )),
          '{}'::text[]
        )
      from public.ninos n
      where n.escuela_id = p_escuela
        and n.grupo_id = v_grupo
        and n.egreso is null
      order by coalesce(n.nombre_preferido, n.nombre), n.apellidos;
  end loop;
end;
$$;

revoke execute on function public.companeros_de_curso(uuid) from public, anon;
grant  execute on function public.companeros_de_curso(uuid) to authenticated;
