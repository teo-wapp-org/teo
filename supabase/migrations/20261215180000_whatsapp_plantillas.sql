-- Teo · Plantillas de WhatsApp (Meta Templates) para ventana > 24 h (#97).
-- Permite registrar plantillas aprobadas en Meta Business Manager por comercio y enviarlas
-- desde el chat cuando la ventana de 24 h del cliente cerró.

create table if not exists public.whatsapp_templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (name ~ '^[a-z0-9_]{2,64}$'),
  language text not null default 'es' check (char_length(language) between 2 and 12),
  category text not null default 'UTILITY' check (category in ('UTILITY', 'MARKETING', 'AUTHENTICATION')),
  status text not null default 'APPROVED' check (status in ('APPROVED', 'PENDING', 'REJECTED', 'PAUSED')),
  body_text text not null check (char_length(trim(body_text)) between 5 and 1024),
  variables_count int not null default 0 check (variables_count between 0 and 10),
  meta_template_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, name, language)
);

create index if not exists idx_whatsapp_templates_org_status
  on public.whatsapp_templates (org_id, status, name);

drop trigger if exists whatsapp_templates_updated_at on public.whatsapp_templates;
create trigger whatsapp_templates_updated_at before update on public.whatsapp_templates
  for each row execute function public.set_updated_at();

alter table public.whatsapp_templates enable row level security;

drop policy if exists "whatsapp_templates_select" on public.whatsapp_templates;
create policy "whatsapp_templates_select" on public.whatsapp_templates
  for select to authenticated using (
    public.is_org_member(org_id) or public.is_platform_admin()
  );

drop policy if exists "whatsapp_templates_write" on public.whatsapp_templates;
create policy "whatsapp_templates_write" on public.whatsapp_templates
  for all to authenticated
  using (public.has_org_role(org_id, array['owner','admin']::public.org_role[]) or public.is_superadmin())
  with check (public.has_org_role(org_id, array['owner','admin']::public.org_role[]) or public.is_superadmin());

grant select, insert, update, delete on public.whatsapp_templates to authenticated;
