-- Vídeos y claves de automatización. Transacción con rollback: no deja datos.
begin;
insert into auth.users (id, email, aud, role) values
 ('11111111-1111-1111-1111-111111111111','a@test.local','authenticated','authenticated'),
 ('22222222-2222-2222-2222-222222222222','b@test.local','authenticated','authenticated');
create temp table r(test text, ok boolean);
grant all on r to authenticated, anon;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
insert into public.accounts (id,name,platform) values ('aaaaaaaa-0000-0000-0000-000000000001','Cuenta A','youtube');
insert into public.content_items (id,account_id,title) values ('cccccccc-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Pieza A');
insert into storage.objects (bucket_id,name) values ('videos','11111111-1111-1111-1111-111111111111/cccccccc-0000-0000-0000-000000000001/v.mp4');
insert into r select 'A sube y ve su vídeo', (select count(*) from storage.objects where bucket_id='videos')=1;
insert into public.automation_keys (name,key_hash) values ('n8n', repeat('a',64));
do $$ begin
  begin update public.automation_keys set key_hash = repeat('b',64);
    insert into r values ('las claves no se editan', false);
  exception when insufficient_privilege then insert into r values ('las claves no se editan', true); end;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
insert into r select 'B no ve vídeos ni claves de A', (select count(*) from storage.objects where bucket_id='videos')=0 and (select count(*) from public.automation_keys)=0;
do $$ begin
  begin insert into storage.objects (bucket_id,name) values ('videos','11111111-1111-1111-1111-111111111111/cccccccc-0000-0000-0000-000000000001/x.mp4');
    insert into r values ('B no sube a la carpeta de A', false);
  exception when insufficient_privilege then insert into r values ('B no sube a la carpeta de A', true); end;
  begin insert into storage.objects (bucket_id,name) values ('videos','22222222-2222-2222-2222-222222222222/cccccccc-0000-0000-0000-000000000001/x.mp4');
    insert into r values ('B no sube a una pieza de A', false);
  exception when insufficient_privilege then insert into r values ('B no sube a una pieza de A', true); end;
end $$;
set local role anon;
insert into r select 'anónimo no ve nada', (select count(*) from storage.objects where bucket_id='videos')=0;
reset role;
insert into public.metrics (owner_id,account_id,captured_on,source,views) values ('11111111-1111-1111-1111-111111111111','aaaaaaaa-0000-0000-0000-000000000001','2026-12-23','youtube',1);
do $$ begin
  begin insert into public.metrics (owner_id,account_id,captured_on,source,views) values ('11111111-1111-1111-1111-111111111111','aaaaaaaa-0000-0000-0000-000000000001','2026-12-23','youtube',2);
    insert into r values ('una foto de YouTube al día', false);
  exception when unique_violation then insert into r values ('una foto de YouTube al día', true); end;
end $$;
select * from r;
rollback;
