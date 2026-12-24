#!/usr/bin/env node
/**
 * مدقق بيانات 9.bvj — يتحقق من صحة ملفات JSON المرفقة قبل البناء
 * reels.json · episodes.json · stats.json
 * القواعد: null للمجهول (لا صفر بديل) · تواريخ ISO لاتينية · أنواع صارمة
 */
import fs from 'node:fs';

const errors = [];
const warn = [];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const YM_DATE = /^\d{4}-\d{2}$/;

function load(name) {
  try {
    return JSON.parse(fs.readFileSync(`src/data/${name}`, 'utf8'));
  } catch (e) {
    errors.push(`${name}: تعذّرت القراءة أو JSON غير صالح — ${e.message}`);
    return null;
  }
}

// ── reels.json ──
const reels = load('reels.json');
if (Array.isArray(reels)) {
  reels.forEach((r, i) => {
    const at = `reels[${i}] (id=${r?.id})`;
    if (typeof r.id !== 'number' && typeof r.id !== 'string') errors.push(`${at}: id يجب أن يكون رقماً أو نصاً`);
    if (typeof r.sc !== 'string' || !r.sc) errors.push(`${at}: sc (shortcode) مطلوب`);
    if (typeof r.ep !== 'string') errors.push(`${at}: ep يجب أن يكون نصاً (فارغاً إن لم توجد حلقة)`);
    if (typeof r.title !== 'string' || !r.title) errors.push(`${at}: title مطلوب`);
    if (typeof r.date !== 'string' || !ISO_DATE.test(r.date)) errors.push(`${at}: date يجب أن يكون YYYY-MM-DD لاتينياً`);
    if (typeof r.likes !== 'number' || !Number.isFinite(r.likes) || r.likes < 0) errors.push(`${at}: likes يجب أن يكون رقماً >= 0`);
    if (!(r.views === null || (typeof r.views === 'number' && Number.isFinite(r.views) && r.views >= 0)))
      errors.push(`${at}: views يجب أن يكون رقماً >= 0 أو null (المخفية) — لا قيم تقديرية`);
    if (typeof r.dur !== 'string' && typeof r.dur !== 'number') errors.push(`${at}: dur مطلوب`);
    if (r.cover !== undefined && typeof r.cover !== 'string') errors.push(`${at}: cover اختياري ويجب أن يكون نصاً (رابط)`);
  });
} else if (reels !== null) {
  errors.push('reels.json: يجب أن يكون مصفوفة');
}

// ── episodes.json ──
const episodes = load('episodes.json');
if (Array.isArray(episodes)) {
  episodes.forEach((ep, i) => {
    const at = `episodes[${i}] (num=${ep?.num})`;
    if (typeof ep.num !== 'string' || !ep.num) errors.push(`${at}: num مطلوب (نص)`);
    if (ep.slug !== `ep-${ep.num}`) errors.push(`${at}: slug يجب أن يكون "ep-{num}"`);
    if (typeof ep.title !== 'string' || !ep.title) errors.push(`${at}: title مطلوب`);
    if (!['episode', 'playlist'].includes(ep.type)) errors.push(`${at}: type يجب أن يكون episode أو playlist`);
    if (typeof ep.youtube !== 'string') errors.push(`${at}: youtube يجب أن يكون نصاً (فارغاً إن لم يُضبط)`);
    if (ep.youtube && !/^https?:\/\//.test(ep.youtube)) errors.push(`${at}: youtube رابط غير صالح`);
    if (!('date' in ep)) warn.push(`${at}: لا يوجد حقل date — سيُعرض التاريخ فقط عند توفره`);
  });
} else if (episodes !== null) {
  errors.push('episodes.json: يجب أن يكون مصفوفة');
}

// ── stats.json ──
const stats = load('stats.json');
if (stats && typeof stats === 'object') {
  const numOrNull = (v) => v === null || (typeof v === 'number' && Number.isFinite(v));
  if (!stats.ig || !numOrNull(stats.ig.followers)) errors.push('stats.ig.followers يجب أن يكون رقماً أو null');
  if (!stats.ig || !numOrNull(stats.ig.posts)) errors.push('stats.ig.posts يجب أن يكون رقماً أو null');
  if (!stats.ig || !numOrNull(stats.ig.er)) errors.push('stats.ig.er يجب أن يكون رقماً أو null');
  if (!stats.tt || !numOrNull(stats.tt.followers)) errors.push('stats.tt.followers يجب أن يكون رقماً أو null');
  if (!numOrNull(stats.reach)) errors.push('stats.reach يجب أن يكون رقماً أو null');
  if (!numOrNull(stats.topViews)) errors.push('stats.topViews يجب أن يكون رقماً أو null');
  if (typeof stats.updated !== 'string' || !ISO_DATE.test(stats.updated)) errors.push('stats.updated يجب أن يكون YYYY-MM-DD لاتينياً');
  if (!Array.isArray(stats.platforms)) errors.push('stats.platforms يجب أن يكون مصفوفة');
  if (Array.isArray(stats.milestones)) {
    stats.milestones.forEach((m, i) => {
      const at = `stats.milestones[${i}]`;
      if (typeof m.label !== 'string') errors.push(`${at}: label مطلوب`);
      if (typeof m.date !== 'string') errors.push(`${at}: date مطلوب`);
      else if (!YM_DATE.test(m.date) && !/^(التالية|next)$/i.test(m.date)) warn.push(`${at}: date="${m.date}" ليس YYYY-MM لاتينياً — يُعرض كما هو`);
    });
  }
} else if (stats !== null) {
  errors.push('stats.json: يجب أن يكون كائناً');
}

warn.forEach((w) => console.warn('⚠ ' + w));
if (errors.length > 0) {
  console.error('✗ أخطاء في البيانات:');
  errors.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
console.log(`✓ البيانات صحيحة — ${reels?.length ?? 0} ريلز · ${episodes?.length ?? 0} حلقة · إحصائيات سليمة${warn.length ? ` (${warn.length} تنبيه)` : ''}`);
