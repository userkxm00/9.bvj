/**
 * ظهور هادئ عند التمرير + عدّادات الأرقام — بدون مكتبات
 * - تتابع الظهور (stagger) بفاصل 0.08s داخل كل مجموعة
 * - الأرقام لاتينية فقط (en-US) — لا أرقام عربية-هندية أبداً
 * - احترام prefers-reduced-motion (العدّاد يقفز للقيمة النهائية)
 */
export function initReveal() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (els.length === 0) return;

  // تتابع: كل عنصر يأخذ تأخيراً حسب ترتيبه داخل أبويه (0.08s لكل خطوة، بحد أقصى 0.4s)
  const byParent = new Map<ParentNode, number>();
  els.forEach((el) => {
    const parent = el.parentElement ?? document.body;
    const i = byParent.get(parent) ?? 0;
    byParent.set(parent, i + 1);
    el.style.setProperty('--reveal-delay', `${Math.min(i * 0.08, 0.4)}s`);
  });

  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -5% 0px' }
  );
  els.forEach((el) => io.observe(el));
}

export function initCounters() {
  const els = document.querySelectorAll<HTMLElement>('[data-count]');
  if (els.length === 0) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // أرقام لاتينية فقط — en-US (ممنوع أي تنسيق ينتج أرقاماً عربية-هندية)
  const fmt = new Intl.NumberFormat('en-US');
  if (!('IntersectionObserver' in window)) {
    // متصفح قديم بلا IntersectionObserver — القيم النهائية ظاهرة أصلاً في HTML
    els.forEach((el) => {
      const target = Number(el.dataset.count ?? '0');
      if (Number.isFinite(target)) el.textContent = fmt.format(target);
    });
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        io.unobserve(el);
        const target = Number(el.dataset.count ?? '0');
        if (reduce || target === 0) {
          el.textContent = fmt.format(target);
          return;
        }
        const dur = 1400;
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - start) / dur, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = fmt.format(Math.round(target * eased));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    },
    { threshold: 0.4 }
  );
  els.forEach((el) => io.observe(el));
}
