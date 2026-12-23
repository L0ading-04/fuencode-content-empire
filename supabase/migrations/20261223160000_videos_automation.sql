-- Fase 5b/8: vídeos en el estudio y puerta de entrada para n8n.

-- Vídeos -----------------------------------------------------------------
-- Bucket privado. Ruta: <usuario>/<pieza>/<archivo>. 50 MB es el tope del plan Free.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 52428800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do nothing;

create policy videos_read on storage.objects for select to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Solo se sube a una pieza propia.
create policy videos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.content_items c
      where c.id::text = (storage.foldername(name))[2] and c.owner_id = (select auth.uid())));
create policy videos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Claves de automatización -------------------------------------------------
-- Solo se guarda el hash SHA-256. La clave se ve una vez, al crearla en Ajustes.
create table public.automation_keys (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);
create index automation_keys_owner_idx on public.automation_keys(owner_id);
alter table public.automation_keys enable row level security;
create policy automation_keys_own on public.automation_keys for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke update on public.automation_keys from anon, authenticated;

-- Una foto de métricas al día por fuente: repetir el flujo actualiza, no duplica.
-- Las manuales quedan fuera: se pueden apuntar varias el mismo día.
create unique index metrics_api_day_account on public.metrics(account_id, captured_on, source)
  where publication_id is null and source <> 'manual';
create unique index metrics_api_day_publication on public.metrics(publication_id, captured_on, source)
  where publication_id is not null and source <> 'manual';
