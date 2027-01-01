-- Tutup Buku 2026: skema database
create extension if not exists pgcrypto with schema extensions;

create table public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code_hash text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index members_name_key on public.members (lower(trim(name)));

create table public.sessions (
  token uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index sessions_member_idx on public.sessions(member_id);

create table public.questions (
  qkey text primary key,
  section int not null,
  kind text not null,
  pts int not null
);

create table public.answers (
  member_id uuid not null references public.members(id) on delete cascade,
  qkey text not null references public.questions(qkey),
  value text not null default '',
  updated_at timestamptz not null default now(),
  primary key (member_id, qkey)
);

create table public.daily_entries (
  member_id uuid not null references public.members(id) on delete cascade,
  kind text not null check (kind in ('refleksi','syukur')),
  day date not null,
  answers jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (member_id, kind, day)
);

create table public.animal_results (
  member_id uuid primary key references public.members(id) on delete cascade,
  mode text not null,
  main text not null,
  second text,
  picks jsonb not null default '[]'::jsonb,
  feedback jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.members enable row level security;
alter table public.sessions enable row level security;
alter table public.questions enable row level security;
alter table public.answers enable row level security;
alter table public.daily_entries enable row level security;
alter table public.animal_results enable row level security;


create or replace function public._member_from_token(p_token uuid)
returns public.members language sql stable security definer set search_path = public as $$
  select m.* from public.sessions s join public.members m on m.id = s.member_id
  where s.token = p_token and s.created_at > now() - interval '60 days';
$$;

create or replace function public._open() returns boolean language sql stable set search_path = public as $$
  select now() < timestamptz '2027-01-16 00:00:00+07';
$$;

create or replace function public._jkt_hour() returns int language sql stable set search_path = public as $$
  select extract(hour from now() at time zone 'Asia/Jakarta')::int;
$$;

create or replace function public._score(p_member uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  with valid as (
    select q.qkey, q.section, q.pts from public.questions q
    join public.answers a on a.qkey = q.qkey and a.member_id = p_member
    where (q.kind = 'c' and char_length(trim(a.value)) >= 30)
       or (q.kind <> 'c' and char_length(trim(a.value)) > 0)
  ), sec as (
    select q.section from public.questions q
    left join valid v on v.qkey = q.qkey
    group by q.section having count(*) = count(v.qkey)
  ), pts as (select coalesce(sum(pts),0)::int p from valid),
  daily as (select count(*)::int d from public.daily_entries where member_id = p_member)
  select jsonb_build_object(
    'points', (select p from pts),
    'sections_done', (select coalesce(jsonb_agg(section order by section), '[]'::jsonb) from sec),
    'daily', (select d from daily),
    'kupon', (select p from pts) / 10 + (select count(*) from sec) + (select d from daily)
  );
$$;

create or replace function public.login(p_name text, p_code text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare m public.members; t uuid;
begin
  select * into m from public.members where lower(trim(name)) = lower(trim(p_name));
  if m.id is null or m.code_hash <> crypt(trim(p_code), m.code_hash) then
    raise exception 'Nama atau kode belum cocok';
  end if;
  insert into public.sessions(member_id) values (m.id) returning token into t;
  return jsonb_build_object('token', t, 'name', m.name, 'is_admin', m.is_admin);
end $$;

create or replace function public.get_state(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.members; d date := (now() at time zone 'Asia/Jakarta')::date;
begin
  m := public._member_from_token(p_token);
  if m.id is null then raise exception 'Sesi habis, silakan masuk lagi'; end if;
  return jsonb_build_object(
    'name', m.name, 'is_admin', m.is_admin, 'open', public._open(), 'hour', public._jkt_hour(),
    'answers', (select coalesce(jsonb_object_agg(qkey, value), '{}'::jsonb) from public.answers where member_id = m.id),
    'score', public._score(m.id),
    'today', (select coalesce(jsonb_object_agg(kind, answers), '{}'::jsonb) from public.daily_entries where member_id = m.id and day = d),
    'together', (select jsonb_build_object(
        'refleksi', count(*) filter (where kind='refleksi'),
        'syukur', count(*) filter (where kind='syukur'))
      from public.daily_entries where day = d and member_id <> m.id),
    'animal', (select to_jsonb(r) - 'member_id' from public.animal_results r where member_id = m.id)
  );
end $$;

create or replace function public.save_answer(p_token uuid, p_qkey text, p_value text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.members;
begin
  m := public._member_from_token(p_token);
  if m.id is null then raise exception 'Sesi habis, silakan masuk lagi'; end if;
  if not public._open() then raise exception 'Pengisian sudah ditutup'; end if;
  insert into public.answers(member_id, qkey, value) values (m.id, p_qkey, left(coalesce(p_value,''), 4000))
  on conflict (member_id, qkey) do update set value = excluded.value, updated_at = now();
  return public._score(m.id);
end $$;

create or replace function public.save_daily(p_token uuid, p_kind text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.members; h int := public._jkt_hour();
begin
  m := public._member_from_token(p_token);
  if m.id is null then raise exception 'Sesi habis, silakan masuk lagi'; end if;
  if not public._open() then raise exception 'Pengisian sudah ditutup'; end if;
  if p_kind = 'refleksi' and not (h >= 20) then raise exception 'Refleksi Malam dibuka jam 20.00–24.00'; end if;
  if p_kind = 'syukur' and not (h >= 4 and h < 9) then raise exception 'Syukur Pagi dibuka jam 04.00–09.00'; end if;
  insert into public.daily_entries(member_id, kind, day, answers)
  values (m.id, p_kind, (now() at time zone 'Asia/Jakarta')::date, p_answers)
  on conflict (member_id, kind, day) do update set answers = excluded.answers, updated_at = now();
  return public._score(m.id);
end $$;

create or replace function public.save_animal(p_token uuid, p_mode text, p_main text, p_second text, p_picks jsonb, p_feedback jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare m public.members;
begin
  m := public._member_from_token(p_token);
  if m.id is null then raise exception 'Sesi habis, silakan masuk lagi'; end if;
  insert into public.animal_results(member_id, mode, main, second, picks, feedback)
  values (m.id, p_mode, p_main, p_second, coalesce(p_picks,'[]'), coalesce(p_feedback,'{}'))
  on conflict (member_id) do update set mode = excluded.mode, main = excluded.main, second = excluded.second,
    picks = excluded.picks,
    feedback = case when excluded.feedback = '{}'::jsonb then public.animal_results.feedback else excluded.feedback end,
    updated_at = now();
end $$;

create or replace function public.admin_overview(p_token uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.members;
begin
  m := public._member_from_token(p_token);
  if m.id is null or not m.is_admin then raise exception 'Khusus admin'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', x.id, 'name', x.name, 'is_admin', x.is_admin,
      'score', public._score(x.id),
      'answers', (select coalesce(jsonb_object_agg(qkey, value), '{}'::jsonb) from public.answers where member_id = x.id),
      'daily', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'day', day, 'answers', answers) order by day desc), '[]'::jsonb) from public.daily_entries where member_id = x.id),
      'animal', (select to_jsonb(r) - 'member_id' from public.animal_results r where member_id = x.id)
    ) order by x.name), '[]'::jsonb) from public.members x);
end $$;

create or replace function public.admin_add_member(p_token uuid, p_name text, p_code text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare m public.members;
begin
  m := public._member_from_token(p_token);
  if m.id is null or not m.is_admin then raise exception 'Khusus admin'; end if;
  if char_length(trim(p_code)) < 4 then raise exception 'Kode minimal 4 digit'; end if;
  insert into public.members(name, code_hash) values (trim(p_name), crypt(trim(p_code), gen_salt('bf')))
  on conflict (lower(trim(name))) do update set code_hash = excluded.code_hash;
end $$;

create or replace function public.admin_remove_member(p_token uuid, p_member uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m public.members;
begin
  m := public._member_from_token(p_token);
  if m.id is null or not m.is_admin then raise exception 'Khusus admin'; end if;
  if p_member = m.id then raise exception 'Tidak bisa menghapus akun sendiri'; end if;
  delete from public.members where id = p_member;
end $$;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.login(text,text), public.get_state(uuid), public.save_answer(uuid,text,text),
  public.save_daily(uuid,text,jsonb), public.save_animal(uuid,text,text,text,jsonb,jsonb),
  public.admin_overview(uuid), public.admin_add_member(uuid,text,text), public.admin_remove_member(uuid,uuid)
  to anon, authenticated;
insert into questions(qkey,section,kind,pts) values
('m0-0',0,'s',2),
('m0-1',0,'s',2),
('m0-2',0,'d',2),
('m0-3',0,'s',2),
('m0-4',0,'s',2),
('m0-5',0,'s',2),
('m0-6',0,'c',5),
('m1-0',1,'s',2),
('m1-1',1,'s',2),
('m1-2',1,'s',2),
('m1-3',1,'s',2),
('m1-4',1,'p',2),
('m1-5',1,'p',2),
('m1-6',1,'m',2),
('m1-7',1,'p',2),
('m2-0',2,'s',2),
('m2-1',2,'s',2),
('m2-2',2,'s',2),
('m2-3',2,'s',2),
('m2-4',2,'s',2),
('m2-5',2,'s',2),
('m2-6',2,'s',2),
('m2-7',2,'s',2),
('m3-0',3,'p',2),
('m3-1',3,'c',5),
('m3-2',3,'c',5),
('m3-3',3,'p',2),
('m4-0',4,'c',5),
('m4-1',4,'s',2),
('m5-0',5,'c',5),
('m6-0',6,'c',5),
('m6-1',6,'c',5),
('m6-2',6,'c',5),
('m7-0',7,'c',5),
('m7-1',7,'c',5);
-- Pendaftaran mandiri: satu kode masuk komsel (disimpan ter-hash di settings), anggota membuat PIN sendiri.
create table if not exists public.settings (key text primary key, value text not null);
alter table public.settings enable row level security;
-- Fungsi register(p_name, p_invite, p_pin) dan admin_set_invite(p_token, p_invite): lihat migrasi self_register_with_invite di Supabase.
