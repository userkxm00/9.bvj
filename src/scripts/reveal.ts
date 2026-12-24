/**
 * الحركة الهادئة — بدون مكتبات، ومتوافقة مع View Transitions
 * - ظهور عند التمرير بتتابع 0.08s داخل كل مجموعة
 * - عدّادات بأرقام لاتينية فقط (en-US) — لا أرقام عربية-هندية أبداً
 * - آمنة بدون IntersectionObserver (المحتوى مرئي أصلاً في HTML)
 * - إعادة تهيئة بعد كل تنقل صفحة (data-bound يمنع الربط المزدوج)
 */
export function initMotion() {
  initReveal();
  initCounters();
}

function initReveal() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not([data-bound])'));
  if (els.length === 0) return;

  // تتابع: تأخير حسب الترتيب داخل الأب (0.08s لكل خطوة، حتى 0.4s)
  const byParent = new Map<ParentNode, number>();
  els.forEach((el) => {
    el.dataset.bound = '1';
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

function initCounters() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-count]:not([data-bound])'));
  if (els.length === 0) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // أرقام لاتينية فقط — en-US حصراً
  const fmt = new Intl.NumberFormat('en-US');
  els.forEach((el) => (el.dataset.bound = '1'));

  if (!('IntersectionObserver' in window)) {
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
        if (!Number.isFinite(target)) return;
        if (reduce || target === 0) {
          el.textContent = fmt.format(target);
          return;
        }
        const dur = 1300;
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
