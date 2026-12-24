#!/usr/bin/env node
/**
 * جناح اختبارات 9.bvj — يُشغَّل بـ npm test (يتطلب dist مبنياً — يبنيه تلقائياً)
 * يغطي: المسارات · وحدة التحكم · الأرقام اللاتينية · الروابط الثنائية · الفلاتر ·
 *        نموذج التواصل · التحديث الحي · صلاحيات الأدمن · حالة بدون JS · إمكانية الوصول
 * النتائج تُطبع فعلياً — لا ادعاء بلا تشغيل.
 */
import { JSDOM, VirtualConsole } from 'jsdom';
import { build } from 'esbuild';
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = 4399;
const BASE = `http://localhost:${PORT}`;
let pass = 0;
let fail = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} - ${name}${extra ? `  (${extra})` : ''}`);
  ok ? pass++ : fail++;
};

// ── 0) البناء ──
console.log('── البناء ──');
try {
  execSync('npm run build', { stdio: 'pipe' });
  check('npm run build ينجح (بيانات + بناء + بوابة أرقام لاتينية)', true);
} catch (e) {
  check('npm run build ينجح', false, String(e.stdout ?? '').slice(-300));
  process.exit(1);
}

// ── 1) خادم preview ──
const server = spawn('npx', ['astro', 'preview', '--host', '127.0.0.1', '--port', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 3000));

const ROUTES = ['/', '/reels/', '/episodes/', '/about/', '/stats/', '/hire/', '/admin/', '/admin/login/', '/en/', '/en/reels/', '/en/episodes/', '/en/about/', '/en/stats/', '/en/hire/', '/favicon.svg', '/manifest.webmanifest', '/og.png', '/robots.txt', '/sitemap.xml', '/404.html'];
console.log('── المسارات ──');
for (const r of ROUTES) {
  try {
    const res = await fetch(BASE + r);
    check(`200 ${r}`, res.status === 200, String(res.status));
  } catch (e) {
    check(`200 ${r}`, false, e.message);
  }
}

// ── أدوات jsdom ──
const IO = `class IOStub{constructor(cb){this.cb=cb}observe(el){setTimeout(()=>this.cb([{isIntersecting:true,target:el}],this),5)}unobserve(){}disconnect(){}}window.IntersectionObserver=IOStub;`;
async function bundleClassic(srcPath) {
  const result = await build({ entryPoints: ['dist' + srcPath], bundle: true, format: 'iife', write: false, minify: false });
  return result.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
}
async function loadPage(pathname, extraHead = '') {
  const res = await fetch(BASE + pathname);
  let html = await res.text();
  const srcs = [...html.matchAll(/<script type="module" src="([^"]+)"><\/script>/g)].map((m) => m[1]);
  let bundles = '';
  for (const s of srcs) bundles += `<script>${await bundleClassic(s)}</script>`;
  html = html.replace(/<script type="module"[^>]*>[\s\S]*?<\/script>/g, '');
  html = html.replace(/<script type="module">/g, '<script>');
  html = html.replace('<head>', '<head><script>' + IO + extraHead + '</script>');
  html = html.replace('</body>', bundles + '</body>');
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => errors.push(e.message.slice(0, 160)));
  vc.on('error', (...a) => errors.push(a.join(' ').slice(0, 160)));
  const dom = new JSDOM(html, { url: BASE + pathname, runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc });
  await new Promise((r) => setTimeout(r, 1600));
  return { dom, errors };
}

// ── 2) وحدة التحكم على كل الصفحات (بلا Supabase — قيم احتياطية) ──
console.log('── المتصفح: تنفيذ فعلي للسكربتات ──');
for (const r of ['/', '/reels/', '/episodes/', '/about/', '/stats/', '/hire/', '/admin/', '/admin/login/', '/en/', '/en/reels/', '/en/episodes/', '/en/about/', '/en/stats/', '/en/hire/']) {
  const { dom, errors } = await loadPage(r);
  // /admin/ بلا جلسة يحوّل تلقائياً لصفحة الدخول — رسالة jsdom عن التنقل المتوقع ليست خطأ موقع
  const meaningful = r === '/admin/'
    ? errors.filter((e) => !e.includes('navigation to another Document'))
    : errors;
  check(`بلا أخطاء Console: ${r}`, meaningful.length === 0, meaningful.join(' | '));
  if (r === '/admin/') {
    check('الأدمن: بلا جلسة → إعادة توجيه لصفحة الدخول', errors.some((e) => e.includes('navigation to another Document')));
  }
  dom.window.close();
}

// ── 3) الأرقام اللاتينية + بنية المحتوى ──
console.log('── المحتوى والأرقام ──');
const arIndic = /[\u0660-\u0669\u06F0-\u06F9]/;
{
  const { dom } = await loadPage('/');
  const doc = dom.window.document;
  const counts = [...doc.querySelectorAll('[data-count]')].map((e) => e.textContent.trim());
  check('الرئيسية: العدّادات نهائية ولاتينية', counts.length === 4 && counts.every((c) => !arIndic.test(c)) && counts.includes('84,294'), JSON.stringify(counts));
  check('الرئيسية: الآية بخط أميري', doc.body.textContent.includes('الذاريات: 55'));
  check('الرئيسية: الوصف الرسمي', doc.body.textContent.includes('أجمع لكم أحلى اللحظات'));
  check('الرئيسية: الأكثر مشاهدة 3 أعمال حقيقية', doc.body.textContent.includes('سورة الملك') && doc.body.textContent.includes('144,170'));
  check('الرئيسية: data-live للعدّادات', ['igFollowers', 'reach', 'topViews', 'posts'].every((k) => doc.querySelector(`[data-live="${k}"]`)));
  dom.window.close();
}
{
  const { dom } = await loadPage('/reels/');
  const doc = dom.window.document;
  const grid = doc.getElementById('reel-grid');
  const scores = () => [...grid.querySelectorAll('[data-card]')].map((c) => Number(c.dataset.score));
  check('الريلز: 12 بطاقة من البيانات الحقيقية', grid.querySelectorAll('[data-card]').length === 12);
  check('الريلز: المخفية (-1) في النهاية', scores().at(-1) === -1 && scores()[0] === 144170);
  doc.querySelector('[data-filter="new"]').click();
  await new Promise((r) => setTimeout(r, 100));
  const dates = [...grid.querySelectorAll('[data-card]')].map((c) => Number(c.dataset.date));
  check('الريلز: فلتر الأحدث يرتب تنازلياً', dates.every((d, i, a) => i === 0 || a[i - 1] >= d));
  check('الريلز: المشاهدات المخفية تُعرض —', doc.body.textContent.includes('—'));
  check('الريلز: رابط حلقة #ep-11 موجود', !!doc.querySelector('a[href="/episodes#ep-11"], a[href$="episodes#ep-11"]'));
  dom.window.close();
}
{
  const { dom } = await loadPage('/episodes/');
  const doc = dom.window.document;
  check('الحلقات: مرساة #ep-11 موجودة', !!doc.getElementById('ep-11'));
  check('الحلقات: مرساة ep-ملك موجودة', !!doc.getElementById('ep-ملك'));
  check('الحلقات: زر YouTube مخفي قبل إضافة الرابط', [...doc.querySelectorAll('[data-ep-yt]')].every((a) => a.classList.contains('hidden')));
  check('الحلقات: البلاي ليست مخفي قبل إضافة الرابط', doc.getElementById('playlist-bar').classList.contains('hidden'));
  check('الحلقات: ريلزات مرتبطة تحت الحلقة', doc.querySelectorAll('[data-ep-row]').length === 6);
  dom.window.close();
}
{
  const { dom } = await loadPage('/about/');
  const doc = dom.window.document;
  const t = doc.body.textContent;
  check('عني: القصة المرجعية كاملة', t.includes('بدأت من الصفر') && t.includes('وهداني الله'));
  check('عني: تواريخ لاتينية 2025-03', t.includes('2025-03'));
  const forbidden = ['أغاني', 'اغاني', 'أغنية', 'موسيقى', 'أناشيد', 'ترتيل', 'نفيس'];
  check('عني: لا محتوى سابق ولا شركاء', !forbidden.some((w) => t.includes(w)));
  check('عني: الخدمات الثلاث', t.includes('كليبينغ') && t.includes('مونتاج') && t.includes('صناعة المحتوى'));
  dom.window.close();
}
{
  const { dom } = await loadPage('/stats/');
  const doc = dom.window.document;
  const giant = [...doc.querySelectorAll('[data-count]')].map((e) => e.textContent.trim());
  check('أرقامي: 4 أرقام عملاقة لاتينية', giant.length === 4 && giant.every((c) => !arIndic.test(c)), JSON.stringify(giant));
  check('أرقامي: توضيح مجموع الحسابات لا الأشخاص', doc.body.textContent.includes('حسابات، لا أشخاص فريدون'));
  check('أرقامي: معدل التفاعل 3.8%', doc.body.textContent.includes('3.8%'));
  check('أرقامي: آخر تحديث لاتيني 2026-12-24', doc.body.textContent.includes('2026-12-24'));
  check('أرقامي: data-live للمنصات والتاريخ والتفاعل', ['igFollowers', 'ttFollowers', 'reach', 'topViews', 'updated', 'er'].every((k) => doc.querySelector(`[data-live="${k}"]`)));
  dom.window.close();
}
{
  const { dom } = await loadPage('/en/');
  const doc = dom.window.document;
  check('EN: LTR وترجمة كاملة', doc.documentElement.dir === 'ltr' && doc.body.textContent.includes('Official page'));
  dom.window.close();
}

// ── 4) بدون JS: المحتوى مرئي ──
console.log('── بدون JavaScript ──');
{
  const html = fs.readFileSync('dist/index.html', 'utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g, '');
  const dom = new JSDOM(html);
  const doc = dom.window.document;
  check('بلا JS: لا كلاس js (المحتوى غير مخفي)', !doc.documentElement.classList.contains('js'));
  check('بلا JS: قيم العدّادات مكتوبة في HTML', doc.body.textContent.includes('84,294') && doc.body.textContent.includes('144,170'));
  const reels = new JSDOM(fs.readFileSync('dist/reels/index.html', 'utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g, ''));
  check('بلا JS: 12 بطاقة ريلز في HTML', reels.window.document.querySelectorAll('article').length === 12);
  const eps = new JSDOM(fs.readFileSync('dist/episodes/index.html', 'utf8').replace(/<script[^>]*>[\s\S]*?<\/script>/g, ''));
  check('بلا JS: الحلقات الست بمراسيها', eps.window.document.querySelectorAll('[data-ep-row]').length === 6);
}

// ── 5) نموذج التواصل: honeypot + تحقق + نجاح عربي ──
console.log('── نموذج التواصل ──');
{
  const MOCK = `
  (function(){
    window.__inserted = [];
    window.Response = class Response { constructor(body, init){ this._body = body; this.status = (init&&init.status)||200; this.ok = this.status<300; this.headers = new Map(Object.entries((init&&init.headers)||{})); } async json(){ return JSON.parse(this._body); } async text(){ return this._body; } };
    window.fetch = async (url, opts) => {
      const u = String(url && url.url ? url.url : url);
      if (u.includes('/rest/v1/leads') && (opts&&opts.method)==='POST') { window.__inserted.push(JSON.parse(opts.body)); return new Response('', { status:201 }); }
      return new Response('[]', { status:200, headers:{'content-type':'application/json'} });
    };
  })();`;
  const { dom } = await loadPage('/hire/', MOCK);
  const doc = dom.window.document;
  const form = doc.getElementById('hire-form');
  check('hire: الحقول الخمسة + honeypot', ['name', 'contact', 'source', 'budget', 'message', 'company'].every((f) => form.querySelector(`[name="${f}"]`)));
  // تحقق: حقول فارغة → رسالة عربية بلا إدراج
  form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 300));
  check('hire: التحقق يرفض الفارغ برسالة عربية', dom.window.__inserted.length === 0 && doc.getElementById('hire-status').textContent.length > 0);
  // إرسال صحيح
  form.querySelector('[name="name"]').value = 'أحمد';
  form.querySelector('[name="contact"]').value = 'a@b.dz';
  form.querySelector('[name="message"]').value = 'أريد كليبينغ لقناتي';
  form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 500));
  check('hire: إدراج صحيح + رسالة نجاح عربية', dom.window.__inserted.length === 1 && doc.getElementById('hire-status').textContent.includes('وصل عرضك'));
  // honeypot
  form.querySelector('[name="name"]').value = 'سبام';
  form.querySelector('[name="contact"]').value = 'spam@x.com';
  form.querySelector('[name="message"]').value = 'رسالة سبام طويلة بما يكفي';
  form.querySelector('[name="company"]').value = 'bot';
  form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 300));
  check('hire: honeypot يمنع الإدراج', dom.window.__inserted.length === 1);
  dom.window.close();
}

// ── 6) التحديث الحي من Supabase ──
console.log('── التحديث الحي ──');
{
  const MOCK = `
  (function(){
    window.Response = class Response { constructor(body, init){ this._body = body; this.status = (init&&init.status)||200; this.ok = this.status<300; this.headers = new Map(Object.entries((init&&init.headers)||{})); } async json(){ return JSON.parse(this._body); } async text(){ return this._body; } };
    window.fetch = async (url) => {
      const u = String(url && url.url ? url.url : url);
      if (u.includes('/rest/v1/settings')) return new Response(JSON.stringify([{ value: { igFollowers: 90500, ttFollowers: 31000, reach: 121500, topViews: 150000, posts: 40, er: 4.2, updated: '2026-12-25' } }]), { status:200, headers:{'content-type':'application/json'} });
      if (u.includes('/rest/v1/episodes')) return new Response(JSON.stringify([{ num: '11', youtube: 'https://youtu.be/dQw4w9WgXcQ', type: 'episode' }, { num: 'playlist', youtube: 'https://youtube.com/playlist?list=PLx', type: 'playlist' }]), { status:200, headers:{'content-type':'application/json'} });
      return new Response('[]', { status:200, headers:{'content-type':'application/json'} });
    };
  })();`;
  const { dom } = await loadPage('/stats/', MOCK);
  const vals = [...dom.window.document.querySelectorAll('[data-live]')].map((e) => [e.dataset.live, e.textContent.trim()]);
  const has = (k, v) => vals.some(([kk, vv]) => kk === k && vv === v);
  check('حي: igFollowers → 90,500', has('igFollowers', '90,500'));
  check('حي: ttFollowers → 31,000', has('ttFollowers', '31,000'));
  check('حي: reach → 121,500', has('reach', '121,500'));
  check('حي: topViews → 150,000', has('topViews', '150,000'));
  check('حي: er → 4.2%', has('er', '4.2%'));
  check('حي: updated → 2026-12-25', has('updated', '2026-12-25'));
  dom.window.close();

  const ep = await loadPage('/episodes/', MOCK);
  const d2 = ep.dom.window.document;
  check('حي: زر YouTube يظهر للحلقة 11', !d2.querySelector('[data-ep-row="11"] [data-ep-yt]').classList.contains('hidden'));
  check('حي: شريط البلاي ليست يظهر', !d2.getElementById('playlist-bar').classList.contains('hidden'));
  ep.dom.window.close();
}

// ── 7) صلاحيات الأدمن: غير الأدمن يُمنع ──
console.log('── صلاحيات الأدمن ──');
{
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: 'u1', email: 'user@test.dz', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, aud: 'authenticated' }) + '.sig';
  const MOCK = `
  (function(){
    window.Response = class Response { constructor(body, init){ this._body = body; this.status = (init&&init.status)||200; this.ok = this.status<300; this.headers = new Map(Object.entries((init&&init.headers)||{})); } async json(){ return JSON.parse(this._body); } async text(){ return this._body; } };
    const sess = { access_token: '${jwt}', refresh_token:'r', expires_at: ${Math.floor(Date.now() / 1000) + 3600}, expires_in: 3600, token_type:'bearer', user: { id:'u1', email:'user@test.dz', aud:'authenticated', role:'authenticated' } };
    window.localStorage.setItem('sb-yqmeneokwgwivjaawpsq-auth-token', JSON.stringify(sess));
    window.fetch = async (url) => {
      const u = String(url && url.url ? url.url : url);
      if (u.includes('/auth/v1/user')) return new Response(JSON.stringify(sess.user), { status:200, headers:{'content-type':'application/json'} });
      // is_admin ترجع false — مستخدم عادي ليس أدمن
      if (u.includes('/rest/v1/rpc/is_admin')) return new Response('false', { status:200, headers:{'content-type':'application/json'} });
      return new Response('[]', { status:200, headers:{'content-type':'application/json'} });
    };
  })();`;
  const { dom } = await loadPage('/admin/', MOCK);
  const doc = dom.window.document;
  await new Promise((r) => setTimeout(r, 500));
  const gate = doc.getElementById('admin-gate');
  const panel = doc.getElementById('admin-panel');
  check('أدمن: مستخدم مسجّل لكنه ليس أدمن → يُمنع', panel.classList.contains('hidden') && gate.textContent.includes('صلاحيات الإدارة'), gate.textContent.slice(0, 60));
  dom.window.close();
}
{
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const jwt = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: 'u1', email: 'admin@test.dz', role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600, aud: 'authenticated' }) + '.sig';
  const leadsJson = JSON.stringify([{ id: 'L1', name: 'شركة النور', contact: 'info@noor.dz', source: 'IG', budget: '300$', message: 'نحتاج كليبينغ شهرياً', status: 'new', created_at: '2026-12-23T10:00:00Z' }]);
  const reelsJson = JSON.stringify([{ id: '32', sc: 'DhLpzwAo5lr', ep: 'ملك', title: 'سورة الملك', date: '2026-12-20', likes: 42824, views: 144170, dur: '52', featured: true, crown: true, cover: null, show_likes: true, show_views: true }]);
  const MOCK = `
  (function(){
    window.__saved = [];
    window.Response = class Response { constructor(body, init){ this._body = body; this.status = (init&&init.status)||200; this.ok = this.status<300; this.headers = new Map(Object.entries((init&&init.headers)||{})); } async json(){ return JSON.parse(this._body); } async text(){ return this._body; } };
    const sess = { access_token: '${jwt}', refresh_token:'r', expires_at: ${Math.floor(Date.now() / 1000) + 3600}, expires_in: 3600, token_type:'bearer', user: { id:'u1', email:'admin@test.dz', aud:'authenticated', role:'authenticated' } };
    window.localStorage.setItem('sb-yqmeneokwgwivjaawpsq-auth-token', JSON.stringify(sess));
    const LEADS = ${JSON.stringify(leadsJson)};
    const REELS = ${JSON.stringify(reelsJson)};
    window.fetch = async (url, opts) => {
      const u = String(url && url.url ? url.url : url);
      const method = (opts&&opts.method)||'GET';
      if (u.includes('/auth/v1/user')) return new Response(JSON.stringify(sess.user), { status:200, headers:{'content-type':'application/json'} });
      if (u.includes('/rest/v1/rpc/is_admin')) return new Response('true', { status:200, headers:{'content-type':'application/json'} });
      if (u.includes('/rest/v1/leads') && method==='GET') return new Response(LEADS, { status:200, headers:{'content-type':'application/json'} });
      if (u.includes('/rest/v1/leads') && method==='PATCH') { window.__saved.push({type:'lead-status', body: opts.body}); return new Response('[]', { status:200 }); }
      if (u.includes('/rest/v1/settings') && method!=='GET') { window.__saved.push({type:'settings', body: opts.body}); return new Response('[]', { status:201 }); }
      if (u.includes('/rest/v1/settings')) return new Response('[]', { status:200, headers:{'content-type':'application/json'} });
      if (u.includes('/rest/v1/episodes') && method!=='GET') { window.__saved.push({type:'episodes', method, body: opts.body}); return new Response('[]', { status:201 }); }
      if (u.includes('/rest/v1/episodes')) return new Response('[]', { status:200, headers:{'content-type':'application/json'} });
      if (u.includes('/rest/v1/reels') && method!=='GET') { window.__saved.push({type:'reels', method, body: opts&&opts.body}); return new Response('[]', { status:201 }); }
      if (u.includes('/rest/v1/reels')) return new Response(REELS, { status:200, headers:{'content-type':'application/json'} });
      return new Response('[]', { status:200, headers:{'content-type':'application/json'} });
    };
  })();`;
  const { dom } = await loadPage('/admin/', MOCK);
  const doc = dom.window.document;
  await new Promise((r) => setTimeout(r, 500));
  check('أدمن: لوحة تظهر لمن is_admin=true', !doc.getElementById('admin-panel').classList.contains('hidden'));
  check('أدمن: العرض يظهر في الصندوق', !!doc.querySelector('[data-id="L1"]'));
  // تغيير حالة عرض
  const sel = doc.querySelector('select[data-status]');
  sel.value = 'accepted';
  sel.dispatchEvent(new dom.window.Event('change'));
  await new Promise((r) => setTimeout(r, 300));
  check('أدمن: تحديث حالة العرض يُحفظ', dom.window.__saved.some((s) => s.type === 'lead-status' && s.body.includes('accepted')));
  // حفظ الأرقام (مع معدل التفاعل)
  doc.querySelector('[data-tab="stats"]').click();
  doc.querySelector('[data-stat="igFollowers"]').value = '90000';
  doc.querySelector('[data-stat="er"]').value = '4.5';
  doc.getElementById('save-stats').click();
  await new Promise((r) => setTimeout(r, 300));
  const st = dom.window.__saved.find((s) => s.type === 'settings');
  check('أدمن: حفظ الأرقام يشمل معدل التفاعل', !!st && st.body.includes('90000') && st.body.includes('4.5'));
  // رابط حلقة + حذف
  doc.querySelector('[data-tab="episodes"]').click();
  doc.getElementById('ep-select').value = '11';
  doc.getElementById('ep-url').value = 'https://youtu.be/dQw4w9WgXcQ';
  doc.getElementById('save-ep').click();
  await new Promise((r) => setTimeout(r, 300));
  check('أدمن: حفظ رابط يوتيوب للحلقة', dom.window.__saved.some((s) => s.type === 'episodes' && s.body.includes('dQw4w9WgXcQ')));
  doc.getElementById('del-ep').click();
  await new Promise((r) => setTimeout(r, 300));
  check('أدمن: حذف رابط الحلقة', dom.window.__saved.some((s) => s.type === 'episodes' && s.body.includes('"youtube":""')));
  // إدارة الريلز
  doc.querySelector('[data-tab="reels"]').click();
  await new Promise((r) => setTimeout(r, 300));
  check('أدمن: قائمة الريلز تُعرض من القاعدة', doc.getElementById('reels-list').textContent.includes('سورة الملك'));
  doc.getElementById('reel-new').click();
  const form = doc.getElementById('reel-form');
  form.querySelector('[name="title"]').value = 'ريلز تجريبي';
  form.querySelector('[name="date"]').value = '2026-12-25';
  form.querySelector('[name="likes"]').value = '10';
  form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  await new Promise((r) => setTimeout(r, 300));
  check('أدمن: إضافة ريلز تُحفظ في القاعدة', dom.window.__saved.some((s) => s.type === 'reels' && s.method === 'POST' && String(s.body).includes('ريلز تجريبي')));
  dom.window.close();
}

// ── 8) إمكانية الوصول الثابتة ──
console.log('── إمكانية الوصول ──');
{
  let issues = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.html')) {
        const t = fs.readFileSync(p, 'utf8');
        if (!/<title>[^<]+<\/title>/.test(t)) issues.push(`${p}: بلا title`);
        if (!/lang="(ar|en)"/.test(t)) issues.push(`${p}: بلا lang`);
        if (/<img (?!.*alt=)/.test(t)) issues.push(`${p}: صورة بلا alt`);
        if (!/rel="canonical"/.test(t) && !p.includes('404')) issues.push(`${p}: بلا canonical`);
      }
    }
  };
  walk('dist');
  check('A11Y: عناوين ولغات وبدائل صور وcanonical في كل الصفحات', issues.length === 0, issues.join(' | '));
}

server.kill();
console.log(`\n══════════════════════════════`);
console.log(`النتيجة النهائية: ${pass} ناجح · ${fail} فاشل`);
console.log(`══════════════════════════════`);
process.exit(fail === 0 ? 0 : 1);
