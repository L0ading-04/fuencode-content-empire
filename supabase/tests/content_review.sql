-- Pruebas del flujo de aprobación (Fase 5). Transacción con rollback: no deja datos.
begin;
insert into auth.users (id, email, aud, role) values
 ('11111111-1111-1111-1111-111111111111','a@test.local','authenticated','authenticated');
create temp table r(test text, ok boolean);
grant all on r to authenticated;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
insert into public.accounts (id,name,platform) values ('aaaaaaaa-0000-0000-0000-000000000001','Cuenta A','tiktok');
insert into public.content_items (id,account_id,title,stage) values
 ('cccccccc-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Pieza 1',12),
 ('cccccccc-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','Pieza 2',12);
insert into public.approvals (id,content_item_id,decision) values
 ('dddddddd-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','approved'),
 ('dddddddd-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000002','rejected');
do $$ begin
  begin insert into public.publications(account_id,content_item_id,approval_id,platform,title,status,scheduled_at)
    values ('aaaaaaaa-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000002','tiktok','x','scheduled',now());
    insert into r values ('programar con aprobación rechazada bloqueado', false);
  exception when raise_exception then insert into r values ('programar con aprobación rechazada bloqueado', true); end;
  begin insert into public.publications(account_id,content_item_id,approval_id,platform,title,status,scheduled_at)
    values ('aaaaaaaa-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000001','tiktok','x','scheduled',now());
    insert into r values ('aprobación de otra pieza bloqueada', false);
  exception when raise_exception then insert into r values ('aprobación de otra pieza bloqueada', true); end;
end $$;
insert into public.publications(id,account_id,content_item_id,approval_id,platform,title,status,scheduled_at)
  values ('eeeeeeee-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001','tiktok','Pieza 1','scheduled',now());
insert into r select 'programar con aprobación válida', (select count(*) from public.publications)=1;
do $$ begin
  begin update public.publications set status='published', external_id='x', published_at=now();
    insert into r values ('navegador no puede marcar publicado', false);
  exception when raise_exception then insert into r values ('navegador no puede marcar publicado', true); end;
  begin update public.approvals set decision='approved' where id='dddddddd-0000-0000-0000-000000000002';
    insert into r values ('aprobaciones no editables', false);
  exception when insufficient_privilege then insert into r values ('aprobaciones no editables', true); end;
end $$;
reset role;
select * from r;
rollback;
