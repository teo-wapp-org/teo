-- Tests de invitaciones al equipo y del vencimiento de "esperando pago". Transacción revertida.
-- Ejecutar: ./scripts/supa db query --linked -f supabase/tests/rls_invitaciones.sql -o table --agent=no
begin;

insert into auth.users (id, email, aud, role, instance_id) values
  ('00000000-0000-0000-0000-0000000001a1', 'owner-inv@test.teo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000001a2', 'existe-inv@test.teo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000001a3', 'operador-inv@test.teo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');

create temp table t_ids (k text primary key, v uuid) on commit drop;
grant all on t_ids to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000001a1","role":"authenticated"}', true);

do $$
declare v_org uuid; r jsonb; r2 jsonb;
begin
  select (public.create_organization('Invitaciones Test')).id into v_org;
  insert into t_ids values ('org', v_org);

  -- usuario existente: se agrega directo
  r := public.invite_member(v_org, 'Existe-Inv@test.teo', 'operador');
  if r->>'status' <> 'added' then raise exception 'FAIL existente: %', r; end if;
  r := public.invite_member(v_org, 'existe-inv@test.teo', 'operador');
  if r->>'status' <> 'already_member' then raise exception 'FAIL already_member: %', r; end if;

  -- sin cuenta: invitación con token; reinvitar renueva la misma
  r := public.invite_member(v_org, 'Nueva-Inv@test.teo', 'admin');
  if r->>'status' <> 'invited' or r->>'token' is null then raise exception 'FAIL invited: %', r; end if;
  r2 := public.invite_member(v_org, 'nueva-inv@test.teo', 'operador');
  if r2->>'token' <> r->>'token' then raise exception 'FAIL reinvitar cambió token'; end if;
  if (select role from public.org_invitations where id = (r->>'invitation_id')::uuid) <> 'operador' then raise exception 'FAIL rol renovado'; end if;
  insert into t_ids values ('token', (r->>'token')::uuid), ('inv', (r->>'invitation_id')::uuid);

  if (select count(*) from public.org_invitations where org_id = v_org) <> 1 then raise exception 'FAIL owner no ve invitaciones'; end if;

  -- operador de verdad (para probar permisos después)
  r := public.invite_member(v_org, 'operador-inv@test.teo', 'operador');
  if r->>'status' <> 'added' then raise exception 'FAIL operador: %', r; end if;
end $$;

-- Operador: no ve ni crea invitaciones
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000001a3","role":"authenticated"}', true);
do $$
declare v_org uuid := (select v from t_ids where k = 'org');
begin
  if (select count(*) from public.org_invitations) <> 0 then raise exception 'FAIL operador ve invitaciones'; end if;
  begin
    perform public.invite_member(v_org, 'x@test.teo', 'operador');
    raise exception 'FAIL operador invitó';
  exception when insufficient_privilege then null; end;
  begin
    perform public.revoke_invitation((select v from t_ids where k = 'inv'));
    raise exception 'FAIL operador revocó';
  exception when insufficient_privilege then null; end;
  -- no puede aceptar una invitación de otro correo
  begin
    perform public.accept_invitation((select v from t_ids where k = 'token'));
    raise exception 'FAIL aceptó con otro correo';
  exception when others then
    if sqlerrm <> 'email_mismatch' then raise; end if;
  end;
  begin
    insert into public.org_invitations (org_id, email) values (v_org, 'directo@test.teo');
    raise exception 'FAIL insert directo';
  exception when insufficient_privilege then null; end;
end $$;

-- Anónimo: puede ver los datos de la invitación con el token
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  if (select status from public.get_invitation((select v from t_ids where k = 'token'))) <> 'pendiente' then raise exception 'FAIL get_invitation'; end if;
  if exists (select 1 from public.get_invitation(gen_random_uuid())) then raise exception 'FAIL token inventado'; end if;
end $$;

-- La persona invitada crea su cuenta y acepta
reset role;
insert into auth.users (id, email, aud, role, instance_id) values
  ('00000000-0000-0000-0000-0000000001a4', 'nueva-inv@test.teo', 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000001a4","role":"authenticated"}', true);
do $$
declare v_slug text;
begin
  if (select count(*) from public.my_pending_invitations()) <> 1 then raise exception 'FAIL my_pending_invitations'; end if;
  v_slug := public.accept_invitation((select v from t_ids where k = 'token'));
  if v_slug is null then raise exception 'FAIL accept slug'; end if;
  if not exists (select 1 from public.memberships where user_id = auth.uid() and org_id = (select v from t_ids where k = 'org') and role = 'operador') then
    raise exception 'FAIL membresía tras aceptar';
  end if;
  -- aceptar de nuevo es idempotente
  perform public.accept_invitation((select v from t_ids where k = 'token'));
  if (select count(*) from public.my_pending_invitations()) <> 0 then raise exception 'FAIL pendiente tras aceptar'; end if;
end $$;

-- Revocar y límite del plan (las invitaciones pendientes cuentan)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000001a1","role":"authenticated"}', true);
do $$
declare v_org uuid := (select v from t_ids where k = 'org'); r jsonb;
begin
  r := public.invite_member(v_org, 'revocar-inv@test.teo', 'operador');
  if not public.revoke_invitation((r->>'invitation_id')::uuid) then raise exception 'FAIL revocar'; end if;
  if (select status from public.get_invitation((r->>'token')::uuid)) <> 'revocada' then raise exception 'FAIL estado revocada'; end if;
end $$;
reset role;
update public.plans set max_users = 5 where id = (select plan_id from public.subscriptions where org_id = (select v from t_ids where k = 'org'));
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000001a1","role":"authenticated"}', true);
do $$
declare v_org uuid := (select v from t_ids where k = 'org'); r jsonb;
begin
  -- 4 miembros + 1 invitación pendiente = 5 → la siguiente no entra
  r := public.invite_member(v_org, 'cinco-inv@test.teo', 'operador');
  if r->>'status' <> 'invited' then raise exception 'FAIL quinta: %', r; end if;
  r := public.invite_member(v_org, 'seis-inv@test.teo', 'operador');
  if r->>'status' <> 'limit_reached' then raise exception 'FAIL límite con pendientes: %', r; end if;
  -- renovar una pendiente no choca con el límite
  r := public.invite_member(v_org, 'cinco-inv@test.teo', 'admin');
  if r->>'status' <> 'invited' then raise exception 'FAIL renovar en el límite: %', r; end if;
end $$;

-- Vencimiento de "esperando pago"
reset role;
do $$
declare v_org uuid := (select v from t_ids where k = 'org'); v_contact uuid; v_conv uuid; v_old uuid; v_new uuid; v_order uuid; n int;
begin
  update public.agent_settings set payment_expiry_hours = 24 where org_id = v_org;
  insert into public.contacts (org_id, wa_id) values (v_org, '593990000001') returning id into v_contact;
  insert into public.conversations (org_id, contact_id, channel) values (v_org, v_contact, 'simulador') returning id into v_conv;
  insert into public.cases (org_id, contact_id, conversation_id, status, status_changed_at)
    values (v_org, v_contact, v_conv, 'esperando_pago', now() - interval '25 hours') returning id into v_old;
  insert into public.orders (org_id, case_id, contact_id, status) values (v_org, v_old, v_contact, 'confirmado') returning id into v_order;

  insert into public.contacts (org_id, wa_id) values (v_org, '593990000002') returning id into v_contact;
  insert into public.conversations (org_id, contact_id, channel, last_inbound_at)
    values (v_org, v_contact, 'simulador', now() - interval '1 hour') returning id into v_conv;
  -- cambió de estado hace mucho, pero el cliente escribió hace 1 h → no vence
  insert into public.cases (org_id, contact_id, conversation_id, status, status_changed_at)
    values (v_org, v_contact, v_conv, 'esperando_pago', now() - interval '30 hours') returning id into v_new;

  n := public.expire_stale_payments();
  if (select status from public.cases where id = v_old) <> 'cerrado_perdido' then raise exception 'FAIL no venció'; end if;
  if (select close_reason from public.cases where id = v_old) <> 'pago vencido' then raise exception 'FAIL motivo'; end if;
  if (select status from public.orders where id = v_order) <> 'cancelado' then raise exception 'FAIL pedido no cancelado'; end if;
  if not exists (select 1 from public.case_events where case_id = v_old and actor = 'sistema' and to_status = 'cerrado_perdido') then
    raise exception 'FAIL evento';
  end if;
  if (select status from public.cases where id = v_new) <> 'esperando_pago' then raise exception 'FAIL venció con actividad reciente'; end if;
end $$;

-- authenticated no puede ejecutar el job
set local role authenticated;
do $$
begin
  perform public.expire_stale_payments();
  raise exception 'FAIL authenticated ejecutó el job';
exception when insufficient_privilege then null;
end $$;

select 'RLS_INVITACIONES_OK' as resultado;
rollback;
