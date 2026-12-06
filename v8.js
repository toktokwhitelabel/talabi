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
  +'<button class="pri" style="width:100%" onclick="showSub()">شوف خطة برو</button></section>';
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
    u:new Date().toISOString()
  };
}
function v8fields(d){
  var S1=function(v){return {stringValue:String(v==null?'':v)}};
  var I1=function(v){return {integerValue:String(Math.round(Number(v)||0))}};
  var A1=function(a){return {arrayValue:{values:(a||[]).map(function(x){return {stringValue:String(x)}})}}};
  return {owner:S1(d.owner),n:S1(d.n),g:S1(d.g),tn:S1(d.tn),tp:S1(d.tp),m:S1(d.m),
    due:I1(d.due),paid:I1(d.paid),rest:I1(d.rest),tot:I1(d.tot),
    att:S1(d.att),grades:A1(d.grades),pays:A1(d.pays),u:{timestampValue:d.u}};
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
   +'<button class="pri" onclick="v8saveProfile()">حفظ</button></section>';
  if(!fbOn()||!C.uid){
    h+='<section class="card" style="padding:14px;background:var(--warnbg);border:0"><b>البوابة محتاجة حساب</b>'
     +'<div class="mut" style="margin:4px 0 10px;font-size:13px">سجّل دخول بحسابك (إيميل وكلمة سر) عشان البوابة تقدر تحدّث بيانات ولي الأمر.</div>'
     +'<button class="sec" style="width:100%" onclick="setTab(\'s\')">افتح الإعدادات</button></section>';
  }
  h+='<div class="stitle">بوابات الطلاب</div>';
  if(!st.length){
    h+='<div class="empty"><p>ضيف طلاب الأول عشان تعمل لكل واحد بوابة.</p><button class="pri" onclick="setTab(\'m\')">إضافة طالب</button></div>';
  }else{
    h+='<section class="card" style="padding:2px 14px">';
    st.forEach(function(s){
      var p=v8p(s.id);
      var chip=p?(p.on?'<span class="chip c-ok">مفتوحة</span>':'<span class="chip c-part">موقوفة</span>'):'<span class="chip c-no">لسه</span>';
      h+='<button class="row" onclick="v8PortalModal(\''+s.id+'\')"><span class="nm">'+esc(s.name)
       +'<div class="mut" style="font-size:12px">'+esc((function(){try{return (G(s.gid)||{}).name||''}catch(e){return ''}})())+'</div></span>'+chip+'</button>';
    });
    h+='</section><button class="sec" style="width:100%;margin-top:10px" onclick="v8syncAll(false)">تحديث كل البوابات دلوقتي</button>';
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
   +'<div class="two"><button class="sec" style="margin:0" onclick="v8copyLink(\''+sid+'\')">نسخ اللينك</button>'
   +'<button class="sec" style="margin:0" onclick="v8wa(\''+sid+'\')">إرسال واتساب</button></div>'
   +'<button class="pri" onclick="v8pubNow(\''+sid+'\')">تحديث بيانات البوابة دلوقتي</button>'
   +'<div class="mut" id="v8pm" style="min-height:18px;font-size:13px">'+esc(st)+'</div>'
   +'<button class="sec" style="width:100%" onclick="v8PortalToggle(\''+sid+'\')">'+(p.on?'إيقاف البوابة':'تشغيل البوابة')+'</button>');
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
    if(sh)sh.insertAdjacentHTML('beforeend','<button class="sec" style="width:100%" onclick="v8PortalModal(\''+id+'\')">بوابة ولي الأمر (لينك لولي الأمر)</button>');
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
})();
