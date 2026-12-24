#!/usr/bin/env node
/**
 * توليد og.png (1200×630) بهوية «سماء وحبر» الفاتحة — يُشغَّل بـ npm run og
 * النص لاتيني داخل الصورة (العربية قد لا تُشكَّل في بيئات بلا Pango عربي)
 */
import sharp from 'sharp';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="wash" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F7F8F6"/>
      <stop offset="1" stop-color="#DCECF6"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#wash)"/>
  <!-- حقل هندسي -->
  <rect x="780" y="115" width="400" height="400" fill="none" stroke="#B9D9EC" stroke-width="2"/>
  <rect x="850" y="185" width="260" height="260" fill="none" stroke="#B9D9EC" stroke-width="2" transform="rotate(45 980 315)"/>
  <!-- المونوجرام -->
  <rect x="880" y="215" width="200" height="200" fill="none" stroke="#172B3A" stroke-width="6"/>
  <rect x="880" y="215" width="200" height="200" fill="none" stroke="#172B3A" stroke-width="6" transform="rotate(45 980 315)"/>
  <text x="980" y="320" text-anchor="middle" dominant-baseline="central" font-family="Tahoma, sans-serif" font-weight="700" font-size="86" fill="#B89A62">9</text>
  <!-- الطباعة -->
  <text x="90" y="215" font-family="Tahoma, sans-serif" font-weight="500" font-size="26" letter-spacing="8" fill="#B89A62">OFFICIAL PAGE — TLEMCEN, DZ</text>
  <text x="86" y="330" font-family="Tahoma, sans-serif" font-weight="700" font-size="110" fill="#172B3A">KAREEM</text>
  <text x="90" y="420" font-family="Tahoma, sans-serif" font-weight="700" font-size="72" fill="#7FAEC9">9.bvj</text>
  <rect x="90" y="460" width="340" height="3" fill="#B89A62"/>
  <text x="90" y="520" font-family="Tahoma, sans-serif" font-weight="500" font-size="30" fill="#526675">Quranic clips — Clipping &amp; editing</text>
</svg>`;

await sharp(Buffer.from(svg)).png({ quality: 92 }).toFile('public/og.png');
const meta = await sharp('public/og.png').metadata();
console.log(`✓ og.png — ${meta.width}×${meta.height} — ${Math.round(meta.size / 1024)} KB`);
