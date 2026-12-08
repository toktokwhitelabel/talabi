/* طلابي — فحص انحراف مفاتيح VAPID
   ============================================================
   المفتاح العام المشتق من VAPID_PRIVATE لازم يطابق VAPID_PUBLIC،
   ولازم يطابق كمان المفتاح اللي في app.js الحيّ. لو اختلفوا، الإرسال
   بيرجع 403 «VAPID credentials ... do not correspond» والاشتراكات
   اللي اتعملت بمفتاح تاني مستحيل تتوقّع.
   ============================================================ */
import crypto from 'node:crypto';

const norm = (s) => String(s || '').trim().replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const toBuf = (s) => {
  const t = norm(s).replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(t + '='.repeat((4 - (t.length % 4)) % 4), 'base64');
};
const b64u = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const PUB = norm(process.env.VAPID_PUBLIC);
const PRIV = process.env.VAPID_PRIVATE;
const APP_URL = process.env.APP_URL || 'https://toktokwhitelabel.github.io/talabi/app.js';

const problems = [];
if (!PUB) problems.push('VAPID_PUBLIC مش موجود');
if (!PRIV) problems.push('VAPID_PRIVATE مش موجود');

let derived = '';
if (PRIV) {
  try {
    const ecdh = crypto.createECDH('prime256v1');
    ecdh.setPrivateKey(toBuf(PRIV));
    derived = b64u(ecdh.getPublicKey());
  } catch (e) {
    problems.push('VAPID_PRIVATE مش مفتاح P-256 صالح: ' + String((e && e.message) || e).slice(0, 120));
  }
}

if (derived && PUB && derived !== PUB) {
  problems.push('المفتاح المشتق من VAPID_PRIVATE لا يطابق VAPID_PUBLIC\n      مشتق: ' + derived + '\n      سري : ' + PUB);
}

let appKey = '';
try {
  const r = await fetch(APP_URL + '?cb=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) {
    console.warn('تحذير: مش قادر أقرا app.js الحيّ (HTTP ' + r.status + ') — مقارنة التطبيق اتخطت، مش سبب فشل');
  } else {
    const t = await r.text();
    const m = t.match(/VAPID_PUBLIC\s*=\s*['"]([^'"]+)['"]/);
    if (!m) console.warn('تحذير: مش لاقي VAPID_PUBLIC في app.js الحيّ — مقارنة التطبيق اتخطت، مش سبب فشل');
    else appKey = norm(m[1]);
  }
} catch (e) {
  console.warn('تحذير: فشل قراءة app.js الحيّ (' + String((e && e.message) || e).slice(0, 120) + ') — مقارنة التطبيق اتخطت، مش سبب فشل');
}

if (appKey && derived && appKey !== derived) {
  problems.push('مفتاح app.js الحيّ مختلف عن مفتاح الأسرار\n      app: ' + appKey + '\n      سري: ' + derived);
}

console.log('المفتاح المشتق من VAPID_PRIVATE: ' + (derived || '—'));
console.log('VAPID_PUBLIC في الأسرار      : ' + (PUB || '—'));
console.log('VAPID_PUBLIC في app.js الحيّ : ' + (appKey || '—'));

if (problems.length) {
  console.error('انحراف في مفاتيح VAPID:');
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log('المفاتيح متطابقة ✅');
