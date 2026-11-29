-- =====================================================================
--  v16 Auditoria de seguridad (28 nov 2026)
--  1. Contratistas ya no leen la tabla projects: la ven por crew_projects(), sin el link
--     del cliente (client_token), sin el monto del contrato y sin el archivo del presupuesto.
--  2. La configuracion de dinero (comision, costo por hora, limite de aprobacion) solo la lee el staff;
--     el resto del equipo recibe solo los datos de contacto con company_contact().
--  3. Nadie con sesion puede escribir, editar ni borrar mensajes como si fuera el cliente.
--  4. Limites a lo que se puede insertar sin cuenta (eventos, sugerencias, errores) y limpieza diaria.
--  5. Se quitan permisos de anon que no usa ninguna regla.
--  Aplicar despues del merge del PR (la app nueva usa crew_projects y company_contact).
-- =====================================================================

-- 1. Proyectos para contratistas, sin datos de dinero ni el link privado del cliente
create or replace function public.crew_projects()
returns table (id uuid, owner uuid, assigned_to uuid, client_name text, client_phone text, client_phone2 text,
               client_email text, title text, service text, details text, address text, start_date date, end_date date,
               status text, tax_rate numeric, created_at timestamptz, source_company text, source_ref text,
               review_status text, review_note text, reviewed_by text, reviewed_at timestamptz, received_on date,
               crew uuid[], site_lat numeric, site_lng numeric)
language sql stable security definer set search_path = public as $$
  select p.id, p.owner, p.assigned_to, p.client_name, p.client_phone, p.client_phone2, p.client_email, p.title, p.service,
         p.details, p.address, p.start_date, p.end_date, p.status, p.tax_rate, p.created_at, p.source_company, p.source_ref,
         p.review_status, p.review_note, p.reviewed_by, p.reviewed_at, p.received_on, p.crew, p.site_lat, p.site_lng
    from projects p
   where my_role() = 'contractor' and p.review_status = 'approved'
     and (p.assigned_to = auth.uid() or auth.uid() = any(coalesce(p.crew, '{}')))
   order by p.created_at desc;
$$;
revoke all on function public.crew_projects() from public, anon;
grant execute on function public.crew_projects() to authenticated;

drop policy if exists projects_read on public.projects;
create policy projects_read on public.projects for select to authenticated using (is_staff());

-- 2. Configuracion: completa solo para staff; contacto de la empresa para el resto del equipo
drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select to authenticated using (is_staff());

create or replace function public.company_contact()
returns table (company text, contact_name text, phone text, email text)
language sql stable security definer set search_path = public as $$
  select s.company, s.contact_name, s.phone, s.email from settings s
   where my_role() is not null order by s.owner limit 1;
$$;
revoke all on function public.company_contact() from public, anon;
grant execute on function public.company_contact() to authenticated;

-- las plantillas son checklists sin precios, pero solo el staff las usa
drop policy if exists templates_read on public.templates;
create policy templates_read on public.templates for select to authenticated using (is_staff());

-- 3. Mensajes del cliente: solo los escribe el portal (client_comment); el equipo solo puede marcarlos como vistos
create or replace function private.comments_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('authenticated', 'anon') then return coalesce(new, old); end if;   -- funciones del sistema y client_comment
  if public.is_staff() then return coalesce(new, old); end if;   -- staff (p. ej. al convertir un lead copia el mensaje del cliente)
  if tg_op = 'INSERT' and new.author = 'client' then raise exception 'only the client portal can post as the client'; end if;
  if tg_op = 'UPDATE' and (old.author = 'client' or new.author = 'client') and
     (new.author is distinct from old.author or new.body is distinct from old.body or new.name is distinct from old.name
      or new.project_id is distinct from old.project_id or new.created_at is distinct from old.created_at) then
    raise exception 'client messages cannot be edited';
  end if;
  if tg_op = 'DELETE' and old.author = 'client' then raise exception 'only staff can delete client messages'; end if;
  return coalesce(new, old);
end $$;
revoke all on function private.comments_guard() from public, anon, authenticated;
drop trigger if exists comments_guard on public.comments;
create trigger comments_guard before insert or update or delete on public.comments
  for each row execute function private.comments_guard();

-- 4. Limites para lo que se inserta sin cuenta
create index if not exists events_created_idx on public.events (created_at);
create index if not exists feedback_created_idx on public.feedback (created_at);
create index if not exists app_errors_at_idx on public.app_errors (at);

create or replace function private.public_insert_cap() returns trigger
language plpgsql security definer set search_path = '' as $$
declare per_min int; per_day int; n_min int; n_day int;
begin
  if tg_table_name = 'events' then
    per_min := 120; per_day := 5000;
    select count(*) filter (where created_at > now() - interval '1 minute'), count(*) into n_min, n_day
      from public.events where created_at > now() - interval '1 day';
  elsif tg_table_name = 'feedback' then
    per_min := 5; per_day := 100;
    select count(*) filter (where created_at > now() - interval '1 minute'), count(*) into n_min, n_day
      from public.feedback where created_at > now() - interval '1 day';
  else
    per_min := 30; per_day := 1000;
    select count(*) filter (where at > now() - interval '1 minute'), count(*) into n_min, n_day
      from public.app_errors where at > now() - interval '1 day';
  end if;
  if n_min >= per_min or n_day >= per_day then raise exception 'too many requests'; end if;
  return new;
end $$;
revoke all on function private.public_insert_cap() from public, anon, authenticated;
drop trigger if exists events_cap on public.events;
create trigger events_cap before insert on public.events for each row execute function private.public_insert_cap();
drop trigger if exists feedback_cap on public.feedback;
create trigger feedback_cap before insert on public.feedback for each row execute function private.public_insert_cap();
drop trigger if exists app_errors_cap on public.app_errors;
create trigger app_errors_cap before insert on public.app_errors for each row execute function private.public_insert_cap();

-- limpieza diaria: eventos de mas de 180 dias y errores de mas de 90 (las sugerencias se guardan)
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'cplus-trim';
    perform cron.schedule('cplus-trim', '17 9 * * *',
      $q$delete from public.events where created_at < now() - interval '180 days';
         delete from public.app_errors where at < now() - interval '90 days';$q$);
  end if;
end $$;

-- 5. Permisos de anon que ninguna regla usa
do $$ declare t text; begin
  foreach t in array array['audit_log','invoices','push_subscriptions','targets','team_msgs','time_entries'] loop
    if to_regclass('public.' || t) is not null then execute format('revoke all on public.%I from anon', t); end if;
  end loop;
end $$;
revoke select, update, delete on public.app_errors from anon;
