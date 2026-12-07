/* طلابي — وسيط توليد «مذاكرتي» بالذكاء الاصطناعي
 * المفتاح بيبقى Secret في الـWorker (env.GEMINI_KEY) — عمره ما بيوصل للمتصفح.
 * الطلب لازم يكون بتوكن Firebase صالح من التطبيق، وفيه سقف لكل حساب ولكل التطبيق.
 */

const LIMITS = { user: 20, app: 300 };          // السقوفات اليومية
const MAX_TEXT = 20000;                          // أقصى طول لنص الدرس
const MAX_BODY = 40000;                          // أقصى حجم للطلب (بايت)
const ATTEMPT_TIMEOUT_MS = 60000; // مهلة المحاولة الواحدة قبل ما نروح للموديل البديل
const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const cors = corsFor(origin, env);

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (url.pathname === '/health') return json({ ok: true, model: env.MODEL || 'gemini-3.8-flash' }, 200, cors);
    if (url.pathname !== '/v1/lesson') return json({ error: 'not_found' }, 404, cors);
    if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors);

    /* ١) الدومين: بنقبل الطلب من صفحة التطبيق بس (حماية من المتصفحات التانية) */
    if (origin && env.ALLOWED_ORIGIN && origin !== env.ALLOWED_ORIGIN) {
      return json({ error: 'bad_origin' }, 403, cors);
    }

    /* ٢) الهوية: توكن Firebase بتاع المدرس */
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    let uid = '';
    if (token && env.DEV_TOKEN && token === env.DEV_TOKEN) uid = 'dev';
    else uid = await verifyFirebaseToken(token, env);
    if (!uid) return json({ error: 'unauthorized' }, 401, cors);

    /* ٣) المدخلات */
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: 'too_large' }, 413, cors);
    let body;
    try { body = JSON.parse(raw); } catch (e) { return json({ error: 'bad_json' }, 400, cors); }
    const text = String((body && body.text) || '').trim();
    const title = String((body && body.title) || '').trim().slice(0, 90);
    if (text.length < 120) return json({ error: 'text_too_short' }, 400, cors);
    if (text.length > MAX_TEXT) return json({ error: 'text_too_long' }, 413, cors);

    /* ٤) السقوفات اليومية */
    const day = new Date().toISOString().slice(0, 10);
    const stub = env.LIMITER.get(env.LIMITER.idFromName('global'));
    const q = await stub.fetch('https://do/take', {
      method: 'POST',
      body: JSON.stringify({ uid: uid, day: day })
    });
    const verdict = await q.json();
    if (!verdict.ok) {
      return json({ error: verdict.reason, user_left: 0 }, 429, cors);
    }

    /* ٥) Gemini */
    let data;
    try {
      data = await askGemini(env, title, text);
    } catch (e) {
      return json({ error: 'upstream', detail: String(e && e.message || e).slice(0, 200) }, 502, cors);
    }

    /* ٦) تحقق صارم قبل ما أي حاجة ترجع للصفحة */
    const out = normalize(data);
    if (!out || out.exam.items.length < 4) {
      return json({ error: 'weak_output', reason: 'الموديل رجّع أسئلة أقل من الحد أو مش مطابقة' }, 422, cors);
    }
    return json(out, 200, cors);
  }
};

/* ---------- سقف يومي: Durable Object (متاح على الخطة المجانية، SQLite) ---------- */
export class Limiter {
  constructor(state, env) { this.state = state; }
  async fetch(req) {
    const { uid, day } = await req.json();
    let d = await this.state.storage.get('day');
    if (!d || d.date !== day) d = { date: day, total: 0, users: {} };
    if (d.total >= LIMITS.app) return Response.json({ ok: false, reason: 'app_daily_cap' });
    const used = d.users[uid] || 0;
    if (used >= LIMITS.user) return Response.json({ ok: false, reason: 'user_daily_cap' });
    d.total += 1;
    d.users[uid] = used + 1;
    await this.state.storage.put('day', d);
    return Response.json({ ok: true, left: LIMITS.user - d.users[uid] });
  }
}

/* ---------- CORS ---------- */
function corsFor(origin, env) {
  const allow = env.ALLOWED_ORIGIN || '';
  const h = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
  if (allow && origin === allow) h['Access-Control-Allow-Origin'] = allow;
  return h;
}
function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), { status: status, headers: Object.assign({}, JSON_HEADERS, cors) });
}

/* ---------- التحقق من توكن Firebase (RS256 بمفاتيح جوجل العامة) ---------- */
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
async function jwks() {
  const cache = caches.default;
  const hit = await cache.match(JWKS_URL);
  if (hit) return hit.json();
  const r = await fetch(JWKS_URL);
  const body = await r.text();
  const res = new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=3600' } });
  await cache.put(JWKS_URL, res.clone());
  return JSON.parse(body);
}
function b64urlToBytes(s) {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64urlToJson(s) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));
}
async function verifyFirebaseToken(token, env) {
  if (!token || !env.FIREBASE_PROJECT) return '';
  const parts = token.split('.');
  if (parts.length !== 3) return '';
  let head, pay;
  try { head = b64urlToJson(parts[0]); pay = b64urlToJson(parts[1]); } catch (e) { return ''; }
  const proj = env.FIREBASE_PROJECT;
  if (pay.aud !== proj) return '';
  if (pay.iss !== 'https://securetoken.google.com/' + proj) return '';
  if (!pay.exp || pay.exp * 1000 <= Date.now()) return '';
  const keys = await jwks();
  const jwk = (keys.keys || []).filter(function (k) { return k.kid === head.kid; })[0];
  if (!jwk) return '';
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]),
    new TextEncoder().encode(parts[0] + '.' + parts[1])
  );
  return ok ? (pay.sub || pay.user_id || '') : '';
}

/* ---------- نداء Gemini ---------- */
const SCHEMA_HINT = `رجّع JSON بس بالشكل ده بالحرف، من غير أي كلام تاني:
{
 "exam": {
   "mcq": [{"q":"نص السؤال","options":["أ","ب","ج","د"],"answer":0,"kind":"def"}],
   "tf": [{"q":"جملة كاملة","a":true}]
 },
 "note": {
   "objectives": ["أن يتعرف الطالب على ..."],
   "terms": [{"t":"المصطلح","d":"تعريفه من الدرس"}],
   "summary": [{"h":"عنوان القسم","lines":["جملة كاملة من الدرس"]}],
   "numbers": ["جملة فيها رقم مهم"]
 },
 "hw": {
   "fill": [{"q":"جملة فيها فراغ ــــــ","answer":"الكلمة"}],
   "tf": [{"q":"جملة كاملة","a":false}],
   "sa": ["اشرح بإيجاز: ..."]
 }
}`;
const RULES = [
  'أنت مدرس مصري بتحضّر امتحان ومذكرة وواجب من نص درس المنهج اللي هيتبعتلك.',
  'ممنوع تكرر نفس الخيار أو نفس الجملة في أكتر من سؤال في نفس الورقة.',
  'كل خيار لازم يكون من نفس نوع الإجابة (تعريف مقابل تعريف، كلمة مقابل كلمة، رقم مقابل رقم).',
  'ممنوع أي جملة ناقصة أو مقطوعة؛ كل جملة تبدأ وتنتهي صح.',
  'في صح/خطأ: كل جملة فريدة، وخلي بالك من الأرقام والحقائق العلمية — لو الرقم في النص غلط علميًا اكتبه صح في المذكرة وابنِ عليه سؤال صح/خطأ سليم.',
  'عدد أسئلة الاختيار من متعدد من ٤ لـ٦، وصح/خطأ من ٤ لـ٦ (نصهم خطأ على الأقل).',
  'المذكرة: من ٣ لـ٥ أهداف، من ٥ لـ٨ مصطلحات، ملخص مقسّم بعناوين الدرس.',
  'الواجب: من ٤ لـ٦ أكمل، من ٣ لـ٤ صح/خطأ، من ٢ لـ٣ أسئلة مقالية.',
  'كل الأسئلة والمصطلحات بالعربي الفصيح المناسب للصف.'
].join('\n');

async function askGemini(env, title, text) {
  const primary = env.MODEL || 'gemini-3.7-flash';
  const fallback = env.MODEL_FALLBACK || 'gemini-3.5-flash';
  try {
    return await askGeminiModel(env, primary, title, text);
  } catch (e) {
    const m = String(e && e.message || e);
    const retryable = /gemini_(503|429|500|502|504|524|408)/.test(m);
    if (!retryable || !fallback || fallback === primary) throw e;
    return await askGeminiModel(env, fallback, title, text);
  }
}
async function askGeminiModel(env, model, title, text) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  const payload = {
    systemInstruction: { parts: [{ text: RULES }] },
    contents: [{
      role: 'user',
      parts: [{ text: 'عنوان الدرس: ' + (title || '(بدون)') + '\n\nنص الدرس:\n' + text + '\n\n' + SCHEMA_HINT }]
    }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 6144,
      responseMimeType: 'application/json'
    }
  };
  const ctrl = new AbortController();
  const timer = setTimeout(function () { ctrl.abort(); }, ATTEMPT_TIMEOUT_MS);
  let r;
  try {
    r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
  } catch (e) {
    /* المهلة خلصت أو الاتصال اتقطع: نعتبرها مؤقتة عشان نجرّب الموديل البديل على طول */
    throw new Error('gemini_408: attempt_timeout ' + String(e && e.message || e).slice(0, 80));
  } finally {
    clearTimeout(timer);
  }
  const bodyText = await r.text();
  if (!r.ok) throw new Error('gemini_' + r.status + ': ' + bodyText.slice(0, 180));
  const j = JSON.parse(bodyText);
  const cand = (j.candidates || [])[0];
  const txt = cand && cand.content && cand.content.parts
    ? cand.content.parts.map(function (p) { return p.text || ''; }).join('')
    : '';
  if (!txt) throw new Error('empty_candidate');
  return JSON.parse(stripFence(txt));
}
function stripFence(t) {
  let s = String(t).trim();
  if (s.slice(0, 3) === '```') s = s.replace(/^```[a-z]*\s*/i, '').replace(/```\s*$/, '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a >= 0 && b > a) s = s.slice(a, b + 1);
  return s;
}

/* ---------- تحويل وتحقّق: مفيش سؤال بمفتاح غلط أو خيار مكرر ---------- */
function nrm(s) {
  return String(s == null ? '' : s)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();
}
function clean(s, max) {
  return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, max || 400);
}
function normalize(data) {
  if (!data || typeof data !== 'object') return null;
  const ex = data.exam || {}, nt = data.note || {}, hw = data.hw || {};
  const seenQ = {}, seenOpt = {};
  const items = [];

  /* اختيار من متعدد */
  (Array.isArray(ex.mcq) ? ex.mcq : []).forEach(function (q) {
    const qq = clean(q.q, 300);
    const opts = (Array.isArray(q.options) ? q.options : []).map(function (o) { return clean(o, 300); });
    const ans = Number(q.answer);
    if (qq.length < 10 || opts.length !== 4) return;
    if (!(ans >= 0 && ans <= 3) || !opts[ans]) return;
    const uniq = {};
    for (let i = 0; i < 4; i++) {
      const k = nrm(opts[i]);
      if (!k || uniq[k] || seenOpt[k]) return;   // خيار مكرر أو مستخدم في سؤال تاني
      uniq[k] = 1;
    }
    const kq = nrm(qq);
    if (seenQ[kq]) return;
    seenQ[kq] = 1;
    for (const k in uniq) seenOpt[k] = 1;
    items.push({
      type: 'mcq',
      kind: q.kind === 'fill' ? 'fill' : 'def',
      q: q.kind === 'fill' ? ('أكمل: ' + qq.replace(/^أكمل:\s*/, '')) : ('اختر التعريف الصحيح: ' + qq.replace(/^اختر التعريف الصحيح:\s*/, '')),
      o: opts, c: ans, k: opts[ans]
    });
  });

  /* صح/خطأ */
  (Array.isArray(ex.tf) ? ex.tf : []).forEach(function (q) {
    const qq = clean(q.q, 300);
    if (qq.length < 12) return;
    const kq = nrm(qq);
    if (seenQ[kq]) return;
    seenQ[kq] = 1;
    items.push({ type: 'tf', kind: 'tf', q: qq, a: (q.a === true || q.a === 1 || q.a === 'true') ? 1 : 0 });
  });

  const examItems = items.slice(0, 12);
  if (!examItems.length) return null;

  /* المذكرة */
  const objectives = (Array.isArray(nt.objectives) ? nt.objectives : []).map(function (x) { return clean(x, 160); }).filter(Boolean).slice(0, 5);
  const terms = (Array.isArray(nt.terms) ? nt.terms : []).map(function (x) {
    return { t: clean(x && x.t, 60), d: clean(x && x.d, 300) };
  }).filter(function (x) { return x.t && x.d; }).slice(0, 8);
  const summary = (Array.isArray(nt.summary) ? nt.summary : []).map(function (g) {
    return {
      h: clean(g && g.h, 80) || 'الدرس',
      lines: (Array.isArray(g && g.lines) ? g.lines : []).map(function (l) { return clean(l, 400); }).filter(Boolean).slice(0, 5)
    };
  }).filter(function (g) { return g.lines.length; }).slice(0, 7);
  const numbers = (Array.isArray(nt.numbers) ? nt.numbers : []).map(function (x) { return clean(x, 300); }).filter(Boolean).slice(0, 5);

  /* الواجب */
  const fill = (Array.isArray(hw.fill) ? hw.fill : []).map(function (q) {
    const qq = clean(q && q.q, 300), a = clean(q && q.answer, 60);
    if (qq.length < 10 || !a) return null;
    return { type: 'mcq', kind: 'fill', q: qq, o: [], c: 0, k: a };
  }).filter(Boolean).slice(0, 6);
  const hwTf = (Array.isArray(hw.tf) ? hw.tf : []).map(function (q) {
    const qq = clean(q && q.q, 300);
    if (qq.length < 12) return null;
    return { type: 'tf', kind: 'tf', q: qq, a: (q.a === true || q.a === 1 || q.a === 'true') ? 1 : 0 };
  }).filter(Boolean).slice(0, 4);
  const sa = (Array.isArray(hw.sa) ? hw.sa : []).map(function (x) { return clean(x, 160); }).filter(Boolean).slice(0, 3)
    .map(function (q) { return { type: 'sa', q: /^اشرح/.test(q) ? q : ('اشرح بإيجاز: ' + q) }; });
  const bank = [];
  fill.forEach(function (q) { if (bank.indexOf(q.k) < 0) bank.push(q.k); });

  return {
    source: 'ai',
    at: Date.now(),
    exam: { items: examItems, marks: examItems.length },
    note: { objectives: objectives, terms: terms, summary: summary, numbers: numbers, review: sa.map(function (x) { return x.q; }) },
    hw: { fill: fill, tf: hwTf, sa: sa, bank: bank }
  };
}

export { normalize };
