# البنية التقنية — 9.bvj

## المبدأ: Static HTML + Progressive Enhancement

1. كل النصوص الأساسية في HTML المبني — **الموقع يعمل بلا JavaScript**.
2. ملفات `src/data/*.json` توفر القيم الأولية الحقيقية.
3. عند التحميل تجلب السكربتات الخفيفة القيم الحديثة من Supabase وتحدّث العناصر الحية (`data-live`) بأمان عبر `textContent`.
4. عند فشل الاتصال تبقى القيم الاحتياطية الحقيقية — لا شاشات فارغة.
5. لا SSR ولا خادم دائم — مخرجات ثابتة تُنشر على أي استضافة.

## طبقات الأمان

- المتصفح لا يملك إلا المفتاح العام `anon` — **لا service_role في المستودع إطلاقاً**.
- RLS هو خط الدفاع الحقيقي: `is_admin()` (security definer) تفحص جدول `admin_users` من جهة القاعدة.
- تسجيل الدخول وحده لا يمنح أي صلاحية إدارية — الواجهة تستدعي `rpc('is_admin')` وكل سياسات RLS تستخدم الدالة نفسها.
- بيانات العملاء (`leads`) قراءتها للأدمن فقط، والإدراج العام مضبوط (`status='new'` + قيود أطوال).
- الهروب من HTML في لوحة الإدارة (`escapeHtml`) + بناء DOM آمن (`textContent`) في البطاقات الحية — لا حقن HTML من بيانات المستخدم.

## التحديث الحي (Live Data Binding)

`data-live="igFollowers | ttFollowers | reach | topViews | posts | updated | er"`
→ `src/lib/liveStats.ts` يقرأ `settings.key='stats'` ويحدّث كل عنصر — `Intl.NumberFormat('en-US')` حصراً.

- **الريلز**: إن وُجدت صفوف في جدول `reels` تُعرض في `/reels` (DOM آمن)، وإلا تبقى بيانات JSON.
- **الحلقات**: روابط `episodes` تُظهر/تخفي أزرار YouTube وشريط البلاي ليست فور حفظها أو حذفها.

## بوابة الجودة الآلية

- `npm run build` = `validate-data` (أنواع JSON) → `astro build` → `check-latin-digits` (يفشل البناء عند `٠-٩` في المبني أو المصادر).
- `npm test` = جناح من 87 فحصاً (مسارات، Console، محتوى، ترتيب، نموذج، تحديث حي، صلاحيات، بلا JS، A11Y).
- `npm run check` = astro check (TS strict) — الالتزام: 0 أخطاء · 0 تحذيرات.

## الحركة والتنقل

- Astro `ClientRouter` لانتقالات صفحات مدروسة + إعادة تهيئة السكربتات عبر حدث `astro:page-load` (روابط `data-bound` تمنع الربط المزدوج).
- `prefers-reduced-motion` يوقف كل الحركة (CSS + عدّادات تقفز للنهاية).
