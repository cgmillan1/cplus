-- v14: abuse limits for the public quote form.
-- Before: one cap of 30 leads per hour for the whole site, so one script could block every real customer.
-- Now: per sender caps (internet address and phone/email), plus a high site cap only as a last line.
-- Anonymous lead photos: at most 60 uploads per hour, and photos that never became a lead are removed hourly
-- by the cleanup Edge Function (pg_cron), because storage rows cannot be deleted from SQL.

create table if not exists public.lead_hits (k text not null, at timestamptz not null default now());
create index if not exists lead_hits_k_at on public.lead_hits (k, at);
alter table public.lead_hits enable row level security;   -- no policies: only security definer code touches it
revoke all on public.lead_hits from anon, authenticated;

create or replace function public.submit_lead(who text, tel text, mail text, town text, svc text, msg text, lng text, pics text[] default '{}')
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
  insert into leads (owner, name, phone, email, city, service, message, lang, photos)
  values (o, left(trim(who), 120), left(coalesce(tel, ''), 40), left(coalesce(mail, ''), 160),
          left(coalesce(town, ''), 120), left(coalesce(svc, ''), 80), left(coalesce(msg, ''), 2000),
          case when lng = 'en' then 'en' else 'es' end, clean);
end $$;

-- photos that were uploaded but never attached to a lead, older than 1 hour (for the cleanup function only)
create or replace function public.orphan_lead_photos() returns setof text
language sql stable security definer set search_path = public as $$
  select s.name from storage.objects s
   where s.bucket_id = 'lead_photos' and s.name like 'new/%' and s.created_at < now() - interval '1 hour'
     and not exists (select 1 from leads l where s.name = any(l.photos))
   limit 500;
$$;
revoke all on function public.orphan_lead_photos() from public, anon, authenticated;
grant execute on function public.orphan_lead_photos() to service_role;

-- at most 60 anonymous photo uploads per hour for the whole site
-- (counted by a security definer function: a plain subquery would only see rows the uploader may read, which is none)
create or replace function public.lead_photo_uploads_last_hour() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from storage.objects where bucket_id = 'lead_photos' and created_at > now() - interval '1 hour';
$$;
revoke all on function public.lead_photo_uploads_last_hour() from public;
grant execute on function public.lead_photo_uploads_last_hour() to anon, authenticated;
drop policy if exists cplus_leadphotos_insert on storage.objects;
create policy cplus_leadphotos_insert on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'lead_photos' and name like 'new/%' and array_length(storage.foldername(name), 1) = 2
              and public.lead_photo_uploads_last_hour() < 60);

-- hourly cleanup call (same secret pattern as cplus-weekly)
select cron.unschedule('cplus-cleanup') where exists (select 1 from cron.job where jobname = 'cplus-cleanup');
select cron.schedule('cplus-cleanup', '17 * * * *', $c$
  select net.http_post(
    url := 'https://dnzkjpehpgtwluadhdje.supabase.co/functions/v1/cleanup',
    headers := jsonb_build_object('content-type','application/json','x-hook-secret',(select value from public.private_config where key = 'hook_secret')),
    body := '{}'::jsonb);
$c$);
