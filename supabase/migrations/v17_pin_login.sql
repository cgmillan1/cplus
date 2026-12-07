-- v17 (dic 2026): entrada con PIN de 6 numeros para cada persona del equipo.
-- El PIN se guarda como hash bcrypt y solo el servidor (service_role) lo puede leer o revisar.
-- Cada PIN es unico en el equipo, asi el PIN solo ya dice quien entra.
-- Topes: 5 intentos malos por direccion cada 15 min y 30 malos en total por hora.

create table if not exists public.team_pins (
  user_id uuid primary key references public.team(user_id) on delete cascade,
  pin_hash text not null,
  updated_at timestamptz not null default now()
);
alter table public.team_pins enable row level security;
revoke all on public.team_pins from anon, authenticated;

create table if not exists public.pin_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  ok boolean not null,
  at timestamptz not null default now()
);
create index if not exists pin_attempts_ip_at on public.pin_attempts (ip, at);
alter table public.pin_attempts enable row level security;
revoke all on public.pin_attempts from anon, authenticated;

-- revisa el PIN: devuelve el correo de la persona, 'locked' o null
create or replace function public.pin_check(p_ip text, p_pin text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_email text; v_uid uuid;
begin
  if (select count(*) from pin_attempts where ip = p_ip and not ok and at > now() - interval '15 minutes') >= 5
     or (select count(*) from pin_attempts where not ok and at > now() - interval '1 hour') >= 30 then
    return 'locked';
  end if;
  if p_pin !~ '^[0-9]{6}$' then return null; end if;
  select t.email, t.user_id into v_email, v_uid
    from team_pins tp join team t on t.user_id = tp.user_id
   where t.active and tp.pin_hash = crypt(p_pin, tp.pin_hash) limit 1;
  insert into pin_attempts (ip, ok) values (p_ip, v_email is not null);
  delete from pin_attempts where at < now() - interval '2 days';
  return v_email;
end $$;

-- guarda un PIN: 'ok', 'weak' (facil de adivinar) o 'taken' (otra persona ya lo usa)
create or replace function public.pin_set(p_uid uuid, p_pin text)
returns text language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_pin !~ '^[0-9]{6}$' then return 'weak'; end if;
  if p_pin ~ '^(\d)\1{5}$' or p_pin in ('123456','654321','012345','543210','123123','121212','112233','000111','111000')
    then return 'weak'; end if;
  if exists (select 1 from team_pins where user_id <> p_uid and pin_hash = crypt(p_pin, pin_hash)) then return 'taken'; end if;
  insert into team_pins (user_id, pin_hash, updated_at) values (p_uid, crypt(p_pin, gen_salt('bf', 10)), now())
  on conflict (user_id) do update set pin_hash = excluded.pin_hash, updated_at = now();
  return 'ok';
end $$;

-- quien tiene PIN (para mostrarlo en Equipo, sin el PIN)
create or replace function public.pin_status()
returns setof uuid language sql security definer set search_path = public stable as $$
  select tp.user_id from team_pins tp
  where exists (select 1 from team me where me.user_id = (select auth.uid()) and me.active and me.role = 'admin')
     or tp.user_id = (select auth.uid());
$$;

revoke all on function public.pin_check(text, text) from public, anon, authenticated;
revoke all on function public.pin_set(uuid, text) from public, anon, authenticated;
grant execute on function public.pin_check(text, text) to service_role;
grant execute on function public.pin_set(uuid, text) to service_role;
revoke all on function public.pin_status() from public, anon;
grant execute on function public.pin_status() to authenticated;
