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
    /* الحساب بيتسترجع لو له uid حتى لو مفيش رقم موبايل (حساب جوجل) */
    if (j && j.acc && (j.acc.uid || j.acc.phone)) { AUTH.acc = j.acc; AUTH.fails = j.fails || 0; AUTH.until = j.until || 0; AUTH.refresh = j.refresh || ''; AUTH.exp = j.exp || 0; }
  } catch (e) { }
}
/* v11.4: اللي عنده بيانات محلية على المتصفح بيشوف شاشة الحساب بدل ما يتجبر يعمل حساب جديد */
function aHasLocal() {
  try {
    var r = localStorage.getItem('center-ledger-v1');
    if (!r) return false;
    var d = JSON.parse(r) || {};
    return !!((d.students && d.students.length) || (d.groups && d.groups.length));
  } catch (e) { return false; }
}
function aSave() {
  try { localStorage.setItem(AUTH.KEY, JSON.stringify({ acc: AUTH.acc, fails: AUTH.fails, until: AUTH.until, refresh: AUTH.refresh || '', exp: AUTH.exp || 0 })); } catch (e) { }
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
var _aHeadCSS = false;
function aHeadCSS() {
  if (_aHeadCSS) return;
  _aHeadCSS = true;
  var st = document.createElement('style');
  st.textContent = '#lock .ahead{display:flex;flex-direction:column;align-items:center;width:100%}'
    + '#lock .alogo{width:clamp(104px,30vw,128px);height:clamp(104px,30vw,128px);object-fit:contain;border-radius:28%;background:#0A1F52;box-shadow:0 16px 34px rgba(0,0,0,.4),0 0 0 3px rgba(242,176,30,.92),0 0 0 10px rgba(255,255,255,.05)}'
    + '#lock .aname{font-size:30px;font-weight:800;line-height:1.2;margin:16px 0 2px;letter-spacing:.4px}'
    + '#lock .atag{font-size:13.5px;color:rgba(255,255,255,.72);margin-bottom:14px}'
    + '#lock .aprompt{font-size:14px;color:rgba(255,255,255,.92)}'
    + '@media (max-height:720px){#lock .alogo{width:92px;height:92px;border-radius:26%}#lock .aname{font-size:25px;margin:10px 0 2px}#lock .atag{font-size:12px;margin-bottom:10px}#lock .aprompt{font-size:13px}}'
    + '#lock{background:#061634}'
    + '#lock .lghero{position:absolute;inset:0;background:radial-gradient(120% 62% at 50% -6%,#1B4AA0 0%,#0C2456 42%,#061634 100%)}'
    + '#lock .lghero:after{content:"";position:absolute;inset:0;background:radial-gradient(58% 26% at 50% 6%,rgba(242,176,30,.26),transparent 72%)}'
    + '#lock .lgwrap{position:relative;z-index:1;width:100%;max-width:420px;margin:0 auto;padding-top:58px}'
    + '#lock .lgcard{background:#fff;border-radius:26px;padding:26px 20px 22px;box-shadow:0 26px 64px rgba(2,10,30,.55);text-align:center}'
    + '#lock .lglogo{width:84px;height:84px;object-fit:contain;border-radius:24px;display:block;margin:-100px auto 14px;background:#0A1F52;box-shadow:0 14px 30px rgba(10,31,82,.35),0 0 0 5px #fff,0 0 0 8px rgba(242,176,30,.92)}'
    + '#lock .lgt{font-size:22px;font-weight:800;color:#0A1F52;margin:0 0 6px;line-height:1.35}'
    + '#lock .lgs{font-size:13.5px;color:#6B7690;margin:0 0 16px;line-height:1.75}'
    + '#lock .lgchip{background:#FFF6E0;color:#8A6100;border:1px solid #F3D79A;border-radius:12px;padding:9px 12px;font-size:12.5px;line-height:1.6;margin:0 0 14px;text-align:right}'
    + '#lock .lgf{display:block;text-align:right;margin:0 0 10px}'
    + '#lock .lgf>span{display:block;font-size:12.5px;font-weight:800;color:#41506E;margin:0 4px 6px}'
    + '#lock .lgcard input{width:100%;box-sizing:border-box;background:#F4F7FD!important;border:1.5px solid #DCE6F7!important;border-radius:14px!important;padding:14px 14px!important;font-size:16px!important;color:#0A1F52!important;margin:0!important;font-family:inherit!important;text-align:right}'
    + '#lock .lgcard input#ap,#lock .lgcard input#gp{direction:ltr;text-align:left;letter-spacing:.5px}'
    + '#lock .lgcard input:focus{outline:none;border-color:#F2B01E!important;background:#fff!important;box-shadow:0 0 0 4px rgba(242,176,30,.16)}'
    + '#lock .lgcard input::placeholder{color:#9AA7BE;letter-spacing:0}'
    + '#lock .lgbtn{width:100%;margin-top:6px;background:linear-gradient(135deg,#F7BE2B,#E9A200);color:#2E2100;border:0;border-radius:14px;padding:15px;font-weight:800;font-size:17px;font-family:inherit;box-shadow:0 12px 24px rgba(242,176,30,.34)}'
    + '#lock .lgbtn:active{transform:translateY(1px)}'
    + '#lock .lgor{display:flex;align-items:center;gap:12px;margin:18px 0 14px;color:#9AA7BE;font-size:13px}'
    + '#lock .lgor i{flex:1;height:1px;background:#E4EBF7}'
    + '#lock .lgg{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;background:#fff;color:#1F1F1F;border:1.5px solid #DCE6F7;border-radius:14px;padding:14px;font-weight:800;font-size:16px;font-family:inherit}'
    + '#lock .lgg svg{width:20px;height:20px;flex:0 0 20px}'
    + '#lock .lgg:active{background:#F7FAFF}'
    + '#lock .lglinks{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:18px}'
    + '#lock .lglinks button{background:none;border:0;color:#0A1F52;font-weight:800;font-size:14px;font-family:inherit;padding:6px}'
    + '#lock .lglinks button.acc{color:#B47800}'
    + '#lock .lglinks span{color:#C7D2E6}'
    + '#lock .lm{min-height:0;margin:0;color:#B93A30;font-size:13.5px;font-weight:700}'
    + '#lock .lm:empty{display:none}'
    + '#lock .lm:not(:empty){margin:2px 0 10px}'
    + '#lock .lgro{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#F4F7FD;border:1.5px solid #E1E9F7;border-radius:14px;padding:12px 14px;margin:0 0 10px;text-align:right}'
    + '#lock .lgro>span{font-size:12.5px;font-weight:800;color:#41506E}'
    + '#lock .lgro>b{font-size:15px;color:#0A1F52;font-weight:800;max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '#lock .lgnote{position:relative;z-index:1;margin:16px auto 0;max-width:330px;font-size:12px;color:rgba(255,255,255,.62);line-height:1.8;text-align:center}'
    /* خانات الشاشات اللي برة الكارت الأبيض (الملف الشخصي/التسجيل بجوجل) — تفضل واضحة في الوضع الليلي */
    + '#lock input,#lock textarea{background:#fff!important;color:#0A1F52!important;border:1.5px solid #DCE6F7!important;border-radius:14px!important}'
    + '#lock input::placeholder,#lock textarea::placeholder{color:#8A97AD!important;opacity:1!important}'
    + '#lock input:disabled{background:#EEF2F9!important;color:#41506E!important;-webkit-text-fill-color:#41506E!important;opacity:1!important}'
    + '#lock input:focus,#lock textarea:focus{outline:none;border-color:#F2B01E!important;background:#fff!important;box-shadow:0 0 0 4px rgba(242,176,30,.16)}'
    + '#modal.on~#afab,#sheet.on~#afab{display:none!important}'+ '@media (max-height:680px){#lock .alogo{width:78px;height:78px;border-radius:24%}#lock .aname{font-size:23px;margin:8px 0 1px}#lock .atag{font-size:11.5px;margin-bottom:8px}#lock input{padding:9px 12px!important;font-size:15px!important;margin:4px 0!important}#lock button{padding:10px!important}}';
  document.head.appendChild(st);
}
function aHead(t) {
  aHeadCSS();
  var src = (typeof LOGO !== 'undefined' && LOGO) ? LOGO : AUTH_LOGO;
  return '<div class="ahead">' +
    '<img class="alogo" src="' + src + '" alt="طلابي">' +
    '<b class="aname">طلابي</b>' +
    '<div class="atag">إدارة شاملة للطلاب</div>' +
    '<div class="aprompt">' + aes(t) + '</div>' +
    '</div>';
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
  aHeadCSS();
  var v = AUTH.view, h = '';
  if (v === 'login') {
    var lgsrc = (typeof LOGO !== 'undefined' && LOGO) ? LOGO : AUTH_LOGO;
    h = '<div class="lghero"></div>' +
      '<div class="lgwrap">' +
        '<div class="lgcard">' +
          '<img class="lglogo" src="' + lgsrc + '" alt="طلابي">' +
          '<h1 class="lgt">أهلاً بيك في طلابي</h1>' +
          '<p class="lgs">ادخل بحسابك وهترجع لك مجموعاتك وطلابك زي ما هي</p>' +
          (aHasLocal() ? '<div class="lgchip">فيه بيانات محفوظة على المتصفح ده — ادخل وهنرجّعها</div>' : '') +
          '<label class="lgf"><span>رقم الموبايل</span><input id="ap" inputmode="numeric" autocomplete="username" maxlength="11" placeholder="01xxxxxxxxx"></label>' +
          '<label class="lgf"><span>كلمة السر</span><input id="aw" type="password" autocomplete="current-password" placeholder="••••••"></label>' +
          '<div id="am" class="lm"></div>' +
          '<button class="lgbtn" data-act="aLoginGo" data-args="' + aAJ([]) + '">دخول</button>' +
          '<div class="lgor"><i></i><span>أو</span><i></i></div>' +
          '<button class="lgg" data-act="aGoogleGo" data-args="' + aAJ([]) + '">' + AUTH_GSVG + 'الدخول بحساب جوجل</button>' +
          '<div class="lglinks">' +
            '<button data-act="aGo" data-args="' + aAJ(['recover']) + '">نسيت كلمة السر</button>' +
            '<span>•</span>' +
            '<button class="acc" data-act="aGo" data-args="' + aAJ(['signup']) + '">حساب جديد</button>' +
          '</div>' +
        '</div>' +
        '<div class="lgnote">بياناتك محفوظة على موبايلك، ومعاها نسخة احتياطية على السحابة بحسابك.</div>' +
      '</div>';
  } else if (v === 'glink') {
    var lgsrc2 = (typeof LOGO !== 'undefined' && LOGO) ? LOGO : AUTH_LOGO;
    var gmail = (AUTH.g && AUTH.g.email) ? AUTH.g.email : '';
    h = '<div class="lghero"></div>' +
      '<div class="lgwrap">' +
        '<div class="lgcard">' +
          '<img class="lglogo" src="' + lgsrc2 + '" alt="طلابي">' +
          '<h1 class="lgt">اربط حساب جوجل بحسابك</h1>' +
          '<p class="lgs">دخلت بحساب <b style="color:#0A1F52;direction:ltr;display:inline-block">' + aes(gmail) + '</b><br>اكتب رقم موبايلك وكلمة السر مرة واحدة، وهنربط الاتنين على نفس بياناتك.</p>' +
          '<label class="lgf"><span>رقم الموبايل</span><input id="gp" inputmode="numeric" maxlength="11" placeholder="01xxxxxxxxx"></label>' +
          '<label class="lgf"><span>كلمة السر</span><input id="gw" type="password" placeholder="كلمة سر حسابك في طلابي"></label>' +
          '<div id="am" class="lm"></div>' +
          '<button class="lgbtn" data-act="aGoogleLink" data-args="' + aAJ([]) + '">اربط الحسابين</button>' +
          '<div class="lglinks"><button data-act="aGo" data-args="' + aAJ(['login']) + '">رجوع</button></div>' +
        '</div>' +
        '<div class="lgnote">مش عندك حساب في طلابي؟ اعمل حساب جديد من شاشة الدخول الأول، وبعدها اربطه بجوجل.</div>' +
      '</div>';
  } else if (v === 'gsignup') {
    var lgsrc4 = (typeof LOGO !== 'undefined' && LOGO) ? LOGO : AUTH_LOGO;
    var g = AUTH.g || {};
    h = '<div class="lghero"></div>' +
      '<div class="lgwrap">' +
        '<div class="lgcard">' +
          '<img class="lglogo" src="' + lgsrc4 + '" alt="طلابي">' +
          '<h1 class="lgt">آخر خطوة</h1>' +
          '<p class="lgs">هنعمل حسابك على بيانات حساب جوجل ده</p>' +
          '<div class="lgro"><span>الاسم</span><b>' + aes(g.name || '') + '</b></div>' +
          '<div class="lgro"><span>الإيميل</span><b style="direction:ltr;display:inline-block">' + aes(g.email || '') + '</b></div>' +
          '<label class="lgf"><span>المادة</span><input id="gs" placeholder="مثال: رياضيات"></label>' +
          '<label class="lgf"><span>رقم الموبايل</span><input id="gsp" inputmode="numeric" maxlength="11" placeholder="01xxxxxxxxx"></label>' +
          '<div id="am" class="lm"></div>' +
          '<button class="lgbtn" data-act="aGoogleSignupGo" data-args="' + aAJ([]) + '">إنشاء الحساب</button>' +
          '<div class="lglinks"><button data-act="aGo" data-args="' + aAJ(['signup']) + '">رجوع</button></div>' +
        '</div>' +
        '<div class="lgnote">مش محتاج كلمة سر — هتدخل بحساب جوجل على طول، وبياناتك بتترجع على أي موبايل.</div>' +
      '</div>';
  } else if (v === 'signup') {
    var lgsrc3 = (typeof LOGO !== 'undefined' && LOGO) ? LOGO : AUTH_LOGO;
    h = '<div class="lghero"></div>' +
      '<div class="lgwrap">' +
        '<div class="lgcard">' +
          '<img class="lglogo" src="' + lgsrc3 + '" alt="طلابي">' +
          '<h1 class="lgt">اعمل حسابك في طلابي</h1>' +
          '<p class="lgs">دقيقة واحدة وتكون جاهز تبدأ تسجّل مجموعاتك وطلابك</p>' +
          '<label class="lgf"><span>الاسم</span><input id="an" placeholder="اسمك زي ما تحب يظهر"></label>' +
          '<label class="lgf"><span>المادة</span><input id="as" placeholder="مثال: رياضيات"></label>' +
          '<label class="lgf"><span>رقم الموبايل</span><input id="ap" inputmode="numeric" maxlength="11" placeholder="01012345678"></label>' +
          '<label class="lgf"><span>كلمة السر</span><input id="aw" type="password" autocomplete="new-password" placeholder="٦ حروف على الأقل"></label>' +
          '<label class="lgf"><span>تأكيد كلمة السر</span><input id="aw2" type="password" autocomplete="new-password" placeholder="اكتبها تاني"></label>' +
          '<div id="am" class="lm"></div>' +
          '<button class="lgbtn" data-act="aSignupGo" data-args="' + aAJ([]) + '">إنشاء الحساب</button>' +
          '<div class="lgor"><i></i><span>أو</span></div>' +
          '<button class="lgg" data-act="aGoogleSignup" data-args="' + aAJ([]) + '">' + AUTH_GSVG + 'إنشاء حساب بحساب جوجل</button>' +
          '<div class="lglinks"><button data-act="aGo" data-args="' + aAJ(['login']) + '">عندي حساب بالفعل</button></div>' +
        '</div>' +
        '<div class="lgnote">نفس الرقم وكلمة السر هيشتغلوا على أي موبايل، وبياناتك بتترجع تلقائي.</div>' +
      '</div>';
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
      '<div class="aprof" style="max-width:320px;width:100%;text-align:right">' +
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
var AUTH_FB_KEY = (function () { try { return (window.FB && FB.apiKey) || ''; } catch (e) { return ''; } })() || 'AIzaSyCbnI6SgXaZz8QHk9oLzCBVIX-mU4dem3Y';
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
/* توكن فايربيز صالح (مع تجديد تلقائي) — بيستخدمه نسخ السحابة في app.js */
function aForceToken() {
  /* v11.9.10: بنجدد التوكن من كلمة السر المحفوظة على الجهاز بدل ما نطلب من المدرس يعمل دخول تاني */
  var a = AUTH.acc;
  if (!a || !aOnline()) return Promise.reject(new Error('NO_AUTH'));
  if (!a.phone || !a.fb) return aRefreshToken();
  return aFbSignin(a.phone, a.fb).catch(function (e) {
    var c = (e && e.code) || '';
    if (c === 'EMAIL_NOT_FOUND' || c === 'INVALID_LOGIN_CREDENTIALS' || c === 'INVALID_PASSWORD') return aFbSignup(a.phone, a.fb);
    throw e;
  }).then(function (s) {
    if (!s || !s.idToken) throw new Error('NO_AUTH');
    AUTH.idToken = s.idToken; AUTH.refresh = s.refresh || ''; AUTH.exp = s.exp || 0;
    if (s.uid && AUTH.acc) AUTH.acc.uid = s.uid;
    aSave();
    return s.idToken;
  });
}
function aRefreshToken() {
  /* تجديد التوكن بالـrefresh token — المسار الوحيد لحساب داخل بجوجل (مفيش كلمة سر محفوظة) */
  if (!AUTH.refresh) return Promise.reject(new Error('NO_AUTH'));
  return fetch('https://securetoken.googleapis.com/v1/token?key=' + AUTH_FB_KEY, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(AUTH.refresh)
  }).then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (j) {
    if (!j || !j.id_token) throw new Error('NO_AUTH');
    AUTH.idToken = j.id_token;
    AUTH.refresh = j.refresh_token || AUTH.refresh;
    AUTH.exp = Date.now() + (parseInt(j.expires_in, 10) - 60) * 1000;
    aSave();
    return AUTH.idToken;
  });
}
function aFreshToken() {
  /* التوكن اللي معانا بنستخدمه لو لسه صالح، ولو معندناش وقت انتهاء معروف بنجربه برضه
     (v11.9.10) — قبل كده كان حساب من غير exp بيتعامل كأنه ميت ويفضل يطلب دخول تاني. */
  if (AUTH.idToken && (!AUTH.exp || Date.now() < AUTH.exp)) return Promise.resolve(AUTH.idToken);
  return aRefreshToken().catch(function () { return aForceToken(); });
}
function aFsGet(path, idToken) {
  var url = 'https://firestore.googleapis.com/v1/projects/' + (window.FB && FB.projectId ? FB.projectId : 'talabi-app-49ab7') +
    '/databases/(default)/documents/' + path;
  return fetch(url, { headers: { 'Authorization': 'Bearer ' + idToken } }).then(function (r) {
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('FS ' + r.status);
    return r.json();
  });
}
/* بداية التجربة بقت مربوطة بحساب الموبايل (users/{uid}.trialStart) — مسح بيانات المتصفح مبيجددهاش */
function aTrialSync(a, t) {
  if (!a || !a.uid || !t) return Promise.resolve('');
  return aFsGet('users/' + a.uid, t).then(function (doc) {
    var f = (doc && doc.fields) || {};
    var cur = f.trialStart && (f.trialStart.timestampValue || f.trialStart.stringValue);
    if (cur) { a.trialStart = cur; aSave(); return cur; }
    var start = new Date(a.createdAt || Date.now()).toISOString();
    return aFsPatch('users/' + a.uid, { trialStart: { __ts: start } }, t).then(function () { a.trialStart = start; aSave(); return start; });
  }).catch(function () { return a.trialStart || ''; });
}
/* إعادة بناء الحساب محليًا من users/{uid} — للدخول على جهاز جديد */
function aServerAcc(uid, idToken, phone, pass) {
  return aFsGet('users/' + uid, idToken).then(function (doc) {
    var f = (doc && doc.fields) || {};
    var sv = function (k) { return (f[k] && (f[k].stringValue || f[k].timestampValue)) || ''; };
    var bv = function (k) { return !!(f[k] && f[k].booleanValue); };
    var created = sv('createdAt');
    return aMk(pass).then(function (pw) {
      var acc = {
        v: 1, phone: phone, uid: uid, name: sv('name'), subject: sv('subject'), bio: '', photo: '',
        pw: pw, rec: null, recUsed: true, verified: bv('verified'), pending: false,
        fb: pass, createdAt: created ? (Date.parse(created) || Date.now()) : Date.now(),
        trialStart: sv('trialStart'), code: ''
      };
      AUTH.acc = acc; AUTH.fails = 0; AUTH.until = 0; AUTH.idToken = idToken;
      aSave();
      return acc;
    });
  });
}

/* تسجيل حساب جديد: محلي أولًا، والفايربيز في الخلفية لو فيه نت */
function aCreateAccount(phone, pass, name, subject) {
  var code = aRecCode();
  return Promise.all([aMk(pass), aMk(aNormCode(code))]).then(function (r) {
    var acc = {
      v: 1, phone: phone, uid: '', name: name, subject: subject, bio: '', photo: '',
      pw: r[0], rec: r[1], recUsed: false, verified: false, pending: true,
      fb: pass,   /* كلمة سر فايربيز = كلمة سر المدرس عشان الدخول يشتغل على أي جهاز */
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
  if (!a || !aOnline() || !a.fb) return Promise.resolve(false);
  var auth = aFbSignin(a.phone, a.fb).catch(function (e) {
    var c = e.code || '';
    if (c === 'EMAIL_NOT_FOUND' || c === 'INVALID_LOGIN_CREDENTIALS' || c === 'INVALID_PASSWORD') {
      return aFbSignup(a.phone, a.fb);
    }
    throw e;
  });
  return auth.then(function (s) {
    a.uid = s.uid;
    AUTH.idToken = s.idToken; AUTH.refresh = s.refresh; AUTH.exp = s.exp;
    a.pending = false;
    aSave();
    return aFsPatch('users/' + a.uid, {
      name: a.name || '', subject: a.subject || '', phone: a.phone,
      createdAt: { __ts: new Date(a.createdAt || Date.now()).toISOString() }, lastSeen: aNowTs()
    }, AUTH.idToken).then(function () {
      return aFsPatch('users/' + a.uid + '/profile/main', {
        name: a.name || '', subject: a.subject || '', bio: a.bio || '', photo: a.photo || '', updatedAt: aNowTs()
      }, AUTH.idToken);
    }).then(function () {
      return aTrialSync(a, AUTH.idToken);
    });
  }).then(function () { if (!silent) aToast('اتزامن الحساب'); return true; })
    .catch(function (e) {
      var c = (e && e.code) || '';
      if (c === 'EMAIL_EXISTS') { aMsg('الرقم ده عليه حساب بالفعل — اعمل دخول بكلمة سرك القديمة'); aToast('الرقم مسجل قبل كده — جرّب «دخول»'); return false; }
      if (!silent) aToast('المزامنة هتتم لما النت يرجع'); return false;
    });
}

/* ---------- actions (كلها دوال عامة عشان الـdispatcher) ---------- */
var AUTH_GSVG = '<svg viewBox="0 0 48 48" aria-hidden="true">'
  + '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>'
  + '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>'
  + '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>'
  + '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

var AUTH_GID = '467277703421-b3lpjk7u1o27rbuep1thusq4kut3iuf4.apps.googleusercontent.com';
function aGisLoad() {
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  if (AUTH.gisP) return AUTH.gisP;
  AUTH.gisP = new Promise(function (res, rej) {
    var sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client';
    sc.async = true; sc.defer = true;
    sc.onload = function () { res(); };
    sc.onerror = function () { AUTH.gisP = null; rej(new Error('GIS')); };
    document.head.appendChild(sc);
  });
  return AUTH.gisP;
}
function aFbIdp(tok, idToken) {
  var body = { postBody: 'access_token=' + encodeURIComponent(tok) + '&providerId=google.com', requestUri: location.origin + '/', returnSecureToken: true };
  if (idToken) body.idToken = idToken;
  return aFbPost(aFbUrl('signInWithIdp'), body);
}
function aGoogleGo() {
  if (AUTH.busy) return;
  AUTH.busy = true;
  AUTH.gmode = 'login';
  aMsg('');
  aGisLoad().then(function () {
    if (!AUTH.gclient) {
      AUTH.gclient = google.accounts.oauth2.initTokenClient({
        client_id: AUTH_GID,
        scope: 'openid email profile',
        ux_mode: 'popup',
        callback: function (r) { aGoogleToken(r); }
      });
    }
    AUTH.gclient.requestAccessToken({ prompt: 'select_account' });
    AUTH.busy = false;
  }).catch(function () {
    AUTH.busy = false;
    aMsg(aOnline() ? 'مش قادر أفتح جوجل — جرّب تاني' : 'محتاج نت عشان تدخل بجوجل');
  });
}
function aGoogleToken(r) {
  AUTH.busy = true;
  if (!r || !r.access_token) {
    AUTH.busy = false;
    if (r && r.error && r.error !== 'access_denied' && r.error !== 'popup_closed') aMsg('الدخول بجوجل مكتملش — جرّب تاني');
    return;
  }
  var tok = r.access_token;
  fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { 'Authorization': 'Bearer ' + tok } })
    .then(function (x) { return x.json(); })
    .then(function (u) {
      if (!u || !u.email) throw new Error('NO_EMAIL');
      AUTH.g = { tok: tok, email: u.email, name: u.name || '', uid: '', gtoken: '' };
      return aFbIdp(tok, null);
    })
    .then(function (j) {
      AUTH.g.uid = j.localId;
      AUTH.g.gtoken = j.idToken;
      AUTH.g.refresh = j.refreshToken || '';
      AUTH.g.fresh = !!j.isNewUser;
      return aFsGet('users/' + j.localId, j.idToken);
    })
    .then(function (doc) {
      var f = (doc && doc.fields) || {};
      var phone = (f.phone && f.phone.stringValue) || '';
      var hasData = !!(f.data && (f.data.stringValue || f.data.mapValue));
      /* حساب موجود بالفعل (فيه رقم أو فيه بيانات) → دخول عادي، وممنوع أي مسح */
      if (phone || hasData) return aGoogleSession(AUTH.g.uid, AUTH.g.gtoken, AUTH.g.refresh, phone);
      /* حساب فاضي من غير رقم ومن غير بيانات — مفيش أي مسح لأي حساب،
         بنكمّل على شاشة التسجيل أو شاشة ربط الحساب القديم */
      AUTH.busy = false;
      AUTH.view = (AUTH.gmode === 'signup') ? 'gsignup' : 'glink';
      aRenderLogin();
      return true;
    })
    .catch(function (e) {
      AUTH.busy = false;
      var c = (e && e.code) || '';
      if (c === 'OPERATION_NOT_ALLOWED') return aMsg('الدخول بجوجل متقفل دلوقتي — استخدم رقمك وكلمة السر');
      if (c === 'NETWORK_FAILED' || !aOnline()) return aMsg('محتاج نت عشان تدخل بجوجل');
      aMsg('الدخول بجوجل مكتملش — جرّب تاني');
    });
}
function aGoogleSession(uid, gtok, refresh, phone) {
  return aFsGet('users/' + uid, gtok).then(function (doc) {
    var f = (doc && doc.fields) || {};
    var sv = function (k) { return (f[k] && (f[k].stringValue || f[k].timestampValue)) || ''; };
    var bv = function (k) { return !!(f[k] && f[k].booleanValue); };
    var created = sv('createdAt');
    var acc = {
      v: 1, phone: phone || '', uid: uid, name: sv('name') || (AUTH.g && AUTH.g.name) || '', subject: sv('subject'), bio: '', photo: '',
      pw: null, rec: null, recUsed: true, verified: bv('verified'), pending: false,
      fb: '', createdAt: created ? (Date.parse(created) || Date.now()) : Date.now(),
      trialStart: sv('trialStart'), code: '',
      gmail: (AUTH.g && AUTH.g.email) || '', mail: sv('email')
    };
    AUTH.acc = acc;
    AUTH.idToken = gtok;
    AUTH.refresh = refresh || '';
    AUTH.exp = 0;
    AUTH.fails = 0; AUTH.until = 0;
    AUTH.busy = false;
    AUTH.pendingPass = '';
    aSave();
    aUnlockNow();
    aToast('دخلت بحساب جوجل');
    return true;
  });
}
function aGoogleSignup() {
  if (AUTH.busy) return;
  AUTH.busy = true;
  aMsg('');
  AUTH.gmode = 'signup';
  aGisLoad().then(function () {
    if (!AUTH.gclient) {
      AUTH.gclient = google.accounts.oauth2.initTokenClient({
        client_id: AUTH_GID,
        scope: 'openid email profile',
        ux_mode: 'popup',
        callback: function (r) { aGoogleToken(r); }
      });
    }
    AUTH.gclient.requestAccessToken({ prompt: 'select_account' });
    AUTH.busy = false;
  }).catch(function () {
    AUTH.busy = false;
    aMsg(aOnline() ? 'مش قادر أفتح جوجل — جرّب تاني' : 'محتاج نت عشان تسجّل بجوجل');
  });
}
function aGoogleSignupGo() {
  if (AUTH.busy) return;
  var g = AUTH.g;
  if (!g || !g.tok) return aMsg('ابدأ بجوجل تاني');
  var sub = (aq('#gs') ? aq('#gs').value : '').trim();
  var p = aDigits(aq('#gsp') ? aq('#gsp').value : '');
  if (!aPhoneOk(p)) return aMsg('اكتب رقم موبايل مصري صح');
  if (!aOnline()) return aMsg('محتاج نت عشان نعمل الحساب');
  AUTH.busy = true;
  aMsg('');
  aFbIdp(g.tok, null).then(function (j) {
    var uid = j.localId;
    AUTH.g.uid = uid; AUTH.g.gtoken = j.idToken; AUTH.g.refresh = j.refreshToken || '';
    return aFsGet('users/' + uid, j.idToken).then(function (doc) {
      var f0 = (doc && doc.fields) || {};
      var ph0 = (f0.phone && f0.phone.stringValue) || '';
      var hasData0 = !!(f0.data && (f0.data.stringValue || f0.data.mapValue));
      /* الإيميل ده عليه حساب فيه بيانات أو رقم قبل كده — بندخل عليه بدل ما نعمل حساب جديد */
      if (ph0 || hasData0) return aGoogleSession(uid, j.idToken, j.refreshToken || '', ph0);
      return aFsPatch('users/' + uid, {
      name: (AUTH.g.name || ''), email: (AUTH.g.email || ''), phone: p,
      subject: sub, createdAt: aNowTs(), lastSeen: aNowTs()
    }, j.idToken).then(function () {
      return aFsPatch('users/' + uid + '/profile/main', {
        name: (AUTH.g.name || ''), subject: sub, bio: '', photo: '', updatedAt: aNowTs()
      }, j.idToken).catch(function () { });
    }).then(function () {
      return aFsGet('users/' + uid, j.idToken);
    }).then(function (doc) {
      var f = (doc && doc.fields) || {};
      var acc = {
        v: 1, phone: p, uid: uid, name: (AUTH.g.name || ''), subject: sub, bio: '', photo: '',
        pw: null, rec: null, recUsed: true, verified: false, pending: false,
        fb: '', createdAt: Date.now(), trialStart: '', code: '',
        gmail: (AUTH.g.email || ''), mail: (AUTH.g.email || '')
      };
      AUTH.acc = acc;
      AUTH.idToken = j.idToken; AUTH.refresh = j.refreshToken || ''; AUTH.exp = 0;
      AUTH.fails = 0; AUTH.until = 0; AUTH.busy = false; AUTH.pendingPass = '';
      aSave();
      aUnlockNow();
      aToast('اتعمل حسابك بحساب جوجل');
      return aTrialSync(acc, AUTH.idToken).catch(function () { });
      });
    });
  }).catch(function (e) {
    AUTH.busy = false;
    var c = (e && e.code) || '';
    if (c === 'EMAIL_EXISTS') return aMsg('الإيميل ده مستخدم بالفعل — جرّب تدخل بيه');
    aMsg('الحساب متمش — جرّب تاني');
  });
}

function aGoogleLink() {
  if (AUTH.busy) return;
  var g = AUTH.g;
  if (!g || !g.tok) { aMsg('ابدأ بالدخول بجوجل تاني'); return; }
  var p = aDigits(aq('#gp') ? aq('#gp').value : '');
  var w = aq('#gw') ? aq('#gw').value : '';
  if (!aPhoneOk(p)) return aMsg('اكتب رقم موبايل مصري صح');
  if (w.length < 6) return aMsg('كلمة السر ٦ حروف على الأقل');
  if (!aOnline()) return aMsg('محتاج نت عشان نربط الحساب');
  AUTH.busy = true;
  aMsg('');
  aFbSignin(p, w).then(function (s) {
    return aFbIdp(g.tok, s.idToken).then(function (j) {
      AUTH.refresh = j.refreshToken || s.refresh;
      AUTH.exp = s.exp;
      return aServerAcc(s.uid, j.idToken || s.idToken, p, w).then(function (acc) {
        if (acc) acc.gmail = g.email || '';
        AUTH.busy = false;
        AUTH.pendingPass = w;
        aSave();
        aUnlockNow();
        aToast('اتربط حساب جوجل بحسابك');
        aSyncAccount(true);
      });
    });
  }).catch(function (e) {
    AUTH.busy = false;
    var c = (e && e.code) || '';
    if (c === 'EMAIL_NOT_FOUND' || c === 'INVALID_LOGIN_CREDENTIALS' || c === 'INVALID_PASSWORD' || c === 'INVALID_EMAIL') return aMsg('الرقم أو كلمة السر غلط');
    if (c === 'FEDERATED_USER_ID_ALREADY_LINKED' || c === 'CREDENTIAL_ALREADY_IN_USE') return aMsg('حساب جوجل ده مربوط بحساب تاني');
    aMsg('الربط متمش — جرّب تاني');
  });
}

function aGo(v) { AUTH.view = v || 'login'; AUTH.msg = ''; aRenderLogin(); }

function aUnlockNow() {
  aFailReset();
  AUTH.unlocked = true;
  if (typeof unlockNow === 'function') unlockNow();
  else { aq('#lock').classList.remove('on'); document.body.classList.remove('locked'); }
}
function aSetFbPass(a, oldFb, w) {
  try {
    if (!a) return;
    if (!oldFb || oldFb === w) { a.fb = w; aSave(); return; }
    aFbSignin(a.phone, oldFb).then(function (s) {
      return aFbUpdatePass(s.idToken, w).then(function () { a.fb = w; a.uid = s.uid; aSave(); });
    }).catch(function () { });
  } catch (e) { }
}
/* ترحيل صامت: خلي كلمة سر فايربيز هي كلمة سر المدرس (عشان يقدر يدخل من أي جهاز) */
function aMigratePass(a, w) { aSetFbPass(a, a && a.fb, w); }
function aLoginGo() {
  if (AUTH.busy) return;
  var p = aDigits(aq('#ap') ? aq('#ap').value : ''), w = aq('#aw') ? aq('#aw').value : '';
  var a = AUTH.acc;
  if (!aPhoneOk(p)) return aMsg('اكتب رقم موبايل مصري صح');
  if (aWait() > 0) { aTick(); return; }
  if (w.length < 6) return aMsg('كلمة السر ٦ حروف على الأقل');
  AUTH.busy = true;
  var localOk = !!(a && a.phone === p);
  (localOk ? aChk(a.pw, w) : Promise.resolve(false)).then(function (ok) {
    if (ok) {
      AUTH.busy = false;
      AUTH.pendingPass = w;
      aUnlockNow();
      aMigratePass(a, w);
      aSyncAccount(true);
      return;
    }
    /* مفيش حساب على الجهاز (أو كلمة السر المحلية غلط) → دخول بحساب موجود من فايربيز */
    if (!aOnline()) {
      AUTH.busy = false;
      var x = aFailAdd(); if (x) aTick(); else aMsg(localOk ? 'الرقم أو كلمة السر غلط' : 'مفيش نت — افتح النت عشان تدخل بحسابك على الجهاز ده');
      return;
    }
    aFbSignin(p, w).then(function (s) {
      AUTH.refresh = s.refresh; AUTH.exp = s.exp;
      return aServerAcc(s.uid, s.idToken, p, w).then(function () {
        try { aFsPatch('users/' + s.uid, { lastSeen: aNowTs() }, s.idToken).catch(function () { }); } catch (e) { }
        AUTH.busy = false;
        AUTH.pendingPass = w;
        aUnlockNow();
        aToast('دخلت بحسابك');
        aSyncAccount(true);
      });
    }).catch(function (e) {
      AUTH.busy = false;
      var c = (e && e.code) || '';
      if (c === 'EMAIL_NOT_FOUND') { aMsg('مفيش حساب بالرقم ده — اضغط «حساب جديد»'); return; }
      var y = aFailAdd(); if (y) aTick(); else aMsg('الرقم أو كلمة السر غلط');
    });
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
      var oldFb = a.fb;
      a.pw = rec; a.recUsed = true; a.rec = null; aSave();
      aSetFbPass(a, oldFb, w);
      AUTH.busy = false; AUTH.pendingPass = w;
      aFailReset();
      AUTH.unlocked = true;
      aSyncAccount(true);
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
      var oldFb = a.fb;
      a.pw = rec; aSave(); aFailReset();
      aSetFbPass(a, oldFb, n);
      AUTH.pendingPass = n;
      aSyncAccount(true);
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
  /* مدرس داخل بالفعل = قفل التطبيق بالرقم السري بتاعه، مش شاشة دخول */
  if (!AUTH.acc) { aShowLogin('login'); return; }
  if (AUTH_origRenderLock) AUTH_origRenderLock.apply(this, arguments);
}
function showLock(v) {
  if (!AUTH.acc) { aShowLogin('login'); return; }
  if (AUTH_origShowLock) return AUTH_origShowLock.apply(this, arguments);
}
function aGoSignup() { AUTH.view = 'signup'; aShowLogin('signup'); }

/* ---------- boot ---------- */
/* ---------- آخر نشاط على الجهاز: القفل التلقائي بعد ٢٤ ساعة غياب ---------- */
var AUTH_INACT_MS = 24 * 60 * 60 * 1000;
var AUTH_TOUCH_KEY = 'talabi-lastactive-v1';
function aTouch() { try { localStorage.setItem(AUTH_TOUCH_KEY, String(Date.now())); } catch (e) { } }
function aAway() {
  try { var t = Number(localStorage.getItem(AUTH_TOUCH_KEY) || 0); return t ? (Date.now() - t) : 0; } catch (e) { return 0; }
}
function aBoot() {
  aLoad();
  aFab();
  aFabPaint();
  /* حساب محفوظ = يدخل على طول، إلا لو آخر نشاط على الجهاز أقدم من ٢٤ ساعة */
  if (AUTH.acc) {
    if (aAway() > AUTH_INACT_MS) { AUTH.unlocked = false; aShowLogin('login'); }
    else { AUTH.unlocked = true; }
  }
  else if (!document.body.classList.contains('locked')) aShowLogin(aHasLocal() ? 'login' : 'signup');
  aTouch();
  /* قفل تلقائي بعد غياب ٦٠ ثانية (زي قفل التطبيق الأصلي) */
  var hid = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hid = Date.now(); }
    else {
      aFabPaint();
      if (AUTH.acc && aAway() > AUTH_INACT_MS) { AUTH.unlocked = false; aShowLogin('login'); }
      else aTouch();
    }
  });
  window.addEventListener('online', function () { if (AUTH.acc) aSyncAccount(true); });
  setInterval(aFabPaint, 1500);
  setInterval(aTouch, 60000);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aBoot);
else aBoot();
