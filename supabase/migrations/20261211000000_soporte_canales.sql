-- Exponer WhatsApp y horario de soporte configurados en platform_settings.branding (#72)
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
    'support_hours', (select value ->> 'support_hours' from public.platform_settings where key = 'branding')
  );
$$;
