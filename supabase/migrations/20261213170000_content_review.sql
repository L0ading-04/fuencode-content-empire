-- Fase 5: garantías del flujo de contenido y aprobación.

-- Una aprobación es un registro humano: no se edita ni se borra desde el navegador
-- (se borra en cascada si se elimina la pieza).
revoke update, delete on public.approvals from anon, authenticated;

-- Las publicaciones solo se pueden programar con una aprobación POSITIVA de la
-- MISMA pieza, y el navegador nunca puede marcar algo como publicado o fallido:
-- eso lo hará solo el servidor tras la respuesta de la API (Fase 6).
create or replace function private.check_publication()
returns trigger language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  if new.approval_id is not null then
    select decision, content_item_id into a from public.approvals where id = new.approval_id;
    if a is null or a.decision <> 'approved' or a.content_item_id is distinct from new.content_item_id then
      raise exception 'La publicación necesita una aprobación positiva de esta misma pieza';
    end if;
  end if;
  if (select auth.role()) is distinct from 'service_role' then
    if new.status in ('published', 'failed') or new.external_id is not null or new.published_at is not null then
      raise exception 'Solo el servidor puede marcar una publicación como publicada o fallida';
    end if;
    if tg_op = 'UPDATE' and old.status in ('published', 'failed') then
      raise exception 'Una publicación ya publicada no se puede cambiar';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.check_publication() from public, anon, authenticated;

create trigger publications_check before insert or update on public.publications
  for each row execute function private.check_publication();

-- No borrar desde el navegador lo que ya está publicado.
create or replace function private.protect_published()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'published' and (select auth.role()) = 'authenticated' then
    raise exception 'Una publicación ya publicada no se puede borrar';
  end if;
  return old;
end $$;
revoke all on function private.protect_published() from public, anon, authenticated;

create trigger publications_protect before delete on public.publications
  for each row execute function private.protect_published();
