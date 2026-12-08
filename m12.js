/* ============================================================
   طلابي v11.8 — «مذاكرتي»
   المدرس يكتب/يلزق نص الدرس (أو عنوانه) فيطلع:
   امتحان + مذكرة + واجب جاهزين للطباعة أو الواتساب.
   كله بيشتغل بدون إنترنت ومن غير أي خدمة مدفوعة.
   ============================================================ */
(function () {
  'use strict';

  var M12K = 'talabi-m12-v1';
  var M12 = { lessons: [], cfg: { ai: 0 }, at: 0 };

  function m12load() {
    try {
      var r = localStorage.getItem(M12K);
      if (!r) return;
      var d = JSON.parse(r) || {};
      M12.lessons = Array.isArray(d.lessons) ? d.lessons : [];
      M12.cfg = Object.assign({ ai: 0 }, d.cfg || {});
      M12.at = d.at || 0;
    } catch (e) { }
  }
  function m12save() {
    M12.at = Date.now();
    try { localStorage.setItem(M12K, JSON.stringify(M12)); }
    catch (e) { try { toast('مساحة التخزين قربت تمتلي — امسح درس قديم'); } catch (e2) { } }
  }
  function m12byId(id) {
    for (var i = 0; i < M12.lessons.length; i++) if (M12.lessons[i].id === id) return M12.lessons[i];
    return null;
  }
  function m12newId() {
    var s = '', r = new Uint8Array(8);
    try { crypto.getRandomValues(r); } catch (e) { for (var i = 0; i < 8; i++) r[i] = Math.floor(Math.random() * 256); }
    for (var j = 0; j < 8; j++) s += 'abcdefghjkmnpqrstuvwxyz23456789'[r[j] % 32];
    return 'l' + s;
  }

  /* ---------- أدوات نص عربي ---------- */
  var STOP = {};
  ('من في على الي إلى عن ان أن إن هذا هذه ذلك تلك التي الذي الذين مع او أو ثم قد كان كانت يكون تكون لا ما هو هي هم هن كل بعض بين بعد قبل عند لكن حتي حتى كما اذا إذا اي أي وهو وهي ومن وفي ولا وما وقد حيث غير نحو عليه عليها اليه إليه فيه فيها له لها به بها انه أنه انها أنها كذلك ايضا أيضا هناك هنا الان الآن جدا يمكن ممكن خلال ضد حول دون سوى مثل بسبب لان لأن لكنه ولكن اما أما وان وأن يا ايها أيها بهذا بذلك هؤلاء اول أول ثاني ثالث اكثر أكثر اقل أقل فيه وفيها علي وهو وهي وهو كذلك عليه منها منه بها بهم لكن كانت هناك حين الان بين كما وهذا وهذه والذي والتي ولم ولن الا إلا فان فإن قبل بعد هذا هذه هذي هنالك').split(/\s+/)
    .forEach(function (w) { if (w) STOP[m12n(w)] = 1; });

  function m12n(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0617-\u061A\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .toLowerCase();
  }
  function m12tokens(s) {
    return String(s || '').split(/[^\u0621-\u064Aa-zA-Z0-9]+/).filter(function (w) { return w.length > 0; });
  }
  function m12rng(seed) {
    var a = 0;
    for (var i = 0; i < String(seed).length; i++) a = (a * 31 + String(seed).charCodeAt(i)) | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function m12shuffle(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function m12uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) { var k = m12n(x); if (!k || seen[k]) return; seen[k] = 1; out.push(x); });
    return out;
  }

  /* ---------- تحليل نص الدرس ---------- */
  function m12isHeading(line) {
    var t = String(line || '').trim();
    if (!t) return false;
    if (/^(الدرس|الوحدة|الفصل|اولا|ثانيا|ثالثا|رابعا|خامسا|أولا|ثانيا|ثالثا)\b/.test(t)) return true;
    if (/^[\u2022\-\*]/.test(t)) return false;
    if (/[.؟!]$/.test(t)) return false;
    if (/^[\(\)\d\u0660-\u0669\.\-]+\s*[^\s]{0,4}$/.test(t)) return false;
    return t.length <= 46 && t.split(/\s+/).length <= 7;
  }
  function m12splitSents(line) {
    var out = [], buf = '';
    var parts = String(line).split(/([.؟!؛:])/);
    for (var i = 0; i < parts.length; i++) {
      buf += parts[i];
      if (/[.؟!؛:]/.test(parts[i])) {
        var s = buf.trim();
        if (s) out.push(s);
        buf = '';
      }
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  }

  /* نص ملزوق من غير نقط خالص (فقرة واحدة طويلة): بنقسّمها عند «و» على حدود الكلام
     عشان المحرك يلاقي جمل يطلّع منها أسئلة. الجمل العادية زي ما هي. */
  function m12splitLong(s) {
    s = String(s || '').trim();
    if (s.length <= 200) return [s];
    var out = [], rest = s;
    while (rest.length > 200) {
      var cut = -1, i = rest.indexOf(' و', 100);
      while (i > 0 && i < 200) { cut = i; i = rest.indexOf(' و', i + 2); }
      if (cut < 0) { cut = rest.indexOf(' و', 160); if (cut < 0) break; }
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (rest) out.push(rest);
    return out.length ? out : [s];
  }

  function m12parse(text) {
    var lines = String(text || '').replace(/\r/g, '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var sents = [], heads = [];
    lines.forEach(function (ln) {
      if (m12isHeading(ln)) {
        heads.push(ln.replace(/^[\u2022\-\*\s\d\.\)\:]+/, '').trim());
        return;
      }
      m12splitSents(ln.replace(/^[\u2022\-\*]\s*/, '')).forEach(function (s) {
        m12splitLong(s).forEach(function (piece) {
          if (piece.replace(/\s/g, '').length >= 20) {
            sents.push({ t: piece, h: heads.length ? heads[heads.length - 1] : '' });
          }
        });
      });
    });
    /* المصطلحات: كلمات ومجموعات من كلمتين متكررة أو طويلة */
    var freq = {}, orig = {}, order = {};
    function bump(k, w) {
      if (!freq[k]) { freq[k] = 0; orig[k] = w; order[k] = Object.keys(order).length; }
      freq[k]++;
    }
    sents.forEach(function (s) {
      /* بنقطّع الجملة عند علامات الترقيم عشان ما نعملش مصطلح من كلمتين ورا فاصلة */
      s.t.split(/[،,؛;:.؟!()\[\]«»"']+/).forEach(function (cl) {
        var tk = m12tokens(cl);
        for (var i = 0; i < tk.length; i++) {
          var w = tk[i], k = m12n(w);
          if (k.length >= 3 && !STOP[k] && !/^\d+$/.test(k)) bump(k, w);
          if (i < tk.length - 1) {
            var w2 = tk[i + 1], k2 = m12n(w2);
            if (k.length >= 3 && k2.length >= 3 && !STOP[k] && !STOP[k2]
              && !/^[بلكوف]/.test(k2) && !/^\d+$/.test(k2)) {
              bump(k + ' ' + k2, w + ' ' + w2);
            }
          }
        }
      });
    });
    var terms = Object.keys(order).map(function (k) {
      return { k: k, t: orig[k], n: freq[k], score: freq[k] * (k.indexOf(' ') > 0 ? 2.6 : 1) * (k.length >= 6 ? 1.25 : 1) };
    }).filter(function (x) {
      if (x.k.length < 4) return false;
      if (x.k.indexOf(' ') > 0) return x.n >= 2;
      return x.n >= 1;
    }).sort(function (a, b) { return b.score - a.score; });
    /* شيل المصطلح اللي جوه مصطلح أطول */
    var kept = [];
    terms.forEach(function (x) {
      for (var i = 0; i < kept.length; i++) {
        if (kept[i].k.indexOf(x.k) >= 0 && kept[i].k !== x.k) return;
        if (x.k.indexOf(kept[i].k) >= 0 && kept[i].k !== x.k && x.n <= kept[i].n) return;
      }
      kept.push(x);
    });
    terms = kept.slice(0, 60);
    /* نستبعد الأفعال المضارعة والكلمات اللي هي جزء من مصطلح مركب (زي «الدقيقة» من «الأمعاء الدقيقة») */
    var inPhrase = {};
    terms.forEach(function (x) { if (x.k.indexOf(' ') > 0) x.k.split(' ').forEach(function (w) { inPhrase[w] = 1; }); });
    terms = terms.filter(function (x) {
      var first = x.k.split(' ')[0];
      if (/^[وفبلك]/.test(first)) return false;
      if (/^[يتبن]/.test(first) && !/^ال/.test(first)) return false;
      if (x.k.indexOf(' ') > 0) return true;
      if (inPhrase[x.k]) return false;
      return true;
    });
    /* تعريفات: بنختار المصطلح المعروف اللي قبل "هو/هي" */
    var defs = [];
    sents.forEach(function (s) {
      var m = /^(.{3,80}?)\s+(هو|هي|هما|عبارة عن|يعرف بأنه|تعرف بأنها|يسمى|تسمى)\s+(.{8,})/.exec(s.t);
      if (!m) return;
      var left = m[1].replace(/^[\s\-\u2022]+/, '').trim();
      var name = '', bestLen = 0, ws = left.split(/\s+/);
      for (var i = 0; i < terms.length; i++) {
        var tt = terms[i].t;
        if ((left === tt || left.slice(-tt.length - 1) === ' ' + tt) && tt.length > bestLen) { name = tt; bestLen = tt.length; }
      }
      /* لو المبتدأ قصير، ناخده كامل (زي «الأمعاء الدقيقة») بدل ما نقع على آخر كلمة بس */
      if (ws.length <= 3 && ws.length * 1 >= 1) name = left;
      if (!name) { if (ws.length > 4) return; name = left; }
      if (name.length < 3) return;
      defs.push({ t: name, d: m[3].trim(), s: s.t, cop: m[2] });
    });
    var NUMS = /[\d\u0660-\u0669]|(ثلاث|أربع|خمس|ست|سبع|ثمان|تسع|عشر|مائة|مئة|ألف|مليون|نصف|ثلث|ربع|ضعف|ضعفين|ساعتين|ساعتان|دقيقتين|يومين|أسبوعين|شهرين|سنتين)/;
    var nums = sents.filter(function (s) { return NUMS.test(s.t); }).map(function (s) { return s.t; });
    return { heads: heads, sents: sents, terms: terms, defs: defs, nums: nums };
  }

  /* ---------- جودة: جمل كاملة، وخيارات من غير أي تكرار في نفس الورقة ---------- */
  var BAD_START = (function () {
    var w = ('و ثم كما لكن بل او في من على عن الي الى بسبب حيث وفيها فيها منه منها به بها له لها عليه عليها اليه إليه كذلك ايضا أيضا هذا هذه ذلك تلك التي الذي هؤلاء هكذا لذلك لذا وعندها عندها اذ إذ اما أما وان وأن وهو وهي ومن وفي ولا وما وقد بين بعد قبل عند مع ضد حول دون سوى مثل'.split(' '));
    var o = {}; w.forEach(function (x) { o[m12n(x)] = 1; }); return o;
  })();
  function m12okLine(t) {
    t = String(t || '').trim();
    if (t.length < 28) return false;
    if (/^[\u2022\-\*\u2013\u2014•]/.test(t)) return false;
    var ws = t.split(/\s+/);
    if (!BAD_START[m12n(ws[0])]) return true;
    /* جملة بادئة برابط (ثم / في / بعد / أما...) دي طبيعة الشرح المتصل مش عيب.
       زمان كانت بتترمي، وكان النص المترابط بيطلع منه سؤال أو اتنين. بنقبلها لو طويلة
       وفيها كلام كفاية بعد الرابط. */
    if (ws.length < 6 || t.length < 45) return false;
    return !BAD_START[m12n(ws[1])];
  }

  /* البوابة: النص بيتقبل لو فيه كلام معقول. مش بنشترط عدد أسئلة معين —
     لو النص طلع سؤالين أو تلاتة بناخدهم وبنكمّل. */
  var M12_MIN_WORDS = 40;   /* أقل عدد كلمات يعتبر شرح */
  var M12_MIN_SENTS = 2;    /* أقل عدد جمل كاملة */
  function m12gate(text) {
    var txt = String(text || '').replace(/\s+/g, ' ').trim();
    var words = txt.split(/\s+/).filter(function (w) { return /[\u0621-\u064Aa-zA-Z0-9]/.test(w); }).length;
    if (words < M12_MIN_WORDS) {
      return {
        ok: false, words: words, sents: 0,
        msg: 'النص قصير أوي — محتاج ' + M12_MIN_WORDS + ' كلمة على الأقل. الصق فقرة كاملة من الدرس (٤ أو ٥ سطور) وجرّب تاني.'
      };
    }
    var A;
    try { A = m12parse(txt); } catch (e) { A = { sents: [] }; }
    var usable = (A.sents || []).filter(function (s) { return m12okLine(s.t); }).length;
    if (usable < M12_MIN_SENTS) {
      return {
        ok: false, words: words, sents: usable,
        msg: 'الكلام ده مش شرح — محتاج جملتين كاملتين على الأقل. الصق فقرة من الكتاب فيها جمل كاملة، مش عنوان ولا كام كلمة.'
      };
    }
    return { ok: true, words: words, sents: usable, A: A };
  }
  function m12qcount(n) {
    if (n === 1) return 'سؤال واحد';
    if (n === 2) return 'سؤالين';
    return n + ' أسئلة';
  }
  function m12kindOf(t) {
    t = String(t || '');
    return (t.length > 42 || /[.؟!،]$/.test(t)) ? 'def' : 'term';
  }
  /* رقم = أرقام لوحدها أو كلمة عدد كاملة (مش أي كلمة بتبدأ بـ«الف» زي «الفم») */
  var NUMWORD = /^(ثلاث|أربع|خمس|ست|سبع|ثمان|تسع|عشر|عشرين|ثلاثين|أربعين|خمسين|مائه|مائة|الف|ألف|مليون|ساعتين|ساعتان|دقيقتين|يومين|اسبوعين|أسبوعين|شهرين|سنتين)(\s|$)/;
  function m12isNum(t) {
    t = String(t || '').trim();
    return /^[\d\u0660-\u0669]+$/.test(t) || NUMWORD.test(t);
  }
  function m12numPool(head) {
    var k = m12n(head);
    if (/^[0-9]+$/.test(k)) return ['3', '4', '5', '6', '7', '8', '9'];
    /* المثنى قبل «ين»: «ساعتين» كانت بتتحوّل لـ«ستين» والجملة تطلع مكسورة */
    if (/(تين|تان)$/.test(k)) return ['ساعتين', 'دقيقتين', 'يومين', 'أسبوعين', 'شهرين', 'سنتين'];
    if (/ين$/.test(k)) return ['عشرين', 'ثلاثين', 'أربعين', 'خمسين', 'ستين'];
    return ['ثلاث', 'أربع', 'خمس', 'ست', 'سبع', 'ثمان', 'تسع', 'عشر'];
  }
  var NUMVAL = { 'ثلاث': 3, 'أربع': 4, 'خمس': 5, 'ست': 6, 'سبع': 7, 'ثمان': 8, 'تسع': 9, 'عشر': 10, 'عشرين': 20, 'ثلاثين': 30, 'أربعين': 40, 'خمسين': 50, 'ستين': 60 };
  function m12numVal(x) {
    var t = String(x || '').trim();
    if (/^[0-9]+$/.test(t)) return parseInt(t, 10);
    return NUMVAL[t] || NUMVAL[m12n(t)] || 0;
  }
  /* بنختار أبعد رقم عن الأصل — الرقم القريب ممكن يطلع صح فعلاً (زي ٣٠ => ٢٠) */
  function m12numSwap(old) {
    var k = m12n(old), pool = m12numPool(old), base = m12numVal(old), best = '', bestD = -1;
    for (var i = 0; i < pool.length; i++) {
      if (m12n(pool[i]) === k) continue;
      var d = Math.abs(m12numVal(pool[i]) - base);
      if (d > bestD) { bestD = d; best = pool[i]; }
    }
    return best;
  }
  function m12numOpts(answer, reg, rnd) {
    var mm = /^(\S+)\s+(\S+)$/.exec(String(answer).trim());
    var head = mm ? mm[1] : String(answer).trim(), unit = mm ? mm[2] : '';
    var out = [], cands = m12shuffle(m12numPool(head), rnd);
    for (var i = 0; i < cands.length && out.length < 3; i++) {
      if (m12n(cands[i]) === m12n(head)) continue;
      var o = unit ? (cands[i] + ' ' + unit) : cands[i];
      if (reg.opt[m12n(o)]) continue;
      out.push(o);
    }
    return out.length === 3 ? out : null;
  }
  function m12opts(pool, answer, reg, rnd, kind) {
    var out = [], k0 = m12n(answer), cands = m12shuffle(pool, rnd);
    for (var i = 0; i < cands.length && out.length < 3; i++) {
      var c = cands[i], k = m12n(c);
      if (!k || k === k0) continue;
      if (reg.opt[k]) continue;
      if (kind && m12kindOf(c) !== kind) continue;
      out.push(c);
    }
    return out.length === 3 ? out : null;
  }

  /* تعريفات: التعريف الصحيح + ٣ تعريفات تانية ما اتستخدموش قبل كده */
  function m12defQs(A, reg, rnd, max) {
    var out = [], bodySent = {};
    A.defs.forEach(function (d) { if (d.d) bodySent[m12n(d.d)] = d.s; });
    var ds = m12shuffle(A.defs.filter(function (d) {
      return d && d.d && d.d.length >= 15 && d.t && m12okLine(d.s);
    }), rnd);
    ds.forEach(function (d) {
      if (out.length >= max) return;
      if (reg.sent[m12n(d.s)] || reg.opt[m12n(d.d)] || reg.term[m12n(d.t)]) return;
      var pool = A.defs.filter(function (x) { return m12n(x.d) !== m12n(d.d); }).map(function (x) { return x.d; });
      var opts = m12opts(pool, d.d, reg, rnd, 'def');
      if (!opts) return;
      [d.d].concat(opts).forEach(function (o) {
        reg.opt[m12n(o)] = 1;
        if (bodySent[m12n(o)]) reg.sent[m12n(bodySent[m12n(o)])] = 1;
      });
      reg.sent[m12n(d.s)] = 1; reg.term[m12n(d.t)] = 1;
      var all = m12shuffle([d.d].concat(opts), rnd);
      out.push({ type: 'mcq', kind: 'def', q: 'اختر التعريف الصحيح: ' + d.t, o: all, c: all.indexOf(d.d), k: d.d });
    });
    return out;
  }

  /* أكمل: الفراغ مش في أول الجملة، والخيارات من نفس نوع الكلمة */
  function m12fillQs(A, reg, rnd, max) {
    var out = [], defS = {};
    A.defs.forEach(function (d) { if (d.d) defS[m12n(d.s)] = 1; });
    var cands = m12shuffle(A.sents, rnd);
    for (var i = 0; i < cands.length && out.length < max; i++) {
      var s = cands[i].t;
      if (!m12okLine(s) || reg.sent[m12n(s)] || defS[m12n(s)]) continue;
      var hit = null, idx = -1;
      for (var j = 0; j < A.terms.length; j++) {
        var tm = A.terms[j];
        if (reg.term[m12n(tm.t)] || reg.opt[m12n(tm.t)]) continue;
        var p = s.indexOf(tm.t);
        if (p < 14) continue;
        /* الفراغ لازم يكون كلمة كاملة: مش جوه كلمة أطول ومش ملزوق بحرف جر */
        var pre = p > 0 ? s.charAt(p - 1) : ' ', post = s.charAt(p + tm.t.length);
        if (!/[\s،.:؛!؟(\-]/.test(pre)) continue;
        if (post && !/[\s،.:؛!؟)\-]/.test(post)) continue;
        if (p + tm.t.length >= s.length - 1) continue;
        hit = tm; idx = p; break;
      }
      if (!hit) continue;
      var opts = null;
      if (m12isNum(hit.t)) {
        opts = m12numOpts(hit.t, reg, rnd);
      } else {
        var single = hit.t.indexOf(' ') < 0;
        var pool = A.terms.filter(function (x) {
          if (m12n(x.t) === m12n(hit.t)) return false;
          if (m12isNum(x.t)) return false;
          if (s.indexOf(x.t) >= 0) return false;
          if (single) return x.t.indexOf(' ') < 0;
          /* مصطلح مركب: نفضّل اللي بيبدأ بـ«ال» عشان يبقى اسم زي الإجابة */
          return /^ال/.test(x.t);
        }).map(function (x) { return x.t; });
        opts = m12opts(pool, hit.t, reg, rnd, 'term');
      }
      if (!opts) continue;
      reg.sent[m12n(s)] = 1; reg.term[m12n(hit.t)] = 1;
      var all = m12shuffle([hit.t].concat(opts), rnd);
      all.forEach(function (o) { reg.opt[m12n(o)] = 1; });
      out.push({ type: 'mcq', kind: 'fill', q: 'أكمل: ' + s.slice(0, idx) + 'ــــــــــ' + s.slice(idx + hit.t.length), o: all, c: all.indexOf(hit.t), k: hit.t });
    }
    return out;
  }

  /* صح/خطأ: الجملة الصح بتتاخد زي ما هي، والغلط بيتعمل بطريقتين آمنتين بس:
     تغيير رقم، أو تبديل التعريف نفسه (مش تبديل كلمة جوه الجملة) */
  var NUMRE = /(?:^|\s)([٠-٩\d]+|ساعتين|ساعتان|دقيقتين|يومين|أسبوعين|شهرين|سنتين|ثلاث|أربع|خمس|ست|سبع|ثمان|تسع|عشر|عشرين|ثلاثين|أربعين|خمسين)(?=\s|$|[.،])/;
  /* الأعداد المركبة (ثمانية عشر / ثلاثة عشر): بنبدّل الجزء الأول بس،
     عشان الجملة تفضل عربية سليمة بدل «ثمانية ثلاث» */
  var NUMTEN = /(?:^|\s)(اثنا|اثني|ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة)\s+عشر(?=\s|$|[.،])/;
  function m12falseOf(s, A, reg, rnd, bk) {
    var t10 = NUMTEN.exec(s);
    if (t10) {
      var units = ['ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
      var cur = m12n(t10[1]);
      var alts = units.filter(function (u) { return m12n(u) !== cur; });
      var pick = alts[Math.floor(rnd() * alts.length)];
      var s10 = s.replace(t10[0], t10[0].replace(t10[1], pick));
      if (s10 && s10 !== s) return { q: s10, sk: m12n(s), s2: m12n(s10), bk: bk };
    }
    var m = NUMRE.exec(s);
    if (m) {
      var nw = m12numSwap(m[1]);
      var s2 = nw ? s.replace(m[1], nw) : '';
      if (s2 && s2 !== s) return { q: s2, sk: m12n(s), s2: m12n(s2), bk: bk };
    }
    var dm = /^(.{3,45}?)\s+(هو|هي|هما)\s+(.{12,})$/.exec(s);
    if (dm) {
      var body = dm[3], cop = dm[2], subj = dm[1].trim();
      var other = m12shuffle(A.defs.filter(function (x) {
        return m12n(x.d) !== m12n(body) && !reg.opt[m12n(x.d)] && !reg.def[m12n(x.d)];
      }), rnd)[0];
      if (other) {
        var q = subj + ' ' + cop + ' ' + other.d;
        return { q: q, sk: m12n(s), s2: m12n(q), bk: bk, body: m12n(other.d) };
      }
      /* مفيش تعريف فاضي: نبدّل المبتدأ بمصطلح تاني بنفس صيغة التعريف (هو/هي) */
      if (!reg.def[m12n(body)]) {
        var alt = m12shuffle(A.defs.filter(function (x) {
          return x.cop === cop && m12n(x.t) !== m12n(subj) && !reg.term[m12n(x.t)] && !reg.sent[m12n(x.s)];
        }), rnd)[0];
        if (alt) {
          var q2 = alt.t + ' ' + cop + ' ' + body;
          return { q: q2, sk: m12n(s), s2: m12n(q2), bk: bk, altSent: m12n(alt.s), body2: m12n(body) };
        }
      }
    }
    return null;
  }
  function m12tfQs(A, reg, rnd, max) {
    var bodyOf = {};
    A.defs.forEach(function (d) { if (d.d) bodyOf[m12n(d.s)] = m12n(d.d); });
    var trues = [], falses = [], cands = m12shuffle(A.sents, rnd);
    for (var i = 0; i < cands.length; i++) {
      var s = cands[i].t, sk = m12n(s);
      if (!m12okLine(s) || reg.sent[sk]) continue;
      var bk = bodyOf[sk] || '';
      if (bk && reg.def[bk]) continue;
      var f = m12falseOf(s, A, reg, rnd, bk);
      if (f && !reg.sent[f.s2]) falses.push(f);
      trues.push({ q: s, sk: sk, bk: bk });
    }
    var out = [], falses_used = 0;
    while (out.length < max && (trues.length || falses.length)) {
      var takeFalse = falses.length && (out.length % 2 === 1 || !trues.length);
      if (takeFalse) {
        var f2 = falses.shift();
        if (reg.sent[f2.sk] || reg.sent[f2.s2]) continue;
        if (f2.bk && reg.def[f2.bk]) continue;
        if (f2.body && (reg.def[f2.body] || reg.opt[f2.body])) continue;
        if (f2.body2 && reg.def[f2.body2]) continue;
        reg.sent[f2.sk] = 1; reg.sent[f2.s2] = 1;
        if (f2.bk) reg.def[f2.bk] = 1;
        if (f2.body) { reg.opt[f2.body] = 1; reg.def[f2.body] = 1; }
        if (f2.altSent) reg.sent[f2.altSent] = 1;
        if (f2.body2) reg.def[f2.body2] = 1;
        falses_used++;
        out.push({ type: 'tf', kind: 'tf', q: f2.q, a: 0 });
      } else {
        var t = trues.shift();
        if (reg.sent[t.sk] || (t.bk && reg.def[t.bk])) continue;
        reg.sent[t.sk] = 1;
        if (t.bk) reg.def[t.bk] = 1;
        out.push({ type: 'tf', kind: 'tf', q: t.q, a: 1 });
      }
    }
    /* لو مفيش ولا جملة خطأ سليمة، مش نعمل قسم كله «صح» */
    if (!falses_used && out.length > 2) out = out.slice(0, 2);
    return out;
  }

  function m12saQs(A, rnd, n) {
    var out = [], seen = {};
    m12shuffle(A.heads, rnd).forEach(function (h) {
      if (out.length >= n || seen[m12n(h)] || String(h).length < 4) return;
      seen[m12n(h)] = 1;
      out.push({ type: 'sa', q: 'اشرح بإيجاز: ' + h });
    });
    if (out.length < n) {
      m12shuffle(A.terms, rnd).forEach(function (t) {
        if (out.length >= n || seen[m12n(t.t)]) return;
        seen[m12n(t.t)] = 1;
        out.push({ type: 'sa', q: 'اكتب ما تعرفه عن: ' + t.t });
      });
    }
    return out;
  }

  /* فحص آلي: مفيش سؤال يطلع من غير مفتاح مطابق للخيار الصح حرفيًا */
  function m12validQ(q) {
    if (!q || !q.q) return false;
    if (q.type === 'mcq') {
      if (!q.o || q.o.length !== 4) return false;
      if (typeof q.c !== 'number' || q.c < 0 || q.c > 3) return false;
      if (q.o[q.c] !== q.k) return false;
      var seen = {};
      for (var i = 0; i < q.o.length; i++) {
        var kk = m12n(q.o[i]);
        if (!kk || seen[kk]) return false;
        seen[kk] = 1;
      }
      return true;
    }
    return q.a === 0 || q.a === 1;
  }

  function m12build(L, seed) {
    var A = m12parse(L.text || '');
    var rnd = m12rng((L.id || '') + ':' + (seed || 1) + ':' + (L.text || '').length);

    /* ورقة الامتحان: تعريفات الأول، وبعدها أكمل، وبعدها صح/خطأ — بنفس سجل المنع */
    var reg = { sent: {}, opt: {}, term: {}, def: {} };
    var defq = m12defQs(A, reg, rnd, 2);
    /* صح/خطأ قبل «أكمل» عشان جمل الأرقام تفضل متاحة وتطلع فيها جمل خطأ حقيقية */
    var tf = m12tfQs(A, reg, rnd, 4);
    var mcq = defq.concat(m12fillQs(A, reg, rnd, 6 - defq.length)).slice(0, 6);

    /* الواجب: ورقة تانية بسجل لوحده */
    var reg2 = { sent: {}, opt: {}, term: {}, def: {} };
    var hwFill = m12fillQs(A, reg2, rnd, 5);
    var hwTf = m12tfQs(A, reg2, rnd, 4);
    var sa = m12saQs(A, rnd, 3);

    /* المذكرة */
    var byHead = {}, order = [];
    A.sents.forEach(function (s) {
      if (!m12okLine(s.t)) return;
      var k = s.h || 'الدرس';
      if (!byHead[k]) { byHead[k] = []; order.push(k); }
      if (byHead[k].length < 3 && byHead[k].indexOf(s.t) < 0) byHead[k].push(s.t);
    });
    var sumLines = [];
    order.slice(0, 7).forEach(function (h) { sumLines.push({ h: h, lines: byHead[h] }); });
    var objectives = (A.heads.length ? A.heads.slice(0, 5) : ['فهم الدرس', 'استخدام المصطلحات', 'حل تدريبات الدرس'])
      .map(function (h) { return 'أن يتعرف الطالب على ' + String(h).replace(/[:：]$/, ''); });
    var termsOut = A.defs.filter(function (d) { return d.d && m12okLine(d.s); }).slice(0, 8).map(function (d) { return { t: d.t, d: d.d }; });
    if (!termsOut.length) termsOut = A.terms.slice(0, 8).map(function (x) { return { t: x.t, d: '' }; });

    var examItems = mcq.concat(tf).filter(m12validQ);
    var hwFillOk = hwFill.filter(m12validQ), hwTfOk = hwTf.filter(m12validQ);
    return {
      at: Date.now(),
      seed: seed || 1,
      words: A.sents.length,
      exam: { items: examItems, marks: examItems.length },
      note: {
        objectives: objectives,
        terms: termsOut,
        summary: sumLines,
        numbers: (function () {
          /* أرقام جديدة بس — مش بنكرر جمل موجودة في الملخص */
          var used = {};
          sumLines.forEach(function (g) { (g.lines || []).forEach(function (l) { used[m12n(l)] = 1; }); });
          return A.nums.filter(function (x) { return m12okLine(x) && !used[m12n(x)]; }).slice(0, 5);
        })(),
        review: sa.map(function (x) { return x.q; })
      },
      hw: { fill: hwFillOk, tf: hwTfOk, sa: sa, bank: m12bank(hwFillOk) }
    };
  }
  function m12bank(fill) {
    var b = m12uniq(fill.map(function (x) { return x.k; }).filter(function (w) { return w.indexOf(' ') < 0; }));
    if (b.length < 3) b = m12uniq(fill.map(function (x) { return x.k; }));
    return b;
  }

  /* ---------- التحسين بالذكاء الاصطناعي (مقسّم لدروس طويلة) ---------- */
  var M12_WORKER = 'https://talabi-ai.tuktuk7ba.workers.dev';
  var M12_CHUNK = 600;      /* حروف لكل جزء */
  var M12_MAX_CHUNKS = 6;   /* سقف الأجزاء — الزيادة بتفضل على المحرك المحلي */
  /* النداء بيروح للـWorker (المفتاح Secret هناك، مش في الصفحة)، والتوكن توكن المدرس */
  function m12aiToken() {
    return Promise.resolve().then(function () {
      if (typeof fbCToken === 'function') return fbCToken();
      if (typeof C !== 'undefined' && C && C.idToken) return C.idToken;
      return '';
    }).catch(function () { return ''; });
  }

  /* تقسيم نص الدرس عند حدود الجمل لأجزاء ~M12_CHUNK حرف */
  function m12split(text) {
    var t = String(text || '').replace(/\r/g, ' ').replace(/\s+/g, ' ').trim();
    var sents = [], buf = '';
    for (var i = 0; i < t.length; i++) {
      var ch = t.charAt(i);
      buf += ch;
      if (ch === '.' || ch === '!' || ch === '?' || ch === '؟' || ch === '؛') {
        if (buf.trim()) sents.push(buf.trim());
        buf = '';
      }
    }
    if (buf.trim()) sents.push(buf.trim());
    var out = [], cur = '';
    function flush() { if (cur) { out.push(cur); cur = ''; } }
    sents.forEach(function (s) {
      while (s.length > M12_CHUNK) { flush(); out.push(s.slice(0, M12_CHUNK)); s = s.slice(M12_CHUNK); }
      if (cur && (cur.length + 1 + s.length) > M12_CHUNK) flush();
      cur = cur ? (cur + ' ' + s) : s;
    });
    flush();
    /* آخر جزء أقصر من ١٤٠ حرف نضمّه للي قبله (الـWorker بيرفض أقل من ١٢٠) */
    if (out.length > 1 && out[out.length - 1].length < 140) {
      var tail = out.pop();
      out[out.length - 1] = out[out.length - 1] + ' ' + tail;
    }
    return out;
  }

  function m12aiGen(title, text) {
    return m12aiToken().then(function (t) {
      if (!t) throw new Error('no_token');
      return fetch(M12_WORKER + '/v1/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + t },
        body: JSON.stringify({ title: String(title || '').slice(0, 90), text: String(text || '') })
      }).then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok) throw new Error((j && j.error) || ('http_' + r.status));
          return j;
        });
      });
    });
  }

  /* رسالة واضحة للمدرس حسب سبب الفشل */
  function m12aiMsg(code) {
    var c = String(code || '');
    if (c === 'no_token') return 'سجّل دخول بحسابك عشان التحسين الذكي';
    if (c === 'too_long') return 'الدرس أطول من ٦ أجزاء — الورقة اتعملت بالمحرك المحلي';
    if (c === 'user_daily_cap' || c === 'app_daily_cap') return 'حصّة التحسين الذكي خلصت النهاردة — الورقة اتعملت بالمحرك المحلي';
    return 'التحسين الذكي مش متاح دلوقتي — الورقة اتعملت بالمحرك المحلي';
  }

  /* دمج نتائج الأجزاء: من غير أسئلة أو خيارات أو مصطلحات مكرّرة، وبنفس شكل رد الـWorker */
  function m12merge(parts) {
    var items = [], seenQ = {}, seenOpt = {}, objectives = [], terms = [], summary = [], numbers = [],
      fill = [], tf = [], sa = [], bank = [], review = [];
    function addTerm(x) {
      var k = m12n(x && x.t);
      if (!k || terms.some(function (y) { return m12n(y.t) === k; })) return;
      terms.push(x);
    }
    parts.forEach(function (r) {
      var ex = (r && r.exam) || {}, nt = (r && r.note) || {}, hw = (r && r.hw) || {};
      (ex.items || []).forEach(function (it) {
        var k = m12n(it && it.q);
        if (!k || seenQ[k]) return;
        if (it.type === 'mcq') {
          var dup = false;
          (it.o || []).forEach(function (o) { if (seenOpt[m12n(o)]) dup = true; });
          if (dup) return;
          (it.o || []).forEach(function (o) { seenOpt[m12n(o)] = 1; });
        }
        seenQ[k] = 1;
        items.push(it);
      });
      objectives = m12uniq(objectives.concat(nt.objectives || []));
      (nt.terms || []).forEach(addTerm);
      summary = summary.concat(nt.summary || []);
      numbers = m12uniq(numbers.concat(nt.numbers || []));
      review = m12uniq(review.concat(nt.review || []));
      fill = fill.concat(hw.fill || []);
      tf = tf.concat(hw.tf || []);
      sa = sa.concat(hw.sa || []);
      bank = m12uniq(bank.concat(hw.bank || []));
    });
    items = items.slice(0, 12);
    fill = fill.slice(0, 6); tf = tf.slice(0, 4); sa = sa.slice(0, 3);
    bank = m12uniq(fill.map(function (q) { return q.k; }).concat(bank)).slice(0, 12);
    return {
      source: 'ai', at: Date.now(),
      exam: { items: items, marks: items.length },
      note: {
        objectives: objectives.slice(0, 5), terms: terms.slice(0, 8),
        summary: summary.slice(0, 7), numbers: numbers.slice(0, 5), review: review.slice(0, 5)
      },
      hw: { fill: fill, tf: tf, sa: sa, bank: bank }
    };
  }

  function m12aiRun(L) {
    var chunks = m12split(L.text);
    if (chunks.length > M12_MAX_CHUNKS) return Promise.reject(new Error('too_long'));
    var parts = [], chain = Promise.resolve();
    chunks.forEach(function (c, i) {
      chain = chain.then(function () {
        L.aiProg = (i + 1) + '/' + chunks.length;
        return m12aiGen(L.title, c).then(function (r) { parts.push(r); });
      });
    });
    return chain.then(function () { L.aiProg = ''; return m12merge(parts); });
  }

  /* تحسين في الخلفية: المحرك المحلي بيطلع الورقة فورًا، ولما الـAI يرد بنستبدلها ونحفظ */
  function m12aiUpgrade(L) {
    L.aiState = 'run'; L.aiMsg = ''; L.aiErr = '';
    m12aiRun(L).then(function (res) {
      if (!res || !res.exam || !res.exam.items || res.exam.items.length < 2) throw new Error('weak_output');
      L.out = res; L.aiAt = Date.now(); L.aiState = 'ok'; L.aiProg = '';
      m12save();
      if (M12V && M12V.id === L.id) { try { m12Open(L.id); } catch (e) { } }
      toast('الأسئلة اتولّدت بالذكاء الاصطناعي (' + res.exam.items.length + ' سؤال)');
    }).catch(function (e) {
      L.aiState = 'off'; L.aiProg = '';
      L.aiMsg = m12aiMsg(e && e.message);
      try { console.warn('m12 ai:', e && e.message); } catch (x) { }
      m12save();
      toast(L.aiMsg);
      if (M12V && M12V.id === L.id) { try { render(); } catch (x) { } }
    });
  }

  /* ============================================================
     الواجهة
     ============================================================ */
  var SUBJECTS = ['رياضيات', 'لغة عربية', 'لغة إنجليزية', 'علوم', 'دراسات اجتماعية', 'فيزياء', 'كيمياء', 'أحياء', 'جغرافيا', 'تاريخ', 'فلسفة ومنطق', 'تربية دينية', 'حاسب آلي', 'لغة فرنسية'];

  function m12pro() { try { return !!(licOk() && M.lic && M.lic.plan === 'P'); } catch (e) { return false; } }
  function m12date(s) {
    var d = s ? new Date(s) : new Date();
    return d.getDate() + ' ' + ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][d.getMonth()] + ' ' + d.getFullYear();
  }
  function m12gname(gid) { try { var g = G(gid); return g ? g.name : ''; } catch (e) { return ''; } }
  function m12tname() {
    var t = '';
    try { t = (JSON.parse(localStorage.getItem('talabi-v8-v1') || '{}').tname) || ''; } catch (e) { }
    if (!t) { try { t = (window.AUTH && AUTH.acc && AUTH.acc.name) || ''; } catch (e) { } }
    if (!t) { try { t = (JSON.parse(localStorage.getItem('talabi-x9-v1') || '{}').tn) || ''; } catch (e) { } }
    return String(t || '');
  }

  function viewMu() {
    var L = M12.lessons.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    var nogroups = !(S.groups && S.groups.length);
    var h = '<div class="m12hero"><b>مذاكرتي</b><span>من درسك في الكتاب: امتحان + مذكرة + واجب جاهزين في دقيقة</span></div>';
    if (nogroups) {
      h += '<section class="card" style="padding:16px;text-align:center"><b style="display:block;font-size:17px">ابدأ بمجموعة</b>'
        + '<p class="mut" style="margin:6px 0 12px">المذاكرات بتتربط بمجموعة عشان تعرف تبعت الامتحان والواجب لطلابها.</p>'
        + '<button class="pri" style="width:100%" data-act="setTab" data-args="[&quot;m&quot;]">افتح المجموعات والطلاب</button></section>';
      return h;
    }
    h += '<button class="pri" style="width:100%;margin:0 0 10px" data-act="m12Form" data-args="[]">+ درس جديد</button>';
    h += '<section class="card" style="padding:12px 14px"><div class="m12steps">'
      + '<div><i>1</i><span>اكتب عنوان الدرس ونصه (أو ألصقه من أي كتاب PDF)</span></div>'
      + '<div><i>2</i><span>التطبيق يطلّع امتحان ومذكرة وواجب</span></div>'
      + '<div><i>3</i><span>اطبع، أو ابعت على واتساب، أو حوّله امتحان أونلاين</span></div>'
      + '</div></section>';
    if (!L.length) {
      h += '<div class="empty"><p>لسه مفيش مذاكرات.<br>ابدأ بدرس واحد وشوف الشكل اللي هيطلع.</p></div>';
      return h + m12aiNote();
    }
    h += '<div class="stitle">مذاكراتك (' + L.length + ')</div><section class="card" style="padding:2px 14px">';
    L.forEach(function (x) {
      var g = m12gname(x.gid);
      var nq = x.out && x.out.exam ? (x.out.exam.items || []).length : 0;
      h += '<button class="row" data-act="m12Open" data-args="' + AJ([x.id]) + '">'
        + '<span class="nm">' + esc(x.title || 'درس')
        + '<div class="mut" style="font-size:12px">' + esc([g, x.subject, x.grade].filter(Boolean).join(' · ')) + ' · ' + nq + ' سؤال · ' + m12date(x.at) + '</div></span>'
        + '<span class="chip c-ok">مذاكرة</span></button>';
    });
    h += '</section>';
    return h + m12aiNote();
  }
  function m12aiNote() {
    return '<div class="m12ai">🤖 التوليد من <b>صورة</b> الدرس بالذكاء الاصطناعي جاهز في الخطة، ومستني موافقة على مفتاح الخدمة. دلوقتي التوليد بيشتغل من نص الدرس، بدون إنترنت وبدون أي مصاريف.</div>';
  }

  /* ---------- فورم الدرس ---------- */
  function m12Form(id) {
    var L = id ? m12byId(id) : null;
    var gopts = (S.groups || []).map(function (g) {
      return '<option value="' + esc(g.id) + '"' + (L && L.gid === g.id ? ' selected' : '') + '>' + esc(g.name) + '</option>';
    }).join('');
    var sopts = SUBJECTS.map(function (s) {
      return '<option value="' + esc(s) + '"' + (L && L.subject === s ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('');
    var stg = (typeof STAGES !== 'undefined' ? STAGES : ['الصف الأول الإعدادي', 'الصف الثاني الإعدادي', 'الصف الثالث الإعدادي']).map(function (s) {
      return '<option value="' + esc(s) + '"' + (L && L.grade === s ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('');
    window.__m12img = (L && L.img) || '';
    openM('<h3>' + (id ? 'تعديل الدرس' : 'درس جديد') + '</h3>'
      + '<label>عنوان الدرس</label><input id="m12t" value="' + esc(L ? L.title : '') + '" placeholder="مثال: الجهاز الهضمي في الإنسان">'
      + '<div class="two"><div><label>المجموعة</label><select id="m12g">' + gopts + '</select></div>'
      + '<div><label>المادة</label><select id="m12s">' + sopts + '</select></div></div>'
      + '<label>الصف</label><select id="m12gr">' + stg + '</select>'
      + '<label>نص الدرس (الأهم — كل ما النص أوضح، الأسئلة تطلع أحسن)</label>'
      + '<textarea id="m12x" style="direction:rtl;font-size:15px;min-height:170px" placeholder="الصق هنا نص الدرس من الكتاب، أو اكتب أهم الفقرات والعناوين">' + esc(L ? (L.text || '') : '') + '</textarea>'
      + '<label>صورة صفحة الدرس (اختياري — بتتحفظ مع الدرس)</label>'
      + '<label class="m12file"><span>📷 اختار صورة الدرس من الموبايل</span><input type="file" accept="image/*" data-act="m12img" data-args="[&quot;@@el&quot;]" data-on="change"></label>'
      + '<div id="m12prev">' + (L && L.img ? '<img src="' + L.img + '" style="width:100%;border-radius:10px;margin-top:8px">' : '') + '</div>'
      + '<button class="pri" data-act="m12Save" data-args="' + AJ([id || '']) + '">' + (id ? 'حفظ وإعادة التوليد' : 'ولّد الامتحان والمذكرة والواجب') + '</button>');
  }
  function m12img(el) {
    var f = el && el.files && el.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var max = 900, sc = Math.min(1, max / Math.max(im.width, im.height));
        var c = document.createElement('canvas');
        c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        try { window.__m12img = c.toDataURL('image/jpeg', 0.6); } catch (e) { window.__m12img = ''; }
        var p = document.getElementById('m12prev');
        if (p) p.innerHTML = window.__m12img ? '<img src="' + window.__m12img + '" style="width:100%;border-radius:10px;margin-top:8px">' : '';
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  }
  function m12Save(id) {
    var title = (document.getElementById('m12t') || {}).value || '';
    var text = (document.getElementById('m12x') || {}).value || '';
    var gid = (document.getElementById('m12g') || {}).value || '';
    var subject = (document.getElementById('m12s') || {}).value || '';
    var grade = (document.getElementById('m12gr') || {}).value || '';
    title = title.trim();
    if (!title) { toast('اكتب عنوان الدرس'); return; }
    var gate = m12gate(text);
    if (!gate.ok) { toast(gate.msg); return; }
    var old = id ? m12byId(id) : null;
    var L = {
      id: old ? old.id : m12newId(), seed: old ? (old.seed || 1) : 1, at: Date.now(),
      title: title.slice(0, 90), text: text.slice(0, 20000),
      gid: gid, subject: subject, grade: grade, img: window.__m12img || ''
    };
    /* بنولّد الأول وبعدين نحفظ — عشان النص الضعيف ميعملش درس فاضي */
    try { L.out = m12build(L, L.seed); } catch (e) { toast('مش قادر أولّد من النص ده — جرّب نص أوضح'); return; }
    try { m12aiUpgrade(L); } catch (e) { }
    /* مش بنرفض لو الأسئلة قليلة — بناخد اللي النص يديه. الرفض بس لو مطلعش ولا سؤال. */
    var nq = (L.out && L.out.exam && L.out.exam.items) ? L.out.exam.items.length : 0;
    if (!nq) {
      toast('مقدرتش أطلع أسئلة من النص ده — اتأكد إنه شرح فيه جمل كاملة وجرّب تاني');
      return;
    }
    if (old) { for (var kk in L) old[kk] = L[kk]; L = old; }
    else M12.lessons.push(L);
    m12save();
    closeM();
    render();
    m12Open(L.id);
    toast(nq >= 4 ? 'جاهز: امتحان ومذكرة وواجب'
      : 'جاهز: امتحان ومذكرة وواجب — الورقة فيها ' + m12qcount(nq) + '. زوّد نص الدرس لو عايز أسئلة أكتر');
  }

  /* ---------- شاشة الدرس ---------- */
  var M12V = { kind: 'exam' };
  function m12Open(id) {
    var L = m12byId(id);
    if (!L) return;
    if (!M12V.kind || !L.out) M12V.kind = 'exam';
    window.__m12id = id;
    render();
  }
  function m12kind(k) { M12V.kind = k; render(); }

  function viewMuDoc() {
    var L = m12byId(window.__m12id);
    if (!L) { window.__m12id = ''; return viewMu(); }
    var k = M12V.kind || 'exam';
    var tabs = [['exam', 'الامتحان'], ['note', 'المذكرة'], ['hw', 'الواجب']].map(function (t) {
      return '<button class="' + (k === t[0] ? 'on' : '') + '" data-act="m12kind" data-args="' + AJ([t[0]]) + '">' + t[1] + '</button>';
    }).join('');
    var h = '<div class="m12seg">' + tabs + '</div>';
    if (L.aiMsg) { h += '<div class="m12ai">🤖 ' + L.aiMsg + '</div>'; }
    if (((L.out.exam && L.out.exam.items) || []).length < 3) {
      h += '<div class="m12ai">⚠️ الورقة طلعت قصيرة لأن نص الدرس مش كفاية. زوّد فقرة أو اتنين من الكتاب وولّد تاني.</div>';
    }
    h += '<div class="m12sheet">' + m12doc(L, k) + '</div>';
    h += '<div class="m12acts">'
      + '<button class="pri" data-act="m12print" data-args="' + AJ([L.id, k]) + '">🖨️ طباعة / حفظ PDF</button>'
      + '<button class="sec" data-act="m12wa" data-args="' + AJ([L.id, k]) + '">📲 إرسال على واتساب</button>'
      + (k === 'exam' ? '<button class="sec" data-act="m12toExam" data-args="' + AJ([L.id]) + '">🎯 تحويل لامتحان أونلاين' + (m12pro() ? '' : ' (خطة برو)') + '</button>' : '')
      + '<div class="two"><button class="sec" style="margin:0" data-act="m12regen" data-args="' + AJ([L.id]) + '">🔄 ولّد تاني</button>'
      + '<button class="sec" style="margin:0" data-act="m12Form" data-args="' + AJ([L.id]) + '">✏️ تعديل</button></div>'
      + '<button class="dng" data-act="m12del" data-args="' + AJ([L.id]) + '">حذف الدرس</button>'
      + '</div>';
    return h;
  }
  function m12regen(id) {
    var L = m12byId(id); if (!L) return;
    L.seed = (L.seed || 1) + 1;
    L.out = m12build(L, L.seed);
    L.at = Date.now();
    m12save(); render(); toast('اتولّد من جديد');
  }
  function m12del(id) {
    var L = m12byId(id); if (!L) return;
    openM('<h3>حذف الدرس؟</h3><p class="mut">هيتحذف الدرس والامتحان والمذكرة والواجب اللي منه.</p>'
      + '<button class="dng" data-act="m12delGo" data-args="' + AJ([id]) + '">احذف</button>');
  }
  function m12delGo(id) {
    M12.lessons = M12.lessons.filter(function (x) { return x.id !== id; });
    m12save(); window.__m12id = ''; closeM(); render(); toast('اتحذف');
  }

  /* ============================================================
     الورق: امتحان / مذكرة / واجب
     ============================================================ */
  var ABC = ['أ', 'ب', 'ج', 'د'];
  function m12head(L, kind, sub) {
    var tn = m12tname();
    var g = m12gname(L.gid);
    var label = kind === 'exam' ? 'ورقة امتحان' : (kind === 'note' ? 'مذكرة الدرس' : 'ورقة واجب');
    var marks = kind === 'exam' ? String(((L.out && L.out.exam && L.out.exam.items) || []).length) : '—';
    return '<header class="dh">'
      + '<div class="brand"><b>طلابي</b><i>مذاكرتي</i></div>'
      + '<div class="htitle"><b>' + esc(label) + '</b><span>' + esc(L.title || '') + '</span></div>'
      + (kind === 'note' ? '' : '<div class="marks"><b>' + esc(marks) + '</b>الدرجة</div>')
      + '</header>'
      + '<div class="dh-meta">'
      + '<span>المادة: ' + esc(L.subject || '—') + '</span>'
      + '<span>الصف: ' + esc(L.grade || '—') + '</span>'
      + (g ? '<span>المجموعة: ' + esc(g) + '</span>' : '')
      + '<span>التاريخ: ' + m12date() + '</span>'
      + '<span>المدرس: ' + esc(tn || '—') + '</span>'
      + '</div>'
      + (sub || '');
  }
  function m12nameLine() {
    return '<div class="nameline"><span>الاسم: .......................................</span><span>الفصل: ....................</span></div>';
  }

  var ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع'];
  function m12docExam(L) {
    var it = (L.out.exam && L.out.exam.items) || [];
    var h = '<div class="m12doc" data-k="exam">' + m12head(L, 'exam', m12nameLine());
    var defs = [], fills = [], tfs = [];
    it.forEach(function (q) {
      if (q.type !== 'mcq') tfs.push(q);
      else if (q.kind === 'fill' || /^أكمل:/.test(q.q)) fills.push(q);
      else defs.push(q);
    });
    var n = 0, sec = 0;
    function optsHtml(q) {
      return '<div class="opts">' + q.o.map(function (o, i) {
        return '<div class="opt"><i>' + ABC[i] + '</i><span>' + esc(o) + '</span></div>';
      }).join('') + '</div>';
    }
    function block(title, items, render) {
      if (!items.length) return '';
      sec++;
      return '<div class="secbar">السؤال ' + (ORD[sec - 1] || sec) + ': ' + title + '</div>'
        + items.map(function (q) { n++; return render(q, n); }).join('');
    }
    h += block('اختر الإجابة الصحيحة', defs, function (q, i) {
      return '<div class="q"><span class="qn">' + i + '</span><div class="qb"><p class="qt">' + esc(q.q) + '</p>' + optsHtml(q) + '</div></div>';
    });
    h += block('أكمل الفراغ', fills, function (q, i) {
      return '<div class="q"><span class="qn">' + i + '</span><div class="qb"><p class="qt">' + esc(String(q.q).replace(/^أكمل:\s*/, '')) + '</p>' + optsHtml(q) + '</div></div>';
    });
    h += block('ضع علامة صح أو خطأ', tfs, function (q, i) {
      return '<div class="q"><span class="qn">' + i + '</span><div class="qb"><div class="tfrow"><span class="qt">' + esc(q.q) + '</span><span class="tfbox">صح / خطأ</span></div></div></div>';
    });
    h += '<div class="endline">انتهت الأسئلة — بالتوفيق</div>' + m12key(L, 'exam')
      + m12foot();
    return h + '</div>';
  }

  function m12foot() {
    var tn = m12tname();
    return '<div class="dfoot"><span>' + (tn ? 'إعداد: ' + esc(tn) : '') + '</span><span>تطبيق طلابي — مذاكرتي</span></div>';
  }

  function m12key(L, kind) {
    var cells = [], n = 0;
    if (kind === 'exam') {
      (L.out.exam.items || []).forEach(function (q) {
        n++;
        var v = q.type === 'mcq' ? ABC[q.c] : (q.a ? 'صح' : 'خطأ');
        cells.push('<div class="ki"><b>' + n + '</b>' + v + '</div>');
      });
    } else {
      (L.out.hw.fill || []).forEach(function (q) { n++; cells.push('<div class="ki"><b>' + n + '</b>' + esc(q.k || '') + '</div>'); });
      (L.out.hw.tf || []).forEach(function (q) { n++; cells.push('<div class="ki"><b>' + n + '</b>' + (q.a ? 'صح' : 'خطأ') + '</div>'); });
    }
    if (!cells.length) return '';
    return '<div class="keybox"><div class="kh">مفتاح الإجابة (للمدرس)<span>نسخة المدرس</span></div>'
      + '<div class="kgrid">' + cells.join('') + '</div></div>';
  }

  function m12docNote(L) {
    var o = L.out.note || {};
    var h = '<div class="m12doc" data-k="note">' + m12head(L, 'note', '');
    if (o.objectives && o.objectives.length) {
      h += '<div class="card"><div class="secbar" style="margin:0 0 8px">١ · أهداف الدرس</div>'
        + '<ul class="obj">' + o.objectives.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    if (o.terms && o.terms.length) {
      h += '<div class="card"><div class="secbar" style="margin:0 0 8px">٢ · المصطلحات والمفاهيم</div>'
        + '<table class="t"><tr><th style="width:30%">المصطلح</th><th>المعنى</th></tr>'
        + o.terms.map(function (x) { return '<tr><td><b>' + esc(x.t) + '</b></td><td>' + esc(x.d || '—') + '</td></tr>'; }).join('')
        + '</table></div>';
    }
    if (o.summary && o.summary.length) {
      h += '<div class="card"><div class="secbar" style="margin:0 0 8px">٣ · ملخص الدرس</div>';
      o.summary.forEach(function (x) {
        h += '<div class="nsec"><h6>' + esc(x.h) + '</h6><ul>' + x.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>';
      });
      h += '</div>';
    }
    if (o.numbers && o.numbers.length >= 2) {
      h += '<div class="card"><div class="secbar" style="margin:0 0 8px">٤ · أرقام ومعلومات مهمة</div>'
        + '<ul class="obj">' + o.numbers.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }
    if (o.review && o.review.length) {
      h += '<div class="review"><h6>راجع نفسك</h6><ol>' + o.review.slice(0, 8).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><div class="hint">لو وقفت في سؤال، ارجع للقسم اللي بيشرحه في الملخص فوق.</div></div>';
    }
    h += m12foot();
    return h + '</div>';
  }

  function m12docHw(L) {
    var w = L.out.hw || {};
    var h = '<div class="m12doc" data-k="hw">' + m12head(L, 'واجب', m12nameLine(0));
    if (w.bank && w.bank.length) {
      h += '<div class="bank"><b>الكلمات للمساعدة:</b> ' + w.bank.map(esc).join(' — ') + '</div>';
    }
    if (w.fill && w.fill.length) {
      h += '<div class="secbar">السؤال الأول: أكمل بما يناسب</div>'
        + w.fill.map(function (q, i) { return '<div class="q"><span class="qn">' + (i + 1) + '</span><div class="qb"><p class="qt">' + esc(String(q.q).replace('أكمل: ', '')) + '</p></div></div>'; }).join('');
    }
    var n = (w.fill || []).length;
    if (w.tf && w.tf.length) {
      h += '<div class="secbar">السؤال الثاني: ضع علامة صح أو خطأ</div>'
        + w.tf.map(function (q, i) { return '<div class="q"><span class="qn">' + (n + 1 + i) + '</span><div class="qb"><div class="tfrow"><span class="qt">' + esc(q.q) + '</span><span class="tfbox">صح / خطأ</span></div></div></div>'; }).join('');
      n += w.tf.length;
    }
    if (w.sa && w.sa.length) {
      h += '<div class="secbar">السؤال الثالث: أجب</div>' + w.sa.map(function (q, i) {
        return '<div class="q"><span class="qn">' + (n + 1 + i) + '</span><div class="qb"><p class="qt">' + esc(q.q) + '</p><div class="lines"></div></div></div>';
      }).join('');
    }
    h += m12key(L, 'hw') + m12foot();
    return h + '</div>';
  }

  function m12doc(L, kind) {
    if (kind === 'note') return m12docNote(L);
    if (kind === 'hw') return m12docHw(L);
    return m12docExam(L);
  }

  /* ---------- طباعة / واتساب / امتحان أونلاين ---------- */
  function m12print(id, kind) {
    var L = m12byId(id); if (!L) return;
    var box = document.getElementById('m12print');
    if (!box) { box = document.createElement('div'); box.id = 'm12print'; document.body.appendChild(box); }
    box.innerHTML = m12doc(L, kind || 'exam');
    document.body.classList.add('m12printing');
    setTimeout(function () {
      try { window.print(); } catch (e) { toast('الطباعة مش متاحة هنا'); }
      setTimeout(function () { document.body.classList.remove('m12printing'); }, 600);
    }, 80);
  }

  function m12plain(L, kind) {
    var out = ['📘 ' + (L.title || '') + ' — ' + [L.subject, L.grade].filter(Boolean).join(' / ')];
    if (kind === 'exam' || kind === 'hw') {
      var items = kind === 'exam' ? (L.out.exam.items || []) : (L.out.hw.fill || []).concat(L.out.hw.tf || []);
      out.push(kind === 'exam' ? '✏️ امتحان' : '📝 واجب');
      items.forEach(function (q, i) {
        if (q.o) out.push((i + 1) + ') ' + q.q + '  [' + q.o.join(' / ') + ']');
        else if (q.type === 'tf') out.push((i + 1) + ') ' + q.q + '  (صح/خطأ)');
        else out.push((i + 1) + ') ' + q.q);
      });
    } else {
      out.push('📗 مذكرة');
      (L.out.note.summary || []).forEach(function (s) {
        out.push('• ' + s.h);
        s.lines.forEach(function (x) { out.push('  - ' + x); });
      });
      if ((L.out.note.terms || []).length) {
        out.push('المصطلحات: ' + L.out.note.terms.map(function (t) { return t.t; }).join(' — '));
      }
    }
    out.push('— من تطبيق طلابي');
    return out.join('\n');
  }
  function m12wa(id, kind) {
    var L = m12byId(id); if (!L) return;
    var txt = m12plain(L, kind || 'exam');
    try { copyText(txt); } catch (e) { }
    try { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }
    catch (e) { toast('النص اتنسخ — الصقه في واتساب'); }
  }
  function m12toExam(id) {
    var L = m12byId(id); if (!L) return;
    if (!m12pro()) { toast('الامتحان أونلاين في خطة برو'); try { showSub(); } catch (e) { } return; }
    var qs = ((L.out.exam && L.out.exam.items) || []).filter(function (q) {
      return q.type === 'mcq' && q.o && q.o.length >= 2 && q.c >= 0;
    }).map(function (q) { return { q: String(q.q).slice(0, 300), o: q.o.map(function (x) { return String(x).slice(0, 160); }), c: q.c }; });
    if (!qs.length) { toast('الامتحان ده مفيهوش اختيار من متعدد كفاية'); return; }
    try {
      if (typeof window.exAddFromLesson !== 'function') { toast('الامتحانات مش متاحة في النسخة دي'); return; }
      var made = window.exAddFromLesson('امتحان ' + (L.title || ''), L.gid, qs);
      if (!made) { toast('مش قادر أعمل الامتحان دلوقتي'); return; }
      toast('اتعمل امتحان أونلاين — افتحه من تبويب الامتحانات');
      setTimeout(function () { setTab('e'); }, 700);
    } catch (e) { toast('مش قادر أعمل الامتحان دلوقتي'); }
  }

  /* ============================================================
     ربط مع التطبيق
     ============================================================ */
  var st = document.createElement('style');
  st.textContent =
    '.m12hero{background:linear-gradient(160deg,#0E2A63,#133A86);color:#fff;border-radius:18px;padding:16px 18px;margin-bottom:12px}'
    + '.m12hero b{display:block;font-size:24px;font-weight:800}.m12hero span{font-size:13.5px;opacity:.88;line-height:1.7;display:block;margin-top:2px}'
    + '.m12steps>div{display:flex;gap:10px;align-items:flex-start;padding:5px 0;font-size:13.5px;line-height:1.7}'
    + '.m12steps i{flex:none;width:24px;height:24px;border-radius:50%;background:#0A1F52;color:#fff;font-style:normal;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:13px;margin-top:2px}'
    + '.m12ai{background:var(--warnbg);color:var(--warn);border-radius:12px;padding:10px 12px;font-size:12.5px;line-height:1.85;margin-top:12px}'
    + '.m12seg{display:flex;background:#fff;border:1px solid var(--line);border-radius:12px;overflow:hidden;margin-bottom:10px}'
    + '.m12seg button{flex:1;border:0;background:none;padding:10px 4px;font-family:inherit;font-size:14px;font-weight:700;color:var(--mut)}'
    + '.m12seg button.on{background:#0A1F52;color:#fff}'
    + 'html[data-theme="dark"] .m12seg{background:var(--card)}html[data-theme="dark"] .m12seg button.on{background:var(--hero)}'
    + '.m12sheet{background:#fff;color:#14213D;border:1px solid #E1E7F1;border-radius:14px;padding:14px;box-shadow:0 2px 10px rgba(14,42,99,.07);direction:rtl;overflow-x:auto}'
    + '.m12back{background:none;border:0;color:var(--mut);font-family:inherit;font-size:13px;padding:2px 0 8px;display:flex;gap:6px;align-items:center}'
    + '.m12acts{margin-top:12px}.m12acts>button{width:100%}'
    + '.m12doc{font-size:13.5px;line-height:1.9;color:#14213D}'
    + '.m12doc .dhead{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;border-bottom:2px solid #14213D;padding-bottom:8px;margin-bottom:8px}'
    + '.m12doc .dhead b{font-size:18px;font-weight:800;display:block}'
    + '.m12doc .dhead span{font-size:12px;color:#6B7690;display:block;margin-top:2px}'
    + '.m12doc .dteach{font-size:12px;color:#6B7690;margin-bottom:6px}'
    + '.m12doc .dmeta{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;margin-bottom:10px;border:1px solid #E1E7F1;border-radius:10px;padding:7px 10px;background:#F7F9FD}'
    + '.m12doc h5{margin:12px 0 6px;font-size:13.5px;font-weight:800;background:#0E2A63;color:#fff;padding:4px 10px;border-radius:8px;display:inline-block}'
    + '.m12doc ol,.m12doc ul{padding-inline-start:18px;margin:6px 0}'
    + '.m12doc li{margin-bottom:6px}'
    + '.m12doc .opts{display:block;font-size:12.5px;color:#2E3A52;margin-top:2px}'
    + '.m12doc .opts>span{display:block;padding:1px 0}'
    + '.m12doc .tf{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;border:1px solid #E1E7F1;border-radius:10px;padding:6px 10px;margin-bottom:6px;font-size:13px}'
    + '.m12doc .tf .ans{flex:none;white-space:nowrap;color:#6B7690;font-size:12px}'
    + '.m12doc .brk{display:none}'
    + '.m12file{display:block;background:var(--bg);border:1px dashed var(--line);border-radius:12px;padding:12px;text-align:center;font-size:14px;color:var(--ink);cursor:pointer;margin-top:4px}'
    + '.m12file input{display:none}'
    + '.m12doc table.t{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:4px}'
    + '.m12doc table.t td,.m12doc table.t th{border:1px solid #E1E7F1;padding:4px 8px;text-align:right;vertical-align:top}'
    + '.m12doc table.t th{background:#F7F9FD;font-size:12px}'
    + '.m12doc .bank{border:2px dashed #F2B01E;border-radius:10px;padding:7px 10px;font-size:12.5px;background:#FFFBF0;margin:6px 0}'
    + '.m12doc .sec{margin-bottom:6px}.m12doc .sec b{font-size:13px}'
    + '.m12doc .lines{height:26px;border-bottom:1px dashed #C8D3E6;margin-top:4px}'
    + '.m12doc .key{margin-top:12px;border-top:2px dashed #14213D;padding-top:8px;font-size:15px;line-height:1.9;font-weight:600}'
    + '.m12doc .key .kgrid{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}'
    + '.m12doc .key .ki{min-width:74px;padding:3px 8px;background:#eef2f9;border:1px solid #c9d4e6;border-radius:6px;text-align:center}'
    + '.m12doc .tfrow{display:flex;justify-content:space-between;gap:10px;align-items:baseline;margin:5px 0}'
    + '.m12doc .notes{margin-top:9px;border:1px dashed #C9DBD5;border-radius:10px;padding:7px 12px;break-inside:avoid}'+'.m12doc .notes b{font-size:10.5px;color:var(--mut)}'+'.m12doc .nl{height:17px;border-bottom:1px dashed #DDE6E3;margin-top:5px}'+'.m12doc .endline{text-align:center;font-size:11px;color:var(--mut);margin:9px 0 2px;letter-spacing:.2px}'+'.m12doc .dfoot{margin-top:9px;border-top:1px solid #E1E7F1;padding-top:5px;font-size:11px;color:#6B7690;text-align:center}'
    + '#m12print{display:none}'
    + '@media print{body.m12printing>*:not(#m12print){display:none!important}'
    + 'body.m12printing{background:#fff!important;padding:0!important;max-width:none!important}'
    + '#m12print{display:block!important}'
    + '#m12print .m12doc{font-size:10.9pt;line-height:1.55}'
    + '#m12print .m12doc .opts{font-size:10.9pt}'
    + '#m12print .m12doc .brk{display:block;break-before:page}'
    + '@page{size:A4;margin:12mm}}';
  document.head.appendChild(st);

  var st2 = document.createElement('style');
  st2.textContent =
    '.m12doc{--t:#0F5B4A;--t2:#0B4638;--tint:#F1F7F5;--gold:#C8963E;--ln:#DDE6E3;--ink:#132A26;--mut:#5C6F6A;direction:rtl;color:var(--ink);font-size:12.5px;line-height:1.8}'
    + '.m12doc *{box-sizing:border-box}'
    + '.m12doc .dh{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:9px;border-bottom:3px solid var(--t);overflow:visible}'
    + '.m12doc .brand{display:flex;flex-direction:column;gap:3px;flex:none}'
    + '.m12doc .brand b{font-size:19px;font-weight:800;color:var(--t);letter-spacing:.2px}'
    + '.m12doc .brand i{font-style:normal;background:var(--t);color:#fff;border-radius:7px;padding:1px 8px;font-size:10.5px;align-self:flex-start}'
    + '.m12doc .htitle{flex:1;text-align:center}'
    + '.m12doc .htitle b{display:block;font-size:16.5px;font-weight:800;color:var(--ink)}'
    + '.m12doc .htitle span{display:block;font-size:12px;color:var(--mut);margin-top:3px}'
    + '.m12doc .marks{flex:0 0 auto;border:2px solid var(--t);border-radius:10px;padding:5px 10px;text-align:center;color:var(--t);font-size:10.5px;font-weight:800;width:74px;box-sizing:border-box}'
    + '.m12doc .marks b{display:block;font-size:17px;line-height:1.25}'
    + '.m12doc .dh-meta{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:11px;color:var(--mut);margin-top:8px}'
    + '.m12doc .dh-meta span{position:relative}'
    + '.m12doc .nameline{display:flex;gap:18px;margin:8px 0 4px;background:var(--tint);border:1px solid var(--ln);border-radius:10px;padding:6px 12px;font-size:11.5px}'
    + '.m12doc .nameline span{flex:1}'
    + '.m12doc .secbar{display:block;overflow:hidden;text-align:right;background:var(--t);color:#fff;border-radius:10px;padding:5px 12px;font-size:12.5px;font-weight:800;margin:11px 0 8px}'
    + '.m12doc .secbar .sn{float:right;display:inline-flex;align-items:center;justify-content:center;background:#fff;color:var(--t);border-radius:50%;width:19px;height:19px;font-size:11px;font-weight:800;margin-left:8px;vertical-align:middle}'
    + '.m12doc .q{display:flex;gap:10px;margin:0 0 11px;break-inside:avoid;page-break-inside:avoid}'
    + '.m12doc .qn{flex:none;width:21px;height:21px;border-radius:50%;background:var(--tint);color:var(--t);border:1px solid #C9DBD5;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800}'
    + '.m12doc .qb{flex:1;min-width:0}'
    + '.m12doc .qt{margin:0 0 5px;font-size:12.5px;font-weight:700;line-height:1.65}'
    + '.m12doc .opts{display:grid;grid-template-columns:1fr 1fr;gap:5px 12px}'
    + '.m12doc .opt{display:flex;gap:7px;align-items:flex-start;font-size:12px;line-height:1.6;color:#233833}'
    + '.m12doc .opt i{flex:none;width:19px;height:19px;border-radius:6px;background:var(--tint);border:1px solid #C9DBD5;color:var(--t);font-style:normal;font-size:13px;font-weight:400;line-height:1.7;display:flex;align-items:center;justify-content:center;margin-top:1px;font-family:\"Cairo\",\"Noto Sans Arabic\",system-ui,sans-serif}'
    + '.m12doc .tfrow{display:block}'
    + '.m12doc .tfbox{display:inline-block;white-space:nowrap;font-size:10.5px;color:var(--mut);border:1px dashed #C9DBD5;border-radius:8px;padding:1px 8px;margin-inline-start:8px;vertical-align:middle}'
    + '.m12doc .keybox{margin-top:10px;border:2px solid var(--t);border-radius:12px;padding:8px 10px;background:#F7FBFA;break-inside:avoid;page-break-inside:avoid}'
    + '.m12doc .kh{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;font-weight:800;color:var(--t);margin-bottom:8px}'
    + '.m12doc .kh span{font-weight:600;color:var(--mut);font-size:10.5px}'
    + '.m12doc .kgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}'
    + '.m12doc .ki{border:1px solid #C9DBD5;border-radius:8px;background:#fff;text-align:center;padding:5px 4px 4px;font-size:16px;font-weight:400;line-height:1.45;overflow:visible;font-family:\"Cairo\",\"Noto Sans Arabic\",system-ui,sans-serif}'
    + '.m12doc .ki b{display:block;font-size:9.5px;color:var(--t);margin-bottom:1px;font-weight:800;line-height:1.4}'
    + '.m12doc .card{border:1px solid var(--ln);border-radius:12px;padding:8px 12px;margin-bottom:8px;background:#fff;break-inside:avoid;page-break-inside:avoid}'
    + '.m12doc .obj{margin:0;padding:0;list-style:none}'
    + '.m12doc .obj li{position:relative;padding-right:20px;margin:2px 0;font-size:11.5px;line-height:1.6}'
    + '.m12doc .obj li:before{content:"\\2713";position:absolute;right:0;top:0;color:var(--t);font-weight:800}'
    + '.m12doc table.t{width:100%;border-collapse:separate;border-spacing:0;font-size:11.5px;border:1px solid var(--ln);border-radius:10px;overflow:hidden}'
    + '.m12doc table.t th{background:var(--t);color:#fff;font-size:11px;padding:6px 10px;text-align:right;font-weight:700}'
    + '.m12doc table.t td{padding:6px 10px;border-top:1px solid #EAF0EE;vertical-align:top;line-height:1.7}'
    + '.m12doc table.t tr:nth-child(even) td{background:#F7FBFA}'
    + '.m12doc table.t td b{color:var(--t)}'
    + '.m12doc .nsec{margin:0 0 6px;break-inside:avoid;page-break-inside:avoid}'
    + '.m12doc .nsec h6{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--t);background:var(--tint);border-right:4px solid var(--t);border-radius:6px;padding:4px 10px;margin:0 0 5px;font-weight:800}'
    + '.m12doc .nsec ul{margin:0;padding-right:16px;font-size:11.5px;line-height:1.62}'
    + '.m12doc .review{border:2px dashed var(--gold);background:#FFFCF5;border-radius:12px;padding:8px 12px;margin-top:8px;break-inside:avoid}'
    + '.m12doc .review ol li{position:relative;padding-right:18px}'+'.m12doc .review ol li:before{counter-increment:rv;content:counter(rv) ".";position:absolute;right:0;color:#8A5F1E;font-weight:800}'+'.m12doc .review .hint{margin-top:8px;font-size:10.5px;color:#8A5F1E;opacity:.85}'+'.m12doc .review h6{color:#8A5F1E;font-size:12px;margin:0 0 6px;font-weight:800}'
    + '.m12doc .review ol{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:3px 18px;font-size:11.5px;line-height:1.7;counter-reset:rv}'
    + '.m12doc .bank{border:1px dashed var(--gold);background:#FFFCF5;border-radius:10px;padding:6px 10px;font-size:11.5px;margin:8px 0}'
    + '.m12doc .lines{height:22px;border-bottom:1px dashed #C8D3E6;margin-top:5px}'
    + '.m12doc .dfoot{margin-top:14px;border-top:1px solid var(--ln);padding-top:6px;font-size:10px;color:var(--mut);display:flex;justify-content:space-between}'
    + '@media print{#m12print .m12doc{width:186mm;font-size:10.6pt;line-height:1.5}#m12print .m12doc .qt{font-size:10.6pt;line-height:1.42;margin:0 0 4px}#m12print .m12doc .opt{font-size:10.2pt;line-height:1.45}#m12print .m12doc .opt i{width:17px;height:17px;font-size:12px;line-height:1.45}#m12print .m12doc .q{margin:0 0 7px}#m12print .m12doc .secbar{margin:8px 0 6px;padding:4px 10px;font-size:11.5pt}#m12print .m12doc .card{padding:7px 10px;margin-bottom:6px}#m12print .m12doc .obj li,#m12print .m12doc .nsec ul,#m12print .m12doc .review ol,#m12print .m12doc table.t{font-size:10.2pt;line-height:1.42}#m12print .m12doc .keybox{padding:6px 8px;margin-top:8px}#m12print .m12doc .ki{padding:4px 3px 3px;font-size:16px;line-height:1.35}#m12print .m12doc .dfoot{margin-top:7px;padding-top:4px}#m12print .m12doc .dh{padding-bottom:7px}#m12print .m12doc .nameline{padding:5px 10px;margin:6px 0 3px}#m12print .m12doc[data-k="note"]{zoom:.84;width:837px}}';
  document.head.appendChild(st2);

  try {
    IC.m12 = function (c) {
      return '<svg viewBox="0 0 48 48"><path d="M8 10c0-2 2-3 4-3h10v32H12c-2 0-4 1-4 3z" fill="' + c + '"/>'
        + '<path d="M40 10c0-2-2-3-4-3H26v32h10c2 0 4 1 4 3z" fill="' + c + '" opacity=".72"/>'
        + '<path d="M24 7v32" stroke="#fff" stroke-width="2"/></svg>';
    };
  } catch (e) { }
  try { SEC.push(['mu', 'مذاكرتي', 'm12', '#0E2A63', 'linear-gradient(160deg,#e8eefc,#d3e0f8)']); } catch (e) { }
  try { TT.mu = 'مذاكرتي'; } catch (e) { }

  var _r = window.render;
  window.render = function () {
    var t = S.tab;
    if (t === 'mu') {
      document.getElementById('app').innerHTML = (window.__m12id ? topBar('mu') : '') + (window.__m12id ? viewMuDoc() : viewMu());
      try {
        var c = alerts().n, nb = document.getElementById('nb');
        nb.textContent = c; nb.hidden = !c;
      } catch (e) { }
      document.querySelectorAll('.tabs button').forEach(function (x) {
        x.classList.toggle('on', x.dataset.t === t);
      });
      return;
    }
    _r();
  };

  window.viewMu = viewMu;
  window.m12Form = m12Form; window.m12img = m12img; window.m12Save = m12Save;
  window.m12Open = m12Open; window.m12kind = m12kind; window.m12regen = m12regen;
  window.m12del = m12del; window.m12delGo = m12delGo;
  window.m12print = m12print; window.m12wa = m12wa; window.m12toExam = m12toExam;
  window.m12back = function () { window.__m12id = ''; render(); };
  window.__m12 = { build: m12build, parse: m12parse, doc: m12doc, state: M12, gate: m12gate, okLine: m12okLine };

  /* ---------- تشغيل ---------- */
  m12load();
  M12.lessons.forEach(function (L) {
    if (!L.out && L.text) { try { L.out = m12build(L, L.seed || 1); } catch (e) { } }
  });
  try {
    var mh = /^#mu(?::([a-z0-9]+))?/.exec(location.hash || '');
    if (mh) { S.tab = 'mu'; if (mh[1]) window.__m12id = mh[1]; }
  } catch (e) { }
  try { render(); } catch (e) { }
})();
