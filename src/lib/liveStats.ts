import { supabase } from './supabase';

/**
 * الأرقام الحية: تجلب آخر قيم من Supabase (عدّلها من الأدمن)
 * وتكتبها في كل عنصر يحمل data-live — بدون إعادة بناء الموقع.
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
    const fmt = new Intl.NumberFormat('en-US');
    document.querySelectorAll<HTMLElement>('[data-live]').forEach((el) => {
      const key = el.dataset.live ?? '';
      const v = value[key];
      if (typeof v === 'number' && Number.isFinite(v)) {
        // أرقام لاتينية فقط — بدون فواصل للعناصر data-raw
        el.textContent = el.dataset.raw === 'true' ? String(v) : fmt.format(v);
        if (el.hasAttribute('data-count')) el.dataset.count = String(v);
      } else if (typeof v === 'string' && v) {
        el.textContent = v;
      }
    });
  } catch {
    /* تُترك القيم الافتراضية من stats.json */
  }
}
