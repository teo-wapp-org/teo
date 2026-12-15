-- Teo · Coexistencia con la app de WhatsApp Business (#105: #106, #107, #108, #109, #110).
-- Permite que el comercio use la app de WhatsApp Business y Teo en el mismo número:
-- ecos del celular (smb_message_echoes), pausa automática + regla de reactivación,
-- importación de historial/contactos sin abrir casos y monitoreo de estado de coexistencia.

-- 1) Estado de coexistencia y sincronización en whatsapp_accounts (#106, #109, #110)
alter table public.whatsapp_accounts
  add column if not exists coexistence_enabled boolean not null default false,
  add column if not exists coexistence_status text not null default 'inactivo'
    check (coexistence_status in ('inactivo', 'activo', 'en_riesgo', 'desconectado')),
  add column if not exists history_sync_status text not null default 'pendiente'
    check (history_sync_status in ('pendiente', 'en_progreso', 'completado', 'no_autorizado')),
  add column if not exists coexistence_last_sync_at timestamptz;

-- 2) Seguimiento de pausa automática por respuesta del comercio desde el celular (#108)
alter table public.conversations
  add column if not exists human_override_at timestamptz,
  add column if not exists human_override_reason text;

alter table public.agent_settings
  add column if not exists app_echo_resume_hours int default 4
    check (app_echo_resume_hours is null or (app_echo_resume_hours >= 1 and app_echo_resume_hours <= 168));

-- 3) Actualizar connect_whatsapp_account para persistir coexistence_enabled (compatible con 8 args previos)
drop function if exists public.connect_whatsapp_account(uuid, text, text, text, text, text, public.wa_account_status, text);

create or replace function public.connect_whatsapp_account(
  p_org uuid,
  p_phone_number_id text,
  p_waba_id text,
  p_token text,
  p_display_phone text default null,
  p_verified_name text default null,
  p_status public.wa_account_status default 'conectado',
  p_quality_rating text default null,
  p_coexistence boolean default false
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
    quality_rating = p_quality_rating,
    token_secret_id = v_secret,
    status = p_status,
    connected_at = case when p_status = 'conectado' then now() else null end,
    coexistence_enabled = coalesce(p_coexistence, false),
    coexistence_status = case when coalesce(p_coexistence, false) and p_status = 'conectado' then 'activo' else 'inactivo' end,
    history_sync_status = case when coalesce(p_coexistence, false) then 'pendiente' else 'no_autorizado' end
  where id = v_acc.id;

  return v_acc.id;
end $$;

revoke execute on function public.connect_whatsapp_account(uuid, text, text, text, text, text, public.wa_account_status, text, boolean) from public, anon;
grant execute on function public.connect_whatsapp_account(uuid, text, text, text, text, text, public.wa_account_status, text, boolean) to authenticated, service_role;

-- 4) Ingesta de eco enviado desde la app de WhatsApp Business (#107 + #108)
create or replace function public.ingest_whatsapp_echo(
  p_account uuid,
  p_wa_id text,
  p_wamid text,
  p_type text,
  p_body text,
  p_payload jsonb,
  p_sent_at timestamptz default null
) returns table (message_id uuid, conversation_id uuid, case_id uuid, org_id uuid, inserted boolean)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_org uuid;
  v_contact uuid;
  v_conv uuid;
  v_case uuid;
  v_msg uuid;
  v_ts timestamptz := least(coalesce(p_sent_at, now()), now());
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select org_id into v_org from public.whatsapp_accounts where id = p_account;
  if v_org is null then
    raise exception 'whatsapp_account_not_found' using errcode = 'P0002';
  end if;

  -- Upsert contacto destinatario
  insert into public.contacts (org_id, wa_id, last_message_at)
  values (v_org, p_wa_id, v_ts)
  on conflict (org_id, wa_id) do update set
    last_message_at = greatest(coalesce(public.contacts.last_message_at, v_ts), v_ts)
  returning id into v_contact;

  -- Upsert conversación de WhatsApp
  insert into public.conversations (org_id, contact_id, channel, whatsapp_account_id, handled_by, last_message_at)
  values (v_org, v_contact, 'whatsapp', p_account, 'humano', v_ts)
  on conflict (org_id, contact_id, channel) do update set
    whatsapp_account_id = coalesce(public.conversations.whatsapp_account_id, p_account),
    last_message_at = greatest(coalesce(public.conversations.last_message_at, v_ts), v_ts)
  returning id into v_conv;

  -- Buscar caso abierto si existe (no abre caso nuevo por un eco saliente)
  select id into v_case
  from public.cases
  where org_id = v_org
    and conversation_id = v_conv
    and status not in ('cerrado_ganado', 'cerrado_perdido', 'resuelto')
  order by opened_at desc
  limit 1;

  -- Inserción idempotente por wamid como mensaje saliente del equipo desde la app
  insert into public.messages (org_id, conversation_id, case_id, wamid, direction, author, type, body, payload, status, created_at)
  values (v_org, v_conv, v_case, p_wamid, 'out', 'comercio_app', p_type, p_body, p_payload, 'sent', v_ts)
  on conflict (org_id, wamid) where wamid is not null do nothing
  returning id into v_msg;

  if v_msg is null then
    select id into v_msg from public.messages where org_id = v_org and wamid = p_wamid limit 1;
    return query select v_msg, v_conv, v_case, v_org, false;
    return;
  end if;

  -- #108: Pasar conversación a modo humano y registrar pausa automática
  update public.conversations
  set handled_by = 'humano',
      human_override_at = v_ts,
      human_override_reason = 'app_echo'
  where id = v_conv;

  if v_case is not null then
    insert into public.case_events (org_id, case_id, actor, event, detail)
    values (v_org, v_case, 'comercio_app', 'app_echo_pause', 'El comercio respondió desde la app de WhatsApp Business; Teo en pausa.');
  end if;

  -- Cancelar respuestas en cola de pgmq para esta conversación si hay alguna pendiente
  begin
    delete from pgmq.q_inbound
    where (message ->> 'conversation_id') = v_conv::text;
  exception when others then
    null;
  end;

  return query select v_msg, v_conv, v_case, v_org, true;
end $$;

revoke execute on function public.ingest_whatsapp_echo(uuid, text, text, text, text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.ingest_whatsapp_echo(uuid, text, text, text, text, jsonb, timestamptz) to service_role;

-- 5) Sincronización de historial y contactos sin abrir casos ni disparar agente (#109)
create or replace function public.sync_whatsapp_history_message(
  p_account uuid,
  p_wa_id text,
  p_profile_name text,
  p_wamid text,
  p_direction public.message_direction,
  p_type text,
  p_body text,
  p_payload jsonb,
  p_sent_at timestamptz
) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_ret_days int;
  v_contact uuid;
  v_conv uuid;
  v_ts timestamptz := least(coalesce(p_sent_at, now()), now());
  v_inserted uuid;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select a.org_id, o.message_retention_days
  into v_org, v_ret_days
  from public.whatsapp_accounts a
  join public.organizations o on o.id = a.org_id
  where a.id = p_account;

  if v_org is null then
    return false;
  end if;

  -- Respetar la retención configurada por el comercio (LOPDP)
  if v_ret_days is not null and v_ret_days > 0 and v_ts < now() - make_interval(days => v_ret_days) then
    return false;
  end if;

  insert into public.contacts (org_id, wa_id, profile_name, last_message_at)
  values (v_org, p_wa_id, nullif(trim(coalesce(p_profile_name, '')), ''), v_ts)
  on conflict (org_id, wa_id) do update set
    profile_name = coalesce(nullif(trim(coalesce(excluded.profile_name, '')), ''), public.contacts.profile_name),
    last_message_at = greatest(coalesce(public.contacts.last_message_at, v_ts), v_ts)
  returning id into v_contact;

  if p_wamid is null or trim(p_wamid) = '' then
    return true; -- solo sincronización de contacto (smb_app_state_sync)
  end if;

  insert into public.conversations (org_id, contact_id, channel, whatsapp_account_id, last_message_at)
  values (v_org, v_contact, 'whatsapp', p_account, v_ts)
  on conflict (org_id, contact_id, channel) do update set
    whatsapp_account_id = coalesce(public.conversations.whatsapp_account_id, p_account),
    last_message_at = greatest(coalesce(public.conversations.last_message_at, v_ts), v_ts)
  returning id into v_conv;

  insert into public.messages (org_id, conversation_id, case_id, wamid, direction, author, type, body, payload, status, created_at)
  values (
    v_org,
    v_conv,
    null,
    p_wamid,
    p_direction,
    case when p_direction = 'in' then 'cliente' else 'comercio_app' end,
    p_type,
    p_body,
    p_payload,
    case when p_direction = 'in' then 'received' else 'sent' end,
    v_ts
  )
  on conflict (org_id, wamid) where wamid is not null do nothing
  returning id into v_inserted;

  return v_inserted is not null;
end $$;

revoke execute on function public.sync_whatsapp_history_message(uuid, text, text, text, public.message_direction, text, text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.sync_whatsapp_history_message(uuid, text, text, text, public.message_direction, text, text, jsonb, timestamptz) to service_role;

-- 6) Actualizar estado de coexistencia y sincronización desde webhooks (#109, #110)
create or replace function public.update_whatsapp_coexistence_state(
  p_account uuid,
  p_coexistence_status text default null,
  p_history_sync_status text default null,
  p_quality_rating text default null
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
      coexistence_last_sync_at = now()
  where id = p_account;
end $$;

revoke execute on function public.update_whatsapp_coexistence_state(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.update_whatsapp_coexistence_state(uuid, text, text, text) to service_role;
