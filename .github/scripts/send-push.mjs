/* طلابي — إرسال إشعارات Web Push
   ============================================================
   بيشتغل من GitHub Actions كل ١٠ دقايق، أو يدوي بإشعار تجريبي.

   مفيش أي سر مكتوب في الملف ده. كل المفاتيح بتيجي من GitHub Secrets:
     FIREBASE_SA    ملف service account بتاع فايربيز (JSON كامل)
     VAPID_PUBLIC   المفتاح العام (نفس اللي في app.js)
     VAPID_PRIVATE  المفتاح الخاص
     VAPID_SUBJECT  mailto:... أو https://...

   الاشتراكات بتتخزن في Firestore على users/{uid}/push/{id} من التطبيق نفسه.
   كل مستند فيه: s (الاشتراك JSON)، u (صاحب البيانات)، ua، at.

   متغيرات اختيارية: DRY_RUN=1 (مفيش إرسال)، TEST_PUSH=1 (إشعار تجريبي)،
   WINDOW_MIN (افتراضي ١٢ دقيقة قبل الحصة).
   ============================================================ */
import crypto from 'node:crypto';
import webpush from 'web-push';

const PROJECT = 'talabi-app-49ab7';
const TZ = 'Africa/Cairo';
const WINDOW_MIN = Number(process.env.WINDOW_MIN || 12);
const DRY = String(process.env.DRY_RUN || '0') === '1';
const TEST = String(process.env.TEST_PUSH || '0') === '1';
/* TEST_UID: إشعار تجريبي لحساب واحد بس — مفصول بفواصل لو أكتر من واحد */
const TUID = String(process.env.TEST_UID || '').split(',').map((x) => x.trim()).filter(Boolean);

const log = (...a) => console.log(...a);
function die(msg) {
  console.error('خطأ: ' + msg);
  process.exit(1);
}

const sa = (() => {
  try {
    return JSON.parse(process.env.FIREBASE_SA || '{}');
  } catch (e) {
    return {};
  }
})();
if (!sa.client_email || !sa.private_key) die('FIREBASE_SA مش موجود أو مش JSON صالح');
const VPUB = process.env.VAPID_PUBLIC || '';
const VPRIV = process.env.VAPID_PRIVATE || '';
const VSUBJ = process.env.VAPID_SUBJECT || 'mailto:noreply@talabi.app';
if (!VPUB || !VPRIV) die('VAPID_PUBLIC أو VAPID_PRIVATE مش موجودين');
webpush.setVapidDetails(VSUBJ, VPUB, VPRIV);

/* ---------- فايربيز (REST + توكن من الـservice account) ---------- */
const b64u = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
let TOKEN = '';
let TOKEN_EXP = 0;
async function fsToken() {
  const now = Math.floor(Date.now() / 1000);
  if (TOKEN && now < TOKEN_EXP - 60) return TOKEN;
  const unsigned =
    b64u({ alg: 'RS256', typ: 'JWT' }) +
    '.' +
    b64u({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    });
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: unsigned + '.' + sig,
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!j.access_token) die('مش قادر أجيب توكن من فايربيز: ' + String(j.error_description || j.error || r.status).slice(0, 160));
  TOKEN = j.access_token;
  TOKEN_EXP = now + Number(j.expires_in || 3600);
  return TOKEN;
}

const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
async function fsFetch(path, init = {}) {
  const t = await fsToken();
  return fetch(BASE + path, {
    ...init,
    headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(init.headers || {}) },
  });
}

async function fsList(path) {
  const out = [];
  let page = '';
  for (let i = 0; i < 20; i++) {
    const sep = path.includes('?') ? '&' : '?';
    const r = await fsFetch(path + sep + 'pageSize=200' + (page ? '&pageToken=' + encodeURIComponent(page) : ''));
    if (!r.ok) {
      log('! فشل قراءة ' + path + ': HTTP ' + r.status);
      return out;
    }
    const j = await r.json().catch(() => ({}));
    out.push(...(j.documents || []));
    page = j.nextPageToken || '';
    if (!page) break;
  }
  return out;
}

/* v11.9.15: كل اشتراكات البوش بـcollection group query.
   قبل كده كنا بندور جوه users/{uid}/push لكل مستخدم في users، وأي اشتراك متخزن
   تحت مستند أب مش موجود في users كان بيضيع (وكانت النتيجة دايمًا: اشتراكات اتفحصت 0). */
async function fsQueryGroup(collId) {
  const t = await fsToken();
  const r = await fetch(BASE + ':runQuery', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collId, allDescendants: true }], limit: 1000 } }),
  });
  if (!r.ok) {
    log('! فشل قراءة اشتراكات البوش: HTTP ' + r.status);
    return [];
  }
  const j = await r.json().catch(() => []);
  return (Array.isArray(j) ? j : []).map((x) => x && x.document).filter(Boolean);
}

const docId = (d) => d.name.split('/').pop();
const str = (f, k) => (f && f[k] && f[k].stringValue) || '';

/* ---------- وقت القاهرة ---------- */
const DTF = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  weekday: 'short',
});
const WD = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function cairo(d) {
  const p = {};
  for (const x of DTF.formatToParts(d)) p[x.type] = x.value;
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    minutes: Number(p.hour) * 60 + Number(p.minute),
    wd: WD[p.weekday],
  };
}
function t12(hhmm) {
  const [h, m] = String(hhmm || '').split(':').map(Number);
  if (Number.isNaN(h)) return hhmm;
  const suf = h < 12 ? 'ص' : 'م';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return h12 + (m ? ':' + String(m).padStart(2, '0') : '') + ' ' + suf;
}

/* ---------- حصص اليوم (نفس منطق التطبيق: daySessions) ---------- */
function sessionsOn(data, date, wd) {
  const groups = Array.isArray(data && data.groups) ? data.groups : [];
  const moves = Array.isArray(data && data.moves) ? data.moves : [];
  const off = Array.isArray(data && data.off) ? data.off : [];
  const isOff = (gid) => off.some((o) => o && o.d === date && (!o.g || o.g === gid));
  const out = [];
  for (const g of groups) {
    const s = g && g.sched;
    if (!s || !Array.isArray(s.days) || !s.days.length || !s.time) continue;
    if (!s.days.includes(wd)) continue;
    if (moves.some((m) => m && m.gid === g.id && m.from === date)) continue;
    if (isOff(g.id)) continue;
    out.push({ gid: g.id, name: g.name || 'مجموعة', time: s.time });
  }
  for (const m of moves) {
    if (!m || m.to !== date) continue;
    const g = groups.find((x) => x && x.id === m.gid);
    if (!g || isOff(m.gid)) continue;
    out.push({ gid: m.gid, name: g.name || 'مجموعة', time: m.time || (g.sched && g.sched.time) || '16:00' });
  }
  return out;
}

/* ---------- منع التكرار: علامة لكل حصة في push_log ---------- */
const markerId = (uid, date, gid, time) => `${uid}_${date}_${gid}_${time}`.replace(/[^A-Za-z0-9_.-]/g, '');
async function alreadySent(id) {
  const r = await fsFetch('/push_log/' + encodeURIComponent(id));
  return r.ok;
}
async function markSent(id, uid, gid, date, time) {
  await fsFetch('/push_log/' + encodeURIComponent(id), {
    method: 'PATCH',
    body: JSON.stringify({
      fields: {
        uid: { stringValue: uid },
        gid: { stringValue: String(gid || '') },
        date: { stringValue: date },
        time: { stringValue: String(time || '') },
        at: { timestampValue: new Date().toISOString() },
      },
    }),
  });
}

/* ---------- الإرسال ---------- */
async function send(sub, payload) {
  return webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 1800, urgency: 'high' });
}

async function main() {
  const nowC = cairo(new Date());
  log(`التشغيل: ${new Date().toISOString()} (القاهرة ${nowC.date} ${String(Math.floor(nowC.minutes / 60)).padStart(2, '0')}:${String(nowC.minutes % 60).padStart(2, '0')})`);
  log(`الوضع: ${TEST ? 'إشعار تجريبي' : 'تذكير حصص'}${DRY ? ' — تجربة بدون إرسال' : ''} — نافذة ${WINDOW_MIN} دقيقة`);

  const users = await fsList('/users');
  log('مدرسين في فايربيز: ' + users.length);

  const byUid = new Map();
  for (const u of users) byUid.set(docId(u), u);

  let subsTotal = 0;
  let sentOk = 0;
  let sentFail = 0;
  let removed = 0;
  let noData = 0;
  let notDue = 0;

  const allSubs = await fsQueryGroup('push');
  const subsByUid = new Map();
  for (const sd of allSubs) {
    const parts = String(sd.name || '').split('/');
    const i = parts.lastIndexOf('push');
    const parentUid = i > 0 ? parts[i - 1] : '';
    if (!parentUid) continue;
    if (!subsByUid.has(parentUid)) subsByUid.set(parentUid, []);
    subsByUid.get(parentUid).push(sd);
  }
  log('اشتراكات البوش في فايربيز: ' + allSubs.length + ' (لـ ' + subsByUid.size + ' حساب)');
  if (TEST || DRY) for (const [u, ss] of subsByUid) log(`  [حساب] ${u} — ${ss.length} اشتراك`);

  /* v11.9.15: أي مدرس من غير اشتراك وعنده سجل فشل، بنطبع آخر سبب سجّله التطبيق */
  try {
    const allLogs = await fsQueryGroup('pushlog');
    const lastLog = new Map();
    for (const ld of allLogs) {
      const parts = String(ld.name || '').split('/');
      const i = parts.lastIndexOf('pushlog');
      const parentUid = i > 0 ? parts[i - 1] : '';
      if (!parentUid) continue;
      const at = String(str(ld.fields, 'at'));
      const prev = lastLog.get(parentUid);
      if (!prev || at > prev.at) lastLog.set(parentUid, { at, d: ld });
    }
    for (const [u, v] of lastLog) {
      if (subsByUid.has(u)) continue;
      log(`- ${u.slice(0, 6)}… سجل الإشعارات: ${str(v.d.fields, 'e')} | إذن: ${str(v.d.fields, 'p')} | ${String(str(v.d.fields, 'ua')).slice(0, 70)}`);
    }
  } catch (e) {
    log('! تعذر قراءة سجلات الإشعارات: ' + String(e && e.message));
  }

  for (const [uid, subs] of subsByUid) {
    if (!subs.length) continue;
    if (TEST && TUID.length && !TUID.includes(uid)) continue;

    /* صاحب البيانات: كل قيم u في الاشتراكات، وبعدها uid نفسه — بناخد أحدث مستند فيه بيانات فعلًا */
    const cands = [];
    for (const s of subs) {
      const u = str(s.fields, 'u');
      if (u && !cands.includes(u)) cands.push(u);
    }
    if (!cands.includes(uid)) cands.push(uid);
    let dataUid = cands[0];
    let data = null;
    let dataAt = '';
    for (const c of cands) {
      const d = byUid.get(c);
      if (!d) continue;
      let v = null;
      try {
        v = JSON.parse(str(d.fields, 'data') || 'null');
      } catch (e) {
        v = null;
      }
      if (!v) continue;
      const f = d.fields || {};
      const at = (f.updatedAt && (f.updatedAt.timestampValue || f.updatedAt.stringValue)) || '';
      if (!data || at > dataAt) {
        data = v;
        dataUid = c;
        dataAt = at;
      }
    }
    if (!data && !TEST) {
      noData++;
      log(`- ${uid.slice(0, 6)}…: ${subs.length} اشتراك بس مفيش بيانات مدرس (${cands.map((c) => c.slice(0, 6) + '…').join(', ')})`);
      continue;
    }

    /* الرسائل المطلوبة */
    const payloads = [];
    if (TEST) {
      payloads.push({ title: 'طلابي', body: 'إشعار تجريبي — الإشعارات شغالة ✅', tag: 'talabi-test', url: './' });
    } else {
      for (const s of sessionsOn(data, nowC.date, nowC.wd)) {
        const [h, m] = String(s.time).split(':').map(Number);
        if (Number.isNaN(h)) continue;
        const diff = h * 60 + m - nowC.minutes;
        if (diff <= 0 || diff > WINDOW_MIN) {
          notDue++;
          continue;
        }
        const id = markerId(dataUid, nowC.date, s.gid, s.time);
        if (!DRY && (await alreadySent(id))) {
          log(`- ${s.name}: اتبعت قبل كده`);
          continue;
        }
        payloads.push({
          title: 'تذكير بالحصة: ' + s.name,
          body: 'الحصة الساعة ' + t12(s.time) + ' (بعد ' + Math.round(diff) + ' دقيقة)',
          tag: 'talabi-' + id,
          url: './',
          _marker: id,
          _gid: s.gid,
          _time: s.time,
        });
      }
    }

    if (process.env.DEBUG_SESSIONS === '1') {
      const ss = sessionsOn(data, nowC.date, nowC.wd);
      log(`  [debug] ${uid.slice(0, 6)}… حصص النهاردة: ${ss.length ? ss.map((x) => x.name + ' ' + x.time + ' (بعد ' + (Number(String(x.time).split(':')[0]) * 60 + Number(String(x.time).split(':')[1] || 0) - nowC.minutes) + ' د)').join(' | ') : 'مفيش'}`);
    }

    if (!payloads.length) continue;

    for (const sdoc of subs) {
      subsTotal++;
      const f = sdoc.fields || {};
      let sub = null;
      try {
        sub = JSON.parse(str(f, 's') || 'null');
      } catch (e) {
        sub = null;
      }
      if (!sub || !sub.endpoint || !sub.keys) {
        log(`- ${uid.slice(0, 6)}…: اشتراك تالف، اتجاهل`);
        continue;
      }
      const subId = docId(sdoc);
      for (const p of payloads) {
        if (DRY) {
          log(`[تجربة] ${uid.slice(0, 6)}… → ${p.title} | ${p.body}`);
          continue;
        }
        try {
          const r = await send(sub, p);
          sentOk++;
          log(`✓ ${uid.slice(0, 6)}… ${r.statusCode} — ${p.title}`);
          if (p._marker) await markSent(p._marker, dataUid, p._gid, nowC.date, p._time);
        } catch (e) {
          const code = e && e.statusCode;
          const body = String((e && e.body) || (e && e.message) || e);
          const vapidMismatch = code === 403 && /VAPID credentials/i.test(body);
          if (code === 404 || code === 410 || vapidMismatch) {
            await fsFetch(`/users/${encodeURIComponent(uid)}/push/${encodeURIComponent(subId)}`, { method: 'DELETE' });
            removed++;
            log(vapidMismatch
              ? `✗ ${uid.slice(0, 6)}…: مفتاح VAPID مختلف عن اللي اتعمل بيه الاشتراك (403) — الاشتراك اتمسح، لازم يتعمل من جديد من التطبيق`
              : `✗ ${uid.slice(0, 6)}…: الاشتراك انتهى (${code}) واتمسح`);
          } else {
            sentFail++;
            log(`✗ ${uid.slice(0, 6)}…: ${code || ''} ${body.slice(0, 140)}`);
          }
          break;
        }
      }
    }
  }

  log(`النتيجة: اتبعت ${sentOk} | فشل ${sentFail} | اشتراكات ميتة اتمسحت ${removed} | اشتراكات اتفحصت ${subsTotal} | مدرسين من غير بيانات ${noData} | حصص مش في النافذة ${notDue}`);
  if (!DRY && !TEST && sentOk === 0 && sentFail > 0) process.exit(1);
}

main().catch((e) => die(String((e && e.stack) || e)));
