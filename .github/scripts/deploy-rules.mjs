/* نشر قواعد Firestore من الملف firestore.rules باستخدام نفس مفتاح الخدمة (FIREBASE_SA).
   DRY=1 يوقف قبل النشر ويطبع بس اسم القواعد الحالية. */
import crypto from 'node:crypto';
import fs from 'node:fs';

const PID = process.env.FIREBASE_PROJECT || 'talabi-app-49ab7';
const DRY = String(process.env.DRY || '0') === '1';
const SA = JSON.parse(process.env.FIREBASE_SA || '{}');
if (!SA.client_email || !SA.private_key) {
  console.log('مفيش FIREBASE_SA — وقفت.');
  process.exit(1);
}

function b64(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }

async function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'RS256', typ: 'JWT' });
  const claim = b64({
    iss: SA.client_email,
    scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/firebase',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600,
  });
  const s = crypto.createSign('RSA-SHA256');
  s.update(head + '.' + claim);
  const jwt = head + '.' + claim + '.' + s.sign(SA.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error('token: ' + JSON.stringify(j).slice(0, 400));
  return j.access_token;
}

async function api(tok, path, opts = {}) {
  const r = await fetch('https://firebaserules.googleapis.com/v1/' + path, {
    ...opts,
    headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const t = await r.text();
  if (!r.ok) throw new Error(path + ' -> ' + r.status + ' ' + t.slice(0, 600));
  return t ? JSON.parse(t) : {};
}

const tok = await token();

const cur = await api(tok, `projects/${PID}/releases/cloud.firestore`);
console.log('القواعد المنشورة دلوقتي: ' + (cur.rulesetName || '?'));

const rules = fs.readFileSync('firestore.rules', 'utf8');
console.log('حجم ملف القواعد: ' + rules.length + ' حرف');

const rs = await api(tok, `projects/${PID}/rulesets`, {
  method: 'POST',
  body: JSON.stringify({ source: { files: [{ name: 'firestore.rules', content: rules }] } }),
});
console.log('اتعمل ruleset جديد: ' + rs.name);

if (DRY) {
  console.log('DRY=1 — مش بنشر. للرجوع للقديم: ' + (cur.rulesetName || '?'));
  process.exit(0);
}

const rel = await api(tok, `projects/${PID}/releases/cloud.firestore?updateMask=rulesetName`, {
  method: 'PATCH',
  body: JSON.stringify({
    release: { name: `projects/${PID}/releases/cloud.firestore`, rulesetName: rs.name },
  }),
});
console.log('اتنشرت: ' + rel.rulesetName);
console.log('ROLLBACK_TO=' + (cur.rulesetName || '?'));
