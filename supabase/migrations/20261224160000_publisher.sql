-- Publicador: envía a la red lo aprobado y programado, a través de Buffer.

-- Conexión de cada cuenta. 'private' por defecto: una cuenta nueva no sale en público sin decidirlo.
alter table public.accounts
  add column buffer_channel_id text unique check (buffer_channel_id ~ '^[0-9a-f]{24}$'),
  add column publish_privacy text not null default 'private' check (publish_privacy in ('private', 'unlisted', 'public')),
  add column publish_category text not null default '27' check (publish_category ~ '^[0-9]{1,2}$');

-- Seguimiento del envío. claimed_at evita publicar dos veces la misma pieza.
alter table public.publications
  add column claimed_at timestamptz,
  add column buffer_post_id text;

-- Clave interna entre el reloj (pg_cron) y la función. Se genera aquí y solo vive en Vault.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'publisher_key', 'Clave interna del publicador');

create function public.publisher_key_ok(k text) returns boolean
  language sql stable security definer set search_path to '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'publisher_key' and decrypted_secret = k);
$$;
revoke all on function public.publisher_key_ok(text) from public, anon, authenticated;
grant execute on function public.publisher_key_ok(text) to service_role;

create function private.call_publisher(body jsonb) returns bigint
  language sql security definer set search_path to '' as $$
  select net.http_post(
    url := 'https://fjririayickqbwadbxpv.supabase.co/functions/v1/publisher',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-publisher-key', (select decrypted_secret from vault.decrypted_secrets where name = 'publisher_key')),
    body := body, timeout_milliseconds := 20000);
$$;
revoke all on function private.call_publisher(jsonb) from public, anon, authenticated;

-- Cada 5 minutos, y solo llama si hay algo que enviar o que confirmar.
select cron.schedule('publisher', '*/5 * * * *', $$
  select private.call_publisher('{"action":"run"}') where exists (
    select 1 from public.publications where status = 'scheduled'
      and (claimed_at is not null or scheduled_at between now() - interval '2 hours' and now()))
$$);
