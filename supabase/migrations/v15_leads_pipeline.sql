-- =====================================================================
--  08 Leads pipeline: stages, follow-up date, quote amount, notes and
--  text-message consent. Staff only (the leads_staff policy from 01 still
--  covers every column). Safe to re-run.
-- =====================================================================

alter table leads drop constraint if exists leads_status_check;
alter table leads add constraint leads_status_check
  check (status in ('new','contacted','quoted','won','lost','archived'));

alter table leads add column if not exists notes text default '';
alter table leads add column if not exists next_follow_up date;
alter table leads add column if not exists last_contact_at timestamptz;
alter table leads add column if not exists quote_amount numeric(12,2);
alter table leads add column if not exists lost_reason text default '';
alter table leads add column if not exists sms_consent_at timestamptz;
alter table leads add column if not exists updated_at timestamptz default now();

alter table leads drop constraint if exists leads_pipeline_check;
alter table leads add constraint leads_pipeline_check check (
  char_length(coalesce(notes, '')) <= 4000
  and char_length(coalesce(lost_reason, '')) <= 200
  and (quote_amount is null or (quote_amount >= 0 and quote_amount <= 10000000))
);

create index if not exists leads_followup_idx on leads (next_follow_up) where status in ('new','contacted','quoted');

-- the consent date can only be set by the public form (submit_lead), never edited by the team
create or replace function private.leads_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.sms_consent_at := old.sms_consent_at;
    new.updated_at := now();
  end if;
  return new;
end $$;
revoke all on function private.leads_guard() from public, anon, authenticated;
drop trigger if exists leads_guard on public.leads;
create trigger leads_guard before update on public.leads for each row execute function private.leads_guard();

-- submit_lead with an optional text-message consent checkbox (unchecked by default).
-- Old callers without "sms" keep working because it has a default.
drop function if exists public.submit_lead(text, text, text, text, text, text, text, text[]);
create or replace function public.submit_lead(who text, tel text, mail text, town text, svc text, msg text, lng text,
                                              pics text[] default '{}', sms boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare o uuid; p text; clean text[] := '{}'; ip text; kip text; kc text;
begin
  o := company_owner();
  if o is null then raise exception 'not configured'; end if;
  if coalesce(trim(who), '') = '' or (coalesce(trim(tel), '') = '' and coalesce(trim(mail), '') = '') then
    raise exception 'invalid';
  end if;
  ip := trim(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1));
  kip := 'ip:' || md5(coalesce(nullif(ip, ''), 'none') || current_date::text);
  kc  := 'c:' || md5(lower(regexp_replace(coalesce(nullif(trim(mail), ''), tel), '[^a-zA-Z0-9@.]', '', 'g')));
  delete from lead_hits where at < now() - interval '1 day';
  if (select count(*) from lead_hits where k = kip and at > now() - interval '1 hour') >= 5
     or (select count(*) from lead_hits where k = kc and at > now() - interval '1 hour') >= 3
     or (select count(*) from leads where created_at > now() - interval '1 hour') >= 120 then
    raise exception 'too many requests';
  end if;
  insert into lead_hits (k) values (kip), (kc);
  foreach p in array coalesce(pics, '{}') loop
    exit when cardinality(clean) >= 5;
    if p like 'new/%' and exists (select 1 from storage.objects s where s.bucket_id = 'lead_photos' and s.name = p) then
      clean := clean || p;
    end if;
  end loop;
  insert into leads (owner, name, phone, email, city, service, message, lang, photos, sms_consent_at)
  values (o, left(trim(who), 120), left(coalesce(tel, ''), 40), left(coalesce(mail, ''), 160),
          left(coalesce(town, ''), 120), left(coalesce(svc, ''), 80), left(coalesce(msg, ''), 2000),
          case when lng = 'en' then 'en' else 'es' end, clean,
          case when coalesce(sms, false) and coalesce(trim(tel), '') <> '' then now() end);
end $$;
revoke all on function public.submit_lead(text, text, text, text, text, text, text, text[], boolean) from public;
grant execute on function public.submit_lead(text, text, text, text, text, text, text, text[], boolean) to anon, authenticated;
