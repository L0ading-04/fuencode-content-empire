-- Fase 4 · un agente responsable por cuenta y consultas de gasto.
create unique index agents_one_per_account on public.agents(account_id) where role = 'account';

-- Gasto de IA de un agente hoy y en el mes en curso (UTC). Respeta RLS (security invoker).
create or replace function public.agent_spend(p_agent uuid)
returns table(today_usd numeric, month_usd numeric)
language sql stable security invoker set search_path = '' as $$
  select
    coalesce(sum(t.cost_usd) filter (where t.created_at >= date_trunc('day', now())), 0),
    coalesce(sum(t.cost_usd) filter (where t.created_at >= date_trunc('month', now())), 0)
  from public.agent_tasks t
  where t.agent_id = p_agent;
$$;
revoke all on function public.agent_spend(uuid) from public, anon;
grant execute on function public.agent_spend(uuid) to authenticated;
