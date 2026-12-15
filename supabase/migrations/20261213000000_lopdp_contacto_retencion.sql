-- Cumplimiento LOPDP (#40): auditoría por comercio, anonimización/eliminación de contacto y retención configurable.

-- 1. Auditoría de acciones sensibles del comercio (p. ej. exportación o eliminación de contacto)
create table if not exists public.org_audit_log (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists org_audit_log_org_idx on public.org_audit_log (org_id, created_at desc);

alter table public.org_audit_log enable row level security;

drop policy if exists org_audit_log_select on public.org_audit_log;
create policy org_audit_log_select on public.org_audit_log for select to authenticated
  using (public.has_org_role(org_id, array['owner','admin']::public.org_role[]) or public.is_platform_admin());

grant select on public.org_audit_log to authenticated;
grant all on public.org_audit_log to service_role;

-- 2. Retención configurable de mensajes antiguos por comercio (null = sin borrado automático)
alter table public.business_profiles
  add column if not exists message_retention_days integer
  check (message_retention_days is null or message_retention_days between 30 and 3650);

-- 3. RPC para anonimizar/eliminar los datos personales de un contacto (solo owner/admin del comercio)
-- Conserva la integridad contable de totales de pedidos mientras elimina PII, mensajes y rutas de media.
create or replace function public.anonymize_contact(p_org uuid, p_contact uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exists boolean;
  v_media_paths text[];
  v_msgs_cleaned integer := 0;
begin
  if not public.has_org_role(p_org, array['owner','admin']::public.org_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select exists(
    select 1 from public.contacts where id = p_contact and org_id = p_org
  ) into v_exists;
  if not v_exists then
    raise exception 'contact_not_found' using errcode = 'P0002';
  end if;

  -- Recopilar rutas en Storage (mensajes + comprobantes) antes de limpiarlas
  select coalesce(array_agg(distinct path), array[]::text[]) into v_media_paths
  from (
    select m.media_path as path
    from public.messages m
    join public.conversations c on c.id = m.conversation_id and c.org_id = p_org
    where m.org_id = p_org and c.contact_id = p_contact and m.media_path is not null
    union
    select p.receipt_path as path
    from public.payments p
    join public.orders o on o.id = p.order_id and o.org_id = p_org
    where p.org_id = p_org and o.contact_id = p_contact and p.receipt_path is not null
  ) paths;

  -- Limpiar mensajes y media del contacto
  update public.messages m
  set body = '[eliminado por solicitud LOPDP]',
      media_path = null,
      media_mime = null
  from public.conversations c
  where m.conversation_id = c.id
    and c.org_id = p_org
    and m.org_id = p_org
    and c.contact_id = p_contact;
  get diagnostics v_msgs_cleaned = row_count;

  -- Borrar sugerencias IA asociadas a las conversaciones del contacto
  delete from public.ai_suggestions s
  using public.cases k
  where s.case_id = k.id
    and s.org_id = p_org
    and k.org_id = p_org
    and k.contact_id = p_contact;

  -- Limpiar rutas de comprobantes y direcciones de entrega
  update public.payments p
  set receipt_path = null
  from public.orders o
  where p.order_id = o.id
    and p.org_id = p_org
    and o.org_id = p_org
    and o.contact_id = p_contact;

  update public.orders
  set delivery = jsonb_strip_nulls(jsonb_build_object('modo', delivery ->> 'modo')),
      notes = null
  where org_id = p_org and contact_id = p_contact;

  -- Anonimizar ficha del contacto
  update public.contacts
  set name = 'Contacto eliminado',
      profile_name = null,
      email = null,
      address = null,
      notes = null,
      ai_summary = null,
      tags = '{}',
      wa_id = 'deleted:' || substr(p_contact::text, 1, 8)
  where id = p_contact and org_id = p_org;

  -- Registrar en auditoría del comercio
  insert into public.org_audit_log (org_id, actor_id, action, target_type, target_id, details)
  values (
    p_org,
    auth.uid(),
    'contact_anonymize',
    'contact',
    p_contact,
    jsonb_build_object(
      'messages_cleaned', v_msgs_cleaned,
      'media_files', coalesce(array_length(v_media_paths, 1), 0)
    )
  );

  return jsonb_build_object(
    'ok', true,
    'messages_cleaned', v_msgs_cleaned,
    'deleted_media_paths', to_jsonb(v_media_paths)
  );
end $$;

grant execute on function public.anonymize_contact(uuid, uuid) to authenticated;

-- 4. Purga automática diaria según `message_retention_days` de cada comercio
create or replace function public.purge_expired_messages()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare v_cleaned integer := 0;
begin
  update public.messages m
  set body = '[purgado por política de retención]',
      media_path = null,
      media_mime = null
  from public.business_profiles bp
  where bp.org_id = m.org_id
    and bp.message_retention_days is not null
    and m.created_at < now() - make_interval(days => bp.message_retention_days)
    and m.body is distinct from '[purgado por política de retención]';
  get diagnostics v_cleaned = row_count;
  return v_cleaned;
end $$;

select cron.schedule('teo-purge-expired-messages', '0 4 * * *', 'select public.purge_expired_messages()');
