-- Explicit table grants for the API roles.
--
-- Supabase projects created after the 2026 change no longer grant new public tables to
-- anon/authenticated/service_role automatically, so on a fresh hosted project every query
-- failed with "permission denied for table ...". This restores the grants the earlier
-- migrations assumed, then re-applies their restrictions (which were no-ops without them).
-- Row Level Security still decides which rows each role sees.

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;
alter default privileges in schema public grant all on tables to authenticated, service_role;
alter default privileges in schema public grant all on sequences to authenticated, service_role;

-- anon gets nothing (20261125000200_rls).
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

-- Append-only tables (20261125000300_integrity). The triggers also block changes.
revoke update, delete, truncate on public.step_records, public.audit_events, public.note_translations
  from authenticated;

-- authenticated restrictions, replayed from 20261125000200_rls.
revoke truncate, references, trigger on all tables in schema public from authenticated;
revoke update on public.profiles from authenticated;
grant update (display_name, preferred_language, photo_url, consent_accepted_at) on public.profiles to authenticated;
revoke update on public.photos from authenticated;
grant update (ai_flag_reviewed_by, ai_flag_review_result) on public.photos to authenticated;
-- Exceptions change only through functions (20261125000800_exceptions_dashboard).
revoke update on public.exceptions from authenticated;

-- 20261125001000_sealed_records.
revoke insert, update, delete, truncate on public.sealed_records, public.anchor_batches from authenticated;
revoke all on sequence public.anchor_batches_id_seq from authenticated;
revoke all on public.anchor_job_lease from authenticated;
