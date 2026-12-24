#!/usr/bin/env node
/**
 * مولّد ستوريات 9.bvj — 1080×1920 (Instagram Stories)
 * -------------------------------------------------------
 * الاستخدام:
 *   1) عدّل الأسئلة في content.json
 *   2) node stories/make-stories.mjs
 *   3) الصور الجاهزة في stories/out/
 *
 * التصميم: هوية «نور وذهب» — بسيط وهادئ بلا خربشات (docs/DESIGN.md)
 * لا إيموجي (تظهر مربعات) — علامات ✓ ✗ مرسومة كمسارات SVG.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'out');
const FONTS = path.join(__dirname, 'fonts');

// ── الخطوط: نضمن وجودها في مسار fontconfig ──────────────────
const fontDir = path.join(os.homedir(), '.fonts');
fs.mkdirSync(fontDir, { recursive: true });
for (const f of fs.readdirSync(FONTS)) {
  const dest = path.join(fontDir, f);
  if (!fs.existsSync(dest)) fs.copyFileSync(path.join(FONTS, f), dest);
}

// ── الأبعاد والسلامة (Safe Zones) ────────────────────────────
const W = 1080;
const H = 1920;
const CX = W / 2;

// ── الثيمات ──────────────────────────────────────────────────
const THEMES = {
  dark: {
    bg: '#0a0a0c',
    text: '#efe9db',
    muted: '#9a9488',
    gold: '#c9a24b',
    goldSoft: '#e8c97a',
    card: '#131317',
    stroke: 'rgba(201,162,75,0.30)',
    watermark: 0.03,
  },
  light: {
    bg: '#efe9db',
    text: '#141416',
    muted: '#6b665c',
    gold: '#9a7b2e',
    goldSoft: '#b8963f',
    card: '#fdfcf8',
    stroke: 'rgba(20,20,22,0.16)',
    watermark: 0.045,
  },
};

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** نقش النجمة الثمانية (مونوجرام الموقع) */
function monogram(cx, cy, size, color, opacity = 1) {
  const h = size / 2;
  return `
  <g transform="translate(${cx},${cy})" opacity="${opacity}">
    <rect x="${-h}" y="${-h}" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="${Math.max(2, size / 18)}"/>
    <rect x="${-h}" y="${-h}" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="${Math.max(2, size / 18)}" transform="rotate(45)"/>
    <text x="0" y="${size * 0.06}" text-anchor="middle" dominant-baseline="central"
      font-family="Tajawal" font-weight="800" font-size="${size * 0.62}" fill="${color}">٩</text>
  </g>`;
}

/** علامة صح ✓ */
function checkIcon(cx, cy, color, s = 1) {
  return `<polyline points="${cx - 16 * s},${cy} ${cx - 5 * s},${cy + 12 * s} ${cx + 16 * s},${cy - 13 * s}"
    fill="none" stroke="${color}" stroke-width="${6 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
/** علامة خطأ ✗ */
function crossIcon(cx, cy, color, s = 1) {
  return `<g stroke="${color}" stroke-width="${6 * s}" stroke-linecap="round">
    <line x1="${cx - 12 * s}" y1="${cy - 12 * s}" x2="${cx + 12 * s}" y2="${cy + 12 * s}"/>
    <line x1="${cx + 12 * s}" y1="${cy - 12 * s}" x2="${cx - 12 * s}" y2="${cy + 12 * s}"/>
  </g>`;
}

/** شريحة العنوان العلوية */
function chip(label, t) {
  const w = label.length * 21 + 70;
  const y = 300;
  return `
  <g>
    <rect x="${CX - w / 2}" y="${y - 38}" width="${w}" height="76" rx="38"
      fill="none" stroke="${t.gold}" stroke-width="2"/>
    <text x="${CX}" y="${y + 12}" text-anchor="middle" direction="rtl"
      font-family="Tajawal" font-weight="bold" font-size="36" fill="${t.gold}">${esc(label)}</text>
  </g>`;
}

/** سطر CTA + خطوط زخرفية رفيعة (تتناسب مع عرض النص — لا تخترق أبداً) */
function cta(text, t) {
  const y = 1500;
  // تقدير نصف عرض النص العربي عند 38px (~17px/حرف) مع هامش أمان
  const half = Math.min(430, text.length * 9 + 34);
  const gapIn = 34;
  const lineLen = 120;
  const x1r = CX + half + gapIn;
  const x1l = CX - half - gapIn;
  // خطوط زخرفية فقط إذا اتسع داخل الإطار (بلا قصّ)
  const fits = x1l - lineLen >= 60;
  const lines = fits
    ? `<line x1="${x1l - lineLen}" y1="${y - 12}" x2="${x1l}" y2="${y - 12}" stroke="${t.gold}" stroke-width="1.5" opacity="0.7"/>
    <line x1="${x1r}" y1="${y - 12}" x2="${x1r + lineLen}" y2="${y - 12}" stroke="${t.gold}" stroke-width="1.5" opacity="0.7"/>`
    : '';
  return `
  <g>
    ${lines}
    <text x="${CX}" y="${y}" text-anchor="middle" direction="rtl"
      font-family="Tajawal" font-weight="bold" font-size="38" fill="${t.gold}">${esc(text)}</text>
  </g>`;
}

/** التذييل: خط + مونوجرام + @9.bvj */
function footer(t) {
  return `
  <g>
    <line x1="${CX - 200}" y1="1650" x2="${CX + 200}" y2="1650" stroke="${t.gold}" stroke-width="1" opacity="0.5"/>
    ${monogram(CX, 1730, 64, t.gold, 0.95)}
    <text x="${CX}" y="1820" text-anchor="middle"
      font-family="Tajawal" font-weight="bold" font-size="34" letter-spacing="6" fill="${t.muted}">@9.bvj</text>
  </g>`;
}

/** العناوين متعددة الأسطر */
function questionLines(lines, t, { size = 78, y = 560, gap = 112, family = 'Tajawal', weight = 800, fill }) {
  return lines
    .map(
      (l, i) => `<text x="${CX}" y="${y + i * gap}" text-anchor="middle" direction="rtl"
        font-family="${family}" font-weight="${weight}" font-size="${size}"
        fill="${fill ?? t.text}">${esc(l)}</text>`
    )
    .join('\n');
}

// ── بطاقات الخيارات حسب النوع ────────────────────────────────
function optionsBlock(story, t) {
  const letters = ['أ', 'ب', 'ج'];
  const { type, options = [] } = story;

  if (type === 'tf') {
    // بطاقتان: «صح» يمين (بداية القراءة RTL) — «خطأ» يسار
    const cw = 390;
    const ch = 230;
    const y = 930;
    const rightX = CX + 25; // يمين المركز
    const leftX = CX - 25 - cw;
    const card = (x, word, icon) => `
      <g>
        <rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="18"
          fill="${t.card}" stroke="${t.stroke}" stroke-width="2"/>
        ${icon}
        <text x="${x + cw / 2}" y="${y + 158}" text-anchor="middle" direction="rtl"
          font-family="Tajawal" font-weight="800" font-size="62" fill="${t.text}">${esc(word)}</text>
      </g>`;
    return (
      card(rightX, options[0] ?? 'صح', checkIcon(rightX + cw / 2, y + 78, t.gold, 1.4)) +
      card(leftX, options[1] ?? 'خطأ', crossIcon(leftX + cw / 2, y + 78, t.gold, 1.4))
    );
  }

  if (type === 'quiz' || type === 'complete') {
    const cw = 840;
    const ch = 140;
    const gap = 36;
    const startY = 860;
    const family = type === 'complete' ? 'Amiri' : 'Tajawal';
    const size = type === 'complete' ? 50 : 48;
    return options
      .map((opt, i) => {
        const y = startY + i * (ch + gap);
        return `
        <g>
          <rect x="${CX - cw / 2}" y="${y}" width="${cw}" height="${ch}" rx="16"
            fill="${t.card}" stroke="${t.stroke}" stroke-width="2"/>
          <circle cx="${CX + cw / 2 - 70}" cy="${y + ch / 2}" r="34"
            fill="none" stroke="${t.gold}" stroke-width="2"/>
          <text x="${CX + cw / 2 - 70}" y="${y + ch / 2 + 11}" text-anchor="middle"
            font-family="Tajawal" font-weight="bold" font-size="34" fill="${t.gold}">${letters[i]}</text>
          <text x="${CX - 40}" y="${y + ch / 2 + size * 0.36}" text-anchor="middle" direction="rtl"
            font-family="${family}" font-weight="${type === 'complete' ? 'bold' : 'bold'}" font-size="${size}"
            fill="${t.text}">${esc(opt)}</text>
        </g>`;
      })
      .join('\n');
  }

  if (type === 'choice') {
    const cw = 840;
    const ch = 190;
    const y1 = 870;
    const y2 = y1 + ch + 130;
    const card = (y, opt) => `
      <g>
        <rect x="${CX - cw / 2}" y="${y}" width="${cw}" height="${ch}" rx="18"
          fill="${t.card}" stroke="${t.stroke}" stroke-width="2"/>
        <text x="${CX}" y="${y + ch / 2 + 20}" text-anchor="middle" direction="rtl"
          font-family="Tajawal" font-weight="800" font-size="58" fill="${t.text}">${esc(opt)}</text>
      </g>`;
    const orY = y1 + ch + 65;
    return `
      ${card(y1, options[0] ?? '')}
      <g>
        <circle cx="${CX}" cy="${orY}" r="34" fill="${t.bg}" stroke="${t.gold}" stroke-width="2"/>
        <text x="${CX}" y="${orY + 11}" text-anchor="middle" direction="rtl"
          font-family="Tajawal" font-weight="bold" font-size="30" fill="${t.gold}">أو</text>
      </g>
      ${card(y2, options[1] ?? '')}`;
  }

  return ''; // prompt: بلا بطاقات
}

// ── بناء SVG لقصة واحدة ──────────────────────────────────────
function buildSVG(story) {
  const t = THEMES[story.theme] ?? THEMES.dark;

  // قالب كشف الإجابة — يُرسل بعد يوم من السؤال (يرجّع الجمهور)
  if (story.type === 'answer') {
    const joined = [...story.question, story.answer ?? ''].join('');
    const fam = joined.includes('﴿') ? 'Amiri' : 'Tajawal';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${t.bg}"/>
  <g opacity="${t.watermark}" transform="translate(${CX},1010)">
    <rect x="-550" y="-550" width="1100" height="1100" fill="none" stroke="${t.gold}" stroke-width="4" transform="rotate(45)"/>
  </g>
  ${chip(story.label, t)}
  ${questionLines(story.question, t, { size: 46, y: 570, gap: 68, weight: 'bold', fill: t.muted, family: fam })}
  <g>
    <circle cx="${CX}" cy="820" r="66" fill="none" stroke="${t.gold}" stroke-width="3"/>
    ${checkIcon(CX, 820, t.gold, 2.6)}
  </g>
  ${questionLines([story.answer ?? ''], t, { size: 78, y: 1060, gap: 100, weight: 800, fill: t.goldSoft, family: fam })}
  ${cta(story.cta, t)}
  ${footer(t)}
</svg>`;
  }

  // قالب الترحيب — أول ستوري: تشويق تفاعلي بعلامة استفهام ذهبية ضخمة
  if (story.type === 'teaser') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${t.bg}"/>
  <g opacity="${t.watermark}" transform="translate(${CX},1010)">
    <rect x="-550" y="-550" width="1100" height="1100" fill="none" stroke="${t.gold}" stroke-width="4" transform="rotate(45)"/>
  </g>
  ${chip(story.label, t)}
  ${questionLines(story.question, t, { size: 86, y: 620, gap: 126, weight: 800 })}
  <text x="${CX}" y="1170" text-anchor="middle" direction="rtl"
    font-family="Tajawal" font-weight="800" font-size="260" fill="${t.gold}" opacity="0.9">؟</text>
  ${cta(story.cta, t)}
  ${footer(t)}
</svg>`;
  }

  const isAyah = story.type === 'complete';

  const qSize = story.type === 'prompt' ? 86 : isAyah ? 84 : 78;
  const qY = story.type === 'prompt' ? 700 : 560;
  const qGap = story.type === 'prompt' ? 130 : isAyah ? 120 : 112;
  const qFill = isAyah ? t.goldSoft : t.text;
  const qFamily = isAyah ? 'Amiri' : 'Tajawal';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="${t.bg}"/>

  <!-- نقش خافت واحد فقط — معيّن مائل يعبر الزوايا (بلا خطوط أفقية) -->
  <g opacity="${t.watermark}" transform="translate(${CX},1010)">
    <rect x="-550" y="-550" width="1100" height="1100" fill="none" stroke="${t.gold}" stroke-width="4" transform="rotate(45)"/>
  </g>

  ${chip(story.label, t)}
  ${questionLines(story.question, t, { size: qSize, y: qY, gap: qGap, family: qFamily, weight: isAyah ? 'bold' : 800, fill: qFill })}
  ${optionsBlock(story, t)}
  ${cta(story.cta, t)}
  ${footer(t)}
</svg>`;
}

// ── التوليد ──────────────────────────────────────────────────
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'content.json'), 'utf8'));
fs.mkdirSync(OUT, { recursive: true });

let count = 0;
for (const story of data.stories) {
  const svg = buildSVG(story);
  const out = path.join(OUT, `${story.id}.png`);
  await sharp(Buffer.from(svg), { density: 96 })
    .resize(W, H)
    .png({ compressionLevel: 9 })
    .toFile(out);
  const kb = Math.round(fs.statSync(out).size / 1024);
  console.log(`✓ ${story.id}.png  (${kb} KB)`);
  count++;
}
console.log(`\nتم توليد ${count} ستوري في stories/out/`);
