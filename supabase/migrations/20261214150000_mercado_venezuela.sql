-- Teo · Adaptación al mercado Venezuela (#112: #113, #114, #115).
-- 1) Zona horaria por defecto America/Caracas (#113).
-- 2) Formas de pago venezolanas: pago_movil, zelle, cripto + referencia en pagos (#114).
-- 3) Precios USD con equivalente en Bs (tasa BCV / manual en /admin y tasa propia por comercio, #115).

-- #113: Comercios nuevos nacen con America/Caracas (USD)
alter table public.organizations
  alter column timezone set default 'America/Caracas';

-- #114: Nuevos tipos de forma de pago para clientes del comercio
alter type public.payment_method_type add value if not exists 'pago_movil';
alter type public.payment_method_type add value if not exists 'zelle';
alter type public.payment_method_type add value if not exists 'cripto';

-- #114 + #115: Referencia del pago y tasa/monto en Bs guardados en pedidos y pagos
alter table public.payments
  add column if not exists reference text,
  add column if not exists exchange_rate numeric(12,4),
  add column if not exists amount_bs numeric(14,2);

alter table public.orders
  add column if not exists exchange_rate numeric(12,4),
  add column if not exists total_bs numeric(14,2);

-- #115: Preferencia de tasa por comercio (tasa BCV oficial, tasa propia o solo USD)
alter table public.business_profiles
  add column if not exists exchange_rate_mode text not null default 'bcv'
    check (exchange_rate_mode in ('bcv', 'custom', 'usd_only')),
  add column if not exists custom_exchange_rate numeric(12,4)
    check (custom_exchange_rate is null or custom_exchange_rate > 0);

-- #115: Ajuste global `exchange_rate` en platform_settings (tasa BCV + respaldo manual en /admin)
create or replace function public.platform_setting_keys()
returns text[] language sql immutable set search_path = '' as $$
  select array['ai', 'meta', 'signup', 'places', 'email', 'branding', 'billing', 'exchange_rate']::text[];
$$;

insert into public.platform_settings (key, value)
values (
  'exchange_rate',
  jsonb_build_object(
    'bcv_rate', null,
    'manual_rate', null,
    'use_manual', false,
    'source', 'https://ve.dolarapi.com/v1/dolares/oficial',
    'updated_at', null
  )
)
on conflict (key) do nothing;

-- Exponer también `exchange_rate` en public_platform_config()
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
    'billing', coalesce((select value from public.platform_settings where key = 'billing'), '{}'::jsonb),
    'exchange_rate', coalesce((select value from public.platform_settings where key = 'exchange_rate'), '{}'::jsonb)
  );
$$;
