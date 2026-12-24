import { supabase } from './supabase';

/**
 * الأرقام الحية: تجلب آخر قيم من Supabase (يعدّلها الأدمن من لوحة التحكم)
 * وتكتبها في كل عنصر يحمل data-live — بأمان تام عبر textContent (لا حقن HTML)
 * عند فشل الاتصال تبقى القيم الحقيقية المدمجة في HTML كما هي.
 *
 * المفاتيح المدعومة: igFollowers | ttFollowers | reach | topViews | posts | updated | er
 */
export async function applyLiveStats(): Promise<void> {
  if (!supabase) return;
  try {
    const { data } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'stats')
      .maybeSingle();
    const value = (data?.value ?? null) as Record<string, unknown> | null;
    if (!value) return;
    // أرقام لاتينية فقط — en-US حصراً
    const fmt = new Intl.NumberFormat('en-US');
    document.querySelectorAll<HTMLElement>('[data-live]').forEach((el) => {
      const key = el.dataset.live ?? '';
      const v = value[key];
      if (typeof v === 'number' && Number.isFinite(v)) {
        // أرقام لاتينية فقط — en-US حصراً
        if (key === 'er') {
          el.textContent = `${fmt.format(v)}%`;
        } else {
          el.textContent = el.dataset.raw === 'true' ? String(v) : fmt.format(v);
        }
        if (el.hasAttribute('data-count')) el.dataset.count = String(v);
        el.removeAttribute('data-unavailable');
      } else if (typeof v === 'string' && v) {
        el.textContent = v;
      }
    });
  } catch {
    /* تُترك القيم الاحتياطية الحقيقية من ملفات JSON */
  }
}
