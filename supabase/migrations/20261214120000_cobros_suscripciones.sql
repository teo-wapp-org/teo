-- Teo · Cobros a comercios, reporte/aprobación de pagos, paquetes extra y vencimientos (#31, #33, #34, #37).
-- Soporta arranque con Pago Móvil / Zelle / Binance (reportado por el comercio y aprobado en /admin)
-- y deja la tabla lista para adaptadores automáticos (Binance Pay, Stripe).

-- 1) Agregar 'billing' a las claves válidas de platform_settings
create or replace function public.platform_setting_keys()
returns text[] language sql immutable set search_path = '' as $$
  select array['ai', 'meta', 'signup', 'places', 'email', 'branding', 'billing']::text[];
$$;

insert into public.platform_settings (key, value)
values (
  'billing',
  jsonb_build_object(
    'pago_movil_enabled', true,
    'pago_movil_bank', null,
    'pago_movil_phone', null,
    'pago_movil_id', null,
    'zelle_enabled', false,
    'zelle_email', null,
    'zelle_holder', null,
    'binance_enabled', false,
    'binance_id', null,
    'binance_network', 'Binance Pay / USDT (TRC20)',
    'extra_pack_messages', 500,
    'extra_pack_price_usd', 9,
    'instructions', null
  )
)
on conflict (key) do nothing;

-- Exponer datos públicos de cobro (nunca secretos) en public_platform_config()
create or replace function public.public_platform_config()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'signup_enabled', coalesce((select (value ->> 'enabled')::boolean from public.platform_settings where key = 'signup'), true),
    'trial_days', coalesce((select (value ->> 'trial_days')::int from public.platform_settings where key = 'signup'), 14),
    'meta_app_id', (select value ->> 'app_id' from public.platform_settings where key = 'meta'),
    'meta_es_config_id', (select value ->> 'es_config_id' from public.platform_settings where key = 'meta'),
    'meta_graph_version', coalesce((select value ->> 'graph_version' from public.platform_settings where key = 'meta'), 'v24.0'),
    'whatsapp_manual_connection', coalesce((select (value ->> 'manual_connection_enabled')::boolean from public.platform_settings where key = 'meta'), true),
    'places_available', coalesce((select (value ->> 'enabled')::boolean from public.platform_settings where key = 'places'), true)
                        and exists (select 1 from public.platform_secrets where name = 'google_places_api_key'),
    'support_email', (select value ->> 'support_email' from public.platform_settings where key = 'branding'),
    'support_whatsapp', (select value ->> 'support_whatsapp' from public.platform_settings where key = 'branding'),
    'support_hours', (select value ->> 'support_hours' from public.platform_settings where key = 'branding'),
    'billing', coalesce((select value from public.platform_settings where key = 'billing'), '{}'::jsonb)
  );
$$;

-- 2) Tabla de pagos de suscripciones y paquetes extra reportados por comercios
create table if not exists public.billing_payments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  submitted_by uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('subscription', 'extra_pack')),
  plan_id text references public.plans(id),
  extra_messages int not null default 0 check (extra_messages >= 0),
  provider text not null check (provider in ('pago_movil', 'zelle', 'binance', 'stripe', 'manual')),
  amount_usd numeric(10,2) not null check (amount_usd > 0),
  reference text not null check (char_length(trim(reference)) >= 3),
  details jsonb not null default '{}'::jsonb,
  status text not null default 'pendiente' check (status in ('pendiente', 'aprobado', 'rechazado')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint billing_payments_kind_target check (
    (kind = 'subscription' and plan_id is not null)
    or (kind = 'extra_pack' and extra_messages > 0)
  )
);

create index if not exists idx_billing_payments_org on public.billing_payments (org_id, created_at desc);
create index if not exists idx_billing_payments_status on public.billing_payments (status, created_at desc);

alter table public.billing_payments enable row level security;

drop policy if exists "billing_payments_select" on public.billing_payments;
create policy "billing_payments_select" on public.billing_payments
  for select to authenticated using (
    public.is_org_member(org_id) or public.is_platform_admin()
  );

drop policy if exists "billing_payments_insert_admin" on public.billing_payments;
create policy "billing_payments_insert_admin" on public.billing_payments
  for insert to authenticated with check (
    public.has_org_role(org_id, array['owner','admin']::public.org_role[])
    and status = 'pendiente'
    and submitted_by = auth.uid()
  );

grant select, insert on public.billing_payments to authenticated;

-- 3) RPC de aprobación / rechazo en /admin (atómico, solo superadmin, auditado)
create or replace function public.admin_review_billing_payment(
  p_payment_id uuid,
  p_decision text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pay public.billing_payments%rowtype;
  v_period date;
begin
  if not public.is_superadmin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_decision not in ('aprobado', 'rechazado') then
    raise exception 'invalid_decision' using errcode = '22023';
  end if;

  select * into v_pay from public.billing_payments where id = p_payment_id for update;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_pay.status <> 'pendiente' then
    raise exception 'already_reviewed' using errcode = '22023';
  end if;

  update public.billing_payments
  set status = p_decision,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      rejection_reason = case when p_decision = 'rechazado' then nullif(trim(coalesce(p_reason, '')), '') else null end,
      updated_at = now()
  where id = p_payment_id;

  if p_decision = 'aprobado' then
    if v_pay.kind = 'subscription' then
      insert into public.subscriptions (org_id, plan_id, status, provider, provider_ref, trial_ends_at, current_period_start, current_period_end, updated_at)
      values (v_pay.org_id, v_pay.plan_id, 'active', v_pay.provider, v_pay.reference, null, now(), now() + interval '30 days', now())
      on conflict (org_id) do update set
        plan_id = excluded.plan_id,
        status = 'active',
        provider = excluded.provider,
        provider_ref = excluded.provider_ref,
        trial_ends_at = null,
        current_period_start = now(),
        current_period_end = now() + interval '30 days',
        updated_at = now();

      update public.organizations
      set status = 'activo'
      where id = v_pay.org_id and status = 'suspendido';
    elsif v_pay.kind = 'extra_pack' then
      select coalesce(current_period_start::date, date_trunc('month', now())::date)
      into v_period
      from public.subscriptions
      where org_id = v_pay.org_id;

      v_period := coalesce(v_period, date_trunc('month', now())::date);

      insert into public.usage_counters (org_id, period_start, teo_messages, extra_messages)
      values (v_pay.org_id, v_period, 0, v_pay.extra_messages)
      on conflict (org_id, period_start) do update set
        extra_messages = public.usage_counters.extra_messages + excluded.extra_messages;
    end if;

    perform public.log_admin_action(
      'billing.payment_approved',
      v_pay.org_id,
      coalesce(v_pay.plan_id, 'extra_pack'),
      jsonb_build_object(
        'payment_id', v_pay.id,
        'kind', v_pay.kind,
        'provider', v_pay.provider,
        'amount_usd', v_pay.amount_usd,
        'reference', v_pay.reference,
        'extra_messages', v_pay.extra_messages
      )
    );
  else
    perform public.log_admin_action(
      'billing.payment_rejected',
      v_pay.org_id,
      coalesce(v_pay.plan_id, 'extra_pack'),
      jsonb_build_object(
        'payment_id', v_pay.id,
        'provider', v_pay.provider,
        'reference', v_pay.reference,
        'reason', nullif(trim(coalesce(p_reason, '')), '')
      )
    );
  end if;

  return jsonb_build_object('ok', true, 'status', p_decision);
end;
$$;

grant execute on function public.admin_review_billing_payment(uuid, text, text) to authenticated;

-- 4) Procesamiento automático de pruebas vencidas e impagos (#37)
create or replace function public.process_expired_subscriptions()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trials_downgraded int := 0;
  v_marked_past_due int := 0;
  v_past_due_downgraded int := 0;
begin
  -- Pruebas vencidas sin suscripción paga -> pasan automáticamente al plan Gratis (activo)
  update public.subscriptions
  set plan_id = 'gratis',
      status = 'active',
      trial_ends_at = null,
      current_period_start = now(),
      current_period_end = now() + interval '30 days',
      updated_at = now()
  where status = 'trial'
    and trial_ends_at is not null
    and trial_ends_at < now();
  get diagnostics v_trials_downgraded = row_count;

  -- Suscripciones pagas vencidas -> pasan a past_due (Teo entra en modo copiloto)
  update public.subscriptions
  set status = 'past_due',
      updated_at = now()
  where status = 'active'
    and plan_id <> 'gratis'
    and current_period_end < now();
  get diagnostics v_marked_past_due = row_count;

  -- Tras 10 días de gracia en past_due -> pasan a plan Gratis (nunca se corta WhatsApp)
  update public.subscriptions
  set plan_id = 'gratis',
      status = 'active',
      current_period_start = now(),
      current_period_end = now() + interval '30 days',
      updated_at = now()
  where status = 'past_due'
    and updated_at < now() - interval '10 days';
  get diagnostics v_past_due_downgraded = row_count;

  return jsonb_build_object(
    'trials_downgraded', v_trials_downgraded,
    'marked_past_due', v_marked_past_due,
    'past_due_downgraded', v_past_due_downgraded
  );
end;
$$;

-- Programar job diario en pg_cron si está disponible (00:15 hora Ecuador = 05:15 UTC)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('teo-process-expired-subs')
    where exists (select 1 from cron.job where jobname = 'teo-process-expired-subs');

    perform cron.schedule(
      'teo-process-expired-subs',
      '15 5 * * *',
      $cron$select public.process_expired_subscriptions();$cron$
    );
  end if;
exception when others then
  null;
end $$;
