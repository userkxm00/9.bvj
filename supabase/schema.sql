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
