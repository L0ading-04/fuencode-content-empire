-- Envío directo a YouTube, sin Buffer. Una cuenta con youtube_channel_id sale por aquí; las demás siguen por Buffer.
alter table public.accounts
  add column youtube_channel_id text unique check (youtube_channel_id ~ '^UC[\w-]{22}$');

-- El permiso de cada canal (refresh token) solo vive en Vault, y solo lo lee la función publisher.
create function public.youtube_token_save(account uuid, channel text, token text) returns void
  language plpgsql security definer set search_path to '' as $$
declare
  secret_name text := 'youtube_' || account;
  existing uuid := (select id from vault.secrets where name = secret_name);
begin
  update public.accounts set youtube_channel_id = channel where id = account and platform = 'youtube';
  if not found then raise exception 'La cuenta no existe o no es de YouTube'; end if;
  if existing is null then
    perform vault.create_secret(token, secret_name, 'Permiso de YouTube de una cuenta');
  else
    perform vault.update_secret(existing, token);
  end if;
end $$;
revoke all on function public.youtube_token_save(uuid, text, text) from public, anon, authenticated;
grant execute on function public.youtube_token_save(uuid, text, text) to service_role;

create function public.youtube_token(account uuid) returns text
  language sql stable security definer set search_path to '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'youtube_' || account;
$$;
revoke all on function public.youtube_token(uuid) from public, anon, authenticated;
grant execute on function public.youtube_token(uuid) to service_role;
