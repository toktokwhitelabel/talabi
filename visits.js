/* ============================================================
   visits.js — عدّاد فتحات بسيط (11.6.5)
   بيكتب مستند واحد في Firestore collection "visits" فيه:
   الوقت (سيرفر)، المسار، مصدر الزيارة، ومعرّف جهاز مجهول.
   مفيش أي بيانات شخصية: مفيش IP ولا إيميل ولا أسماء.
   لو أي حاجة فشلت، بيتجاهلها في صمت ومبيعطلش التطبيق خالص.
   ============================================================ */
(function () {
  var API = 'AIzaSyCbnI6SgXaZz8QHk9oLzCBVIX-mU4dem3Y', PRJ = 'talabi-app-49ab7';
  var COLL = 'visits';

  function pageName() {
    var p = String(location.pathname || '').toLowerCase();
    if (p.indexOf('p.html') > -1) return 'p';
    if (p.indexOf('e.html') > -1) return 'e';
    if (p.indexOf('t.html') > -1) return 't';
    if (p.indexOf('gen.html') > -1) return 'gen';
    return 'index';
  }

  function deviceId() {
    try {
      var m = JSON.parse(localStorage.getItem('talabi-meta-v1') || '{}');
      if (m && m.dev) return String(m.dev).slice(0, 40);
    } catch (e) {}
    try {
      var v = localStorage.getItem('talabi-vid');
      if (!v) {
        v = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6);
        localStorage.setItem('talabi-vid', v);
      }
      return v;
    } catch (e) { return ''; }
  }

  function source() {
    var out = {}, q = null;
    try { q = new URLSearchParams(location.search || ''); } catch (e) {}
    if (q) {
      try { var s = q.get('utm_source'); if (s) out.src = String(s).slice(0, 80); } catch (e) {}
      try { var g = q.get('gclid'); if (g) out.gclid = String(g).slice(0, 120); } catch (e) {}
      try { var f = q.get('fbclid'); if (f) out.fbclid = String(f).slice(0, 120); } catch (e) {}
    }
    try {
      if (document.referrer) {
        var r = new URL(document.referrer);
        if (r.origin !== location.origin) out.ref = (r.host + r.pathname).slice(0, 180);
      }
    } catch (e) {}
    return out;
  }

  function send() {
    try {
      var fields = { path: { stringValue: pageName() } }, s = source();
      if (s.src) fields.src = { stringValue: s.src };
      if (s.ref) fields.ref = { stringValue: s.ref };
      if (s.gclid) fields.gclid = { stringValue: s.gclid };
      if (s.fbclid) fields.fbclid = { stringValue: s.fbclid };
      var d = deviceId();
      if (d) fields.dev = { stringValue: d };
      try { if (navigator.language) fields.lang = { stringValue: String(navigator.language).slice(0, 10) }; } catch (e) {}
      try { if (window.TALABI_VERSION) fields.v = { stringValue: String(window.TALABI_VERSION) }; } catch (e) {}
      var id = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      var body = {
        writes: [{
          update: { name: 'projects/' + PRJ + '/databases/(default)/documents/' + COLL + '/' + id, fields: fields },
          updateTransforms: [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }],
          currentDocument: { exists: false }
        }]
      };
      fetch('https://firestore.googleapis.com/v1/projects/' + PRJ + '/databases/(default)/documents:commit?key=' + API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        keepalive: true
      }).then(function () {}, function () {});
    } catch (e) {}
  }

  function boot() {
    /* إعادة تحميل مفروضة من service worker بعد تحديث: مش فتحة جديدة */
    try {
      var k = 'talabi-visit-' + pageName(), last = +(sessionStorage.getItem(k) || 0);
      if (last && (Date.now() - last) < 20000) return;
      sessionStorage.setItem(k, String(Date.now()));
    } catch (e) {}
    setTimeout(send, 700);
  }
  try {
    if (document.readyState === 'complete') boot();
    else window.addEventListener('load', boot);
  } catch (e) {}
})();
