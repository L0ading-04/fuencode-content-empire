-- Saca owns_account() del esquema expuesto por la API (aviso del linter 0029).
-- Las políticas RLS guardan la referencia por OID, así que siguen funcionando.
create schema if not exists private;
grant usage on schema private to authenticated;
alter function public.owns_account(uuid) set schema private;
