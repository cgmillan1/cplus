-- v18 (dic 2026): cobros por etapa, recibos guardados y una pagina por cliente.
-- payments: a que etapa va el pago, metodo, separacion material / mano de obra y el recibo PDF guardado.
alter table public.payments add column if not exists milestone_id uuid references public.milestones(id) on delete set null;
alter table public.payments add column if not exists method text;
alter table public.payments add column if not exists material_amount numeric;
alter table public.payments add column if not exists labor_amount numeric;
alter table public.payments add column if not exists receipt_file text;
create index if not exists payments_milestone_idx on public.payments (milestone_id);
-- invoices: la factura de cada etapa
alter table public.invoices add column if not exists milestone_id uuid references public.milestones(id) on delete set null;
create index if not exists invoices_milestone_idx on public.invoices (milestone_id);
-- projects: proyectos del mismo cliente
alter table public.projects add column if not exists client_group uuid;
create index if not exists projects_client_group_idx on public.projects (owner, client_group) where client_group is not null;

-- el portal recibe la etapa de cada pago (nunca la separacion material / mano de obra)
create or replace function public.client_project(tok text)
 returns json language plpgsql security definer set search_path to 'public'
as $function$
declare p projects; r json;
begin
  select * into p from projects where client_token = tok;
  if p.id is null then return null; end if;
  select json_build_object(
    'project', json_build_object('id', p.id, 'client_name', p.client_name, 'title', p.title, 'details', p.details, 'service', p.service,
       'address', p.address, 'start_date', p.start_date, 'end_date', p.end_date,
       'status', p.status, 'tax_rate', p.tax_rate),
    'contact', (select json_build_object('company', s.company, 'name', s.contact_name, 'phone', s.phone, 'email', s.email,
                'legal_name', s.legal_name, 'license_no', s.license_no, 'address', s.address)
                from settings s where s.owner = p.owner),
    'items', coalesce((select json_agg(i order by i.sort, i.description) from (select id, kind, description, qty, price, sort from items where project_id = p.id) i), '[]'),
    'materials', coalesce((select json_agg(m order by m.sort, m.name) from (select id, name, qty, unit, purchased, purchased_on, sort from materials where project_id = p.id) m), '[]'),
    'steps', coalesce((select json_agg(s order by s.sort, s.due_date) from (select id, title, done, due_date, sort from steps where project_id = p.id) s), '[]'),
    'updates', coalesce((select json_agg(u order by u.created_at desc) from (select id, body, photos, created_at from updates where project_id = p.id) u), '[]'),
    'photos', coalesce((select json_agg(x order by x.taken_at desc) from (select id, path, caption, kind, taken_at, media from photos where project_id = p.id and shared) x), '[]'),
    'payments', coalesce((select json_agg(x order by x.paid_on) from (select id, paid_on, note, amount, milestone_id from payments where project_id = p.id) x), '[]'),
    'milestones', coalesce((select json_agg(x order by x.sort) from (select id, label, amount, sort from milestones where project_id = p.id) x), '[]'),
    'change_orders', coalesce((select json_agg(x order by x.created_at desc) from (select id, title, details, kind, amount, status, decided_by, decided_at, created_at from change_orders where project_id = p.id and status <> 'draft') x), '[]'),
    'comments', coalesce((select json_agg(x order by x.created_at) from (select id, author, name, body, created_at from comments where project_id = p.id) x), '[]'),
    'documents', coalesce((select json_agg(x order by x.created_at desc) from (select id, kind, lang, snapshot, total, status, signed_by, signed_on, file, created_at from documents where project_id = p.id and status in ('sent','signed')) x), '[]')
  ) into r;
  return r;
end $function$;

-- una pagina para todos los proyectos del mismo cliente: solo los del mismo dueno y el mismo grupo
create or replace function public.client_siblings(tok text)
returns json language plpgsql stable security definer set search_path = public as $$
declare p projects;
begin
  select * into p from projects where client_token = tok;
  if p.id is null or p.client_group is null then return null; end if;
  return (select json_agg(json_build_object('tok', q.client_token, 'd', public.client_project(q.client_token)) order by q.created_at, q.title)
          from projects q where q.owner = p.owner and q.client_group = p.client_group and q.client_token is not null);
end $$;
revoke all on function public.client_siblings(text) from public;
grant execute on function public.client_siblings(text) to anon, authenticated;
