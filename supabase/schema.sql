-- ============================================================
-- schema.sql — 9.bvj Site (Supabase)
-- جدول واحد في v1: leads = عروض الكليبينغ الواردة من نموذج /hire
-- الحماية: RLS — الكتابة عامة (مع honeypot في الواجهة)، القراءة/التعديل للأدمن فقط
-- التطبيق: supabase db push  أو لصق المحتوى في SQL Editor
-- ============================================================

create table if not exists public.leads (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 200),
  contact     text not null check (char_length(contact) between 1 and 200),
  source      text check (char_length(source) <= 200),
  budget      text check (char_length(budget) <= 100),
  message     text not null check (char_length(message) between 1 and 4000),
  status      text not null default 'new'
              check (status in ('new', 'reviewing', 'accepted', 'rejected'))
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);

-- ── RLS ─────────────────────────────────────────────────────
alter table public.leads enable row level security;

-- 1) الزوار يرسلون عروضهم (النموذج العام)
create policy "leads_insert_public"
  on public.leads for insert
  to anon
  with check (true);

-- 2) الأدمن (أي مستخدم مسجّل دخول — لا يوجد إلا حسابك) يقرأ كل العروض
create policy "leads_select_authenticated"
  on public.leads for select
  to authenticated
  using (true);

-- 3) الأدمن يحدّث الحالة (جديد/قيد المراجعة/مقبول/مرفوض)
create policy "leads_update_authenticated"
  on public.leads for update
  to authenticated
  using (true)
  with check (true);

-- ملاحظة: حساب الأدمن يُنشأ من Dashboard → Authentication → Users → Invite user
-- (بريدك + كلمة مرور) — لا يُنشأ من الموقع العام.

-- ============================================================
-- v2: أرقام حية + روابط الحلقات (يوتيوب)
-- ============================================================

-- settings: مفتاح/قيمة — الأرقام تُحدَّث من الأدمن وتظهر فوراً
create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
-- القراءة عامة (الزوار) — الكتابة للأدمن المسجّل دخوله فقط
create policy "settings_select_public" on public.settings for select to anon, authenticated using (true);
create policy "settings_write_auth"   on public.settings for insert to authenticated with check (true);
create policy "settings_update_auth"  on public.settings for update to authenticated using (true) with check (true);

-- القيم الابتدائية الحقيقية (تُحدَّث لاحقاً من لوحة الأدمن) — آمن عند التكرار
insert into public.settings (key, value)
values (
  'stats',
  '{"igFollowers": 84294, "ttFollowers": 29621, "reach": 113915, "topViews": 144170, "posts": 38, "updated": "2026-12-24"}'::jsonb
)
on conflict (key) do nothing;

-- episodes: روابط يوتيوب/بلاييست للحلقات (يُدمج مع البيانات الثابتة في الصفحة)
create table if not exists public.episodes (
  num        text primary key,          -- رقم الحلقة أو 'playlist'
  youtube    text,
  type       text not null default 'episode' check (type in ('episode','playlist')),
  updated_at timestamptz not null default now()
);
alter table public.episodes enable row level security;
create policy "episodes_select_public" on public.episodes for select to anon, authenticated using (true);
create policy "episodes_write_auth"    on public.episodes for insert to authenticated with check (true);
create policy "episodes_update_auth"   on public.episodes for update to authenticated using (true) with check (true);
