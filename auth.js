/* ============================================================================
   talabi auth.js  —  شاشة دخول أوف لاين + صفحة المدرس الشخصية + كود استرجاع
   ملف مستقل، بيتحمّل بعد app.js. مفيش أي معالج حدث inline خالص.
   كل زر = data-act="اسم" + data-args، وكل اسم موجود كدالة عامة تحت.
   مفيش eval ولا new Function. مفيش أي شبكة قبل الرسم.
   ========================================================================== */
var AUTH = {
  KEY: 'talabi-auth-v1',
  IT: 600000,            /* PBKDF2-SHA256 iterations (locked decision) */
  acc: null,             /* { phone, uid, name, subject, bio, photo, pw, rec, ... } */
  view: 'login',
  unlocked: false,
  busy: false,
  fails: 0,
  until: 0,
  tick: null,
  tmpPhoto: null,
  pendingCode: '',
  msg: ''
};
var AUTH_LOGO = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="22" fill="#F2B01E"/><text x="48" y="63" font-size="44" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="#2e2100">ط</text></svg>');

/* ---------- helpers ---------- */
function aes(t) {
  return String(t == null ? '' : t).replace(/[&<>"'\\]/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\\': '&#92;' }[c];
  });
}
function aAJ(x) { return aes(JSON.stringify(x)); }
function aq(s) { return document.querySelector(s); }
function aMsg(t) { AUTH.msg = t || ''; var m = aq('#am'); if (m) m.textContent = AUTH.msg; }
function aToast(t) {
  var d = document.createElement('div');
  d.textContent = t;
  d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:400;background:#0A1F52;color:#fff;padding:12px 18px;border-radius:12px;font-size:14px;max-width:88vw;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.3)';
  document.body.appendChild(d);
  setTimeout(function () { d.remove(); }, 2600);
}
function aDigits(v) { return String(v || '').replace(/\D/g, ''); }
function aPhoneOk(d) { return /^01[0125][0-9]{8}$/.test(d); }
function aE164(d) { return d ? '+20' + d.slice(1) : ''; }
function aMail(d) { return 'p' + d + '@talabi.app'; }   /* ايميل مشتق ثابت للرقم */
function aShort(d) { return d ? d.slice(0, 3) + ' ' + d.slice(3, 7) + ' ' + d.slice(7) : ''; }

/* ---------- crypto: PBKDF2-SHA256, 32-byte hex ---------- */
function aHex(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += ('0' + u8[i].toString(16)).slice(-2); return s; }
function aUnhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
function aSalt() { var b = new Uint8Array(16); crypto.getRandomValues(b); return aHex(b); }
function aKdf(secret, saltHex, it) {
  var pw = new TextEncoder().encode(String(secret)), salt = aUnhex(saltHex);
  if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('NO_CRYPTO'));
  return crypto.subtle.importKey('raw', pw, 'PBKDF2', false, ['deriveBits']).then(function (k) {
    return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: it }, k, 256);
  }).then(function (b) { return aHex(new Uint8Array(b)); });
}
function aMk(secret, it) { var s = aSalt(); return aKdf(secret, s, it || AUTH.IT).then(function (h) { return { v: 3, s: s, it: it || AUTH.IT, h: h }; }); }
function aChk(rec, secret) {
  if (!rec || !rec.s) return Promise.resolve(false);
  return aKdf(secret, rec.s, rec.it || AUTH.IT).then(function (h) { return h === rec.h; }).catch(function () { return false; });
}

/* ---------- local store ---------- */
function aLoad() {
  try {
    var j = JSON.parse(localStorage.getItem(AUTH.KEY) || 'null');
    if (j && j.acc && j.acc.phone) { AUTH.acc = j.acc; AUTH.fails = j.fails || 0; AUTH.until = j.until || 0; }
  } catch (e) { }
}
function aSave() {
  try { localStorage.setItem(AUTH.KEY, JSON.stringify({ acc: AUTH.acc, fails: AUTH.fails, until: AUTH.until })); } catch (e) { }
}

/* ---------- rate limit: تأخير متزايد ---------- */
var AUTH_DELAYS = [0, 0, 0, 5, 15, 60, 300];
function aWait() { return Math.max(0, Math.ceil(((AUTH.until || 0) - Date.now()) / 1000)); }
function aWaitTxt(s) { return s >= 60 ? Math.ceil(s / 60) + ' دقيقة' : s + ' ثانية'; }
function aFailAdd() {
  AUTH.fails = (AUTH.fails || 0) + 1;
  var d = AUTH_DELAYS[Math.min(AUTH.fails, AUTH_DELAYS.length - 1)];
  if (d) AUTH.until = Date.now() + d * 1000;
  aSave();
  return aWait();
}
function aFailReset() { AUTH.fails = 0; AUTH.until = 0; aSave(); }
function aTick() {
  clearInterval(AUTH.tick);
  var paint = function () {
    var w = aWait(), m = aq('#am');
    if (m && w > 0) m.textContent = 'محاولات كتير. استنى ' + aWaitTxt(w);
    if (!w) { clearInterval(AUTH.tick); if (m && AUTH.msg) m.textContent = AUTH.msg; }
  };
  paint();
  AUTH.tick = setInterval(paint, 1000);
}

/* ---------- الشاشة ---------- */
function aHead(t) {
  return '<img src="' + AUTH_LOGO + '" alt="" style="width:84px;height:84px;border-radius:22px;box-shadow:0 0 0 3px rgba(242,176,30,.9)">' +
    '<b style="font-size:30px;margin-top:10px">طلابي</b>' +
    '<div style="opacity:.85;margin:4px 0 14px">' + aes(t) + '</div>';
}
var AUTH_INP = 'style="direction:ltr;text-align:center;font-size:17px;max-width:300px;width:100%;margin:6px 0;padding:12px 14px;border-radius:12px;border:0;background:#fff;color:#0A1F52"';
var AUTH_INP_R = 'style="text-align:right;font-size:16px;max-width:300px;width:100%;margin:6px 0;padding:12px 14px;border-radius:12px;border:0;background:#fff;color:#0A1F52"';

function aShowLogin(v) {
  AUTH.view = v || 'login';
  AUTH.msg = '';
  document.body.classList.add('locked');
  var L = aq('#lock');
  if (!L) return;
  L.style.overflowY = 'auto';
  L.style.justifyContent = 'flex-start';
  L.style.paddingTop = '26px';
  L.style.paddingBottom = '26px';
  aRenderLogin();
  L.classList.add('on');
}
function aRenderLogin() {
  var L = aq('#lock');
  if (!L) return;
  var v = AUTH.view, h = '';
  if (v === 'login') {
    h = aHead('ادخل بحسابك') +
      '<input id="ap" inputmode="numeric" autocomplete="username" maxlength="11" placeholder="01xxxxxxxxx" ' + AUTH_INP + '>' +
      '<input id="aw" type="password" autocomplete="current-password" placeholder="كلمة السر" ' + AUTH_INP + '>' +
      '<div id="am" class="lm"></div>' +
      '<button class="lbtn" data-act="aLoginGo" data-args="' + aAJ([]) + '">دخول</button>' +
      '<button class="forgot" data-act="aGo" data-args="' + aAJ(['recover']) + '">نسيت كلمة السر</button>' +
      '<button class="forgot" data-act="aGo" data-args="' + aAJ(['signup']) + '">حساب جديد</button>';
  } else if (v === 'signup') {
    h = aHead('حساب جديد') +
      '<input id="an" placeholder="الاسم" ' + AUTH_INP_R + '>' +
      '<input id="as" placeholder="المادة (مثال: رياضيات)" ' + AUTH_INP_R + '>' +
      '<input id="ap" inputmode="numeric" maxlength="11" placeholder="01012345678" ' + AUTH_INP + '>' +
      '<input id="aw" type="password" autocomplete="new-password" placeholder="كلمة السر (٦ حروف على الأقل)" ' + AUTH_INP + '>' +
      '<input id="aw2" type="password" autocomplete="new-password" placeholder="تأكيد كلمة السر" ' + AUTH_INP + '>' +
      '<div id="am" class="lm"></div>' +
      '<button class="lbtn" data-act="aSignupGo" data-args="' + aAJ([]) + '">إنشاء الحساب</button>' +
      '<button class="forgot" data-act="aGo" data-args="' + aAJ(['login']) + '">عندي حساب</button>';
  } else if (v === 'code') {
    var c = AUTH.pendingCode || '';
    h = aHead('كود الاسترجاع') +
      '<div style="max-width:310px;opacity:.92;font-size:14px;line-height:1.7">الكود ده بيتعرض مرة واحدة بس. اكتبه في مكان آمن، وهو اللي هيفتح لك الحساب لو نسيت كلمة السر.</div>' +
      '<div id="acode" style="direction:ltr;font-size:30px;letter-spacing:4px;font-weight:700;background:#fff;color:#0A1F52;border-radius:14px;padding:14px 10px;margin:14px 0;max-width:300px;width:100%;text-align:center">' + aes(c) + '</div>' +
      '<button class="lbtn" data-act="aCodeCopy" data-args="' + aAJ([]) + '">انسخ الكود</button>' +
      '<button class="forgot" data-act="aCodeDone" data-args="' + aAJ([]) + '">حفظته، كمّل</button>';
  } else if (v === 'recover') {
    h = aHead('استرجاع الدخول') +
      '<input id="ap" inputmode="numeric" maxlength="11" placeholder="رقم الموبايل" ' + AUTH_INP + '>' +
      '<input id="ac" maxlength="9" autocapitalize="characters" placeholder="XXXX-XXXX" ' + AUTH_INP + '>' +
      '<input id="aw" type="password" placeholder="كلمة السر الجديدة" ' + AUTH_INP + '>' +
      '<input id="aw2" type="password" placeholder="تأكيد كلمة السر" ' + AUTH_INP + '>' +
      '<div id="am" class="lm"></div>' +
      '<button class="lbtn" data-act="aRecoverGo" data-args="' + aAJ([]) + '">استرجع</button>' +
      '<button class="forgot" data-act="aGo" data-args="' + aAJ(['login']) + '">رجوع</button>';
  } else if (v === 'profile') {
    var a = AUTH.acc || {};
    h = aHead('الملف الشخصي') +
      '<div style="max-width:320px;width:100%;text-align:right">' +
      '<div style="text-align:center;margin-bottom:10px">' +
      '<img id="aph" src="' + aes(a.photo || AUTH_LOGO) + '" alt="" style="width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid rgba(242,176,30,.9)">' +
      '<div><label class="lbtn" style="display:inline-block;margin-top:8px;cursor:pointer">تغيير الصورة<input type="file" accept="image/*" data-act="aPickPhoto" data-on="change" data-args="' + aAJ(['@@el']) + '" style="display:none"></label></div>' +
      '</div>' +
      '<input id="an" placeholder="الاسم" value="' + aes(a.name || '') + '" ' + AUTH_INP_R + '>' +
      '<input id="as" placeholder="المادة" value="' + aes(a.subject || '') + '" ' + AUTH_INP_R + '>' +
      '<textarea id="ab" rows="2" placeholder="نبذة قصيرة (اختياري)" style="text-align:right;font-size:16px;max-width:300px;width:100%;margin:6px 0;padding:12px 14px;border-radius:12px;border:0;background:#fff;color:#0A1F52;font-family:inherit">' + aes(a.bio || '') + '</textarea>' +
      '<input id="aphone" value="' + aes(aShort(a.phone)) + '" disabled ' + AUTH_INP + '>' +
      '<div style="font-size:12px;opacity:.8;margin:-2px 0 8px;text-align:center">الرقم مقفول — تغييره عن طريق الإدارة</div>' +
      '<div id="am" class="lm"></div>' +
      '<button class="lbtn" data-act="aProfileSave" data-args="' + aAJ([]) + '">حفظ البيانات</button>' +
      '<div style="margin-top:14px;border-top:1px solid rgba(255,255,255,.25);padding-top:12px">' +
      '<input id="aow" type="password" placeholder="كلمة السر الحالية" ' + AUTH_INP + '>' +
      '<input id="anw" type="password" placeholder="كلمة السر الجديدة" ' + AUTH_INP + '>' +
      '<button class="lbtn" data-act="aProfilePass" data-args="' + aAJ([]) + '">تغيير كلمة السر</button>' +
      '</div>' +
      '<button class="forgot" data-act="aCloseProfile" data-args="' + aAJ([]) + '">رجوع للتطبيق</button>' +
      '</div>';
  }
  L.innerHTML = h;
  if (aWait() > 0) aTick();
}

/* ---------- Firebase: تسجيل/دخول/مزامنة في الخلفية ---------- */
/* مفتاح الويب العام بتاع Firebase — هو نفسه اللي في app.js ومنشور أصلاً في الصفحة.
   app.js معرّف FB بـconst فمش متاح على window، عشان كده فيه fallback. */
var AUTH_FB_KEY = (function () { try { return (window.FB && FB.apiKey) || ''; } catch (e) { return ''; } })() || 'AIzaSyAG5M-m8NXnYgUBKrkUs0848QzK0iFqTqQ';
function aFbUrl(kind) { return 'https://identitytoolkit.googleapis.com/v1/accounts:' + kind + '?key=' + AUTH_FB_KEY; }
function aFbPost(url, body, token) {
  var h = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = 'Bearer ' + token;
  return fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok) { var e = new Error((j && j.error && j.error.message) || ('HTTP ' + r.status)); e.code = j && j.error && j.error.message; throw e; }
      return j;
    });
  });
}
function aOnline() { return navigator.onLine !== false; }
function aFbSignup(phone, pass) {
  return aFbPost(aFbUrl('signUp'), { email: aMail(phone), password: pass, returnSecureToken: true }).then(function (j) {
    return { uid: j.localId, idToken: j.idToken, refresh: j.refreshToken, exp: Date.now() + (parseInt(j.expiresIn, 10) - 60) * 1000 };
  });
}
function aFbSignin(phone, pass) {
  return aFbPost(aFbUrl('signInWithPassword'), { email: aMail(phone), password: pass, returnSecureToken: true }).then(function (j) {
    return { uid: j.localId, idToken: j.idToken, refresh: j.refreshToken, exp: Date.now() + (parseInt(j.expiresIn, 10) - 60) * 1000 };
  });
}
function aFbUpdatePass(idToken, pass) {
  return aFbPost(aFbUrl('update'), { idToken: idToken, password: pass, returnSecureToken: true });
}
function aFsPatch(path, data, idToken) {
  var keys = Object.keys(data);
  var url = 'https://firestore.googleapis.com/v1/projects/' + (window.FB && FB.projectId ? FB.projectId : 'talabi-app-49ab7') +
    '/databases/(default)/documents/' + path + '?' + keys.map(function (k) {
      return 'updateMask.fieldPaths=' + encodeURIComponent(k);
    }).join('&');
  var fields = {};
  keys.forEach(function (k) {
    var v = data[k];
    if (typeof v === 'number') fields[k] = { integerValue: String(v) };
    else if (typeof v === 'boolean') fields[k] = { booleanValue: v };
    else if (v && typeof v === 'object' && v.__ts) fields[k] = { timestampValue: v.__ts };
    else if (v == null) fields[k] = { nullValue: null };
    else fields[k] = { stringValue: String(v) };
  });
  return fetch(url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + idToken },
    body: JSON.stringify({ fields: fields })
  }).then(function (r) { if (!r.ok) throw new Error('FS ' + r.status); return r.json(); });
}
function aNowTs() { return { __ts: new Date().toISOString() }; }

/* تسجيل حساب جديد: محلي أولًا، والفايربيز في الخلفية لو فيه نت */
function aCreateAccount(phone, pass, name, subject) {
  var code = aRecCode();
  return Promise.all([aMk(pass), aMk(aNormCode(code))]).then(function (r) {
    var acc = {
      v: 1, phone: phone, uid: '', name: name, subject: subject, bio: '', photo: '',
      pw: r[0], rec: r[1], recUsed: false, verified: false, pending: true,
      createdAt: Date.now(), code: code
    };
    AUTH.acc = acc;
    AUTH.fails = 0; AUTH.until = 0;
    aSave();
    return acc;
  });
}
function aRecCode() {
  var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', o = '', b = new Uint8Array(8);
  crypto.getRandomValues(b);
  for (var i = 0; i < 8; i++) o += A[b[i] % A.length];
  return o.slice(0, 4) + '-' + o.slice(4);
}
function aNormCode(v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

/* مزامنة الحساب مع فايربيز (تشتغل بس لو فيه نت) */
function aSyncAccount(silent) {
  var a = AUTH.acc;
  if (!a || !aOnline() || !AUTH.pendingPass) return Promise.resolve(false);
  var auth = aFbSignin(a.phone, AUTH.pendingPass).catch(function (e) {
    var c = e.code || '';
    if (c === 'EMAIL_NOT_FOUND' || c === 'INVALID_LOGIN_CREDENTIALS' || c === 'INVALID_PASSWORD') {
      return aFbSignup(a.phone, AUTH.pendingPass);
    }
    throw e;
  });
  return auth.then(function (s) {
    a.uid = s.uid;
    AUTH.idToken = s.idToken;
    a.pending = false;
    aSave();
    return aFsPatch('users/' + a.uid, {
      name: a.name || '', subject: a.subject || '', phone: a.phone, verified: !!a.verified,
      createdAt: { __ts: new Date(a.createdAt || Date.now()).toISOString() }, lastSeen: aNowTs()
    }, AUTH.idToken).then(function () {
      return aFsPatch('users/' + a.uid + '/profile/main', {
        name: a.name || '', subject: a.subject || '', bio: a.bio || '', photo: a.photo || '', updatedAt: aNowTs()
      }, AUTH.idToken);
    });
  }).then(function () { if (!silent) aToast('اتزامن الحساب'); return true; })
    .catch(function (e) { if (!silent) aToast('المزامنة هتتم لما النت يرجع'); return false; });
}

/* ---------- actions (كلها دوال عامة عشان الـdispatcher) ---------- */
function aGo(v) { AUTH.view = v || 'login'; AUTH.msg = ''; aRenderLogin(); }

function aLoginGo() {
  if (AUTH.busy) return;
  var p = aDigits(aq('#ap') ? aq('#ap').value : ''), w = aq('#aw') ? aq('#aw').value : '';
  var a = AUTH.acc;
  if (!aPhoneOk(p)) return aMsg('اكتب رقم موبايل مصري صح');
  if (aWait() > 0) { aTick(); return; }
  if (!a) { aMsg('مفيش حساب على الجهاز. اضغط «حساب جديد»'); return; }
  if (a.phone !== p) { var w1 = aFailAdd(); if (w1) aTick(); else aMsg('الرقم أو كلمة السر غلط'); return; }
  AUTH.busy = true;
  aChk(a.pw, w).then(function (ok) {
    AUTH.busy = false;
    if (ok) {
      aFailReset();
      AUTH.unlocked = true;
      AUTH.pendingPass = w;
      if (typeof unlockNow === 'function') unlockNow();
      else { aq('#lock').classList.remove('on'); document.body.classList.remove('locked'); }
      aSyncAccount(true);
      return;
    }
    var w2 = aFailAdd(); if (w2) aTick(); else aMsg('الرقم أو كلمة السر غلط');
  });
}

function aSignupGo() {
  if (AUTH.busy) return;
  var n = (aq('#an') ? aq('#an').value : '').trim();
  var s = (aq('#as') ? aq('#as').value : '').trim();
  var p = aDigits(aq('#ap') ? aq('#ap').value : '');
  var w = aq('#aw') ? aq('#aw').value : '', w2 = aq('#aw2') ? aq('#aw2').value : '';
  if (n.length < 3) return aMsg('اكتب الاسم');
  if (!s) return aMsg('اكتب المادة');
  if (!aPhoneOk(p)) return aMsg('اكتب رقم موبايل مصري صح');
  if (w.length < 6) return aMsg('كلمة السر ٦ حروف على الأقل');
  if (w !== w2) return aMsg('كلمتين السر مش زي بعض');
  if (AUTH.acc && AUTH.acc.phone === p) return aMsg('الرقم ده متسجل على الجهاز بالفعل');
  AUTH.busy = true;
  aCreateAccount(p, w, n, s).then(function (acc) {
    AUTH.busy = false;
    AUTH.pendingPass = w;
    AUTH.pendingCode = acc.code;
    AUTH.view = 'code';
    aRenderLogin();
    /* مزامنة في الخلفية لو فيه نت */
    aSyncAccount(true);
  }).catch(function () { AUTH.busy = false; aMsg('مشكلة في التشفير على الجهاز'); });
}

function aCodeCopy() {
  var c = AUTH.pendingCode || '';
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(c).then(function () { aToast('اتنسخ'); }, function () { aToast('انسخه بإيدك'); });
      return;
    }
  } catch (e) { }
  aToast('انسخه بإيدك');
}
function aCodeDone() {
  AUTH.pendingCode = '';
  AUTH.unlocked = true;
  if (typeof unlockNow === 'function') unlockNow();
  else { aq('#lock').classList.remove('on'); document.body.classList.remove('locked'); }
}

function aRecoverGo() {
  if (AUTH.busy) return;
  var p = aDigits(aq('#ap') ? aq('#ap').value : '');
  var c = aNormCode(aq('#ac') ? aq('#ac').value : '');
  var w = aq('#aw') ? aq('#aw').value : '', w2 = aq('#aw2') ? aq('#aw2').value : '';
  var a = AUTH.acc;
  if (!aPhoneOk(p)) return aMsg('اكتب رقم موبايل مصري صح');
  if (c.length !== 8) return aMsg('الكود ٨ حروف');
  if (w.length < 6) return aMsg('كلمة السر ٦ حروف على الأقل');
  if (w !== w2) return aMsg('كلمتين السر مش زي بعض');
  if (aWait() > 0) { aTick(); return; }
  if (!a || a.phone !== p) { var x = aFailAdd(); if (x) aTick(); else aMsg('الرقم أو الكود غلط'); return; }
  if (a.recUsed) { aMsg('الكود ده اتستخدم قبل كده. اطلب من الإدارة تصفير الحساب'); return; }
  AUTH.busy = true;
  aChk(a.rec, c).then(function (ok) {
    if (!ok) { AUTH.busy = false; var y = aFailAdd(); if (y) aTick(); else aMsg('الرقم أو الكود غلط'); return; }
    aMk(w).then(function (rec) {
      a.pw = rec; a.recUsed = true; a.rec = null; aSave();
      AUTH.busy = false; AUTH.pendingPass = w;
      aFailReset();
      AUTH.unlocked = true;
      if (a.uid && aOnline()) aFbSignin(a.phone, w).then(function (s) { AUTH.idToken = s.idToken; return aFbUpdatePass(s.idToken, w); }).catch(function () { });
      if (typeof unlockNow === 'function') unlockNow();
      else { aq('#lock').classList.remove('on'); document.body.classList.remove('locked'); }
      aToast('كلمة السر اتغيرت. الكود ده مبقاش صالح');
    });
  });
}

function aPickPhoto(el) {
  var f = el && el.files && el.files[0];
  if (!f) return;
  if (f.type.indexOf('image/') !== 0) { aMsg('اختار صورة'); return; }
  var fr = new FileReader();
  fr.onload = function () {
    var img = new Image();
    img.onload = function () {
      var m = 512, w = img.width, h = img.height;
      if (w > h && w > m) { h = Math.round(h * m / w); w = m; }
      else if (h >= w && h > m) { w = Math.round(w * m / h); h = m; }
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(img, 0, 0, w, h);
      var q = 0.82, d = cv.toDataURL('image/jpeg', q);
      while (d.length > 220000 && q > 0.4) { q -= 0.12; d = cv.toDataURL('image/jpeg', q); }
      AUTH.tmpPhoto = d;
      var p = aq('#aph'); if (p) p.src = d;
      aMsg('الصورة اتظبطت (' + Math.round(d.length / 1024) + ' كيلو) — اضغط حفظ');
    };
    img.onerror = function () { aMsg('الصورة مش مقروءة'); };
    img.src = fr.result;
  };
  fr.readAsDataURL(f);
}

function aProfileSave() {
  var a = AUTH.acc;
  if (!a) { aGo('login'); return; }
  var n = (aq('#an') ? aq('#an').value : '').trim();
  var s = (aq('#as') ? aq('#as').value : '').trim();
  var b = (aq('#ab') ? aq('#ab').value : '').trim();
  if (n.length < 3) return aMsg('اكتب الاسم');
  if (!s) return aMsg('اكتب المادة');
  if (b.length > 300) return aMsg('النبذة طويلة (٣٠٠ حرف بحد أقصى)');
  a.name = n; a.subject = s; a.bio = b;
  if (AUTH.tmpPhoto) { a.photo = AUTH.tmpPhoto; AUTH.tmpPhoto = null; }
  aSave();
  aMsg('اتحفظ على الجهاز');
  aSyncAccount(false);
}

function aProfilePass() {
  var a = AUTH.acc;
  if (!a) { aGo('login'); return; }
  var o = aq('#aow') ? aq('#aow').value : '', n = aq('#anw') ? aq('#anw').value : '';
  if (n.length < 6) return aMsg('كلمة السر الجديدة ٦ حروف على الأقل');
  if (aWait() > 0) { aTick(); return; }
  aChk(a.pw, o).then(function (ok) {
    if (!ok) { var w = aFailAdd(); if (w) aTick(); else aMsg('كلمة السر الحالية غلط'); return; }
    aMk(n).then(function (rec) {
      a.pw = rec; aSave(); aFailReset();
      AUTH.pendingPass = n;
      if (a.uid && aOnline()) aFbSignin(a.phone, o).then(function (s) { AUTH.idToken = s.idToken; return aFbUpdatePass(s.idToken, n); }).catch(function () { });
      var x = aq('#aow'); if (x) x.value = '';
      var y = aq('#anw'); if (y) y.value = '';
      aMsg('كلمة السر اتغيرت');
    });
  });
}

function aOpenProfile() {
  if (!AUTH.acc) { aShowLogin('login'); return; }
  AUTH.tmpPhoto = null;
  aShowLogin('profile');
}
function aCloseProfile() {
  var L = aq('#lock');
  if (L) L.classList.remove('on');
  document.body.classList.remove('locked');
  AUTH.view = 'login';
  if (typeof render === 'function') render();
}
function aLogout() {
  AUTH.unlocked = false;
  AUTH.idToken = '';
  AUTH.pendingPass = '';
  if (typeof C === 'object' && C) { C.idToken = ''; C.refresh = ''; }
  aShowLogin('login');
}

/* ---------- زر الملف الشخصي العائم (بيظهر بس بعد الدخول) ---------- */
function aFab() {
  if (aq('#afab')) return;
  var b = document.createElement('button');
  b.id = 'afab';
  b.setAttribute('data-act', 'aOpenProfile');
  b.setAttribute('data-args', '[]');
  b.setAttribute('aria-label', 'الملف الشخصي');
  b.textContent = '👤';
  b.style.cssText = 'position:fixed;left:14px;bottom:calc(74px + env(safe-area-inset-bottom));z-index:90;width:44px;height:44px;border-radius:50%;border:0;background:#0A1F52;color:#fff;font-size:19px;box-shadow:0 4px 14px rgba(0,0,0,.28);display:none';
  document.body.appendChild(b);
}
function aFabPaint() {
  var b = aq('#afab');
  if (!b) return;
  b.style.display = (AUTH.acc && !document.body.classList.contains('locked')) ? 'block' : 'none';
}

/* ---------- جسر مع القفل القديم ---------- */
var AUTH_origRenderLock = (typeof renderLock === 'function') ? renderLock : null;
var AUTH_origShowLock = (typeof showLock === 'function') ? showLock : null;
function renderLock() {
  if (AUTH.acc) { aShowLogin('login'); return; }
  if (AUTH_origRenderLock) AUTH_origRenderLock.apply(this, arguments);
  var L = aq('#lock');
  if (L && !L.querySelector('#alink')) {
    var b = document.createElement('button');
    b.id = 'alink';
    b.className = 'forgot';
    b.setAttribute('data-act', 'aGoSignup');
    b.setAttribute('data-args', '[]');
    b.textContent = 'اربط حسابك (اسم، مادة، رقم موبايل)';
    L.appendChild(b);
  }
}
function showLock(v) {
  if (AUTH.acc) { AUTH.unlocked = false; aShowLogin('login'); return; }
  if (AUTH_origShowLock) return AUTH_origShowLock.apply(this, arguments);
}
function aGoSignup() { AUTH.view = 'signup'; aShowLogin('signup'); }

/* ---------- boot ---------- */
function aBoot() {
  aLoad();
  aFab();
  aFabPaint();
  if (AUTH.acc && !AUTH.unlocked) aShowLogin('login');
  else if (AUTH.acc) { AUTH.unlocked = true; }
  else if (!document.body.classList.contains('locked')) aShowLogin('signup');
  /* قفل تلقائي بعد غياب ٦٠ ثانية (زي قفل التطبيق الأصلي) */
  var hid = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hid = Date.now(); }
    else {
      aFabPaint();
      if (AUTH.acc && hid && Date.now() - hid > 60000) { AUTH.unlocked = false; aShowLogin('login'); }
    }
  });
  window.addEventListener('online', function () { if (AUTH.acc) aSyncAccount(true); });
  setInterval(aFabPaint, 1500);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aBoot);
else aBoot();
