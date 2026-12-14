-- Teo · Proveedor Gemini en el agente (#104, D-29).
-- Agrega el secreto `gemini_api_key` y el proveedor 'gemini' en el ajuste `ai`.

create or replace function public.platform_secret_names()
returns text[] language sql immutable set search_path = '' as $$
  select array[
    'anthropic_api_key',
    'openai_api_key',
    'gemini_api_key',
    'google_places_api_key',
    'meta_app_secret',
    'whatsapp_verify_token',
    'resend_api_key',
    'supabase_management_token'
  ]::text[];
$$;

create or replace function public.admin_set_setting(p_key text, p_value jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_old jsonb; v_new jsonb; v_provider text;
begin
  if not public.is_superadmin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not (p_key = any (public.platform_setting_keys())) then raise exception 'unknown_setting %', p_key using errcode = '22023'; end if;
  if jsonb_typeof(p_value) <> 'object' then raise exception 'setting_must_be_object' using errcode = '22023'; end if;

  if p_key = 'ai' then
    v_provider := coalesce(p_value ->> 'provider', 'fake');
    if v_provider not in ('anthropic', 'openai', 'gemini', 'fake') then raise exception 'invalid_provider' using errcode = '22023'; end if;
    if coalesce(p_value ->> 'effort', 'low') not in ('low', 'medium', 'high') then raise exception 'invalid_effort' using errcode = '22023'; end if;
    if v_provider = 'anthropic' and not exists (select 1 from public.platform_secrets where name = 'anthropic_api_key') then
      raise exception 'anthropic_key_missing' using errcode = '22023';
    end if;
    if v_provider = 'openai' and not exists (select 1 from public.platform_secrets where name = 'openai_api_key') then
      raise exception 'openai_key_missing' using errcode = '22023';
    end if;
    if v_provider = 'gemini' and not exists (select 1 from public.platform_secrets where name = 'gemini_api_key') then
      raise exception 'gemini_key_missing' using errcode = '22023';
    end if;
  elsif p_key = 'signup' then
    if (p_value ? 'trial_plan') and not exists (select 1 from public.plans where id = p_value ->> 'trial_plan') then
      raise exception 'invalid_trial_plan' using errcode = '22023';
    end if;
  end if;

  select value into v_old from public.platform_settings where key = p_key;
  insert into public.platform_settings (key, value, updated_by, updated_at)
  values (p_key, p_value, auth.uid(), now())
  on conflict (key) do update set value = public.platform_settings.value || excluded.value, updated_by = auth.uid(), updated_at = now()
  returning value into v_new;

  perform public.log_admin_action('platform.setting', null, p_key, jsonb_build_object('before', v_old, 'after', v_new));
  return v_new;
end $$;

create or replace function public.admin_delete_secret(p_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.is_superadmin() then raise exception 'forbidden' using errcode = '42501'; end if;
  select vault_secret_id into v_id from public.platform_secrets where name = p_name;
  delete from public.platform_secrets where name = p_name;
  if v_id is not null then delete from vault.secrets where id = v_id; end if;
  if p_name = 'anthropic_api_key' then
    update public.platform_settings set value = value || '{"provider":"fake"}'::jsonb where key = 'ai' and value ->> 'provider' = 'anthropic';
  elsif p_name = 'openai_api_key' then
    update public.platform_settings set value = value || '{"provider":"fake"}'::jsonb where key = 'ai' and value ->> 'provider' = 'openai';
  elsif p_name = 'gemini_api_key' then
    update public.platform_settings set value = value || '{"provider":"fake"}'::jsonb where key = 'ai' and value ->> 'provider' = 'gemini';
  end if;
  perform public.log_admin_action('platform.secret_delete', null, p_name, '{}'::jsonb);
end $$;
