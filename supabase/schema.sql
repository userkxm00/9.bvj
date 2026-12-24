-- ============================================================
-- 9.bvj — Database Schema v3 (Supabase / Postgres)
-- الجداول: leads · settings · episodes · reels · admin_users
-- الأمان: RLS حقيقي بصلاحية admin من قاعدة البيانات (is_admin())
--   — لا يُعتد بأي role يرسله المتصفح
-- التطبيق: supabase db push  أو لصق المحتوى في SQL Editor
-- الملف idempotent — آمن عند إعادة التشغيل
-- ============================================================

-- ── 0) صلاحية الأدمن: جدول مستقل + دالة security definer ──
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

-- المستخدم يقرأ صفّه هو فقط (للتحقق من صلاحيته) — لا كتابة من العميل إطلاقاً
drop policy if exists "admin_users_select_own" on public.admin_users;
create policy "admin_users_select_own"
  on public.admin_users for select
  to authenticated
  using (auth.uid() = user_id);

-- الدالة المرجعية لكل سياسات الأدمن — تنفيذ بصلاحية المالك لتفادي حل RLS
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
$$;

-- منح التنفيذ للمسجّلين (الدالة نفسها لا تكشف إلا صلاحية صاحب الطلب)
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ── 1) leads: عروض الكليبينغ الواردة من /hire ──
create table if not exists public.leads (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 2 and 200),
  contact     text not null check (char_length(contact) between 4 and 200),
  source      text check (char_length(source) <= 200),
  budget      text check (char_length(budget) <= 100),
  message     text not null check (char_length(message) between 10 and 4000),
  status      text not null default 'new'
              check (status in ('new', 'reviewing', 'accepted', 'rejected'))
);
create index if not exists leads_created_at_idx on public.leads (created_at desc);
alter table public.leads enable row level security;

-- إدراج عام مضبوط: الحالة إجبارياً 'new' والقيود أعلاه تتحقق من الأطوال
drop policy if exists "leads_insert_public" on public.leads;
create policy "leads_insert_public"
  on public.leads for insert
  to anon, authenticated
  with check (status = 'new');

-- القراءة للأدمن وحده — بيانات العملاء لا تُكشف للعامة أبداً
drop policy if exists "leads_select_authenticated" on public.leads;
create policy "leads_select_authenticated"
  on public.leads for select
  to authenticated
  using (public.is_admin());

-- تعديل الحالة للأدمن وحده
drop policy if exists "leads_update_authenticated" on public.leads;
create policy "leads_update_authenticated"
  on public.leads for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── 2) settings: مفتاح 'stats' = JSON للأرقام الحية ──
create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;

-- قراءة عامة للقيم العامة فقط (مفتاح stats حصراً)
drop policy if exists "settings_select_public" on public.settings;
create policy "settings_select_public"
  on public.settings for select
  to anon, authenticated
  using (key = 'stats');

-- الكتابة للأدمن وحده
drop policy if exists "settings_write_auth" on public.settings;
create policy "settings_write_auth"
  on public.settings for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "settings_update_auth" on public.settings;
create policy "settings_update_auth"
  on public.settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "settings_delete_auth" on public.settings;
create policy "settings_delete_auth"
  on public.settings for delete
  to authenticated
  using (public.is_admin());

-- القيم الابتدائية الحقيقية (تُحدَّث لاحقاً من لوحة الإدارة) — آمن عند التكرار
insert into public.settings (key, value)
values (
  'stats',
  '{"igFollowers": 84294, "ttFollowers": 29621, "reach": 113915, "topViews": 144170, "posts": 38, "er": 3.8, "updated": "2026-12-24"}'::jsonb
)
on conflict (key) do nothing;

-- ── 3) episodes: روابط يوتيوب للحلقات والبلاي ليست ──
create table if not exists public.episodes (
  num        text primary key check (char_length(num) between 1 and 40),
  youtube    text default '' check (youtube = '' or youtube ~* '^https?://'),
  type       text not null default 'episode' check (type in ('episode', 'playlist')),
  updated_at timestamptz not null default now()
);
alter table public.episodes enable row level security;

drop policy if exists "episodes_select_public" on public.episodes;
create policy "episodes_select_public"
  on public.episodes for select
  to anon, authenticated
  using (true);

drop policy if exists "episodes_write_auth" on public.episodes;
create policy "episodes_write_auth"
  on public.episodes for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "episodes_update_auth" on public.episodes;
create policy "episodes_update_auth"
  on public.episodes for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "episodes_delete_auth" on public.episodes;
create policy "episodes_delete_auth"
  on public.episodes for delete
  to authenticated
  using (public.is_admin());

-- صفوف الحلقات الحقيقية من ملف البيانات (روابط فارغة حتى يضيفها الأدمن)
insert into public.episodes (num, youtube, type) values
  ('11', '', 'episode'), ('25', '', 'episode'), ('26', '', 'episode'),
  ('27', '', 'episode'), ('28', '', 'episode'), ('ملك', '', 'episode'),
  ('playlist', '', 'playlist')
on conflict (num) do nothing;

-- ── 4) reels: إدارة الريلز من لوحة التحكم ──
create table if not exists public.reels (
  id         text primary key,
  sc         text not null default '' check (char_length(sc) <= 64),
  ep         text not null default '' check (char_length(ep) <= 40),
  title      text not null check (char_length(title) between 1 and 120),
  date       date not null,
  likes      integer not null default 0 check (likes >= 0),
  views      integer check (views is null or views >= 0), -- null = مخفية (لا صفر بديل)
  dur        text not null default '' check (char_length(dur) <= 8),
  featured   boolean not null default false,
  crown      boolean not null default false,
  cover      text check (cover is null or cover ~* '^https?://'), -- فارغ = غلاف هندسي مرسوم
  show_likes boolean not null default true,  -- إظهار/إخفاء معلومات اختيارية
  show_views boolean not null default true,
  updated_at timestamptz not null default now()
);
create index if not exists reels_date_idx on public.reels (date desc);
alter table public.reels enable row level security;

drop policy if exists "reels_select_public" on public.reels;
create policy "reels_select_public"
  on public.reels for select
  to anon, authenticated
  using (true);

drop policy if exists "reels_write_auth" on public.reels;
create policy "reels_write_auth"
  on public.reels for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "reels_update_auth" on public.reels;
create policy "reels_update_auth"
  on public.reels for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "reels_delete_auth" on public.reels;
create policy "reels_delete_auth"
  on public.reels for delete
  to authenticated
  using (public.is_admin());

-- الريلز الحقيقية من ملف reels.json (بلا اختراع — نقل أمين للبيانات المرفقة)
insert into public.reels (id, sc, ep, title, date, likes, views, dur, featured, crown) values
  ('41',  'DhTf6IaIWMG', '11',  'وحي 11',   '2026-12-23', 284,   560,   '28', false, false),
  ('40',  'DhSoW9bIB_4', '28',  'وحي 28',   '2026-12-23', 32,    null,  '15', false, false),
  ('39',  'DhQ3cRKIp_y', '28',  'وحي 28',   '2026-12-22', 18559, null,  '42', true,  false),
  ('37',  'DhQZVu0oXHx', '27',  'وحي 27',   '2026-12-22', 154,   null,  '58', false, false),
  ('37b', 'DhONEgSNVb2', '25',  'وحي 25',   '2026-12-21', 113,   null,  '31', false, false),
  ('36',  'DhN9RVGI_dq', '25',  'وحي 25',   '2026-12-21', 118,   null,  '32', false, false),
  ('35',  'DhNV7XCNXK1', '26',  'وحي 26',   '2026-12-21', 100,   396,   '35', false, false),
  ('32',  'DhLpzwAo5lr', 'ملك', 'سورة الملك', '2026-12-20', 42824, 144170,'52', true,  true),
  ('33',  'DhLMjvNIH4X', '26',  'وحي 26',   '2026-12-20', 78,    332,   '10', false, false),
  ('32b', 'DhGMjAXojlU', '',    'وحي',       '2026-12-18', 68,    295,   '43', false, false),
  ('31',  'DeFOuo6In4s', '',    'وحي',       '2026-10-04', 149,   645,   '33', true,  false),
  ('30',  'Dd_zwGpoVfr', '',    'وحي',       '2026-10-02', 107,   565,   '38', false, false)
on conflict (id) do nothing;

-- ── 5) منح صلاحية الأدمن لحسابك (نفّذه بعد إنشاء المستخدم من Dashboard) ──
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'YOUR-EMAIL@example.com'
-- on conflict (user_id) do nothing;
