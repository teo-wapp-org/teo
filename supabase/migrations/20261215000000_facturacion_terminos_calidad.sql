-- Teo · Datos de facturación y recibo/factura (#35), aceptación versionada de términos + OFAC (#3, #117)
-- y límite de mensajería WhatsApp (#15).

-- ─────────────────────────────────────────────────────────────
-- 1) Datos de facturación + aceptación legal/OFAC en organizations
-- ─────────────────────────────────────────────────────────────
alter table public.organizations
  add column if not exists billing_legal_name text,
  add column if not exists billing_tax_id text,
  add column if not exists billing_address text,
  add column if not exists billing_email text,
  add column if not exists terms_version text,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists ofac_private_attestation boolean not null default false;

-- ─────────────────────────────────────────────────────────────
-- 2) Número de factura/recibo en billing_payments (#35)
-- ─────────────────────────────────────────────────────────────
alter table public.billing_payments
  add column if not exists invoice_number text;

create unique index if not exists idx_billing_payments_invoice_number
  on public.billing_payments (invoice_number)
  where invoice_number is not null;

-- Asignar número de factura a pagos ya aprobados (si hubiera)
update public.billing_payments
set invoice_number = 'TEO-' || to_char(coalesce(reviewed_at, created_at) at time zone 'UTC', 'YYYYMM') || '-' || upper(left(replace(id::text, '-', ''), 6))
where status = 'aprobado' and invoice_number is null;

-- Actualizar admin_review_billing_payment para asignar invoice_number al aprobar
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
  v_invoice text;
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

  if p_decision = 'aprobado' then
    v_invoice := coalesce(
      v_pay.invoice_number,
      'TEO-' || to_char(now() at time zone 'UTC', 'YYYYMM') || '-' || upper(left(replace(p_payment_id::text, '-', ''), 6))
    );
  end if;

  update public.billing_payments
  set status = p_decision,
      invoice_number = coalesce(v_invoice, invoice_number),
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
        'invoice_number', v_invoice,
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

  return jsonb_build_object('ok', true, 'status', p_decision, 'invoice_number', v_invoice);
end;
$$;

revoke execute on function public.admin_review_billing_payment(uuid, text, text) from public, anon;
grant execute on function public.admin_review_billing_payment(uuid, text, text) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 3) create_organization con versión de términos y declaración OFAC (#3, #117)
-- ─────────────────────────────────────────────────────────────
drop function if exists public.create_organization(text, text);

create or replace function public.create_organization(
  p_name text,
  p_rubro text default null,
  p_terms_version text default null,
  p_ofac_private boolean default false
)
returns public.organizations
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_base text;
  v_slug text;
  v_i int := 0;
  v_org public.organizations;
  v_signup jsonb := coalesce((select value from public.platform_settings where key = 'signup'), '{}'::jsonb);
  v_plan text := coalesce(v_signup ->> 'trial_plan', 'negocio');
  v_days int := coalesce((v_signup ->> 'trial_days')::int, 14);
  v_terms text := nullif(trim(coalesce(p_terms_version, '')), '');
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from public.plans where id = v_plan and active) then v_plan := 'negocio'; end if;

  v_base := trim(both '-' from regexp_replace(lower(extensions.unaccent(coalesce(p_name, ''))), '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then v_base := 'comercio'; end if;
  v_slug := v_base;
  while exists (select 1 from public.organizations where slug = v_slug) loop
    v_i := v_i + 1;
    v_slug := v_base || '-' || v_i;
  end loop;

  insert into public.organizations (name, slug, rubro, created_by, terms_version, terms_accepted_at, ofac_private_attestation)
  values (
    trim(p_name),
    v_slug,
    nullif(trim(p_rubro), ''),
    v_uid,
    v_terms,
    case when v_terms is not null then now() else null end,
    coalesce(p_ofac_private, false)
  )
  returning * into v_org;

  insert into public.memberships (org_id, user_id, role) values (v_org.id, v_uid, 'owner');

  insert into public.subscriptions (org_id, plan_id, status, trial_ends_at)
  values (v_org.id, v_plan, case when v_days > 0 then 'trial'::public.subscription_status else 'active'::public.subscription_status end,
          case when v_days > 0 then now() + make_interval(days => v_days) end);

  return v_org;
end $$;

revoke execute on function public.create_organization(text, text, text, boolean) from public, anon;
grant execute on function public.create_organization(text, text, text, boolean) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- 4) Límite de mensajería (messaging_limit_tier) en whatsapp_accounts (#15)
-- ─────────────────────────────────────────────────────────────
alter table public.whatsapp_accounts
  add column if not exists messaging_limit_tier text;

drop function if exists public.connect_whatsapp_account(uuid, text, text, text, text, text, public.wa_account_status, text, boolean);

create or replace function public.connect_whatsapp_account(
  p_org uuid,
  p_phone_number_id text,
  p_waba_id text,
  p_token text,
  p_display_phone text default null,
  p_verified_name text default null,
  p_status public.wa_account_status default 'conectado',
  p_quality_rating text default null,
  p_coexistence boolean default false,
  p_messaging_limit_tier text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_is_service boolean := coalesce(auth.role(), '') = 'service_role';
  v_acc public.whatsapp_accounts%rowtype;
  v_secret uuid;
begin
  if not v_is_service and not public.has_org_role(p_org, array['owner','admin']::public.org_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if coalesce(p_phone_number_id, '') !~ '^[0-9]{5,30}$' then
    raise exception 'phone_number_id inválido' using errcode = '22023';
  end if;
  if p_waba_id is not null and p_waba_id !~ '^[0-9]{5,30}$' then
    raise exception 'waba_id inválido' using errcode = '22023';
  end if;
  if coalesce(length(p_token), 0) < 20 then
    raise exception 'token inválido' using errcode = '22023';
  end if;
  if p_status not in ('pendiente', 'conectado') then
    raise exception 'estado inválido' using errcode = '22023';
  end if;
  if exists (select 1 from public.whatsapp_accounts where phone_number_id = p_phone_number_id and org_id <> p_org) then
    raise exception 'phone_number_id ya registrado en otro comercio' using errcode = '23505';
  end if;

  select * into v_acc from public.whatsapp_accounts
  where org_id = p_org order by (phone_number_id = p_phone_number_id) desc nulls last, created_at limit 1
  for update;

  if v_acc.id is null then
    insert into public.whatsapp_accounts (org_id) values (p_org) returning * into v_acc;
  end if;

  if v_acc.token_secret_id is not null and exists (select 1 from vault.secrets where id = v_acc.token_secret_id) then
    perform vault.update_secret(v_acc.token_secret_id, p_token);
    v_secret := v_acc.token_secret_id;
  else
    v_secret := vault.create_secret(p_token, 'wa_token_' || v_acc.id::text, 'Token de WhatsApp Cloud API del comercio ' || p_org::text);
  end if;

  update public.whatsapp_accounts set
    phone_number_id = p_phone_number_id,
    waba_id = p_waba_id,
    display_phone_number = coalesce(p_display_phone, case when phone_number_id = p_phone_number_id then display_phone_number end),
    verified_name = coalesce(p_verified_name, case when phone_number_id = p_phone_number_id then verified_name end),
    quality_rating = coalesce(p_quality_rating, case when phone_number_id = p_phone_number_id then quality_rating end),
    messaging_limit_tier = coalesce(p_messaging_limit_tier, case when phone_number_id = p_phone_number_id then messaging_limit_tier end),
    token_secret_id = v_secret,
    status = p_status,
    connected_at = case when p_status = 'conectado' then now() else null end,
    coexistence_enabled = coalesce(p_coexistence, false),
    coexistence_status = case when coalesce(p_coexistence, false) and p_status = 'conectado' then 'activo' else 'inactivo' end,
    history_sync_status = case when coalesce(p_coexistence, false) then 'pendiente' else 'no_autorizado' end
  where id = v_acc.id;

  return v_acc.id;
end $$;

revoke execute on function public.connect_whatsapp_account(uuid, text, text, text, text, text, public.wa_account_status, text, boolean, text) from public, anon;
grant execute on function public.connect_whatsapp_account(uuid, text, text, text, text, text, public.wa_account_status, text, boolean, text) to authenticated, service_role;

drop function if exists public.update_whatsapp_coexistence_state(uuid, text, text, text);

create or replace function public.update_whatsapp_coexistence_state(
  p_account uuid,
  p_coexistence_status text default null,
  p_history_sync_status text default null,
  p_quality_rating text default null,
  p_messaging_limit_tier text default null
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  update public.whatsapp_accounts
  set coexistence_status = coalesce(p_coexistence_status, coexistence_status),
      coexistence_enabled = case when p_coexistence_status = 'desconectado' then false else coexistence_enabled end,
      history_sync_status = coalesce(p_history_sync_status, history_sync_status),
      quality_rating = coalesce(p_quality_rating, quality_rating),
      messaging_limit_tier = coalesce(p_messaging_limit_tier, messaging_limit_tier),
      coexistence_last_sync_at = now()
  where id = p_account;
end $$;

revoke execute on function public.update_whatsapp_coexistence_state(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.update_whatsapp_coexistence_state(uuid, text, text, text, text) to service_role;
