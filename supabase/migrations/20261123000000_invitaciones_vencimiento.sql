-- Teo · Invitaciones al equipo por enlace/correo y vencimiento automático de casos en "esperando pago".
-- Idempotente donde se puede (create or replace / if not exists).

-- ─────────────────────────────────────────────────────────────
-- Invitaciones
-- ─────────────────────────────────────────────────────────────
create table if not exists public.org_invitations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  email text not null check (email = lower(email) and position('@' in email) > 1),
  role public.org_role not null default 'operador',
  token uuid not null default gen_random_uuid() unique,
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  email_sent_at timestamptz,
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz
);
create unique index if not exists org_invitations_pending_uniq
  on public.org_invitations (org_id, email) where accepted_at is null and revoked_at is null;
create index if not exists org_invitations_email_idx on public.org_invitations (email) where accepted_at is null and revoked_at is null;

alter table public.org_invitations enable row level security;
drop policy if exists org_invitations_select on public.org_invitations;
create policy org_invitations_select on public.org_invitations for select to authenticated
  using (public.has_org_role(org_id, array['owner','admin']::public.org_role[]) or public.is_platform_admin());
-- Escrituras solo por RPC (security definer) o service role.
grant select on public.org_invitations to authenticated;
grant all on public.org_invitations to service_role;

-- Invita por correo. Si la persona ya tiene cuenta, la agrega directo.
-- Devuelve {status: 'added'|'invited'|'already_member'|'limit_reached', invitation_id?, token?}
create or replace function public.invite_member(p_org uuid, p_email text, p_role public.org_role default 'operador')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_user uuid;
  v_max integer;
  v_count integer;
  v_inv public.org_invitations;
begin
  if not public.has_org_role(p_org, array['owner','admin']::public.org_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_role = 'owner' and not public.has_org_role(p_org, array['owner']::public.org_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if position('@' in v_email) < 2 then raise exception 'invalid_email' using errcode = '22023'; end if;

  select id into v_user from auth.users where lower(email) = v_email limit 1;
  if v_user is not null and exists (select 1 from public.memberships where org_id = p_org and user_id = v_user) then
    return jsonb_build_object('status', 'already_member');
  end if;

  -- Si ya hay una invitación pendiente para ese correo, se renueva (no suma al límite otra vez).
  select * into v_inv from public.org_invitations
  where org_id = p_org and email = v_email and accepted_at is null and revoked_at is null;

  select pl.max_users into v_max
  from public.subscriptions s join public.plans pl on pl.id = s.plan_id
  where s.org_id = p_org;
  select (select count(*) from public.memberships where org_id = p_org)
       + (select count(*) from public.org_invitations
          where org_id = p_org and accepted_at is null and revoked_at is null and expires_at > now()
            and email <> v_email)
    into v_count;
  if v_max is not null and v_count >= v_max then return jsonb_build_object('status', 'limit_reached'); end if;

  if v_user is not null then
    insert into public.memberships (org_id, user_id, role) values (p_org, v_user, p_role);
    if v_inv.id is not null then
      update public.org_invitations set accepted_at = now(), accepted_by = v_user where id = v_inv.id;
    end if;
    return jsonb_build_object('status', 'added');
  end if;

  if v_inv.id is not null then
    update public.org_invitations
      set role = p_role, invited_by = auth.uid(), expires_at = now() + interval '7 days'
      where id = v_inv.id returning * into v_inv;
  else
    insert into public.org_invitations (org_id, email, role, invited_by)
      values (p_org, v_email, p_role, auth.uid()) returning * into v_inv;
  end if;
  return jsonb_build_object('status', 'invited', 'invitation_id', v_inv.id, 'token', v_inv.token);
end $$;
revoke execute on function public.invite_member(uuid, text, public.org_role) from public, anon;
grant execute on function public.invite_member(uuid, text, public.org_role) to authenticated;

create or replace function public.revoke_invitation(p_invitation uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_org uuid;
begin
  select org_id into v_org from public.org_invitations where id = p_invitation;
  if v_org is null then return false; end if;
  if not public.has_org_role(v_org, array['owner','admin']::public.org_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.org_invitations set revoked_at = now()
    where id = p_invitation and accepted_at is null and revoked_at is null;
  return found;
end $$;
revoke execute on function public.revoke_invitation(uuid) from public, anon;
grant execute on function public.revoke_invitation(uuid) to authenticated;

-- Datos públicos de una invitación (el token es el secreto). Para la página /invitacion/[token].
create or replace function public.get_invitation(p_token uuid)
returns table (org_name text, email text, role public.org_role, status text, inviter_name text)
language sql stable security definer set search_path = '' as $$
  select o.name, i.email, i.role,
    case
      when i.accepted_at is not null then 'aceptada'
      when i.revoked_at is not null then 'revocada'
      when i.expires_at <= now() then 'vencida'
      else 'pendiente'
    end,
    p.full_name
  from public.org_invitations i
  join public.organizations o on o.id = i.org_id
  left join public.profiles p on p.id = i.invited_by
  where i.token = p_token;
$$;
revoke execute on function public.get_invitation(uuid) from public;
grant execute on function public.get_invitation(uuid) to anon, authenticated;

-- Acepta una invitación con la sesión actual. El correo de la cuenta debe coincidir.
-- Devuelve el slug del comercio. Errores: invitation_invalid | email_mismatch.
create or replace function public.accept_invitation(p_token uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_inv public.org_invitations;
  v_slug text;
begin
  if v_uid is null then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into v_inv from public.org_invitations where token = p_token for update;
  if v_inv.id is null or v_inv.revoked_at is not null or (v_inv.accepted_at is null and v_inv.expires_at <= now()) then
    raise exception 'invitation_invalid' using errcode = '22023';
  end if;
  select lower(email) into v_email from auth.users where id = v_uid;
  if v_email is distinct from v_inv.email then raise exception 'email_mismatch' using errcode = '22023'; end if;

  if v_inv.accepted_at is not null and v_inv.accepted_by is distinct from v_uid then
    raise exception 'invitation_invalid' using errcode = '22023';
  end if;

  insert into public.memberships (org_id, user_id, role) values (v_inv.org_id, v_uid, v_inv.role)
    on conflict do nothing;
  update public.org_invitations set accepted_at = coalesce(accepted_at, now()), accepted_by = v_uid where id = v_inv.id;
  select slug into v_slug from public.organizations where id = v_inv.org_id;
  return v_slug;
end $$;
revoke execute on function public.accept_invitation(uuid) from public, anon;
grant execute on function public.accept_invitation(uuid) to authenticated;

-- Invitaciones pendientes para el correo de la sesión (onboarding: "te invitaron a…").
create or replace function public.my_pending_invitations()
returns table (token uuid, org_name text, role public.org_role)
language sql stable security definer set search_path = '' as $$
  select i.token, o.name, i.role
  from public.org_invitations i
  join public.organizations o on o.id = i.org_id
  where i.email = (select lower(email) from auth.users where id = auth.uid())
    and i.accepted_at is null and i.revoked_at is null and i.expires_at > now()
  order by i.created_at desc;
$$;
revoke execute on function public.my_pending_invitations() from public, anon;
grant execute on function public.my_pending_invitations() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Vencimiento de "esperando pago" (agent_settings.payment_expiry_hours, por defecto 48 h)
-- ─────────────────────────────────────────────────────────────
-- Un caso vence si no hubo cambio de estado ni mensaje del cliente en ese plazo.
-- Pasa a cerrado_perdido (motivo "pago vencido", actor "sistema") y su pedido abierto se cancela.
create or replace function public.expire_stale_payments()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  r record;
  n integer := 0;
begin
  -- transition_case exige can_operate(): el job corre como backend (rol service_role en los claims).
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  for r in
    select c.id
    from public.cases c
    left join public.agent_settings s on s.org_id = c.org_id
    left join public.conversations v on v.id = c.conversation_id
    where c.status = 'esperando_pago'
      and greatest(c.status_changed_at, coalesce(v.last_inbound_at, c.status_changed_at))
          < now() - make_interval(hours => coalesce(s.payment_expiry_hours, 48))
    order by c.status_changed_at
    limit 500
  loop
    begin
      perform public.transition_case(r.id, 'cerrado_perdido', 'pago vencido', 'sistema');
      update public.orders set status = 'cancelado'
        where case_id = r.id and status in ('borrador', 'confirmado');
      n := n + 1;
    exception when others then
      raise warning 'expire_stale_payments: caso % no se pudo cerrar: %', r.id, sqlerrm;
    end;
  end loop;
  return n;
end $$;
revoke execute on function public.expire_stale_payments() from public, anon, authenticated;
grant execute on function public.expire_stale_payments() to service_role;

select cron.schedule('teo-expire-payments', '*/15 * * * *', 'select public.expire_stale_payments()');
