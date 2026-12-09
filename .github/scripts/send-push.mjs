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


/* ---------- تذكيرات إضافية: غياب / مستحقات / مجموعة جديدة ----------
   كلها بتقرا نفس بيانات المدرس (users/{uid}.data) اللي التطبيق بيرفعها،
   وبتستخدم push_log كعلامة منع تكرار — نفس فكرة تذكير الحصص. */
const ABS_HOUR_FROM = 19;   // تنبيه الغياب بعد ما اليوم يخلص
const ABS_HOUR_TO = 23;
const DUE_HOUR_FROM = 10;   // تنبيه المستحقات في وقت معقول
const DUE_HOUR_TO = 22;
const DUE_DAY_TO = 10;      // أول ١٠ أيام في الشهر

const ML_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function feeOf(s, data) {
  if (Number(s.fee)) return Number(s.fee);
  const g = (Array.isArray(data && data.groups) ? data.groups : []).find((x) => x && x.id === s.gid);
  return Number((g && g.fee) || 0);
}
function prorateOf(s, f, data) {
  const sd = s.startDay;
  if (!sd) return f;
  const y = +String(sd).slice(0, 4), mo = +String(sd).slice(5, 7), day = +String(sd).slice(8, 10);
  if (!y || !mo || !day || day <= 1) return f;
  const dim = new Date(y, mo, 0).getDate();
  const g = (Array.isArray(data && data.groups) ? data.groups : []).find((x) => x && x.id === s.gid);
  const days = g && g.sched && Array.isArray(g.sched.days) ? g.sched.days : null;
  if (days && days.length) {
    let tot = 0, left = 0;
    for (let d = 1; d <= dim; d++) {
      const wd = new Date(y, mo - 1, d).getDay();
      if (!days.includes(wd)) continue;
      tot++;
      if (d >= day) left++;
    }
    if (tot && left < tot) return Math.round((f * left) / tot);
    return f;
  }
  return Math.round((f * (dim - day + 1)) / dim);
}
/* المستحقات: نفس منطق التطبيق — fee أو الباقة، ناقص المدفوع، + المصروفات */
function duesFor(data, m) {
  const students = Array.isArray(data && data.students) ? data.students : [];
  const charges = Array.isArray(data && data.charges) ? data.charges : [];
  const pays = Array.isArray(data && data.pays) ? data.pays : [];
  const payLegacy = (data && data.pay) || {};
  let n = 0, amount = 0;
  for (const s of students) {
    if (!s || !s.id) continue;
    if (s.paused) continue;
    if (s.start && s.start > m) continue;
    let base = 0;
    const pk = Array.isArray(s.pkgs) ? s.pkgs : [];
    if (pk.length && pk[0] && String(pk[0].from || '').slice(0, 7) <= m) {
      base = pk.filter((x) => String(x.from || '').slice(0, 7) === m).reduce((t, x) => t + (Number(x.price) || 0), 0);
    } else {
      const f = feeOf(s, data);
      base = s.start === m ? prorateOf(s, f, data) : f;
    }
    const chg = charges.filter((c) => c && c.sid === s.id && String(c.d || '').slice(0, 7) === m).reduce((t, c) => t + (Number(c.a) || 0), 0);
    const mine = pays.filter((p) => p && p.sid === s.id && p.m === m);
    const paidSum = mine.length ? mine.reduce((t, p) => t + (Number(p.a) || 0), 0) : Number((payLegacy[s.id] || {})[m] || 0);
    const rest = Math.round(base + chg - paidSum);
    if (rest > 0) { n++; amount += rest; }
  }
  return { n, amount };
}
/* الغياب: نفس منطق التطبيق — att{التاريخ:{sid:'p'|'a'|'e'}} مع استثناء أيام الإجازة */
function absencesToday(data, date) {
  const att = (data && data.att) || {};
  const day = att[date] || {};
  const off = Array.isArray(data && data.off) ? data.off : [];
  const students = Array.isArray(data && data.students) ? data.students : [];
  const out = [];
  for (const s of students) {
    if (!s || !s.id || s.paused) continue;
    if (s.start && s.start > date) continue;
    if (day[s.id] !== 'a') continue;
    if (off.some((o) => o && o.d === date && (!o.g || o.g === s.gid))) continue;
    out.push(String(s.name || 'طالب'));
  }
  return out;
}
/* مجموعة جديدة: بنحفظ آخر قائمة مجموعات معروفة لكل حساب في push_log/g{uid} */
async function knownGroups(uid) {
  const r = await fsFetch('/push_log/' + encodeURIComponent('g' + uid));
  if (!r.ok) return null;
  const j = await r.json().catch(() => ({}));
  const v = str(j.fields, 'ids');
  return v ? v.split(',').filter(Boolean) : [];
}
async function saveGroups(uid, ids) {
  await fsFetch('/push_log/' + encodeURIComponent('g' + uid), {
    method: 'PATCH',
    body: JSON.stringify({ fields: { ids: { stringValue: ids.join(',') }, at: { timestampValue: new Date().toISOString() } } }),
  });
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

      /* غياب النهاردة */
      const hourNow = Math.floor(nowC.minutes / 60);
      const dayNum = Number(nowC.date.slice(8, 10));
      const mm = nowC.date.slice(0, 7);
      if (hourNow >= ABS_HOUR_FROM && hourNow < ABS_HOUR_TO) {
        const abs = absencesToday(data, nowC.date);
        const id = `${dataUid}_${nowC.date}_abs`;
        if (abs.length && (DRY || !(await alreadySent(id)))) {
          payloads.push({
            title: 'غياب النهاردة',
            body: abs.length === 1 ? `${abs[0]} غاب النهاردة` : `${abs.length} طلاب غايبين النهاردة` + (abs.length <= 3 ? ' — ' + abs.join('، ') : ''),
            tag: 'talabi-' + id,
            url: './',
            _marker: id,
            _gid: 'abs',
            _time: nowC.date,
          });
        }
      }

      /* مستحقات الشهر */
      if (dayNum >= 1 && dayNum <= DUE_DAY_TO && hourNow >= DUE_HOUR_FROM && hourNow < DUE_HOUR_TO) {
        const du = duesFor(data, mm);
        const id = `${dataUid}_${mm}_due`;
        if (du.n > 0 && (DRY || !(await alreadySent(id)))) {
          payloads.push({
            title: 'مستحقات ' + (ML_AR[Number(mm.slice(5, 7)) - 1] || mm),
            body: du.n === 1 ? `طالب واحد عليه ${du.amount} جنيه لسه` : `${du.n} طالب عليهم ${du.amount} جنيه لسه`,
            tag: 'talabi-' + id,
            url: './',
            _marker: id,
            _gid: 'due',
            _time: mm,
          });
        }
      }

      /* مجموعة جديدة */
      try {
        const gs = (Array.isArray(data.groups) ? data.groups : []).filter((g) => g && g.id).map((g) => String(g.id));
        const known = await knownGroups(dataUid);
        if (known === null) {
          if (!DRY) await saveGroups(dataUid, gs);
          log(`- ${dataUid.slice(0, 6)}…: أول فحص للمجموعات (${gs.length}) — اتسجلت من غير إشعار`);
        } else {
          const fresh = gs.filter((id) => !known.includes(id));
          if (fresh.length) {
            const names = fresh.map((id) => ((data.groups || []).find((g) => String(g.id) === id) || {}).name || 'مجموعة');
            const id = `${dataUid}_grp_${fresh[0]}`;
            payloads.push({
              title: names.length === 1 ? 'مجموعة جديدة' : names.length + ' مجموعات جديدة',
              body: names.slice(0, 2).join('، ') + (names.length > 2 ? ' وغيرها' : '') + ' — ضيف طلابها وابدأ',
              tag: 'talabi-' + id,
              url: './',
              _marker: id,
              _gid: 'grp',
              _time: fresh[0],
            });
            if (!DRY) await saveGroups(dataUid, Array.from(new Set([...known, ...gs])));
          } else if (!DRY && gs.length !== known.length) {
            await saveGroups(dataUid, gs);
          }
        }
      } catch (e) {
        log('! مشكلة في فحص المجموعات: ' + String(e && e.message));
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
