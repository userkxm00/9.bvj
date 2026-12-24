# 🏗️ الأرشيتكتور — 9.bvj Site

## 1. الفلسفة

> **موقع ثابت (Static-First) + خدمات سحابية صغيرة** — يُنشر على أي استضافة ثابتة بلا تعديل، ولوحة الأدمن تعمل عبر Supabase بدون خادم خاص.

## 2. حزمة التقنيات (القرار النهائي)

| الطبقة | التقنية | المبرر |
|---|---|---|
| الإطار | **Astro 7** (static output) | أسرع بناءً للمحتوى: 0.2–3.7KB JS مقابل 131KB في Next — مثالي لـSEO |
| التنسيق | **Tailwind CSS 4** عبر `@tailwindcss/vite` | نظام تصميم + RTL منطقي |
| اللغة | **TypeScript** | تنظيم وسلامة |
| البيانات (المحتوى) | **JSON محلي** في `src/data/` | مصدر حقيقة واحد، إصدارات مع Git، بناء بلا إنترنت |
| قاعدة البيانات | **Supabase** (Auth + Postgres + RLS) | العروض/الرسائل + دخول الأدمن — مفعّل بالفعل |
| الخطوط | **@fontsource** (Reem Kufi / Tajawal / Amiri) | لا CDN خارجي |
| النشر | **أي استضافة ثابتة** | راجع §6 |

## 3. هيكل المجلدات

```
├── docs/                      # التوثيق (هذا المجلد)
│   ├── PLAN.md  ARCHITECTURE.md  DESIGN.md  DATA.md
├── src/
│   ├── pages/
│   │   ├── index.astro        # الرئيسية (عربي)
│   │   ├── reels.astro        # معرض الريلز
│   │   ├── episodes.astro     # حلقات وحي
│   │   ├── about.astro        # عني
│   │   ├── stats.astro        # أرقامي (Press Kit)
│   │   ├── hire.astro         # اطلب كليبينغ (نموذج العروض)
│   │   ├── admin/
│   │   │   ├── index.astro    # اللوحة (صندوق العروض + الإعدادات)
│   │   │   └── login.astro    # تسجيل الدخول
│   │   └── en/                # المرآة الإنجليزية (same pages)
│   ├── components/            # Nav, Hero, ReelCard, StatCounter...
│   ├── layouts/Base.astro     # الهيكل العام + SEO + OG
│   ├── i18n/                  # ar.json, en.json, index.ts
│   ├── data/                  # reels.json, episodes.json, stats.json, site.json
│   ├── lib/supabase.ts        # عميل Supabase (Public)
│   └── scripts/               # reveal.ts (IntersectionObserver)
├── supabase/
│   └── schema.sql             # الجداول + RLS (leads, admin)
├── public/                    # covers/, og.png, favicon.svg, manifest.webmanifest
├── .github/workflows/deploy.yml   # نشر GitHub Pages (اختياري)
├── astro.config.mjs  tailwind (via vite)  tsconfig.json
└── package.json
```

## 4. تدفق البيانات

```
[المحتوى الثابت]  reels.json / episodes.json / stats.json
        │  (يُقرأ وقت البناء — SEO كامل)
        ▼
   صفحات Astro ────────► HTML ثابت ──► أي استضافة

[الديناميكي]  نموذج "اطلب كليبينغ"
        │  (PostgREST عبر Supabase JS في المتصفح)
        ▼
   Supabase table: leads  ◄──── RLS: الكتابة عامة (معطوب)، القراءة للمدير فقط
        │
        ▼
   /admin (Supabase Auth) ── صندوق العروض ── تحديث الحالة
```

## 5. مخطط Supabase (`supabase/schema.sql`)

```sql
-- leads: عروض الكليبينغ
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,              -- اسم المرسل
  contact text not null,           -- بريد/واتساب/حساب
  source text,                     -- من أين جاء (إنستغرام...)
  budget text,                     -- الميزانية
  message text not null,           -- الرسالة
  status text not null default 'new'  -- new | reviewing | accepted | rejected
);
-- RLS:
-- 1) insert: مسموح للجميع (النموذج العام)
-- 2) select/update: لدور المدير فقط (authenticated + role='admin')
```

**الحماية:** صفحات `/admin` تتحقق من الجلسة في المتصفح، لكن **الحماية الحقيقية RLS** — بدون جلسة مدير لا تُقرأ أي صفوف.

## 6. النشر (Portable — بلا اقتصار)

المخرجات: `dist/` ثابت تماماً. يشتغل على:

| الاستضافة | الطريقة |
|---|---|
| **GitHub Pages** | workflow `.github/workflows/deploy.yml` جاهز |
| **Cloudflare Pages** | build `npm run build` · output `dist` |
| **Netlify** | `netlify.toml` جاهز · output `dist` |
| **Vercel** | framework preset Astro · output `dist` |

متغيرات البيئة (للنشر الديناميكي فقط — البناء يعمل بدونها):
```
PUBLIC_SUPABASE_URL=...
PUBLIC_SUPABASE_ANON_KEY=...
```

## 7. i18n

- عربي = الافتراضي عند `/` (RTL) · إنجليزي عند `/en` (LTR).
- القواميس في `src/i18n/{ar,en}.json` + مساعد `t(locale, key)`.

## 8. الأداء والحدود

- JS المُسلَّم ≤ 20KB (reveal + counters + supabase-js فقط في صفحات تحتاجه).
- صور: أغلفة الريلز WebP ≤ 80KB للغلاف، `loading="lazy"`.
- لا مكتبات تحليلات خارجية في v1.

## 9. القرارات المعلّقة

| القرار | الحالة |
|---|---|
| الدومين | 🕐 لاحقاً (GitHub Student Pack: `.me` / `.studio` / `.dev`) — `site` في astro.config يُحدَّث عندئذ |
| المحتوى الديناميكي (تحديث أرقام من اللوحة) | v2: اللوحة تعدّل JSON عبر GitHub API أو القراءة من Supabase |
| PWA / OG generator | v3 |
