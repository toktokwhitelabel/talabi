/* ================= طلابي v8 =================
   المرحلة ١: بوابة ولي الأمر (لينك قراءة بس لولي الأمر)
   البيانات بتترفع نسخة مصغّرة لكل طالب في Firestore على مسار portal/{code}
   ============================================ */
(function(){
'use strict';
var V8KEY='talabi-v8-v1';
var V8DEF={portal:{},proofs:[],staff:[],examsQ:[],examSubs:[],paynums:{v:'',i:'',w:'',phone:''},tname:'',at:0};
var V8S=JSON.parse(JSON.stringify(V8DEF));
var P_BASE='https://toktokwhitelabel.github.io/talabi/p.html';
var ALPHA='abcdefghjkmnpqrstuvwxyz23456789';

function v8load(){
  try{
    var r=localStorage.getItem(V8KEY);if(!r)return;
    var d=JSON.parse(r);
    Object.keys(V8DEF).forEach(function(k){if(d[k]!==undefined&&d[k]!==null)V8S[k]=d[k]});
    if(!V8S.paynums||typeof V8S.paynums!=='object')V8S.paynums={v:'',i:'',w:'',phone:''};
  }catch(e){}
}
function v8save(){V8S.at=Date.now();try{localStorage.setItem(V8KEY,JSON.stringify(V8S))}catch(e){}}

/* ---------- خطة برو ---------- */
function v8pro(){
  try{return !!(licOk()&&M.lic&&M.lic.plan==='P')}catch(e){return false}
}
function v8proCard(){
  return '<section class="card" style="padding:16px;text-align:center;margin-top:8px">'
  +'<div style="font-size:30px;line-height:1">🔗</div>'
  +'<b style="display:block;font-size:17px;margin-top:6px">بوابة ولي الأمر في خطة برو</b>'
  +'<p class="mut" style="margin:6px 0 12px">ولي الأمر يفتح لينك من موبايله ويشوف الحضور والدرجات والمدفوعات والمتبقي — قراءة بس، ومش بيشوف أي طالب تاني.</p>'
  +'<button class="pri" style="width:100%" data-act="showSub" data-args="[]">شوف خطة برو</button></section>';
}

/* ---------- كود البوابة ---------- */
function v8newCode(){
  var s='',r=new Uint8Array(12);
  try{crypto.getRandomValues(r)}catch(e){for(var i=0;i<12;i++)r[i]=Math.floor(Math.random()*256)}
  for(var j=0;j<12;j++)s+=ALPHA[r[j]%ALPHA.length];
  return 't'+s;
}
function v8p(sid){return V8S.portal[sid]||null}
function v8ensure(sid){
  var p=V8S.portal[sid];
  if(!p){p={c:v8newCode(),on:1,at:0};V8S.portal[sid]=p;v8save()}
  return p;
}
function v8link(c){return P_BASE+'?c='+c}

/* ---------- تجهيز بيانات البوابة ---------- */
function v8allPaid(s){
  var t=0;
  try{(S.pays||[]).forEach(function(p){if(p.sid===s.id)t+=Number(p.a)||0})}catch(e){}
  if(!t){try{Object.keys((S.pay||{})[s.id]||{}).forEach(function(k){t+=Number(((S.pay||{})[s.id]||{})[k])||0})}catch(e){}}
  return Math.round(t);
}
function v8studentPayload(sid){
  var s=null;
  try{s=S.students.filter(function(x){return x.id===sid})[0]}catch(e){}
  if(!s)return null;
  var g={};try{g=G(s.gid)||{}}catch(e){}
  var m=S.month||'';
  var due=0,pay=0,a={p:0,a:0,e:0,pct:null};
  try{due=Math.round((Number(baseDue(s,m))||0)+(Number(chgOf(s,m))||0))}catch(e){}
  try{pay=Math.round(Number(paid(s,m))||0)}catch(e){}
  try{a=attStats(s)||a}catch(e){}
  var ex=[];
  try{ex=((S.exams||{})[sid]||[]).slice().sort(function(x,y){return x.d<y.d?1:-1}).slice(0,12).map(function(e){return e.d+'|'+e.s+'|'+e.m})}catch(e){}
  var py=[];
  try{py=(S.pays||[]).filter(function(p){return p.sid===sid}).sort(function(x,y){return x.d<y.d?1:-1}).slice(0,12).map(function(p){return p.d+'|'+(Math.round(Number(p.a))||0)})}catch(e){}
  return {
    owner:String(C.uid||''),
    n:String(s.name||'').slice(0,80),
    g:String(g.name||'').slice(0,80),
    tn:String(V8S.tname||'').slice(0,80),
    tp:String((V8S.paynums&&V8S.paynums.phone)||'').slice(0,20),
    m:String(m).slice(0,7),
    due:due, paid:pay, rest:Math.max(0,due-pay), tot:v8allPaid(s),
    att:(a.pct==null?'':a.pct)+'|'+(a.p||0)+'|'+(a.a||0)+'|'+(a.e||0),
    grades:ex, pays:py,
    ex:exListFor(sid),
    u:new Date().toISOString()
  };
}
function v8fields(d){
  var S1=function(v){return {stringValue:String(v==null?'':v)}};
  var I1=function(v){return {integerValue:String(Math.round(Number(v)||0))}};
  var A1=function(a){return {arrayValue:{values:(a||[]).map(function(x){return {stringValue:String(x)}})}}};
  return {owner:S1(d.owner),n:S1(d.n),g:S1(d.g),tn:S1(d.tn),tp:S1(d.tp),m:S1(d.m),
    due:I1(d.due),paid:I1(d.paid),rest:I1(d.rest),tot:I1(d.tot),
    att:S1(d.att),grades:A1(d.grades),pays:A1(d.pays),ex:A1(d.ex||[]),u:{timestampValue:d.u}};
}
function v8errText(e){
  if(e==='noauth')return 'سجّل دخول بحسابك الأول (الإعدادات ← الحساب والنسخ الاحتياطي)';
  if(e==='nofb')return 'السحابة مش متظبطة';
  if(e==='rules')return 'السيرفر رفض التحديث — كلّمنا على واتساب';
  if(e==='net')return 'مفيش نت، جرّب لما يرجع';
  return 'حصلت مشكلة، جرّب تاني';
}
function v8pushPortal(sid){
  return new Promise(function(res){
    var p=v8p(sid);
    if(!p||!p.on)return res({skip:1});
    if(!fbOn())return res({err:'nofb'});
    if(!C.uid||(!C.refresh&&!C.idToken))return res({err:'noauth'});
    var d=v8studentPayload(sid);
    if(!d)return res({err:'nostudent'});
    if(!d.owner)return res({err:'noauth'});
    var url='https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/portal/'+encodeURIComponent(p.c);
    fbToken().then(function(t){
      return fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({fields:v8fields(d)})});
    }).then(function(r){
      if(r.ok){p.at=Date.now();p.err='';v8save();return res({ok:1})}
      return r.text().then(function(tx){
        var s=String(tx||'');
        res({err:(r.status===403||/PERMISSION_DENIED/.test(s))?'rules':'net'});
      });
    }).catch(function(){res({err:'net'})});
  });
}
function v8delPortal(sid){
  var p=v8p(sid);if(!p)return Promise.resolve();
  if(!C.uid||!C.idToken)return Promise.resolve();
  var url='https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/portal/'+encodeURIComponent(p.c);
  return fbToken().then(function(t){return fetch(url,{method:'DELETE',headers:{Authorization:'Bearer '+t}})}).catch(function(){});
}
var v8q=null,v8busy=false;
function v8syncSoon(){if(!v8pro())return;clearTimeout(v8q);v8q=setTimeout(function(){v8syncAll(true)},2500)}
function v8syncAll(quiet){
  if(!v8pro())return Promise.resolve({err:'nopro'});
  if(v8busy)return Promise.resolve({busy:1});
  var ids=Object.keys(V8S.portal).filter(function(id){
    return V8S.portal[id]&&V8S.portal[id].on&&S.students.some(function(s){return s.id===id});
  });
  if(!ids.length){if(!quiet)toast('مفيش بوابات مفتوحة');return Promise.resolve({none:1})}
  v8busy=true;
  var ok=0,err='';
  var chain=Promise.resolve();
  ids.forEach(function(id){chain=chain.then(function(){return v8pushPortal(id).then(function(r){if(r&&r.ok)ok++;else if(r&&r.err)err=r.err})})});
  return chain.then(function(){
    v8busy=false;
    if(!quiet){if(err)toast(v8errText(err));else toast('تم تحديث '+ok+' بوابة')}
    if(S.tab==='p')render();
    return {ok:ok,err:err};
  });
}

/* ---------- واجهة البوابة ---------- */
function v8saveProfile(){
  var tn=$('#v8tn'),tp=$('#v8tp');
  V8S.tname=(tn&&tn.value||'').trim().slice(0,80);
  V8S.paynums.phone=(tp&&tp.value||'').trim().slice(0,20);
  v8save();toast('تم الحفظ');v8syncAll(true);render();
}
function viewP(){
  if(!v8pro())return v8proCard();
  var st=[];
  try{st=S.students.slice().sort(function(a,b){return String(a.name).localeCompare(String(b.name),'ar')})}catch(e){}
  var h='<section class="card" style="padding:14px"><b>بياناتك في البوابة</b>'
   +'<div class="mut" style="margin:2px 0 8px;font-size:13px">اسمك ورقم واتسابك بيظهروا لولي الأمر جوه صفحة البوابة.</div>'
   +'<label>اسم المدرس</label><input id="v8tn" value="'+esc(V8S.tname||'')+'" placeholder="مثال: أ. محمد أحمد">'
   +'<label>رقم واتساب للتواصل</label><input id="v8tp" type="tel" inputmode="tel" value="'+esc((V8S.paynums&&V8S.paynums.phone)||'')+'" placeholder="01xxxxxxxxx">'
   +'<button class="pri" data-act="v8saveProfile" data-args="[]">حفظ</button></section>';
  if(!fbOn()||!C.uid){
    h+='<section class="card" style="padding:14px;background:var(--warnbg);border:0"><b>البوابة محتاجة حساب</b>'
     +'<div class="mut" style="margin:4px 0 10px;font-size:13px">سجّل دخول بحسابك (إيميل وكلمة سر) عشان البوابة تقدر تحدّث بيانات ولي الأمر.</div>'
     +'<button class="sec" style="width:100%" data-act="setTab" data-args="[&quot;s&quot;]">افتح الإعدادات</button></section>';
  }
  h+='<div class="stitle">بوابات الطلاب</div>';
  if(!st.length){
    h+='<div class="empty"><p>ضيف طلاب الأول عشان تعمل لكل واحد بوابة.</p><button class="pri" data-act="setTab" data-args="[&quot;m&quot;]">إضافة طالب</button></div>';
  }else{
    h+='<section class="card" style="padding:2px 14px">';
    st.forEach(function(s){
      var p=v8p(s.id);
      var chip=p?(p.on?'<span class="chip c-ok">مفتوحة</span>':'<span class="chip c-part">موقوفة</span>'):'<span class="chip c-no">لسه</span>';
      h+='<button class="row" data-act="v8PortalModal" data-args="'+AJ([s.id])+'"><span class="nm">'+esc(s.name)
       +'<div class="mut" style="font-size:12px">'+esc((function(){try{return (G(s.gid)||{}).name||''}catch(e){return ''}})())+'</div></span>'+chip+'</button>';
    });
    h+='</section><button class="sec" style="width:100%;margin-top:10px" data-act="v8syncAll" data-args="[false]">تحديث كل البوابات دلوقتي</button>';
  }
  return h;
}
function v8copyLink(sid){
  var p=v8ensure(sid),l=v8link(p.c);
  try{copyText(l);toast('تم نسخ اللينك')}catch(e){toast(l)}
}
function v8waPhone(p){var d=String(p||'').replace(/[^0-9]/g,'');if(!d)return '';if(d.indexOf('00')===0)d=d.slice(2);if(d.charAt(0)==='0')d='2'+d;if(d.length===10&&d.indexOf('20')!==0)d='20'+d;return d}
function v8wa(sid){
  var s=null;try{s=S.students.filter(function(x){return x.id===sid})[0]}catch(e){}
  if(!s)return;
  var p=v8ensure(sid),l=v8link(p.c);
  var msg='السلام عليكم، ده لينك متابعة '+s.name+' في تطبيق طلابي: الحضور والدرجات والمدفوعات.\n'+l+'\n\nاللينك بيفتح من الموبايل على طول (محتاج نت).';
  var ph=v8waPhone(s.gphone||'');
  var u='https://wa.me/'+(ph||'')+'?text='+encodeURIComponent(msg);
  try{window.open(u,'_blank')}catch(e){location.href=u}
}
function v8PortalModal(sid){
  var s=null;try{s=S.students.filter(function(x){return x.id===sid})[0]}catch(e){}
  if(!s)return;
  var p=v8ensure(sid),l=v8link(p.c);
  var st=p.at?('آخر تحديث للبوابة: '+ago(p.at)):'لسه ما اترفعتش على السيرفر';
  openM('<h3>بوابة ولي الأمر</h3>'
   +'<div class="mut">'+esc(s.name)+' — '+esc((function(){try{return (G(s.gid)||{}).name||''}catch(e){return ''}})())+'</div>'
   +'<p class="mut" style="margin-top:8px;font-size:13px">ولي الأمر يفتح اللينك من موبايله ويشوف الحضور والدرجات والمدفوعات والمتبقي. قراءة بس، ومش بيشوف أي طالب تاني.</p>'
   +'<label>كود البوابة</label><div class="reccode" style="font-size:20px">'+esc(p.c.toUpperCase())+'</div>'
   +'<div class="two"><button class="sec" style="margin:0" data-act="v8copyLink" data-args="'+AJ([sid])+'">نسخ اللينك</button>'
   +'<button class="sec" style="margin:0" data-act="v8wa" data-args="'+AJ([sid])+'">إرسال واتساب</button></div>'
   +'<button class="pri" data-act="v8pubNow" data-args="'+AJ([sid])+'">تحديث بيانات البوابة دلوقتي</button>'
   +'<div class="mut" id="v8pm" style="min-height:18px;font-size:13px">'+esc(st)+'</div>'
   +'<button class="sec" style="width:100%" data-act="v8PortalToggle" data-args="'+AJ([sid])+'">'+(p.on?'إيقاف البوابة':'تشغيل البوابة')+'</button>');
}
function v8pubNow(sid){
  var m=$('#v8pm');
  if(m)m.textContent='بنحدّث…';
  v8pushPortal(sid).then(function(r){
    if(r&&r.ok){if(m)m.textContent='تم التحديث';toast('تم تحديث البوابة')}
    else{var t=v8errText(r&&r.err);if(m)m.textContent=t;toast(t)}
  });
}
function v8PortalToggle(sid){
  var p=v8ensure(sid);
  p.on=p.on?0:1;v8save();
  if(!p.on){v8delPortal(sid).then(function(){toast('تم إيقاف البوابة')})}
  else{v8pushPortal(sid).then(function(r){toast(r&&r.ok?'تم تشغيل البوابة':'اتشغلت، بس محتاجة نت')})}
  closeM();render();
}

/* ---------- ربط مع التطبيق ---------- */
try{SEC.push(['p','بوابة ولي الأمر','people','#7B4FD6','linear-gradient(160deg,#efe9ff,#e0d6fb)'])}catch(e){}
try{TT.p='بوابة ولي الأمر'}catch(e){}

var _save=window.save;
window.save=function(){_save();try{v8syncSoon()}catch(e){}};

var _snap=window.snapshot;
window.snapshot=function(){
  var d=_snap();
  try{d.v8=JSON.parse(JSON.stringify(V8S))}catch(e){}
  return d;
};
function v8merge(a,b){
  var out=JSON.parse(JSON.stringify(a||{}));
  var add=function(k){if(out[k]===undefined&&b[k]!==undefined)out[k]=b[k]};
  if(!out.portal||typeof out.portal!=='object')out.portal={};
  if(b&&b.portal&&typeof b.portal==='object'){
    Object.keys(b.portal).forEach(function(sid){
      var x=out.portal[sid],y=b.portal[sid];
      if(!x){out.portal[sid]=y;return}
      if((y.at||0)>(x.at||0))out.portal[sid]=y;
    });
  }
  ['proofs','staff','examsQ','examSubs'].forEach(function(k){
    var m={};(out[k]||[]).forEach(function(x){if(x&&x.id)m[x.id]=x});
    ((b&&b[k])||[]).forEach(function(x){if(x&&x.id&&!m[x.id])m[x.id]=x});
    out[k]=Object.keys(m).map(function(id){return m[id]});
  });
  if(!out.paynums||!out.paynums.phone){if(b&&b.paynums)out.paynums=b.paynums}
  if(!out.tname&&b&&b.tname)out.tname=b.tname;
  return out;
}
var _merge=window.mergeSnap;
window.mergeSnap=function(l,c){
  var m=_merge(l,c);
  try{m.v8=v8merge((l&&l.v8)||null,(c&&c.v8)||null)}catch(e){}
  return m;
};
var _apply=window.applySnap;
window.applySnap=function(d){
  if(d&&d.v8){
    try{
      var x=v8merge(d.v8,V8S);
      Object.keys(V8DEF).forEach(function(k){if(x[k]!==undefined)V8S[k]=x[k]});
      v8save();
    }catch(e){}
  }
  _apply(d);
};

var _payModal=window.payModal;
window.payModal=function(id){
  _payModal(id);
  try{
    if(!v8pro())return;
    var sh=document.getElementById('sheet');
    if(sh)sh.insertAdjacentHTML('beforeend','<button class="sec" style="width:100%" data-act="v8PortalModal" data-args="'+AJ([id])+'">بوابة ولي الأمر (لينك لولي الأمر)</button>');
  }catch(e){}
};

var V8V={p:viewP};
var _render=window.render;
window.render=function(){
  var t=S.tab;
  if(V8V[t]){
    $('#app').innerHTML=(t==='home'?'':topBar(t))+V8V[t]();
    try{var c=alerts().n,nb=document.getElementById('nb');nb.textContent=c;nb.hidden=!c}catch(e){}
    document.querySelectorAll('.tabs button').forEach(function(x){x.classList.toggle('on',x.dataset.t===t||(x.dataset.t==='home'&&'cmxhowp'.indexOf(t)>=0))});
    return;
  }
  _render();
};

/* ================= v8.2: امتحانات أونلاين بتتصحح لوحدها ================= */
var E_BASE='https://toktokwhitelabel.github.io/talabi/e.html';
var EX_ALPHA='abcdefghjkmnpqrstuvwxyz23456789';
function exNewId(){
  var s='',r=new Uint8Array(12);
  try{crypto.getRandomValues(r)}catch(e){for(var i=0;i<12;i++)r[i]=Math.floor(Math.random()*256)}
  for(var j=0;j<12;j++)s+=EX_ALPHA[r[j]%EX_ALPHA.length];
  return 'x'+s;
}
function exAll(){return (V8S.examsQ||[]).filter(function(e){return e&&e.id})}
function exById(id){var a=exAll();for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}
function exOfGroup(gid){return exAll().filter(function(e){return e.gid===gid})}
function exOpenOf(gid){return exOfGroup(gid).filter(function(e){return e.open})}
function exListFor(sid){
  var s=null;try{s=S.students.filter(function(x){return x.id===sid})[0]}catch(e){}
  if(!s)return [];
  return exOpenOf(s.gid).slice(0,20).map(function(e){
    return e.id+'|'+String(e.title||'').replace(/\|/g,' ').slice(0,60)+'|'+((e.qs||[]).length);
  });
}
function exLinkFor(sid,eid){
  var p=v8ensure(sid);
  return E_BASE+'?c='+p.c+(eid?'&x='+encodeURIComponent(eid):'');
}
function exFsPut(e){
  return new Promise(function(res){
    if(!fbOn())return res({err:'nofb'});
    if(!C.uid)return res({err:'noauth'});
    var qs=(e.qs||[]).map(function(q){return JSON.stringify({q:String(q.q||''),o:(q.o||[]).map(function(x){return String(x||'')})})});
    var body={fields:{owner:{stringValue:String(C.uid)},t:{stringValue:String(e.title||'').slice(0,120)},gid:{stringValue:String(e.gid||'')},q:{arrayValue:{values:qs.map(function(s){return {stringValue:s}})}},at:{integerValue:String(Math.round(+e.at||Date.now()))}}};
    var url='https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/exam/'+encodeURIComponent(e.id);
    fbToken().then(function(t){
      return fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});
    }).then(function(r){
      if(r.ok)return res({ok:1});
      return r.text().then(function(tx){res({err:(r.status===403||/PERMISSION_DENIED/.test(String(tx)))?'rules':'net'})});
    }).catch(function(){res({err:'net'})});
  });
}
/* ---------- محرّر الامتحان ---------- */
function exForm(id){
  if(!v8pro())return;
  var e=id?exById(id):{title:'',gid:(S.groups[0]||{}).id,qs:[]};
  if(!e)return;
  var gopts=S.groups.map(function(g){return '<option value="'+esc(g.id)+'" '+(g.id===e.gid?'selected':'')+'>'+esc(g.name)+'</option>'}).join('');
  openM('<h3>'+(id?'تعديل الامتحان':'امتحان جديد')+'</h3>'
   +'<label>عنوان الامتحان</label><input id="ext" value="'+esc(e.title)+'" placeholder="مثال: امتحان الوحدة الأولى">'
   +'<label>المجموعة</label><select id="exg">'+gopts+'</select>'
   +'<div class="mut" style="font-size:13px;margin:8px 0">الأسئلة اختيار من متعدد. علّم على الإجابة الصح لكل سؤال — التصحيح بيحصل لوحده.</div>'
   +'<div id="exqs"></div>'
   +'<button class="sec" style="width:100%" data-act="exAddQ" data-args="[]">+ إضافة سؤال</button>'
   +'<button class="pri" data-act="exSave" data-args="'+AJ([(id||'')])+'">حفظ الامتحان</button>'
   +(id?'<button class="sec" style="width:100%" data-act="exPublish" data-args="'+AJ([id])+'">'+(e.open?'تحديث الامتحان عند الطلاب':'نشر لكل طلاب المجموعة')+'</button>':''));
  window.__exDraft=JSON.parse(JSON.stringify(e.qs||[]));
  exDrawQ();
}
function exDrawQ(){
  var d=window.__exDraft||[],h='';
  d.forEach(function(q,i){
    h+='<div class="card" style="padding:10px 12px;margin-bottom:8px">'
     +'<div class="sl" style="border:0;padding:0"><b>سؤال '+(i+1)+'</b><button data-act="exDelQ" data-args="'+AJ([i])+'" style="background:none;border:0;color:var(--bad)">حذف</button></div>'
     +'<input id="exq_'+i+'" value="'+esc(q.q)+'" placeholder="نص السؤال" style="margin:6px 0">';
    for(var k=0;k<4;k++){
      h+='<label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:4px 0"><input type="radio" name="exc_'+i+'" '+(q.c===k?'checked':'')+' data-act="exSetC" data-args="'+AJ([i,k])+'" data-on="change" style="width:auto;margin:0"><input id="exo_'+i+'_'+k+'" value="'+esc((q.o&&q.o[k])||'')+'" placeholder="اختيار '+(k+1)+'"></label>';
    }
    h+='</div>';
  });
  var box=document.getElementById('exqs');
  if(box)box.innerHTML=h||'<div class="mut" style="font-size:13px">لسه مفيش أسئلة.</div>';
}
function exAddQ(){
  exCollectQ();
  window.__exDraft=window.__exDraft||[];
  window.__exDraft.push({q:'',o:['','','',''],c:0});
  exDrawQ();
}
function exDelQ(i){
  exCollectQ();
  (window.__exDraft||[]).splice(i,1);
  exDrawQ();
}
function exCollectQ(){
  var d=window.__exDraft||[];
  d.forEach(function(q,i){
    var t=document.getElementById('exq_'+i); if(t)q.q=t.value;
    q.o=q.o||['','','',''];
    for(var k=0;k<4;k++){var o=document.getElementById('exo_'+i+'_'+k); if(o)q.o[k]=o.value}
  });
}
function exSave(id){
  exCollectQ();
  var title=(document.getElementById('ext')||{}).value||'';
  var gid=(document.getElementById('exg')||{}).value||'';
  title=title.trim();
  if(!title){toast('اكتب عنوان الامتحان');return}
  var qs=(window.__exDraft||[]).filter(function(q){return String(q.q||'').trim()&&(q.o||[]).filter(function(x){return String(x||'').trim()}).length>=2});
  if(!qs.length){toast('ضيف سؤال واحد على الأقل بإجابتين');return}
  var clean=qs.map(function(q){return {q:String(q.q).slice(0,300),o:(q.o||[]).map(function(x){return String(x||'').slice(0,160)}),c:Math.max(0,Math.min(3,+q.c||0))}});
  var target=null;
  if(id){
    var e=exById(id); if(!e)return;
    e.title=title.slice(0,100); e.gid=gid; e.qs=clean; e.at=Date.now();
    target=e;
  }else{
    V8S.examsQ=V8S.examsQ||[];
    target={id:exNewId(),title:title.slice(0,100),gid:gid,qs:clean,open:0,at:Date.now()};
    V8S.examsQ.push(target);
  }
  v8save();closeM();render();
  if(target.open){
    exFsPut(target).then(function(r){toast(r&&r.ok?'تم حفظ الامتحان وتحديثه عند الطلاب':v8errText(r&&r.err))});
  }else{toast('تم حفظ الامتحان')}
}
function exPublish(id){
  var e=exById(id); if(!e){toast('مش موجود');return}
  if(!C.uid){closeM();toast('سجّل دخول بحسابك الأول عشان الامتحان يوصل للطلاب');render();return}
  e.open=1;e.at=Date.now();v8save();closeM();render();
  exFsPut(e).then(function(r){
    if(!r||!r.ok){toast(v8errText(r&&r.err));return}
    var n=0;
    try{S.students.filter(function(s){return s.gid===e.gid}).forEach(function(s){if(v8p(s.id))n++})}catch(err){}
    v8syncAll(true).then(function(){render();toast('الامتحان اتنشر — ابعت اللينك للطلاب')});
  });
}
function exUnpublish(id){
  var e=exById(id); if(!e)return;
  e.open=0;e.at=Date.now();v8save();
  v8syncAll(true).then(function(){render();toast('الامتحان اتقفل')});
}
function exToggleOpen(id){
  var e=exById(id); if(!e)return;
  if(e.open)exUnpublish(id); else exPublish(id);
}
function exCopyLink(sid,eid){
  var l=exLinkFor(sid,eid);
  try{copyText(l);toast('تم نسخ اللينك')}catch(err){toast(l)}
}
function exStats(eid){
  var subs=(V8S.examSubs||[]).filter(function(x){return x&&x.ex===eid});
  var graded=subs.filter(function(s){return s.st==='done'});
  var avg=graded.length?Math.round(graded.reduce(function(t,s){return t+(+s.sc||0)},0)/graded.length):null;
  return {n:subs.length,g:graded.length,avg:avg};
}
function exResults(eid){
  var e=exById(eid); if(!e)return;
  var nq=(e.qs||[]).length;
  var subs=(V8S.examSubs||[]).filter(function(x){return x&&x.ex===eid});
  var rows=subs.map(function(s){
    var nm=s.n||'طالب';
    var sc=(s.sc==null)?'—':(s.sc+' / '+nq);
    var cl=(s.sc==null)?'c-part':((s.sc/(nq||1))>=0.5?'c-ok':'c-no');
    return '<div class="row"><span class="nm">'+esc(nm)+'<div class="mut" style="font-size:12px">'+esc(s.at?fmtD(String(s.at).slice(0,10)):'')+'</div></span><span class="chip '+cl+'" dir="ltr">'+sc+'</span></div>';
  }).join('');
  var sts=[];try{sts=S.students.filter(function(s){return s.gid===e.gid})}catch(err){}
  var links=sts.map(function(s){
    var p=v8p(s.id);
    if(!p||!p.on)return '';
    return '<button class="row" data-act="exCopyLink" data-args="'+AJ([s.id,eid])+'"><span class="nm">'+esc(s.name)+'</span><span class="chip">نسخ اللينك</span></button>';
  }).join('');
  openM('<h3>'+esc(e.title)+'</h3>'
   +'<div class="mut">'+esc((function(){try{return (G(e.gid)||{}).name||''}catch(x){return ''}})())+' · '+nq+' سؤال · '+(e.open?'منشور':'مسودة')+'</div>'
   +'<div class="stitle">التسليمات ('+subs.length+')</div>'
   +'<section class="card" style="padding:2px 14px">'+(rows||'<div class="row mut" style="border:0">لسه مفيش تسليم</div>')+'</section>'
   +'<button class="pri" style="width:100%" data-act="exGrade" data-args="'+AJ([eid,true])+'">تحديث وتصحيح التسليمات</button>'
   +'<div class="stitle">لينك الامتحان لكل طالب</div>'
   +'<section class="card" style="padding:2px 14px">'+(links||'<div class="row mut" style="border:0">افتح بوابة لكل طالب الأول من تبويب بوابة ولي الأمر</div>')+'</section>'
   +'<div class="two"><button class="sec" style="margin:0" data-act="exForm" data-args="'+AJ([eid])+'">تعديل</button>'
   +'<button class="sec" style="margin:0" data-act="exToggleOpen" data-args="'+AJ([eid])+'">'+(e.open?'إغلاق الامتحان':'نشر')+'</button></div>');
}
/* ---------- التصحيح التلقائي ---------- */
function exGrade(eid,manual){
  if(!C.uid||!C.idToken)return Promise.resolve({err:'noauth'});
  if(!v8pro())return Promise.resolve({err:'nopro'});
  var url='https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents';
  var TOK='';
  var body={structuredQuery:{from:[{collectionId:'exam_sub'}],where:{fieldFilter:{field:{fieldPath:'owner'},op:'EQUAL',value:{stringValue:C.uid}}},limit:200}};
  return fbToken().then(function(t){
    TOK=t;
    return fetch(url+':runQuery?key='+FB.apiKey,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});
  }).then(function(r){return r.json()}).then(function(rows){
    var docs=(rows||[]).filter(function(x){return x.document}).map(function(x){return x.document});
    var did=0,seen=[],lastStatus=0,lastMsg='';
    var chain=Promise.resolve();
    docs.forEach(function(d){
      var f=d.fields||{},exId=(f.ex&&f.ex.stringValue)||'',code=(f.code&&f.code.stringValue)||'';
      var nm=(f.n&&f.n.stringValue)||'';
      var sid='';
      try{Object.keys(V8S.portal||{}).forEach(function(k){if(V8S.portal[k]&&V8S.portal[k].c===code)sid=k})}catch(err){}
      var done=(f.st&&f.st.stringValue)==='done';
      var exm=exById(exId);
      var sub={ex:exId,code:code,n:nm,st:(f.st&&f.st.stringValue)||'new',sc:(f.sc&&+f.sc.integerValue)||null,at:(f.at&&f.at.timestampValue)||''};
      seen.push(sub);
      if(!exm||done||(eid&&exId!==eid))return;
      var ans=[];try{(f.ans.arrayValue.values||[]).forEach(function(v){ans.push(+v.integerValue)})}catch(err){}
      var sc=0;(exm.qs||[]).forEach(function(q,i){if(ans[i]===q.c)sc++});
      sub.st='done';sub.sc=sc;
      var patch={fields:{st:{stringValue:'done'},sc:{integerValue:String(sc)},gm:{integerValue:String((exm.qs||[]).length)},gdAt:{timestampValue:new Date().toISOString()}}};
      chain=chain.then(function(){
        var pu='https://firestore.googleapis.com/v1/'+d.name+'?key='+FB.apiKey;
        var hd={'Content-Type':'application/json',Authorization:'Bearer '+TOK};
        return fetch(pu+'&updateMask.fieldPaths=st&updateMask.fieldPaths=sc&updateMask.fieldPaths=gm&updateMask.fieldPaths=gdAt',{method:'PATCH',headers:hd,body:JSON.stringify(patch)}).then(function(rr){
          if(rr.ok){did++;return}
          lastStatus=rr.status;
          var full={fields:{}};
          try{Object.keys(d.fields||{}).forEach(function(k){full.fields[k]=d.fields[k]})}catch(e){}
          Object.keys(patch.fields).forEach(function(k){full.fields[k]=patch.fields[k]});
          return fetch(pu,{method:'PATCH',headers:hd,body:JSON.stringify(full)}).then(function(r2){
            if(r2.ok){did++;return}
            lastStatus=r2.status;
            return r2.text().then(function(tx){lastMsg=String(tx).slice(0,160)});
          });
        });
      });
      try{
        var st=S.students.filter(function(x){return x.id===sid})[0];
        if(st){
          var dstr=ymd(new Date());
          var arr=(S.exams[sid]||[]).filter(function(z){return z.d!==dstr});
          arr.push({d:dstr,s:sc,m:(exm.qs||[]).length});
          S.exams[sid]=arr;
        }
      }catch(err){}
      if(sid){chain=chain.then(function(){return v8pushPortal(sid)})}
    });
    V8S.examSubs=seen;v8save();
    return chain.then(function(){
      try{save()}catch(err){}
      render();
      if(manual)toast(did?('اتصحح '+did+' تسليم'):(lastStatus?('فشل التصحيح: '+lastStatus):'مفيش تسليم جديد'));
      return {graded:did,n:docs.length,lastStatus:lastStatus,lastMsg:lastMsg};
    });
  }).catch(function(e){var em=String(e&&e.message||e);if(manual)toast('مش قادر: '+em);return {err:'net',msg:em}});
}
/* ---------- تبويب الامتحانات ---------- */
function viewE(){
  if(!v8pro())return v8proCard();
  var h='<div class="two" style="margin:6px 0 10px"><button class="pri" style="margin:0" data-act="exForm" data-args="[]" '+(S.groups.length?'':'disabled style="opacity:.5"')+'>امتحان جديد</button><button class="sec" style="margin:0" data-act="exGrade" data-args="[null, true]">تحديث التسليمات</button></div>';
  if(!C.uid){
    h+='<section class="card" style="padding:14px;background:var(--warnbg);border:0"><b>الامتحانات محتاجة حساب</b>'
     +'<div class="mut" style="margin:4px 0 10px;font-size:13px">سجّل دخول بحسابك عشان الطالب يقدر يفتح الامتحان من اللينك.</div>'
     +'<button class="sec" style="width:100%" data-act="setTab" data-args="[&quot;s&quot;]">افتح الإعدادات</button></section>';
  }
  var list=exAll().slice().sort(function(a,b){return (b.at||0)-(a.at||0)});
  if(!list.length)return h+'<div class="empty"><p>مفيش امتحانات لسه.<br>اعمل امتحان اختيار من متعدد، والتصحيح والنسبة بيتحسبوا لوحدهم.</p></div>';
  h+='<section class="card" style="padding:2px 14px">';
  list.forEach(function(e){
    var g=null;try{g=G(e.gid)}catch(err){}
    var s=exStats(e.id);
    h+='<button class="row" data-act="exResults" data-args="'+AJ([e.id])+'"><span class="nm">'+esc(e.title)
     +'<div class="mut" style="font-size:12px">'+esc((g&&g.name)||'')+' · '+(e.qs||[]).length+' سؤال · '+s.n+' تسليم</div></span>'
     +'<span class="chip '+(e.open?'c-ok':'c-part')+'">'+(e.open?'منشور':'مسودة')+'</span></button>';
  });
  h+='</section>';
  h+='<div class="mut" style="font-size:13px;margin-top:10px">الامتحان بيظهر للطالب في صفحة الامتحانات بلينكه، والدرجة بتتحسب لوحدها أول ما تفتح التطبيق، وتظهر كمان في بوابة ولي الأمر.</div>';
  return h;
}
try{SEC.push(['e','الامتحانات أونلاين','trophy','#0E7C86','linear-gradient(160deg,#e2f6f7,#cdeef0)'])}catch(e){}
try{TT.e='الامتحانات أونلاين'}catch(e){}
var _exRender=window.render;
window.render=function(){
  if(S.tab==='e'){
    document.getElementById('app').innerHTML=topBar('e')+viewE();
    try{var c=alerts().n,nb=document.getElementById('nb');nb.textContent=c;nb.hidden=!c}catch(e){}
    document.querySelectorAll('.tabs button').forEach(function(x){x.classList.toggle('on',x.dataset.t===S.tab)});
    return;
  }
  _exRender();
};
window.viewE=viewE;window.exForm=exForm;window.exSave=exSave;window.exAddQ=exAddQ;window.exDelQ=exDelQ;
window.exPublish=exPublish;window.exResults=exResults;window.exGrade=exGrade;window.exCopyLink=exCopyLink;
window.exUnpublish=exUnpublish;window.exToggleOpen=exToggleOpen;
setTimeout(function(){try{if(v8pro()&&C.uid)exGrade(null,false)}catch(e){}},9000);

/* ---------- تشغيل ---------- */
v8load();
window.v8PortalModal=v8PortalModal;
window.v8saveProfile=v8saveProfile;
window.v8syncAll=v8syncAll;
window.v8copyLink=v8copyLink;
window.v8wa=v8wa;
window.v8pubNow=v8pubNow;
window.v8PortalToggle=v8PortalToggle;
try{render()}catch(e){}
try{if(S.tab==='p')render()}catch(e){}
setTimeout(function(){try{v8syncAll(true)}catch(e){}},6000);

/* ================= طلابي v8 — المرحلة ٣: حسابات المساعدين =================
   المدرس بيعمل كود دعوة (staff_inv/{code}) → المساعد بيدخله على موبايعه
   → بيتعمل staff/{uid} فيه owner + perms → المساعد بيقرا ويكتب في users/{owner} بس
   ========================================================================= */
var STKEY='talabi-staff-v1';
var ST={owner:'',name:'',perms:{},asst:''};      /* الجهاز ده مساعد لمين */
var STLIST=[];                            /* مساعدين المدرس (view صاحب الحساب) */
var STINV=[];                             /* أكواد الدعوة اللي عملها المدرس */
var FSROOT='https://firestore.googleapis.com/v1/projects/talabi-app-49ab7/databases/(default)/';
var FSB=FSROOT+'documents/';
var FSRQ=FSROOT+'documents:runQuery';
var PERMK=[['edit','تعديل عام (حضور + مدفوعات + درجات)'],['att','تسجيل الحضور'],['pay','المدفوعات'],['grades','الدرجات'],
           ['students','إضافة/تعديل الطلاب'],['exams','الامتحانات'],['portal','بوابة ولي الأمر'],['money','المصروفات']];

function stLoad(){try{var d=JSON.parse(localStorage.getItem(STKEY)||'{}');ST.owner=d.owner||'';ST.name=d.name||'';ST.perms=d.perms||{};ST.asst=d.asst||'';STINV=Array.isArray(d.inv)?d.inv:[]}catch(e){ST={owner:'',name:'',perms:{}};STINV=[]}}
function stSave(){try{localStorage.setItem(STKEY,JSON.stringify({owner:ST.owner,name:ST.name,perms:ST.perms,inv:STINV,asst:ST.asst}))}catch(e){}}
function stIsAsst(){return !!ST.owner}
function stCan(k){if(!stIsAsst())return true;return ST.perms&&ST.perms[k]===true}
function stPermTxt(p){var o=[];PERMK.forEach(function(x){if(p&&p[x[0]])o.push(x[1].split(' ')[0])});return o.length?o.join(' + '):'قراءة بس'}

/* ---------- HTTP على Firestore ---------- */
function stV(v){
  if(v===true||v===false)return{booleanValue:v};
  if(typeof v==='number')return{integerValue:String(Math.round(v))};
  if(v&&v.__ts)return{timestampValue:v.__ts};
  if(v&&typeof v==='object')return{mapValue:{fields:stFields(v)}};
  return{stringValue:String(v==null?'':v)};
}
function stFields(o){var f={};Object.keys(o||{}).forEach(function(k){f[k]=stV(o[k])});return f}
function stDec(f){
  var o={};Object.keys(f||{}).forEach(function(k){var v=f[k];
    if(!v)return;
    if('stringValue' in v)o[k]=v.stringValue;
    else if('booleanValue' in v)o[k]=v.booleanValue;
    else if('integerValue' in v)o[k]=Number(v.integerValue);
    else if('doubleValue' in v)o[k]=Number(v.doubleValue);
    else if('timestampValue' in v)o[k]=v.timestampValue;
    else if('mapValue' in v)o[k]=stDec(v.mapValue.fields||{});
    else if('arrayValue' in v)o[k]=(v.arrayValue.values||[]).map(function(x){return stDec({x:x}).x});
  });return o;
}
async function stFetch(path,opt){
  opt=opt||{};
  var h={'Content-Type':'application/json'};
  try{var t=await fbToken();if(t)h.Authorization='Bearer '+t}catch(e){}
  var u=(opt.raw?path:FSB+path);
  u+=(u.indexOf('?')>=0?'&':'?')+'key='+FB.apiKey;
  var r=await fetch(u,{method:opt.method||'GET',headers:h,body:opt.body});
  var j=await r.json().catch(function(){return{}});
  if(r.status===404)return null;
  if(!r.ok){
    var msg=(j.error&&j.error.message)||('HTTP '+r.status);
    if(/PERMISSION_DENIED|Missing or insufficient/.test(msg))msg='مرفوض من قواعد الصلاحيات';
    throw new Error(msg);
  }
  return j;
}
async function stQuery(coll,field,val){
  var body={structuredQuery:{from:[{collectionId:coll}],where:{fieldFilter:{field:{fieldPath:field},op:'EQUAL',value:{stringValue:val}}}}};
  var j=await stFetch(FSRQ,{raw:true,method:'POST',body:JSON.stringify(body)});
  var out=[];(Array.isArray(j)?j:[]).forEach(function(x){if(x&&x.document){var id=x.document.name.split('/').pop();out.push(Object.assign({id:id},stDec(x.document.fields)))}});
  return out;
}

/* ---------- صاحب الحساب: أكواد الدعوة ---------- */
function stCode(){var s='',A='abcdefghjkmnpqrstuvwxyz23456789',r=new Uint8Array(8);try{crypto.getRandomValues(r)}catch(e){for(var i=0;i<8;i++)r[i]=Math.floor(Math.random()*256)}for(var j=0;j<8;j++)s+=A[r[j]%A.length];return s}
async function stNewInvite(name,perms){
  if(!C.uid)throw new Error('لازم تكون مسجل دخول');
  var code=stCode();
  await stFetch('staff_inv?documentId='+encodeURIComponent(code),{method:'POST',body:JSON.stringify({fields:stFields({owner:C.uid,name:name,perms:perms,at:{__ts:new Date().toISOString()},used:false})})});
  STINV.push({code:code,name:name,perms:perms,at:Date.now()});stSave();
  return code;
}
async function stToggle(id){
  try{
    var cur=STLIST.filter(function(x){return x.id===id})[0];
    await stFetch('staff/'+encodeURIComponent(id)+'?updateMask.fieldPaths=active',{method:'PATCH',body:JSON.stringify({fields:stFields({active:!cur.active})})});
    toast(cur.active?'اتوقف':'اتفعّل');v8staffOpen();
  }catch(e){toast('مش اتعمل: '+e.message)}
}
function v8stTog(i){var x=STLIST[i];if(!x)return;stToggle(x.id)}
function v8stDel(i){var x=STLIST[i];if(!x)return;stRemove(x.id)}
async function stRemove(id){
  try{await stFetch('staff/'+encodeURIComponent(id),{method:'DELETE'});toast('اتمسح');v8staffOpen()}
  catch(e){toast('مش اتمسح: '+e.message)}
}

/* ---------- المساعد: الدخول بكود ---------- */
async function stJoin(code){
  code=String(code||'').trim().toLowerCase();
  if(code.length<6)throw new Error('اكتب الكود كامل');
  if(!C.uid)throw new Error('لازم تسجيل دخول');
  var inv=await stFetch('staff_inv/'+encodeURIComponent(code));
  if(!inv)throw new Error('الكود غلط');
  var d=stDec(inv.fields);
  if(d.used)throw new Error('الكود ده اتستخدم قبل كده');
  await stFetch('staff?documentId='+encodeURIComponent(C.uid),{method:'POST',body:JSON.stringify({fields:stFields({owner:d.owner,name:d.name||'',perms:d.perms||{},active:true,at:{__ts:new Date().toISOString()},inv:code})})});
  await stFetch('staff_inv/'+encodeURIComponent(code)+'?updateMask.fieldPaths=used&updateMask.fieldPaths=claimedBy',{method:'PATCH',body:JSON.stringify({fields:stFields({used:true,claimedBy:C.uid})})});
  ST.owner=d.owner;ST.name=d.name||'';ST.perms=d.perms||{};ST.asst=C.uid;stSave();
  stPatchSync();
  return d;
}
function stLeave(){ST.owner='';ST.name='';ST.perms={};stSave();location.reload()}

/* ---------- تحويل المزامنة لمستند المدرس ---------- */
function stPatchSync(){
  if(!stIsAsst())return;
  if(ST.asst&&C.uid&&ST.asst!==C.uid){ST.owner='';ST.name='';ST.perms={};ST.asst='';stSave();return}
  var doc=FSB+'users/'+encodeURIComponent(ST.owner);
  window.fbPull=async function(){
    var t=await fbToken();
    var r=await fetch(doc,{headers:{Authorization:'Bearer '+t}});
    if(r.status===404)return null;
    var j=await r.json().catch(function(){return{}});
    if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));
    var v=j.fields&&j.fields.data&&j.fields.data.stringValue;
    return v?JSON.parse(v):null;
  };
  window.fbPush=async function(payload){
    var t=await fbToken(),now=new Date().toISOString();
    var body={fields:{data:{stringValue:JSON.stringify(payload||snapshot())},updatedAt:{timestampValue:now},email:{stringValue:''}}};
    var r=await fetch(doc+'?updateMask.fieldPaths=data&updateMask.fieldPaths=updatedAt&updateMask.fieldPaths=email',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});
    if(!r.ok){var j=await r.json().catch(function(){return{}});throw new Error((j.error&&j.error.message)||('HTTP '+r.status))}
    C.last=Date.now();C.pending=false;saveC();
  };
}

/* ---------- واجهة: كارت في الإعدادات ---------- */
function v8staffCard(){
  if(stIsAsst()){
    return '<section class="card" style="padding:14px;margin-top:8px">'
      +'<b style="display:block;font-size:16px">انت داخل كمساعد</b>'
      +'<p class="mut" style="margin:6px 0 10px">مساعد عند: '+(ST.name?esc(ST.name):'مدرس')+' — صلاحياتك: '+esc(stPermTxt(ST.perms))+'</p>'
      +'<button class="sec" style="width:100%" data-act="v8staffLeaveAsk" data-args="[]">خروج من وضع المساعد</button></section>';
  }
  return '<section class="card" style="padding:14px;margin-top:8px">'
    +'<b style="display:block;font-size:16px">👥 المساعدين</b>'
    +'<p class="mut" style="margin:6px 0 10px">ضيف مساعد بحساب محدود: يشوف بياناتك انت بس، وتحدد هو يعمل إيه.</p>'
    +'<button class="pri" style="width:100%" data-act="v8staffOpen" data-args="[]">إدارة المساعدين</button>'
    +'<button class="sec" style="width:100%;margin-top:6px" data-act="v8staffJoinAsk" data-args="[]">عندي كود دعوة (أنا مساعد)</button></section>';
}
function v8staffLeaveAsk(){
  openM('<h3>خروج من وضع المساعد؟</h3><p class="mut">هترجع لحسابك انت، وبيانات المدرس هتتشال من الجهاز.</p>'
    +'<button class="pri" style="width:100%" data-act="stLeave" data-args="[]">أيوه اخرج</button>'
    +'<button class="sec" style="width:100%;margin-top:6px" data-act="closeM" data-args="[]">إلغاء</button>');
}
function v8staffOpen(){
  openM('<h3>المساعدين</h3><p class="mut">بنجيب القائمة...</p>');
  stQuery('staff','owner',C.uid).then(function(list){
    STLIST=list;
    var h='<h3>المساعدين ('+list.length+')</h3>';
    if(!list.length)h+='<p class="mut">مفيش مساعدين لسه.</p>';
    list.forEach(function(a,i){
      h+='<div class="card" style="padding:12px;margin-top:8px">'
        +'<b>'+esc(a.name||'بدون اسم')+'</b>'
        +'<div class="mut" style="font-size:13px;margin-top:4px">'+esc(stPermTxt(a.perms))+(a.active?' · شغال':' · موقوف')+'</div>'
        +'<div style="display:flex;gap:6px;margin-top:8px">'
        +'<button class="sec" style="flex:1" data-act="v8stTog" data-args="'+AJ([i])+'">'+(a.active?'إيقاف':'تشغيل')+'</button>'
        +'<button class="sec" style="flex:1" data-act="v8stDel" data-args="'+AJ([i])+'">مسح</button></div></div>';
    });
    h+='<button class="pri" style="width:100%;margin-top:12px" data-act="v8staffAdd" data-args="[]">مساعد جديد</button>';
    h+='<button class="sec" style="width:100%;margin-top:6px" data-act="closeM" data-args="[]">إغلاق</button>';
    openM(h);
  }).catch(function(e){openM('<h3>المساعدين</h3><p class="mut">'+esc(e.message)+'</p><button class="sec" style="width:100%" data-act="closeM" data-args="[]">إغلاق</button>')});
}
function v8staffAdd(){
  var h='<h3>مساعد جديد</h3><label class="mut">اسم المساعد</label>'
    +'<input id="stN" placeholder="مثال: أحمد" maxlength="40" style="width:100%">'
    +'<div style="margin-top:10px">';
  PERMK.forEach(function(p,i){
    h+='<label style="display:flex;gap:8px;align-items:center;padding:6px 0"><input type="checkbox" id="stP'+i+'"'+(i===0?' checked':'')+'> <span>'+p[1]+'</span></label>';
  });
  h+='</div><button class="pri" style="width:100%;margin-top:10px" data-act="v8staffMake" data-args="[]">اعمل كود الدعوة</button>'
    +'<button class="sec" style="width:100%;margin-top:6px" data-act="v8staffOpen" data-args="[]">رجوع</button>';
  openM(h);
}
async function v8staffMake(){
  var name=(document.getElementById('stN').value||'').trim();
  if(!name){toast('اكتب اسم المساعد');return}
  var perms={};
  PERMK.forEach(function(p,i){if(document.getElementById('stP'+i).checked)perms[p[0]]=true});
  if(!Object.keys(perms).length){toast('اختار صلاحية واحدة على الأقل');return}
  try{
    var code=await stNewInvite(name,perms);
    v8staffCode(code,name,perms);
  }catch(e){toast('مش اتعمل: '+e.message)}
}
function v8staffCode(code,name,perms){
  var msg='انت مساعد عندي على تطبيق طلابي. افتح التطبيق → الإعدادات → «عندي كود دعوة» واكتب الكود: '+code;
  openM('<h3>كود الدعوة</h3>'
    +'<p class="mut">ابعت الكود لـ '+esc(name)+' ('+esc(stPermTxt(perms))+')</p>'
    +'<div style="font-size:26px;font-weight:700;letter-spacing:3px;text-align:center;padding:12px;background:#F1F5FB;border-radius:12px" dir="ltr">'+esc(code)+'</div>'
    +'<button class="pri" style="width:100%;margin-top:10px" data-act="v8staffCopy" data-args="'+AJ([code])+'">نسخ الكود</button>'
    +'<button class="sec" style="width:100%;margin-top:6px" data-act="v8staffWa" data-args="'+AJ([code])+'">إرسال واتساب</button>'
    +'<button class="sec" style="width:100%;margin-top:6px" data-act="v8staffOpen" data-args="[]">رجوع للقائمة</button>');
  window.__stMsg=msg;
}
function v8staffCopy(code){
  var msg=window.__stMsg||code;
  try{navigator.clipboard.writeText(msg);toast('اتنسخ')}catch(e){toast(code)}
}
function v8staffWa(code){
  var msg=window.__stMsg||code;
  window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank');
}
function v8staffJoinAsk(){
  openM('<h3>عندي كود دعوة</h3><p class="mut">اكتب الكود اللي المدرس بعتهولك</p>'
    +'<input id="stJ" placeholder="كود الدعوة" dir="ltr" maxlength="12" style="width:100%;text-align:center;letter-spacing:2px">'
    +'<button class="pri" style="width:100%;margin-top:10px" data-act="v8staffJoin" data-args="[]">دخول</button>'
    +'<button class="sec" style="width:100%;margin-top:6px" data-act="closeM" data-args="[]">إلغاء</button>');
}
async function v8staffJoin(){
  var b=document.querySelector('#sheet .pri');if(b)b.disabled=true;
  try{
    var d=await stJoin(document.getElementById('stJ').value);
    toast('دخلت كمساعد');
    setTimeout(function(){location.reload()},900);
  }catch(e){
    if(b)b.disabled=false;
    toast(e.message);
  }
}

/* ---------- تشغيل ---------- */
stLoad();
if(stIsAsst())stPatchSync();
(function(){
  var _r=window.render;
  window.render=function(){
    _r();
    try{
      if(S.tab==='s'){
        var a=document.getElementById('app');
        if(a&&!document.getElementById('stcard')){
          var d=document.createElement('div');d.id='stcard';d.innerHTML=v8staffCard();a.appendChild(d);
        }else if(a&&document.getElementById('stcard')){document.getElementById('stcard').innerHTML=v8staffCard()}
      }
    }catch(e){}
  };
})();
setTimeout(function(){
  try{
    if(C.uid&&!stIsAsst()){
      stFetch('staff/'+encodeURIComponent(C.uid)).then(function(d){
        if(!d)return;
        var r=stDec(d.fields);
        if(r.active&&r.owner){ST.owner=r.owner;ST.name=r.name||'';ST.perms=r.perms||{};ST.asst=C.uid;stSave();stPatchSync();location.reload()}
      }).catch(function(){});
    }
  }catch(e){}
},7000);
window.v8staffOpen=v8staffOpen;window.v8staffAdd=v8staffAdd;window.v8staffMake=v8staffMake;
window.v8staffCode=v8staffCode;window.v8staffCopy=v8staffCopy;window.v8staffWa=v8staffWa;
window.v8staffJoinAsk=v8staffJoinAsk;window.v8staffJoin=v8staffJoin;window.v8staffLeaveAsk=v8staffLeaveAsk;
window.stToggle=stToggle;window.stRemove=stRemove;window.v8stTog=v8stTog;window.v8stDel=v8stDel;window.stLeave=stLeave;window.stCan=stCan;window.stIsAsst=stIsAsst;

})();
