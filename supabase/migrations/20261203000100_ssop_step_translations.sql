-- SSOP step text in the cleaner's language (SPEC F3: "in cleaner's language where translation
-- exists, English fallback"). The English step stays the source of truth and is never changed;
-- a translation is a separate, labelled row. AI translations are marked source = 'ai'.
create table public.ssop_step_translations (
  id uuid primary key default gen_random_uuid(),
  ssop_step_id uuid not null,
  site_id uuid not null references public.sites (id) on delete cascade,
  language public.ui_language not null check (language <> 'en'),
  title text not null check (length(title) between 1 and 200),
  instructions text not null default '' check (length(instructions) <= 2000),
  source public.translation_source not null default 'ai',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ssop_step_id, language),
  foreign key (ssop_step_id, site_id) references public.ssop_steps (id, site_id) on delete cascade
);
create index on public.ssop_step_translations (site_id);

create trigger touch_updated_at before update on public.ssop_step_translations
  for each row execute function app.touch_updated_at();
create trigger audit_row_change after insert or update on public.ssop_step_translations
  for each row execute function app.audit_row_change();

-- Readable by anyone on the site (devices included, for the offline cache); written by site admins.
alter table public.ssop_step_translations enable row level security;
create policy ssop_step_translations_select on public.ssop_step_translations for select to authenticated
  using (app.can_read_site(site_id));
create policy ssop_step_translations_insert on public.ssop_step_translations for insert to authenticated
  with check (app.has_site_role(site_id, '{site_admin}'));
create policy ssop_step_translations_update on public.ssop_step_translations for update to authenticated
  using (app.has_site_role(site_id, '{site_admin}'))
  with check (app.has_site_role(site_id, '{site_admin}'));
create policy ssop_step_translations_delete on public.ssop_step_translations for delete to authenticated
  using (app.has_site_role(site_id, '{site_admin}'));
