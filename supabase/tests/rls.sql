-- Pruebas de RLS y restricciones. Se ejecutan en una transacción que se deshace (rollback):
-- no dejan datos. Resultado esperado: todas las filas con ok = true.
begin;
insert into auth.users (id, email, aud, role) values
 ('11111111-1111-1111-1111-111111111111','a@test.local','authenticated','authenticated'),
 ('22222222-2222-2222-2222-222222222222','b@test.local','authenticated','authenticated');
create temp table r(test text, ok boolean);
grant all on r to authenticated, anon;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',true);
insert into public.accounts (id,name,platform) values ('aaaaaaaa-0000-0000-0000-000000000001','Cuenta A','instagram');
insert into r select 'A ve su cuenta', (select count(*) from public.accounts)=1;
do $$ begin
  begin insert into public.publications(account_id,platform,title,status) values ('aaaaaaaa-0000-0000-0000-000000000001','instagram','x','scheduled');
    insert into r values ('programar sin aprobación bloqueado', false);
  exception when check_violation then insert into r values ('programar sin aprobación bloqueado', true); end;
  begin insert into public.accounts(name,platform) values ('Mala','facebook');
    insert into r values ('facebook bloqueado', false);
  exception when check_violation then insert into r values ('facebook bloqueado', true); end;
end $$;
select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
insert into r select 'B no ve cuentas de A', (select count(*) from public.accounts)=0;
do $$ begin
  begin insert into public.content_items(account_id,title) values ('aaaaaaaa-0000-0000-0000-000000000001','intruso');
    insert into r values ('B no escribe en cuenta de A', false);
  exception when insufficient_privilege then insert into r values ('B no escribe en cuenta de A', true); end;
end $$;
delete from public.accounts;
reset role;
insert into r select 'la cuenta de A sigue tras delete de B', (select count(*) from public.accounts)=1;
set local role anon;
insert into r select 'anónimo no ve nada', (select count(*) from public.accounts)=0;
reset role;
select * from r;
rollback;
