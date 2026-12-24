#!/usr/bin/env node
/**
 * بوابة الأرقام اللاتينية — تفشل البناء كله إذا ظهر أي رقم عربي-هندي
 * ٠١٢٣٤٥٦٧٨٩ في HTML المبني أو في مصادر النصوص والترجمات.
 * تُشغَّل ضمن npm run build بعد astro build.
 */
import fs from 'node:fs';
import path from 'node:path';

const ARABIC_INDIC = /[\u0660-\u0669\u06F0-\u06F9]/;

let failures = [];

function scanDir(dir, exts, label) {
  if (!fs.existsSync(dir)) {
    failures.push(`${label}: المجلد غير موجود ${dir}`);
    return 0;
  }
  let scanned = 0;
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) {
        if (['node_modules', '.astro', 'out', 'fonts'].includes(entry.name)) continue;
        walk(p);
      } else if (exts.some((e) => entry.name.endsWith(e))) {
        scanned++;
        const text = fs.readFileSync(p, 'utf8');
        const m = text.match(ARABIC_INDIC);
        if (m) failures.push(`${label}: ${p} — وجد محرفاً عربياً-هندياً: ${m[0]}`);
      }
    }
  };
  walk(dir);
  return scanned;
}

const distCount = scanDir('dist', ['.html', '.js', '.css', '.svg', '.webmanifest'], 'HTML المبني');
const srcCount = scanDir('src', ['.astro', '.ts', '.json', '.css'], 'مصادر النصوص');
const pubCount = scanDir('public', ['.svg', '.webmanifest', '.xml', '.txt'], 'الملفات العامة');

if (failures.length > 0) {
  console.error('✗ فشل فحص الأرقام اللاتينية:');
  failures.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}
console.log(`✓ فحص الأرقام اللاتينية نظيف — ${distCount + srcCount + pubCount} ملفاً (مبني + مصادر + عامة) — صفر محارف عربية-هندية`);
