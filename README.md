# 9.bvj | كريم — الموقع الرسمي

> موقع ثابت عربي/إنجليزي (RTL أولاً) لصفحة **@9.bvj** — كليبس من سلسلة وحي.
> مبني بـ **Astro 7 + Tailwind 4 + Supabase** — يُنشر على أي استضافة ثابتة.

## 🚀 التشغيل

```bash
npm install          # التبعيات
cp .env.example .env # مفاتيح Supabase (اختياري — البناء يعمل بدونها)
npm run dev          # خادم التطوير
npm run build        # بناء الإنتاج → dist/
npm run preview      # معاينة الإنتاج
```

## 🗂️ الهيكل

```
docs/          PLAN · ARCHITECTURE · DESIGN (قرارات التصميم والهندسة)
src/pages/     الصفحات (عربي /) + مرآة إنجليزية (/en/*) + /admin
src/components Hero-side components: Nav, ReelCard, StatCounter, Monogram…
src/data/      reels.json · stats.json · episodes.json · site.json  ← مصدر الحقيقة
src/i18n/      ar.json · en.json
supabase/      schema.sql (جدول leads + RLS)
public/        favicon · manifest
```

## 🌐 النشر (Portable)

| الاستضافة | الطريقة |
|---|---|
| GitHub Pages | `.github/workflows/deploy.yml` — يبني وينشر تلقائياً |
| Cloudflare Pages | build `npm run build` · output `dist` |
| Netlify | `netlify.toml` جاهز |
| Vercel | `vercel.json` جاهز |

المتغيرات (اختيارية): `PUBLIC_SUPABASE_URL` · `PUBLIC_SUPABASE_ANON_KEY` (انظر `.env.example`).

## 🔐 لوحة الأدمن

1. أنشئ مشروع Supabase وشغّل `supabase/schema.sql`.
2. Authentication → Invite user: بريدك (حساب الأدمن).
3. اضبط `.env` وأعد البناء → سجل الدخول على `/admin`.
4. العروض الواردة من `/hire` تظهر في صندوق العروض مع تحديث الحالة.

## 📐 القواعد

- **التصميم:** `docs/DESIGN.md` — «نور وذهب» + مبادئ مضادة للنمطية (لا تدرّجات AI، لا إيموجي، لا زجاج).
- **الشركاء:** ترتيل والشيخ أحمد نفيس **لا يُذكران** في الموقع (شركاء لفترة الحملة فقط).
- **الخطوط:** محلية عبر @fontsource — لا CDN خارجي.
- **البيانات:** عدّل `src/data/*.json` وارفع — لا قاعدة بيانات للمحتوى الثابت.

## 🔄 تحديث أرقام إنستغرام تلقائياً

- **الأداة:** [instaloader](https://github.com/instaloader/instaloader) (مفتوح المصدر، 14k+ ★، MIT)
- **التشغيل:** GitHub Actions يومياً 06:30 (DZ) → يجلب المتابعين → يحدّث `src/data/stats.json` → يرفع → الموقع يُعاد بناؤه تلقائياً
- **التشغيل اليدوي:** تبويب Actions → "Update IG stats" → Run workflow
- عند حجب إنستغرام: تُبقى الأرقام القديمة (لا فشل)
- اختياري: أضف `vars.SUPABASE_URL` + `secrets.SUPABASE_SERVICE_ROLE_KEY` لتحديث الأرقام الحية أيضاً
