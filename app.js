const KEY='center-ledger-v1';
const ML=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const STAGES=['الصف الأول الابتدائي','الصف الثاني الابتدائي','الصف الثالث الابتدائي','الصف الرابع الابتدائي','الصف الخامس الابتدائي','الصف السادس الابتدائي','الصف الأول الإعدادي','الصف الثاني الإعدادي','الصف الثالث الإعدادي','الصف الأول الثانوي','الصف الثاني الثانوي','الصف الثالث الثانوي'];
const $=s=>document.querySelector(s);
const esc=t=>String(t==null?'':t).replace(/[&<>"'\\]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','\\':'&#92;'}[c]));
/* ===== أمان: كل onclick/oninput/onchange المبني على بيانات بقى data-* + مستمع واحد ===== */
const AJ=x=>esc(JSON.stringify(x));
/* ===== v9.7: تحديد طلاب متعدد، نقل أو حذف ===== */
let SEL={on:false,gid:'',ids:[]};
function selStart(gid){SEL={on:true,gid:gid,ids:[]};render()}
function selClear(){SEL={on:false,gid:'',ids:[]};closeM();render()}
function selRow(id){const i=SEL.ids.indexOf(id);if(i<0)SEL.ids.push(id);else SEL.ids.splice(i,1);render()}
function selAll(gid){const g=G(gid);if(!g)return;const st=inG(g);if(st.length&&st.every(x=>SEL.ids.includes(x.id)))SEL.ids=[];else SEL.ids=st.map(x=>x.id);render()}
function selCounts(){
  let att=0,pays=0,chg=0,ex=0,hw=0;
  SEL.ids.forEach(function(id){
    Object.values(S.att||{}).forEach(function(m){if(m&&m[id]!=null)att++});
    pays+=S.pays.filter(function(p){return p.sid===id}).length;
    chg+=S.charges.filter(function(c){return c.sid===id}).length;
    if(S.exams&&S.exams[id])ex++;
    (S.hw||[]).forEach(function(x){if(x.sub&&x.sub[id]!=null)hw++});
  });
  return {att:att,pays:pays,chg:chg,ex:ex,hw:hw};
}
function selMove(){
  if(!SEL.ids.length){toast('اختار طالب الأول');return}
  const others=S.groups.filter(function(g){return g.id!==SEL.gid});
  if(!others.length){toast('مفيش مجموعة تانية تنقلها');return}
  openM('<h3>نقل '+SEL.ids.length+' طالب</h3><p class="mut" style="margin:0 0 10px">الحضور والدرجات والمدفوعات بيفضلوا مع الطالب زي ما هما.</p><label>المجموعة الجديدة</label>'
   +others.map(function(g){return '<button class="sec" style="margin:0 0 8px;width:100%" data-act="selDoMove" data-args="'+AJ([g.id])+'">'+esc(g.name)+' — '+n(g.fee)+' جنيه</button>'}).join('')
   +'<label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="moverefee" style="width:auto"><span>طبّق مصروف المجموعة الجديدة على الطلاب</span></label><button class="sec" style="margin-top:12px" data-act="selClear">إلغاء</button>');
}
function selDoMove(gid){
  if(!SEL.ids.length){closeM();return}
  const g=G(gid);if(!g)return;
  const applyFee=!!($('#moverefee')&&$('#moverefee').checked);
  const t=ymd(new Date());
  SEL.ids.forEach(function(id){
    const s=S.students.find(function(x){return x.id===id});if(!s)return;
    const from=s.gid;s.gid=gid;if(applyFee)s.fee=Number(g.fee||0);
    S.moves.push({id:uid(),gid:gid,from:from,to:gid,time:t});
  });
  const c=SEL.ids.length;
  log('stu','نقل '+c+' طالب إلى '+g.name,null);
  SEL={on:false,gid:'',ids:[]};closeM();save();render();toast('اتنقل '+c+' طالب');
}
function selDel(){
  if(!SEL.ids.length){toast('اختار طالب الأول');return}
  const c=selCounts();
  openM('<h3>حذف '+SEL.ids.length+' طالب</h3><p class="mut" style="margin:0 0 8px">ده بيمسح معاهم كل سجلاتهم، ومش هينفع ترجعهم:</p>'
   +'<div class="delinfo"><div>'+c.att+' تسجيل حضور</div><div>'+c.pays+' دفعة</div><div>'+c.chg+' مصروف</div><div>'+c.ex+' نتيجة امتحان</div><div>'+c.hw+' تسليم واجب</div></div>'
   +'<button class="dng" style="margin-top:14px" data-act="selDoDel">امسح '+SEL.ids.length+' طالب نهائي</button><button class="sec" style="margin-top:8px" data-act="selClear">إلغاء</button>');
}
function selDoDel(){
  if(!SEL.ids.length){closeM();return}
  const c0=SEL.ids.length;
  SEL.ids.forEach(function(id){
    S.students=S.students.filter(function(x){return x.id!==id});
    if(S.pay)delete S.pay[id];
    if(S.exams)delete S.exams[id];
    Object.values(S.att||{}).forEach(function(m){if(m)delete m[id]});
    (S.hw||[]).forEach(function(x){if(x.sub)delete x.sub[id]});
    S.pays=S.pays.filter(function(p){return p.sid!==id});
    S.charges=S.charges.filter(function(c){return c.sid!==id});
    if(!S.del)S.del={students:{},groups:{}};S.del.students[id]=new Date().toISOString();
  });
  log('stu','حذف '+c0+' طالب',null);
  SEL={on:false,gid:'',ids:[]};closeM();save();render();toast('اتمسح '+c0+' طالب');
}

const ACTN=(el,nm,args,ev)=>{const f=window[nm];if(typeof f!=='function'){console.warn('action?',nm);return}
  const mp=v=>v==='@@el'?el:v==='@@value'?(el?el.value:undefined):v==='@@checked'?(el?el.checked:undefined):v==='@@event'?ev:v;
  try{f.apply(el,(args||[]).map(mp))}catch(e){console.error('action failed:',nm,e)}};
['click','change','input'].forEach(t=>document.addEventListener(t,ev=>{
  const el=ev.target&&ev.target.closest?ev.target.closest('[data-act],[data-seq]'):null;if(!el)return;
  if((el.dataset.on||'click')!==t)return;
  if(t==='click'&&el.disabled)return;
  if(el.dataset.seq){let q=[];try{q=JSON.parse(el.dataset.seq)||[]}catch(_){q=[]}
    (Array.isArray(q)?q:[]).forEach(p=>ACTN(el,p[0],p[1],ev));return}
  let a=[];try{a=JSON.parse(el.dataset.args||'[]')}catch(_){a=[]}
  ACTN(el,el.dataset.act,Array.isArray(a)?a:[],ev)
},false));
function monthPay(m,id){S.month=m;payModal(id)}
function setAmt(v){const el=$('#amt');if(el)el.value=v}
function setAttTab(g,d){S.ag=g;S.ad=d;setTab('h')}
function setWo(k){S.wo=k;render()}

const n=x=>Number(x||0).toLocaleString('en-US');
const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const ym=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
const shift=(m,k)=>{const[y,o]=m.split('-').map(Number);return ym(new Date(y,o-1+k,1))};
const mlabel=m=>ML[+m.slice(5)-1]+' '+m.slice(0,4);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

let S={groups:[],students:[],pay:{},pays:[],charges:[],exams:{},att:{},off:[],moves:[],log:[],hw:[],del:{students:{},groups:{}},upd:{},sum:{},month:ym(new Date()),tab:'home',closed:{}};
function migratePay(d){const pays=Array.isArray(d.pays)?d.pays.slice():[];if(!Array.isArray(d.pays)){Object.entries(d.pay||{}).forEach(([sid,mm])=>Object.entries(mm||{}).forEach(([m,v])=>{const a=Number(v)||0;if(a>0)pays.push({id:uid(),sid,m,a,d:m+'-01',t:'دفعة مسجلة قبل التحديث'})}))}return pays}
function load(){try{const r=localStorage.getItem(KEY);if(r){const d=JSON.parse(r);S.groups=d.groups||[];S.students=d.students||[];S.pay=d.pay||{};S.exams=d.exams||{};S.att=d.att||{};S.off=d.off||[];S.log=d.log||[];S.hw=d.hw||[];S.pays=migratePay(d);S.charges=Array.isArray(d.charges)?d.charges:[];S.moves=Array.isArray(d.moves)?d.moves:[];S.del=(d&&d.del)||{students:{},groups:{}};S.upd=(d&&d.upd)||{};S.sum=(d&&d.sum)||{}}}catch(e){}}
/* v11.2: بيقارن الحالة اللي اتخزنت آخر مرة بالحالية، ويحط وقت تعديل لكل سجل وعلامة حذف لكل اللي اتشال.
   كده أي حذف أو تعديل (دفعة، مصروف، واجب، غياب، مبلغ شهري) بيفضل محفوظ ومش بيرجع بعد المزامنة. */
let _prevCore=null;
function coreSnap(){return {students:S.students||[],groups:S.groups||[],pays:S.pays||[],charges:S.charges||[],hw:S.hw||[],att:S.att||{},pay:S.pay||{}}}
function autoStamp(){
  const cur=coreSnap();
  if(!S.upd)S.upd={};
  if(!S.del)S.del={};
  if(!_prevCore){_prevCore=JSON.parse(JSON.stringify(cur));return}
  const now=new Date().toISOString();
  const arr=['students','groups','pays','charges','hw'];
  arr.forEach(function(k){
    S.del[k]=S.del[k]||{};
    const p={},c={};
    (_prevCore[k]||[]).forEach(function(x){if(x&&x.id)p[x.id]=JSON.stringify(x)});
    (cur[k]||[]).forEach(function(x){if(x&&x.id)c[x.id]=JSON.stringify(x)});
    Object.keys(c).forEach(function(id){if(p[id]!==c[id])S.upd[k+':'+id]=now});
    Object.keys(p).forEach(function(id){if(!(id in c)){S.del[k][id]=now;delete S.upd[k+':'+id]}});
  });
  S.del.att=S.del.att||{};
  const adates=new Set([...Object.keys(_prevCore.att||{}),...Object.keys(cur.att||{})]);
  adates.forEach(function(dt){
    const pm=(_prevCore.att||{})[dt]||{},cm=(cur.att||{})[dt]||{};
    new Set([...Object.keys(pm),...Object.keys(cm)]).forEach(function(sid){
      const pv=pm[sid],cv=cm[sid];
      if(pv===cv)return;
      const id=dt+'|'+sid;
      if(cv===undefined||cv===''){S.del.att[id]=now;delete S.upd['att:'+id]}
      else S.upd['att:'+id]=now;
    });
  });
  S.del.pay=S.del.pay||{};
  const psids=new Set([...Object.keys(_prevCore.pay||{}),...Object.keys(cur.pay||{})]);
  psids.forEach(function(sid){
    const pm=(_prevCore.pay||{})[sid]||{},cm=(cur.pay||{})[sid]||{};
    new Set([...Object.keys(pm),...Object.keys(cm)]).forEach(function(mo){
      const pv=Number(pm[mo]||0),cv=Number(cm[mo]||0);
      if(pv===cv)return;
      const id=sid+'|'+mo;
      S.upd['pay:'+id]=now;
      if(cv===0)S.del.pay[id]=now;
    });
  });
  _prevCore=JSON.parse(JSON.stringify(cur));
}
/* v11.4: تصغير مستند السحابة — بصمات الحضور اليومية بتتحفظ لآخر ٣٠ يوم بس.
   قبل كده كل يوم بيضيف مفتاح لكل طالب (١٢٠ طالب × ٣٠٠ يوم)، فالمستند بيوصل ١.٤ ميجا وفايرستور بيرفضه. */
const STAMP_KEEP_DAYS=30;
function stampCut(){return new Date(Date.now()-STAMP_KEEP_DAYS*864e5).toISOString()}
/* v11.4.1: بنقارن وقت التغيير نفسه مش يوم الحضور، عشان إلغاء حضور ليوم قديم ما يتمسحش قبل ما يوصل
   لباقي الأجهزة. وكمان الدمج بيرجّع بصمات السحابة القديمة، فلازم نضغط النسخة المدمجة قبل رفعها. */
function compactSnap(d){
  if(!d)return d;
  const cut=stampCut();
  if(!d.upd)d.upd={};
  if(!d.del)d.del={};
  if(!d.del.att)d.del.att={};
  let n=0;
  Object.keys(d.upd).forEach(function(k){
    if(k.slice(0,4)==='att:'&&String(d.upd[k])<cut){delete d.upd[k];n++}
  });
  Object.keys(d.del.att).forEach(function(k){if(String(d.del.att[k])<cut)delete d.del.att[k]});
  if(n>0){
    if(!d.sum)d.sum={};
    d.sum.through=cut.slice(0,10);
    d.sum.pruned=(Number(d.sum.pruned)||0)+n;
  }
  return d;
}
function compactStamps(){compactSnap(S)}
function save(){try{autoStamp();compactStamps()}catch(e){}try{localStorage.setItem(KEY,JSON.stringify({del:S.del||{},upd:S.upd||{},sum:S.sum||{},groups:S.groups,students:S.students,pay:S.pay,pays:S.pays,charges:S.charges,moves:S.moves,exams:S.exams,att:S.att,off:S.off,log:S.log,hw:S.hw}))}catch(e){}cloudTouch()}

const G=id=>S.groups.find(g=>g.id===id);
const fee=s=>Number(s.fee||(G(s.gid)||{}).fee||0);
function prorate(s,f){
  const sd=s.startDay;if(!sd)return f;
  const m=sd.slice(0,7),y=+sd.slice(0,4),mo=+sd.slice(5,7),day=+sd.slice(8,10),dim=new Date(y,mo,0).getDate();
  if(!day||day<=1)return f;
  const g=G(s.gid);
  if(g&&g.sched&&g.sched.days&&g.sched.days.length){
    let tot=0,left=0;
    for(let d=1;d<=dim;d++){const wd=new Date(y,mo-1,d).getDay();if(!g.sched.days.includes(wd))continue;tot++;if(d>=day)left++}
    if(tot&&left<tot)return Math.round(f*left/tot);
    return f;
  }
  const left=dim-day+1;return Math.round(f*left/dim);
}
const chgOf=(s,m)=>sum(S.charges.filter(c=>c.sid===s.id&&String(c.d).slice(0,7)===m),c=>Number(c.a)||0);
function baseDue(s,m){
  if(s.paused&&m>=(s.pausedFrom||s.start))return 0;
  const ps=s.pkgs;
  if(ps&&ps.length&&m>=ps[0].from.slice(0,7))return sum(ps.filter(p=>p.from.slice(0,7)===m),p=>Number(p.price)||0);
  if(m<s.start)return 0;
  const f=fee(s);
  if(m===s.start&&s.startDay&&+String(s.startDay).slice(8,10)>1)return prorate(s,f);
  return f;
}
const due=(s,m)=>baseDue(s,m)+chgOf(s,m);
const paidTotal=(id,m)=>sum(S.pays.filter(p=>p.sid===id&&p.m===m),p=>Number(p.a)||0);
const paid=(s,m)=>{const l=S.pays.filter(p=>p.sid===s.id&&p.m===m);if(l.length)return sum(l,p=>Number(p.a)||0);return Number((S.pay[s.id]||{})[m]||0)};
const inG=g=>S.students.filter(s=>s.gid===g.id);
function gt(g,m){const st=inG(g).filter(s=>s.start<=m);return{cnt:st.length,due:sum(st,s=>due(s,m)),paid:sum(st,s=>paid(s,m))}}
function yearPaid(s,y){let t=0;for(let i=1;i<=12;i++)t+=paid(s,y+'-'+String(i).padStart(2,'0'));return t}
const allG=g=>sum(inG(g),s=>{const l=S.pays.filter(p=>p.sid===s.id);return l.length?sum(l,p=>Number(p.a)||0):sum(Object.values(S.pay[s.id]||{}),v=>Number(v)||0)});
const allIncome=()=>sum(S.groups,allG);
function total(m){const T={cnt:0,due:0,paid:0};S.groups.forEach(g=>{const t=gt(g,m);T.cnt+=t.cnt;T.due+=t.due;T.paid+=t.paid});return T}

function setTab(t){S.tab=t;render();window.scrollTo(0,0)}
function mv(k){S.month=shift(S.month,k);render()}
function tg(id){S.closed[id]=!S.closed[id];render()}
function mbar(){return `<div class="mbar"><button data-act="mv" data-args="${AJ([-1])}">السابق</button><b>${mlabel(S.month)}</b><button data-act="mv" data-args="${AJ([1])}">التالي</button></div>`}

function viewC(){
  if(!S.groups.length)return `<div class="empty"><p>مفيش مجموعات لسه.<br>ابدأ بإضافة أول مجموعة وبعدها الطلاب.</p><button class="pri" data-act="setTab" data-args="${AJ(['m'])}">إضافة مجموعة</button></div>`;
  const T=total(S.month),pct=T.due?Math.min(100,Math.round(T.paid/T.due*100)):0;
  let h=mbar()+`<section class="hero"><div class="lbl">إجمالي المحصّل من ${T.cnt} طالب</div><div class="big">${n(T.paid)} <small>جنيه</small></div><div class="bar"><i style="width:${pct}%"></i></div><div class="sub"><span>المطلوب ${n(T.due)}</span><span>المتبقي ${n(Math.max(0,T.due-T.paid))}</span></div><div class="sub" style="margin-top:6px"><span>إجمالي الدخل من أول التسجيل</span><span>${n(allIncome())}</span></div></section>`;
  S.groups.forEach(g=>{
    const t=gt(g,S.month),st=inG(g).filter(s=>s.start<=S.month).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
    h+=`<section class="card"><button class="gh" data-act="tg" data-args="${AJ([g.id])}"><div><b>${esc(g.name)}</b><span class="mut">${esc(g.stage)}، ${t.cnt} طالب</span><span class="mut">إجمالي دخل المجموعة ${n(allG(g))}</span></div><div class="gnum"><b>${n(t.paid)}</b><span class="mut">من ${n(t.due)}</span></div></button>`;
    if(!S.closed[g.id]){
      if(!st.length)h+=`<div class="row mut">مفيش طلاب في المجموعة دي لسه</div>`;
      st.forEach(s=>{const d=due(s,S.month),p=paid(s,S.month),c=s.paused?['c-part','موقوف']:p>=d&&d>0?['c-ok','مدفوع']:p>0?['c-part','جزئي']:['c-no','لم يدفع'];
        h+=`<button class="row" data-act="payModal" data-args="${AJ([s.id])}"><span class="nm">${esc(s.name)}</span><span class="chip ${c[0]}">${c[1]}</span><span class="amt">${n(p)} / ${n(d)}</span></button>`});
    }
    h+=`</section>`});
  return h;
}

function payModal(id){
  const s=S.students.find(x=>x.id===id),m=S.month,d=due(s,m),p=paid(s,m),y=m.slice(0,4);
  const base=baseDue(s,m),chs=S.charges.filter(c=>c.sid===id&&String(c.d).slice(0,7)===m),rest=Math.max(0,d-p);
  const pays=S.pays.filter(x=>x.sid===id&&x.m===m).sort((a,b)=>a.d<b.d?-1:1);
  const legacy=!pays.length?Number((S.pay[id]||{})[m]||0):0;
  let rows='',td=0,tp=0;
  for(let i=1;i<=12;i++){const k=y+'-'+String(i).padStart(2,'0'),dd=due(s,k),pp=paid(s,k);if(!dd&&!pp)continue;td+=dd;tp+=pp;const r=dd-pp;
    rows+=`<tr data-seq="${AJ([["monthPay",[k,id]]])}" style="cursor:pointer;${k===m?'background:var(--bg)':''}"><td>${ML[i-1]}</td><td>${n(dd)}</td><td>${n(pp)}</td><td class="${r>0?'neg':'pos'}">${n(Math.abs(r))}${r<0?' زيادة':''}</td></tr>`}
  const chRows=chs.map(c=>`<div class="sl"><span>${esc(c.t)}<div class="mut" style="font-size:12px">${fmtD(String(c.d))}</div></span><span>${n(c.a)} جنيه</span><button data-act="delChg" data-args="${AJ([c.id])}">حذف</button></div>`).join('');
  const payRows=pays.map(x=>`<div class="sl"><span>${fmtD(x.d)}${x.t?'، '+esc(x.t):''}</span><span>${n(x.a)} جنيه</span><button data-act="delPay" data-args="${AJ([x.id])}">حذف</button></div>`).join('')
    +(legacy?`<div class="sl"><span>دفعة مسجلة قبل التحديث</span><span>${n(legacy)} جنيه</span></div>`:'');
  openM(`<h3>${esc(s.name)}</h3><div class="mut">${esc((G(s.gid)||{}).name)}، ${mlabel(m)} — المطلوب ${n(d)}، المدفوع ${n(p)}، الباقي ${n(rest)}</div>
  ${(m===s.start&&base!==fee(s))?`<div class="mut" style="margin-top:4px">اشتراك أول شهر محسوب بالتناسب من ${fmtD(String(s.startDay))}: ${n(base)} بدل ${n(fee(s))}.</div>`:''}
  ${chs.length?`<h4>مصاريف إضافية</h4><div class="card" style="padding:2px 12px;margin-bottom:6px">${chRows}</div>`:''}
  <h4>تسجيل دفعة</h4>
  <label>مبلغ الدفعة</label><input id="amt" type="number" inputmode="numeric" min="0" placeholder="0">
  <div class="two"><button class="sec" data-act="setAmt" data-args="${AJ([rest])}">الباقي (${n(rest)})</button><button class="sec" data-act="clearAmt" data-args="${AJ([])}">مسح</button></div>
  <button class="pri" data-act="savePay" data-args="${AJ([id])}">تسجيل الدفعة</button>
  ${payRows?`<h4>الدفعات المسجلة في ${mlabel(m)}</h4><div class="card" style="padding:2px 12px;margin-bottom:6px">${payRows}</div>`:''}
  <h4>مصاريف مذكرات أو رحلات</h4>
  <label>البيان</label><input id="ct" placeholder="مثال: مذكرة الرياضيات">
  <label>المبلغ (جنيه)</label><input id="ca" type="number" inputmode="numeric" min="0" placeholder="0">
  <div class="two"><button class="sec" style="margin:0" data-act="addChg" data-args="${AJ([id,0])}">للطالب</button><button class="sec" style="margin:0" data-act="addChg" data-args="${AJ([id,1])}">لكل المجموعة</button></div>
  <button class="sec" style="width:100%" data-act="monModal" data-args="${AJ([id])}">كارت ولي الأمر الشهري (صورة أو PDF)</button>
  <button class="sec" style="width:100%" data-act="evalModal" data-args="${AJ([id])}">تقييم الطالب ونتائج الامتحانات</button>
  <h4>كشف حساب ${y}</h4><div class="mut">اضغط على أي شهر لتسجيل أو تعديل دفعه</div><div class="scroll"><table><tr><th>الشهر</th><th>المطلوب</th><th>المدفوع</th><th>المتبقي</th></tr>${rows||'<tr><td colspan="4" class="mut">مفيش بيانات</td></tr>'}<tr class="tot"><td>الإجمالي</td><td>${n(td)}</td><td>${n(tp)}</td><td class="${td-tp>0?'neg':'pos'}">${n(Math.abs(td-tp))}</td></tr></table></div>`);
}
function savePay(id){
  const v=Math.round(Number($('#amt').value)||0);
  if(v<=0){toast('اكتب مبلغ الدفعة الأول');return}
  S.pays.push({id:uid(),sid:id,m:S.month,a:v,d:ymd(new Date())});
  S.pay[id]=S.pay[id]||{};S.pay[id][S.month]=paidTotal(id,S.month);
  const q=S.students.find(x=>x.id===id);log('pay','تم تسجيل دفعة '+n(v)+' جنيه من الطالب: '+q.name,'pay|'+id+'|'+S.month);
  save();payModal(id);render();toast('تم تسجيل الدفعة');
}
function delPay(pid){
  const x=S.pays.find(p=>p.id===pid);if(!x)return;
  S.pays=S.pays.filter(p=>p.id!==pid);S.pay[x.sid]=S.pay[x.sid]||{};S.pay[x.sid][x.m]=paidTotal(x.sid,x.m);
  save();payModal(x.sid);render();
}
function addChg(id,all){
  const s=S.students.find(x=>x.id===id),t=($('#ct').value||'').trim(),a=Math.round(Number($('#ca').value)||0);
  if(!t){$('#ct').focus();toast('اكتب بيان المصروف');return}
  if(a<=0){$('#ca').focus();toast('اكتب المبلغ');return}
  const d=ymd(new Date());
  if(all){const g=G(s.gid);const list=g?inG(g):[s];list.forEach(q=>S.charges.push({id:uid(),sid:q.id,t,a,d}))}
  else S.charges.push({id:uid(),sid:id,t,a,d});
  log('pay','تمت إضافة مصروف: '+t+' ('+n(a)+' جنيه)',null);
  save();payModal(id);render();toast(all?'تمت الإضافة لكل المجموعة':'تمت إضافة المصروف');
}
function delChg(cid){
  const c=S.charges.find(x=>x.id===cid);if(!c)return;
  S.charges=S.charges.filter(x=>x.id!==cid);save();payModal(c.sid);render();
}

function viewM(){
  let h=`<div class="two" style="margin:6px 0 8px"><button class="pri" style="margin:0" data-act="groupForm" data-args="${AJ([])}">إضافة مجموعة</button><button class="pri" style="margin:0" data-act="studentForm" data-args="${AJ([])}" ${S.groups.length?'':'disabled style="opacity:.5"'}>إضافة طالب</button></div>
  <button class="sec" style="width:100%;margin:0 0 12px" data-act="importForm" data-args="${AJ([])}" ${S.groups.length?'':'disabled style="opacity:.5"'}>استيراد طلاب من إكسل أو قائمة</button>`;
  if(!S.groups.length)return h+`<div class="empty">ابدأ بمجموعة، وبعدها ضيف الطلاب فيها.</div>`;
  S.groups.forEach(g=>{
    const st=inG(g).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
    h+=`<section class="card g-manage"><div class="top"><div><b>${esc(g.name)}</b><div class="mut">${esc(g.stage)}، ${n(g.fee)} جنيه في الشهر ${waGroupLink(g)?'<span class="chip c-ok" style="font-size:11px">جروب واتساب</span>':'<span class="chip c-part" style="font-size:11px">مفيش جروب</span>'}</div>${g.sched?`<div class="mut" style="font-size:12px">الحصص: ${schedTxt(g)}</div>`:''}${g.fee?'':`<div class="neg" style="font-size:12px">مفيش مصروفات محددة للمجموعة، اضغط تعديل واكتب المبلغ.</div>`}</div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="sec" style="margin:0;padding:8px 10px" data-act="waGroupModal" data-args="${AJ([g.id])}">ابعت للمجموعة</button><button class="sec" style="margin:0" data-act="groupForm" data-args="${AJ([g.id])}">تعديل</button></div></div>`;
    const selMode=SEL.on&&SEL.gid===g.id;
    h+=`<div class="selall"><span class="mut">${st.length} طالب</span>${selMode?`<button data-act="selAll" data-args="${AJ([g.id])}">${st.every(x=>SEL.ids.includes(x.id))?'إلغاء تحديد الكل':'تحديد الكل'}</button>`:`<button data-act="selStart" data-args="${AJ([g.id])}">تحديد طلاب</button>`}</div>`;
    st.forEach(s=>{
      if(selMode){const on=SEL.ids.includes(s.id);h+=`<div class="sl sel${on?' on':''}" data-act="selRow" data-args="${AJ([s.id])}"><span class="cb">${on?'✓':''}</span><span>${esc(s.name)}${s.paused?' <span class="chip c-part" style="font-size:11px">موقوف</span>':''}</span></div>`;return}
      h+=`<div class="sl"><span>${esc(s.name)}${s.paused?' <span class="chip c-part" style="font-size:11px">موقوف</span>':''}${s.fee?` <span class="mut">(${n(s.fee)})</span>`:''}</span>${waSmart(s)}<button data-act="studentForm" data-args="${AJ([s.id])}">تعديل</button></div>`;
    });
    if(!st.length)h+=`<div class="sl mut">مفيش طلاب</div>`;
    h+=`</section>`});
  if(SEL.on)h+=`<div style="height:76px"></div><div class="selbar"><b>محدد ${SEL.ids.length}</b><button data-act="selMove">نقل لمجموعة</button><button class="dng" data-act="selDel">حذف</button><button data-act="selClear">إلغاء</button></div>`;
  return h;
}

function groupForm(id){
  const g=id?G(id):{name:'',stage:STAGES[0],fee:150};
  const opts=STAGES.map(x=>`<option ${x===g.stage?'selected':''}>${x}</option>`).join('');
  openM(`<h3>${id?'تعديل المجموعة':'مجموعة جديدة'}</h3>
  <label>اسم المجموعة</label><input id="gn" value="${esc(g.name)}" placeholder="مثال: مجموعة السبت والثلاثاء">
  <label>المرحلة الدراسية</label><select id="gs">${opts}</select>
  <label>مصروفات الشهر (جنيه)</label><input id="gf" type="number" inputmode="numeric" min="0" value="${esc(g.fee)}" placeholder="مثال: 150"><div class="mut" style="font-size:12px;margin-top:2px">اكتب ٠ لو المجموعة مجانية.</div><div id="gerr" class="neg" style="min-height:20px;margin-top:2px"></div>
  <label>أيام الحصص وموعدها (للتذكير)</label><div class="days">${DORD.map(d=>`<label class="dchip"><input type="checkbox" class="gd" value="${d}" ${(g.sched&&g.sched.days||[]).includes(d)?'checked':''}><span>${DN[d]}</span></label>`).join('')}</div>
  <label>موعد الحصة</label><input id="gt" type="time" value="${(g.sched&&g.sched.time)||'16:00'}">
  <label>لينك جروب الواتساب</label><input id="gw" dir="ltr" placeholder="https://chat.whatsapp.com/..." value="${esc(g.wa||'')}"><div class="mut" style="font-size:12px;margin-top:2px">الصق لينك دعوة الجروب مرة واحدة. من واتساب: افتح الجروب ← معلومات المجموعة ← «دعوة عبر لينك» ← نسخ.</div><div id="gwerr" class="neg" style="min-height:18px"></div>
  <button class="pri" data-act="saveGroup" data-args="${AJ([id||''])}">حفظ</button>
  ${id?`<button class="dng" data-act="del" data-args="${AJ(['@@el','g',id])}">حذف المجموعة</button>`:''}`);
}
function saveGroup(id){
  const name=$('#gn').value.trim(),err=$('#gerr');if(err)err.textContent='';
  if(!name){$('#gn').focus();return}
  const raw=$('#gf').value.trim(),num=Number(raw);
  if(raw===''||!isFinite(num)||num<0){if(err)err.textContent='اكتب مبلغ مصروفات الشهر الأول.';$('#gf').focus();return}
  const fee=Math.round(num);
  const wraw=($('#gw')&&$('#gw').value||'').trim(),wcode=waGroupCode(wraw),we=$('#gwerr');
  if(we)we.textContent='';
  if(wraw&&!wcode){if(we)we.textContent='اللينك مش صحيح. الصقه زي ما هو من واتساب (chat.whatsapp.com/…)';$('#gw').focus();return}
  const days=Array.from(document.querySelectorAll('.gd:checked')).map(x=>+x.value),tm=$('#gt').value;const o={name,stage:$('#gs').value,fee,wa:wcode?'https://chat.whatsapp.com/'+wcode:'',sched:days.length&&tm?{days,time:tm}:null};
  if(id)Object.assign(G(id),o);else S.groups.push({id:uid(),...o});
  save();closeM();render();
}

function studentForm(id){
  const s=id?S.students.find(x=>x.id===id):{name:'',phone:'',gid:(S.groups[0]||{}).id||'',fee:'',start:S.month};
  if(!s)return;
  if(!/^\d{4}-\d{2}$/.test(String(s.start||'')))s.start=S.month; /* v11.6.1: طالب قديم من غير شهر بداية */
  if(!s.startDay)s.startDay=s.start+'-01';
  const opts=S.groups.map(g=>`<option value="${g.id}" ${g.id===s.gid?'selected':''}>${esc(g.name)}</option>`).join('');
  openM(`<h3>${id?'تعديل الطالب':'طالب جديد'}</h3>
  <label>اسم الطالب</label><input id="sn" value="${esc(s.name)}">
  <label>رقم الطالب (اختياري)</label><input id="sp" type="tel" inputmode="tel" value="${esc(s.phone)}">
  <label>رقم ولي الأمر (اختياري، واتساب بيستخدمه الأول)</label><input id="sgp" type="tel" inputmode="tel" value="${esc(s.gphone||'')}">
  <label>المجموعة</label><select id="sg">${opts}</select><div class="mut" style="font-size:12px;margin-top:2px">لو غيّرت المجموعة، الحضور والدرجات والمدفوعات هيفضلوا مع الطالب.</div>
  <label>مصروفات خاصة بالطالب (اتركها فاضية لو زي المجموعة)</label><input id="sf" type="number" inputmode="numeric" value="${esc(s.fee)}">
  <label>بداية الحساب من شهر</label><div class="two"><select id="sm">${ML.map((x,i)=>`<option value="${i+1}" ${+s.start.slice(5)===i+1?'selected':''}>${x}</option>`).join('')}</select><input id="sy" type="number" inputmode="numeric" value="${s.start.slice(0,4)}"></div>
  <label>بدأ من يوم (اتركه أول الشهر لو دخل من البداية)</label><input id="sd" type="date" value="${esc(s.startDay||(s.start+'-01'))}"><div class="mut" style="font-size:12px;margin-top:2px">لو دخل في نص الشهر، اشتراك أول شهر بيتحسب بالتناسب على عدد الحصص.</div>
  ${id?`<button class="sec" style="width:100%" data-act="togglePause" data-args="${AJ([id])}">${s.paused?'رجّع الطالب للدراسة':'إيقاف الطالب مؤقتًا'}</button>`:''}
  ${id?`<button class="sec" style="width:100%" data-act="pkgForm" data-args="${AJ([id])}">باقة الحصص${curPkg(s)?' (الحالية: '+curPkg(s).n+' حصة)':''}</button>`:`<label>باقة حصص (اختياري، اتركها فاضية للنظام الشهري)</label><div class="two"><input id="pkn" type="number" inputmode="numeric" min="1" placeholder="عدد الحصص"><input id="pkp" type="number" inputmode="numeric" min="0" placeholder="السعر"></div>`}
  <div id="sterr" class="mut" style="display:none;color:#B93A30;font-weight:700;margin:8px 0"></div>
  <button class="pri" data-act="saveStudent" data-args="${AJ([id||''])}">حفظ</button>
  ${id?`<button class="dng" data-act="del" data-args="${AJ(['@@el','s',id])}">حذف الطالب وكل مدفوعاته</button>`:''}`);
}
function saveStudent(id){
  const name=$('#sn').value.trim();if(!name){$('#sn').focus();return}
  const st=(Number($('#sy').value)||+S.month.slice(0,4))+'-'+String($('#sm').value).padStart(2,'0'),sd=$('#sd').value;
  const o={name,phone:$('#sp').value.trim(),gphone:$('#sgp').value.trim(),gid:$('#sg').value,fee:Number($('#sf').value)||0,start:st,startDay:sd&&sd.slice(0,7)===st?sd:st+'-01'};
  if(id){const st0=S.students.find(x=>x.id===id),oldG=st0.gid;Object.assign(st0,o);
    if(oldG!==o.gid){const nm=(G(o.gid)||{}).name||'';log('stu','تم نقل الطالب '+name+' إلى مجموعة '+nm,null);setTimeout(()=>toast('اتنقل لمجموعة '+nm+'، تاريخه معاه'),250)}}
  else{const cap=stCap();
    if(S.students.length>=cap){const e=$('#sterr');if(e){e.style.display='block';e.textContent='الخطة الأساسية لحد '+cap+' طالب. عشان تضيف أكتر من كده رقّي لبرو.'}toast('الخطة الأساسية لحد '+cap+' طالب — رقّي لبرو عشان تضيف أكتر');return}
    const ns={id:uid(),...o},pk=Math.floor(Number($('#pkn')&&$('#pkn').value)||0);if(pk>0)ns.pkgs=[{n:pk,price:Math.max(0,Number($('#pkp').value)||0),from:ymd(new Date())}];S.students.push(ns);log('stu','تم إضافة الطالب: '+name)}
  save();closeM();render();
}
function del(b,k,id){
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغط تاني للتأكيد';return}
  if(k==='e'){const[a,d]=id.split('|');S.exams[a]=(S.exams[a]||[]).filter(e=>e.d!==d);if(!S.exams[a].length)delete S.exams[a];save();evalModal(a);render();return}
  if(k==='g'){if(inG(G(id)).length){const e=$('#gerr');if(e)e.textContent='انقل الطلاب لمجموعة تانية أو احذفهم الأول.';b.textContent='حذف المجموعة';delete b.dataset.sure;return}
    S.groups=S.groups.filter(g=>g.id!==id);S.hw=S.hw.filter(x=>x.gid!==id);if(!S.del)S.del={students:{},groups:{}};S.del.groups[id]=new Date().toISOString()}
  else{S.students=S.students.filter(s=>s.id!==id);delete S.pay[id];delete S.exams[id];Object.values(S.att).forEach(m=>delete m[id]);S.hw.forEach(x=>{if(x.sub)delete x.sub[id]});
    if(!S.del)S.del={students:{},groups:{}};S.del.students[id]=new Date().toISOString();
    S.pays=(S.pays||[]).filter(p=>p.sid!==id);S.charges=(S.charges||[]).filter(c=>c.sid!==id);
    /* البوابة العامة: امسح مستند portal/{code} بتاع الطالب المحذوف (مش يفضل مقروء على النت) */
    try{if(typeof v8delPortal==='function')v8delPortal(id);if(window.V8S&&V8S.portal&&V8S.portal[id]){delete V8S.portal[id];if(typeof v8save==='function')v8save()}}catch(e){}}
  save();closeM();render();
}

function rbar(pct,color){
  const w=pct?Math.max(2,Math.min(100,Math.round(pct))):0;
  return `<div class="rtrk"><i style="width:${w}%;background:${color}"></i></div>`;
}
function rrowBar(label,val,pct,color,extra){
  return `<div class="rrow"><div class="rlb"><span>${label}</span><b>${val}</b></div>${rbar(pct,color)}${extra?`<div class="rsub">${extra}</div>`:''}</div>`;
}
function viewR(){
  const m=S.month,prev=shift(m,-1),T=total(m),P=total(prev),y=m.slice(0,4);
  const rate=T.due?Math.round(T.paid/T.due*100):0,prate=P.due?Math.round(P.paid/P.due*100):0;
  const rest=Math.max(0,T.due-T.paid);
  if(!S.groups.length)return mbar()+`<div class="empty">مفيش بيانات لسه. ضيف مجموعة وطلاب وبعدها الصفحة دي هتوضح لك فلوس الشهر ومستوى الطلاب.</div>`;
  const late=[];
  S.groups.forEach(g=>inG(g).filter(s=>s.start<=m).forEach(s=>{const r=due(s,m)-paid(s,m);if(r>0)late.push({s,r,g})}));
  late.sort((a,b)=>b.r-a.r);
  const lateSum=sum(late,x=>x.r);
  const C=2*Math.PI*52,arc=(C*Math.min(100,rate)/100).toFixed(1);
  const ring=`<svg viewBox="0 0 120 120" width="116" height="116" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="13"/><circle cx="60" cy="60" r="52" fill="none" stroke="#F2B01E" stroke-width="13" stroke-linecap="round" stroke-dasharray="${arc} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/></svg>`;
  const diff=T.paid-P.paid,rdiff=rate-prate;
  const dtxt=(x,u)=>x===0?'زي الشهر اللي فات':(x>0?'+':'−')+n(Math.abs(x))+(u||' جنيه');
  const mx=Math.max(P.paid,T.paid,1);
  const gRows=S.groups.map(g=>{const t=gt(g,m),r=Math.max(0,t.due-t.paid),p2=t.due?Math.round(t.paid/t.due*100):0;
    const col=p2>=80?'#1B7F52':p2>=50?'#F2B01E':'#B93A30';
    return rrowBar(`<b>${esc(g.name)}</b><span class="mut"> · ${t.cnt} طالب</span>`,p2+'%',p2,col,`محصّل ${n(t.paid)} من ${n(t.due)}${r?` · باقي ${n(r)}`:''}`)}).join('');
  const yTot=sum(S.groups,g=>sum(inG(g),s=>yearPaid(s,y)));
  return mbar()
  +`<section class="rhero">
     <div class="rring">${ring}<b>${rate}%</b><span>نسبة التحصيل</span></div>
     <div class="rnums">
       <div class="rnum2"><span>محصّل</span><b class="gold">${n(T.paid)}</b><small>جنيه</small></div>
       <div class="rnum2"><span>متبقي</span><b>${n(rest)}</b><small>جنيه</small></div>
       <div class="rnum2 wide"><span>${mlabel(m)}</span><b style="font-size:15px">${late.length?`الباقي على ${late.length} طالب`:'كل الطلاب سددوا'}</b><small>المطلوب ${n(T.due)} جنيه</small></div>
     </div>
   </section>`
  +`<h4>الشهر ده مقابل اللي فات</h4><div class="mut">${mlabel(prev)} بلون رمادي، و${mlabel(m)} بالذهبي.</div>
   <section class="card" style="padding:12px 14px">
     ${rrowBar('محصّل — '+mlabel(prev),n(P.paid)+' جنيه',P.paid/mx*100,'#9FB3D1')}
     ${rrowBar('محصّل — '+mlabel(m),n(T.paid)+' جنيه',T.paid/mx*100,'linear-gradient(90deg,#F2B01E,#FFD27A)',`<b class="${diff>0?'pos':diff<0?'neg':'mut'}">${dtxt(diff)}</b>`)}
     ${rrowBar('نسبة التحصيل — '+mlabel(prev),prate+'%',prate,'#9FB3D1')}
     ${rrowBar('نسبة التحصيل — '+mlabel(m),rate+'%',rate,'linear-gradient(90deg,#F2B01E,#FFD27A)',`<b class="${rdiff>0?'pos':rdiff<0?'neg':'mut'}">${dtxt(rdiff,'%')}</b>`)}
   </section>`
  +`<h4>تحصيل كل مجموعة</h4><div class="mut">النسبة = المحصّل ÷ المطلوب. الأخضر يعني فوق 80%، الذهبي من 50%، والأحمر أقل من كده.</div>
   <section class="card" style="padding:12px 14px">${gRows}</section>`
  +(late.length
    ?`<h4>مين عليه فلوس في ${mlabel(m)}</h4><div class="mut">إجمالي ${n(lateSum)} جنيه على ${late.length} طالب. اضغط على أي كارت تسجّل له دفعة.</div>
      <div class="gtile">${late.map(({s,r})=>`<button class="gcard" data-act="payModal" data-args="${AJ([s.id])}"><b>${esc(s.name)}</b><span class="gamt">${n(r)} جنيه</span><small>تسجيل دفعة</small></button>`).join('')}</div>`
    :`<h4>مين عليه فلوس في ${mlabel(m)}</h4><section class="card"><div class="row mut" style="border:0">كل طلاب الشهر ده سددوا. تمام.</div></section>`)
  +`<h4>المحصّل في سنة ${y}</h4><div class="mut">مجموع الدفعات المسجلة من يناير لآخر الشهر.</div>
   <section class="card" style="padding:14px"><div class="mut">إجمالي المحصّل في سنة ${y}</div><div class="ybig">${n(yTot)} <small>جنيه</small></div></section>`
  +`<h4>مستوى الطلاب في المجموعات</h4><div class="mut">متوسط درجات الامتحانات لكل مجموعة. الأخضر 85% وأكثر، الذهبي من 60%، والأحمر أقل من كده.</div>
   <section class="card" style="padding:12px 14px">${S.groups.map(g=>{
     const a=inG(g).map(avg).filter(x=>x!=null),av=a.length?Math.round(sum(a,x=>x)/a.length):null;
     const ex=a.filter(x=>x>=85).length,wk=a.filter(x=>x<50).length;
     const col=av==null?'#9FB3D1':av>=85?'#1B7F52':av>=60?'#F2B01E':'#B93A30';
     return `<div class="rrow"><div class="rlb"><span><b>${esc(g.name)}</b>${a.length?`<span class="mut"> · ${a.length} طالب</span>`:''}</span><b>${av==null?'—':av+'%'}</b></div>${rbar(av||0,col)}${av==null?'<div class="rsub"><span class="mut">لسه مفيش درجات مسجلة للمجموعة دي</span></div>':`<div class="rsub"><span class="chip c-ok">متفوق ${ex}</span><span class="chip c-no">محتاج دعم ${wk}</span></div>`}</div>`}).join('')}</section>`
  +`<h4>انتظام الحضور</h4><div class="mut">نسبة الحضور = الحضور ÷ (الحضور + الغياب) في كل الحصص المسجلة. الأحمر يعني أقل من 75%.</div>
   <section class="card" style="padding:12px 14px">${S.groups.map(g=>{
     const a=inG(g).map(s=>attStats(s).pct).filter(x=>x!=null),av=a.length?Math.round(sum(a,x=>x)/a.length):null;
     const bad=a.filter(x=>x<75).length;
     const col=av==null?'#9FB3D1':av>=90?'#1B7F52':av>=75?'#F2B01E':'#B93A30';
     return `<div class="rrow"><div class="rlb"><span><b>${esc(g.name)}</b>${a.length?`<span class="mut"> · ${a.length} طالب</span>`:''}</span><b>${av==null?'—':av+'%'}</b></div>${rbar(av||0,col)}${av==null?'<div class="rsub"><span class="mut">لسه مفيش حضور مسجل للمجموعة دي</span></div>':`<div class="rsub"><span class="chip c-no">غير منتظمين ${bad}</span><span class="mut">من ${a.length}</span></div>`}</div>`}).join('')}</section>`
  +`<div style="margin-top:14px">${weekRepBtn()}</div>`;
}
function copyBk(){const t=$('#bk');t.select();try{navigator.clipboard.writeText(t.value);M.lastBackup=Date.now();saveM();$('#bkm').textContent='تم النسخ.'}catch(e){$('#bkm').textContent='حدد النص وانسخه يدويًا.'}}
function restoreBk(b){
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغط تاني للتأكيد';return}
  try{const d=JSON.parse($('#bk').value);if(!Array.isArray(d.groups)||!Array.isArray(d.students))throw 0;S.groups=d.groups;S.students=d.students;S.pay=d.pay||{};S.exams=d.exams||{};S.att=d.att||{};S.off=d.off||[];S.log=d.log||[];S.hw=d.hw||[];save();render();$('#bkm').textContent='تم الاسترجاع.'}
  catch(e){$('#bkm').textContent='النص غير صالح.';b.textContent='استرجاع';delete b.dataset.sure}
}

const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fmtD=d=>{const[y,m,x]=d.split('-');return +x+' '+ML[+m-1]+' '+y};
const exs=s=>(S.exams[s.id]||[]).slice().sort((a,b)=>a.d<b.d?-1:1);
const pc=e=>e.m?Math.round(e.s/e.m*100):0;
const avg=s=>{const e=exs(s);return e.length?Math.round(sum(e,pc)/e.length):null};
const lvl=a=>a==null?['لا توجد نتائج','c-part']:a>=85?['ممتاز','c-ok']:a>=70?['جيد جدًا','c-ok']:a>=60?['جيد','c-part']:a>=50?['مقبول','c-part']:['ضعيف','c-no'];
const stars=r=>'★'.repeat(r||0)+'☆'.repeat(5-(r||0));
function trend(s){const e=exs(s);if(e.length<2)return'';const d=pc(e[e.length-1])-pc(e[e.length-2]);return d>3?'<b class="pos">مستواه في تحسن</b>':d<-3?'<b class="neg">مستواه في تراجع</b>':'<span class="mut">مستواه ثابت</span>'}
function toast(t){const d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);left:50%;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 18px;border-radius:12px;z-index:30;font-size:14px';document.body.appendChild(d);setTimeout(()=>d.remove(),1800)}

function viewX(){
  if(!S.students.length)return `<div class="empty">ضيف طلاب الأول من تبويب المجموعات، وبعدها سجّل نتائج الامتحان الأسبوعي هنا.</div>`;
  if(!S.xg||!G(S.xg))S.xg=S.groups[0].id;
  S.xd=S.xd||ymd(new Date());S.xm=S.xm||20;
  const g=G(S.xg),st=inG(g).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  const gopts=S.groups.map(x=>`<option value="${x.id}" ${x.id===g.id?'selected':''}>${esc(x.name)}</option>`).join('');
  const rows=st.map(s=>{const e=exs(s).find(z=>z.d===S.xd);return `<div class="sl"><span>${esc(s.name)}</span><input id="sc_${s.id}" type="number" inputmode="decimal" min="0" style="width:90px" value="${e?e.s:''}" placeholder="الدرجة"></div>`}).join('');
  const rank=st.filter(s=>avg(s)!=null).sort((a,b)=>avg(b)-avg(a));
  const rr=rank.map((s,i)=>{const a=avg(s),l=lvl(a);return `<button class="row" data-act="evalModal" data-args="${AJ([s.id])}"><b style="width:26px">${i+1}</b><span class="nm">${esc(s.name)}<div class="mut" style="font-size:12px">${stars(s.rating)}</div></span><span class="chip ${l[1]}">${l[0]}</span><span class="amt">${a}%</span></button>`}).join('');
  const all=S.students.filter(s=>avg(s)!=null).sort((a,b)=>avg(b)-avg(a)).slice(0,5);
  const top=all.length?`<h4>أوائل كل المجموعات</h4><section class="card">${all.map((s,i)=>`<button class="row" data-act="evalModal" data-args="${AJ([s.id])}"><b style="width:26px">${i+1}</b><span class="nm">${esc(s.name)}<div class="mut" style="font-size:12px">${esc((G(s.gid)||{}).name)}</div></span><span class="amt">${avg(s)}%</span></button>`).join('')}</section>`:'';
  return `
  <section class="card" style="padding:12px 14px">
   <label style="margin-top:0">المجموعة</label><select data-act="pickExamGroup" data-args="${AJ(['@@value'])}" data-on="change">${gopts}</select>
   <div class="two"><div><label>تاريخ الامتحان</label><input type="date" value="${S.xd}" data-act="pickExamDate" data-args="${AJ(['@@value'])}" data-on="change"></div><div><label>الدرجة النهائية</label><input type="number" inputmode="numeric" value="${S.xm}" data-act="pickExamMax" data-args="${AJ(['@@value'])}" data-on="change"></div></div>
   <div style="margin-top:8px">${rows||'<div class="mut">مفيش طلاب في المجموعة دي</div>'}</div>
   <button class="pri" data-act="saveWeek" data-args="${AJ([])}">حفظ نتائج الأسبوع</button>
   <div class="two" style="margin-top:8px"><button class="sec" style="margin:0" data-act="waGroupModal" data-args="${AJ([S.xg,'ex'])}">إعلان امتحان للمجموعة</button><button class="sec" style="margin:0" data-act="waGroupModal" data-args="${AJ([S.xg,'res'])}">ابعت النتيجة</button></div></section>
  <h4>ترتيب طلاب المجموعة حسب التفوق</h4><section class="card">${rr||'<div class="row mut" style="border:0">لسه مفيش نتائج مسجلة للمجموعة دي</div>'}</section>${top}`;
}
function saveWeek(){
  const m=S.xm;
  inG(G(S.xg)).forEach(s=>{const v=$('#sc_'+s.id).value;const a=(S.exams[s.id]||[]).filter(e=>e.d!==S.xd);
    if(v!=='')a.push({d:S.xd,s:Math.min(m,Math.max(0,Number(v)||0)),m});
    if(a.length)S.exams[s.id]=a;else delete S.exams[s.id]});
  log('exam','تم تسجيل نتائج الامتحان الأسبوعي لمجموعة '+G(S.xg).name,'ex|'+S.xg+'|'+S.xd);save();render();toast('تم حفظ نتائج الأسبوع');
}
function evalModal(id){
  const s=S.students.find(x=>x.id===id),a=avg(s),l=lvl(a),all=exs(s),e=all.slice().reverse();
  const st=[1,2,3,4,5].map(i=>`<button class="${(s.rating||0)>=i?'on':''}" data-act="setRating" data-args="${AJ([id,i])}">★</button>`).join('');
  const sp=all.slice(-8).map(z=>`<i style="height:${Math.max(4,pc(z))}%" title="${pc(z)}%"></i>`).join('');
  const hist=e.map(z=>`<div class="sl"><span>${fmtD(z.d)}</span><span>${z.s} / ${z.m} (${pc(z)}%) <button data-act="del" data-args="${AJ(['@@el','e',id+'|'+z.d])}">حذف</button></span></div>`).join('');
  openM(`<h3>${esc(s.name)}</h3><div class="mut">${esc((G(s.gid)||{}).name)}${s.paused?' — موقوف مؤقتًا':''}</div>
  <section class="hero" style="margin-top:12px"><div class="lbl">متوسط الامتحانات الأسبوعية</div><div class="big">${a==null?'—':a+'%'}</div><div class="sub"><span>المستوى: ${l[0]}</span><span>${all.length} امتحان</span></div></section>
  ${sp?`<div class="spark">${sp}</div><div class="mut">آخر ${Math.min(8,all.length)} امتحانات</div>`:''}<div style="margin-top:6px">${trend(s)}</div>${attBox(s)}
  <label>تقييم المدرس للطالب</label><div class="stars">${st}</div>
  <label>ملاحظات عن الطالب</label><textarea id="en" style="direction:rtl;font-size:16px">${esc(s.note||'')}</textarea>
  <button class="pri" data-act="saveNote" data-args="${AJ([id])}">حفظ التقييم</button>
  <h4>نتائج الامتحانات</h4>${hist||'<div class="mut">لسه مفيش نتائج. سجّلها من تبويب التفوق.</div>'}
  <button class="sec" style="width:100%" data-act="payModal" data-args="${AJ([id])}">حساب المصروفات</button>
  <button class="sec" style="width:100%" data-act="repPick" data-args="${AJ([id])}">تقرير الشهر لولي الأمر (PDF)</button>
  <button class="sec" style="width:100%" data-act="certOpen" data-args="${AJ([id])}">شهادة تقدير</button>`);
}
function setRating(id,v){const s=S.students.find(x=>x.id===id);s.rating=s.rating===v?0:v;save();evalModal(id);render()}
function saveNote(id){const s=S.students.find(x=>x.id===id);s.note=$('#en').value.trim();save();closeM();render();toast('تم حفظ التقييم')}
const offOf=(g,d)=>S.off.find(o=>o.d===d&&(!o.g||o.g===g));
function attStats(s){let p=0,a=0,e=0;Object.entries(S.att).forEach(([d,m])=>{const v=m[s.id];if(!v||offOf(s.gid,d))return;if(v==='p')p++;else if(v==='a')a++;else e++});const t=p+a;return{p,a,e,pct:t?Math.round(p/t*100):null}}
const attLvl=p=>p==null?['—','c-part']:p>=90?['منتظم','c-ok']:p>=75?['مقبول','c-part']:['غير منتظم','c-no'];
function attBox(s){const t=attStats(s),l=attLvl(t.pct);return `<div class="card" style="padding:10px 14px;margin:10px 0"><div class="sl" style="border:0;padding:0"><b>الانتظام في الحضور</b><span class="chip ${l[1]}">${l[0]}</span></div><div class="mut">${t.pct==null?'لسه مفيش حضور مسجل':`نسبة الحضور ${t.pct}%، حضر ${t.p}، غاب ${t.a}، بعذر ${t.e}`}</div></div>`}
function viewH(){
  if(!S.students.length)return `<div class="empty">ضيف طلاب الأول من تبويب المجموعات، وبعدها سجّل الحضور هنا.</div>`;
  if(!S.ag||!G(S.ag))S.ag=S.groups[0].id;
  S.ad=S.ad||ymd(new Date());
  const g=G(S.ag),st=inG(g).sort((a,b)=>a.name.localeCompare(b.name,'ar')),off=offOf(g.id,S.ad),day=S.att[S.ad]||{};
  const gopts=S.groups.map(x=>`<option value="${x.id}" ${x.id===g.id?'selected':''}>${esc(x.name)}</option>`).join('');
  let body='';
  if(off)body=`<div class="card" style="padding:14px;margin-top:12px;background:var(--warnbg);color:var(--warn);border:0"><b>اليوم ده إجازة</b>${off.r?`: ${esc(off.r)}`:''}<div style="font-size:13px">${off.g?'للمجموعة دي فقط':'لكل المجموعات'}</div><button class="sec" data-act="delOff" data-args="${AJ([S.off.indexOf(off)])}">إلغاء الإجازة</button></div>`;
  else{
    const sa=st.filter(s=>!s.paused),c={p:0,a:0,e:0};sa.forEach(s=>{if(day[s.id])c[day[s.id]]++});
    body=`<div class="mut" style="margin:12px 0 4px">حاضر ${c.p}، غائب ${c.a}، بعذر ${c.e}، لم يُسجَّل ${sa.length-c.p-c.a-c.e}</div>`+(sa.length?sa.map(s=>{const v=day[s.id];return `<div class="sl" style="gap:6px"><span style="flex:1;min-width:0">${esc(s.name)}</span><span class="seg">${[['p','حاضر'],['a','غائب'],['e','بعذر']].map(([k,t])=>`<button class="${v===k?'on '+k:''}" data-act="setAtt" data-args="${AJ([s.id,k])}">${t}</button>`).join('')}</span></div>`}).join('')+`<button class="sec" style="width:100%" data-act="allPresent" data-args="${AJ([])}">الباقي حاضر</button>`:'<div class="mut">مفيش طلاب في المجموعة دي</div>')+(st.length-sa.length?`<div class="mut" style="font-size:12px;margin-top:6px">${st.length-sa.length} طالب موقوف مش داخل في التسجيل.</div>`:'');
  }
  const rank=st.filter(s=>attStats(s).pct!=null).sort((a,b)=>attStats(b).pct-attStats(a).pct);
  const rr=rank.map(s=>{const t=attStats(s),l=attLvl(t.pct);return `<button class="row" data-act="evalModal" data-args="${AJ([s.id])}"><span class="nm">${esc(s.name)}<div class="mut" style="font-size:12px">غياب ${t.a}، بعذر ${t.e}</div></span><span class="chip ${l[1]}">${l[0]}</span><span class="amt">${t.pct}%</span></button>`}).join('');
  const offs=S.off.map((o,i)=>({o,i})).sort((a,b)=>a.o.d<b.o.d?1:-1).map(({o,i})=>`<div class="sl"><span>${fmtD(o.d)}${o.r?`، ${esc(o.r)}`:''}<div class="mut" style="font-size:12px">${o.g?esc((G(o.g)||{}).name||''):'كل المجموعات'}</div></span><button data-act="delOff" data-args="${AJ([i])}">حذف</button></div>`).join('');
  return `<section class="card" style="padding:12px 14px"><label style="margin-top:0">المجموعة</label><select data-act="pickAttGroup" data-args="${AJ(['@@value'])}" data-on="change">${gopts}</select><label>اليوم</label><input type="date" value="${S.ad}" data-act="pickAttDate" data-args="${AJ(['@@value'])}" data-on="change">${body}</section><h4>انتظام طلاب المجموعة</h4><div class="mut" style="margin-bottom:6px">نسبة الحضور = أيام الحضور ÷ (الحضور + الغياب). الغياب بعذر وأيام الإجازة مش بتتحسب.</div><section class="card">${rr||'<div class="row mut" style="border:0">لسه مفيش حضور مسجل للمجموعة دي</div>'}</section><button class="sec" style="width:100%;margin-top:14px" data-act="setTab" data-args="${AJ(['o'])}">إدارة الإجازات الرسمية</button>`;
}
function setAtt(id,v){const m=S.att[S.ad]=S.att[S.ad]||{};if(m[id]===v)delete m[id];else m[id]=v;attLog();save();render();if(v==='p'&&m[id]==='p'){const q=S.students.find(x=>x.id===id),b=q&&pkgBal(q);if(b&&b.left<=0)toast('باقة '+q.name+' خلصت')}}
function allPresent(){const m=S.att[S.ad]=S.att[S.ad]||{};inG(G(S.ag)).filter(s=>!s.paused).forEach(s=>{if(!m[s.id])m[s.id]='p'});attLog();save();render();const k=inG(G(S.ag)).filter(q=>{const b=pkgBal(q);return b&&b.left<=0}).length;if(k)toast(k+' باقة خلصت')}
function attLog(){const g=G(S.ag),m=S.att[S.ad]||{},c=inG(g).filter(s=>m[s.id]).length;if(c)log('att','تم تسجيل الحضور والغياب لمجموعة '+g.name+' ('+c+' طالب)','att|'+g.id+'|'+S.ad)}
function addOff(){const d=$('#od').value||ymd(new Date()),sc=$('#os').value,r=$('#or').value.trim();S.off.push({d,g:sc==='all'?'':sc,r});log('off','تم إضافة إجازة رسمية: '+(r||fmtD(d)));save();render();toast('تم تسجيل الإجازة')}
function delOff(i){S.off.splice(i,1);save();render()}
function openM(h){$('#sheet').innerHTML=h;$('#modal').classList.add('on')}
function closeM(){window.stickyM=false;$('#modal').classList.remove('on');$('#sheet').innerHTML=''}
const LOGO='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAMAAABlApw1AAADAFBMVEVHcEzHpk3qrCvzsiXxvkD0ylH1zG33zXD9/Ob18dT4wkDxqRjrpBrgoB/ztS369+T7+Ob7y0b56qf58cv33n/2H0wAAAH29/8BH1YBG0wBGkkBCiUBETQBHFEBCSIAG04BBx8BDSkBCigBFDwAGEUBImEBGEcAHlMADi8BGksBFkMBDzIBFkEBHU8GBQQABhwEAgEBIl4ADSwBEzgBBRj19f/z8/0KCAYBIVr///8BHVYAH1kBMo4BIFwBJGQNDAoBL4QBMIoWFRMBE0AREA4BNZQCSbcBAw8BBBT7rhwCRrMBSrsATr8BAQkBOp7v8PwEChsBU8MFDSEBN5kEXc38tCMBJGkBKXr3owsaGBn5qhL8wTv9xUMCLX8BWMj4+v4CQ64BP6kGESz8tysCPKT29vr+2moQZdEgHhv923IABCPq7Pv7/v8EEzEBJm7+1WL8uzL+0loBJ3QHCRMBDTj0xUXynAkFBgwGGD4lJCPp6/UhFggIFjctLCv9zEo8NSYebNb94X3y2Xvv8PX944j90FIHG0Ty0Wn+7ZrzuzVyc3btoBHLzNIsc9r/+9Th5fb/64rz9PZqamc/MRb88K4YDAMLDRje4OxEQ0PurRvt57z+9b/n6e31z1tNTEzzpRz0tCZ9fH09PDo1NDTayYP04ZdCRljy3IeAg45fXmE7fd5IUWtYVlPu0nMLIE5udozZrUBxXzPnlgcnKjb5vCdtZUvXwG3auFUIK2nz5KeLjpTpyF5LPyZKieXR1d9ZRx/d3t27vsRZUTkOESLRnjSNkaFdYncnPWoHLnWwsbSqtMaPg1QYGyu/xdAuOFQAEUjrv08wJhX+3lxvfZxmQw8uGQYrMkZ8cUulkVO6jS5QUlzj05RpUyY8Jwr+0D+HaS7CsnTKs1+ZnauGWxakpaqhqLq2nVS3s5L+yTT+5XNSMwzJu4Sxo3GhchqcfzaIdT0TP4kcI0KWj29WeK6enY1KX4XJxJssTH9CZ6LLiRYuWJaDl71ohrVAcsbZ07FHcEwHwQX7AAABAHRSTlMA/vmd/v4cA/79aMtZ/kTJXsZIm8X///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8AJI7rvAAAIABJREFUeNqcWX9M03ca9mKOfjGLPxcCzUhnjpYTpSvGpAKV0tr2LpSQ40pK+ke51hApydLLgQlwlanoCjHSVB3ECC5Rx7z5AzXGWSfz1Djp8DTzBxNDvKjcZpyYa0QdB7Lc+35+fPv9FqjOp7/8w8rzvO/zPu/ng3PmJIdCocCPlMULlyxYkCrIERLRJcUnM6ONIYzYtm3blsePa2tr1xPcRPztY8RHH/120aK58+anSH78W4N8PQW4C0I+YidC2Cp0wwvehK2pQirHXnwkwVmOHsQhQAvgmIjW1tZz+87tQxA5+xbNfSeFc3hL+oT9AuT+9/PXBiYnJ18RjDGME0xQ/MzRPxOu0wfF93Gc+v4UxcFTp5rhSXHg0uk7Qw/+evPmx4vmpTAib0d/4YKdUPbzA5Ovxqampg5PHaZoP9zevhlRU1NTUVVVDii122y2EoDH4/VWI7zVZQh4dzgcVoTBYDCZiouL8eV2uysRdQR+v9/pdKrz8tYUFhQUZCrXLl/6J9emS1cfoIb5byUBvqFYuADZE/Jfx8FFtFMRqKGiogp0gJDS0lI7KiFSbOzFFBE5TIqoxY1K3FF3FOEnOoqKilYD8jLXbnjfvOm/D9bfXDRP8aslKCj97oGxcRn7r0XyYg8YfdIG5E8UAHNPCQXw94oSsBkOIsBkMlENxaQfrBusFeo8eOat7g0u/8DSN9T6GCUofl35RfqHZ2S/eXO8+rT8qKCUSZD0wOP1ALwemQTaAtIEE+PvRv68BaQN6rzVa1an5wZXNuy+WvsYjaR4c/4pS/Lztw6Mj0/Nzh7JU/qMfCknzyuPL4e12OCoRvbUQJR+nDwayM1Gwc/qX4Ts1ShArc7Ozu5tXPqH3T+Gb85NeUMFWP7U/A+vjU8g/cPc82RyJaVn/Ktk/HECqO+JBkdsfHLg4fGYweupdjhABAooczAFxEbFbBBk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',BOOKS='data:image/png;base64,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';
const IC={
 people:c=>`<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="7" fill="${c}"/><path d="M10 40c0-9 6-14 14-14s14 5 14 14z" fill="${c}"/><circle cx="9" cy="21" r="5" fill="${c}" opacity=".65"/><circle cx="39" cy="21" r="5" fill="${c}" opacity=".65"/></svg>`,
 cal:c=>`<svg viewBox="0 0 48 48"><rect x="6" y="9" width="36" height="33" rx="6" fill="${c}"/><rect x="13" y="4" width="4" height="9" rx="2" fill="${c}" stroke="#fff" stroke-width="1.5"/><rect x="31" y="4" width="4" height="9" rx="2" fill="${c}" stroke="#fff" stroke-width="1.5"/><g fill="#fff"><rect x="12" y="19" width="6" height="5" rx="1"/><rect x="21" y="19" width="6" height="5" rx="1"/><rect x="30" y="19" width="6" height="5" rx="1"/><rect x="12" y="28" width="6" height="5" rx="1"/><rect x="21" y="28" width="6" height="5" rx="1"/><rect x="30" y="28" width="6" height="5" rx="1"/></g></svg>`,
 calc:c=>`<svg viewBox="0 0 48 48"><rect x="6" y="9" width="36" height="33" rx="6" fill="${c}"/><rect x="13" y="4" width="4" height="9" rx="2" fill="${c}" stroke="#fff" stroke-width="1.5"/><rect x="31" y="4" width="4" height="9" rx="2" fill="${c}" stroke="#fff" stroke-width="1.5"/><path d="M14 27l7 7 14-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
 trophy:c=>`<svg viewBox="0 0 48 48"><path d="M13 7h22v12a11 11 0 0 1-22 0z" fill="${c}"/><path d="M13 11H6c0 8 3 11 8 12M35 11h7c0 8-3 11-8 12" fill="none" stroke="${c}" stroke-width="3"/><rect x="21" y="29" width="6" height="8" fill="${c}"/><rect x="14" y="37" width="20" height="6" rx="2" fill="${c}"/></svg>`,
 bars:c=>`<svg viewBox="0 0 48 48"><rect x="6" y="26" width="9" height="16" rx="2" fill="${c}"/><rect x="19" y="16" width="9" height="26" rx="2" fill="${c}"/><rect x="32" y="5" width="9" height="37" rx="2" fill="${c}"/></svg>`,
 bag:c=>`<svg viewBox="0 0 48 48"><path d="M17 5l4 6h6l4-6z" fill="${c}"/><path d="M15 43C6 38 7 25 16 14h16c9 11 10 24 1 29z" fill="${c}"/><text x="24" y="37" text-anchor="middle" font-size="19" font-weight="800" fill="#fff" font-family="Arial">$</text></svg>`,
 umb:c=>`<svg viewBox="0 0 48 48"><path d="M4 25a20 18 0 0 1 40 0z" fill="${c}"/><path d="M24 25v13a4.5 4.5 0 0 0 9 0" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/></svg>`,
 chk:c=>`<svg viewBox="0 0 24 24"><path d="M5 12.5l5 5L19 7" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`
};
const SEC=[['v','جدول الأسبوع','cal','#2F6FD6','linear-gradient(160deg,#e8f0ff,#d5e4fb)'],['r','التقارير والإحصائيات','bars','#2F6FD6','linear-gradient(160deg,#eaf2ff,#d8e7fb)'],['h','الحضور والغياب','calc','#1F9D63','linear-gradient(160deg,#e7f8ee,#d3f0df)'],['m','المجموعات والطلاب','people','#7B4FD6','linear-gradient(160deg,#efe9ff,#e0d6fb)'],['o','الإجازات الرسمية','umb','#12A39A','linear-gradient(160deg,#e3f7f5,#cfeeea)'],['x','التفوق والدرجات','trophy','#D6342C','linear-gradient(160deg,#ffecec,#fbd9d6)'],['c','المصروفات والمدفوعات','bag','#E8820C','linear-gradient(160deg,#fff1e0,#fde1bf)']];
const AI={att:['#1B9E5A',IC.chk('#fff')],pay:['#FFE3B8',IC.bag('#E8820C')],off:['#DCE9FB',IC.cal('#2F6FD6')],exam:['#FFE9A8',IC.trophy('#D9971A')],stu:['#D9F2E3',IC.people('#1B9E5A')]};
const TT={v:'جدول الأسبوع',c:'المصروفات والمدفوعات',m:'المجموعات والطلاب',x:'التفوق والدرجات',h:'الحضور والغياب',r:'التقارير والإحصائيات',o:'الإجازات الرسمية',n:'التنبيهات',s:'الإعدادات',rp:'تقرير الشهر',ce:'شهادة تقدير'};
function log(k,t,key){if(key)S.log=S.log.filter(x=>x.key!==key);S.log.unshift({k,t,key:key||'',w:Date.now()});S.log=S.log.slice(0,40)}
function ago(w){const m=Math.floor((Date.now()-w)/60000);if(m<1)return'الآن';if(m<60)return m===1?'منذ دقيقة':m===2?'منذ دقيقتين':'منذ '+m+(m<=10?' دقائق':' دقيقة');const x=Math.floor(m/60);if(x<24)return x===1?'منذ ساعة':x===2?'منذ ساعتين':'منذ '+x+(x<=10?' ساعات':' ساعة');const d=Math.floor(x/24);return d===1?'منذ يوم':d===2?'منذ يومين':'منذ '+d+(d<=10?' أيام':' يومًا')}
function overall(){let p=0,a=0;S.students.forEach(s=>{const t=attStats(s);p+=t.p;a+=t.a});return p+a?Math.round(p/(p+a)*100):null}
function alerts(){
  const cm=ym(new Date()),A=[],P=[],W=[];
  S.students.forEach(s=>{if(s.paused)return;const t=attStats(s);if(t.a>=3||(t.pct!=null&&t.pct<75&&t.p+t.a>=2))A.push({s,t});
    if(s.start<=cm&&due(s,cm)-paid(s,cm)>0)P.push(s);
    const a=avg(s);if(a!=null&&a<50)W.push({s,a})});
  const R=S.students.map(s=>({s,c:absMonth(s,cm)})).filter(x=>x.c>=3).sort((a,b)=>b.c-a.c),K=S.students.filter(s=>{const b=pkgBal(s);return b&&b.left<=0});
  return{A,P,W,R,K,cm,n:A.length+P.length+W.length+R.length+K.length};
}
const gnm=s=>esc((G(s.gid)||{}).name||'');
function viewHome(){
  const cm=ym(new Date()),T=total(cm),p=overall(),top=S.students.filter(s=>(avg(s)||0)>=85).length,pct=T.due?Math.min(100,Math.round(T.paid/T.due*100)):0;
  const grid=SEC.map(([k,t,i,c,bg])=>`<button style="background:${bg}" data-act="setTab" data-args="${AJ([k])}">${IC[i](c)}<span>${t}</span></button>`).join('');
  const acts=S.log.slice(0,5).map(x=>{const a=AI[x.k]||AI.stu;return `<div class="act"><i class="ai" style="background:${a[0]}">${a[1]}</i><span>${esc(x.t)}</span><small>${ago(x.w)}</small></div>`}).join('');
  return `<header class="hdr big"><img class="logo" src="${LOGO}" alt=""><div class="ht"><b>طلابي</b><span>إدارة شاملة للطلاب</span></div><button class="menu" data-act="setTab" data-args="${AJ(['s'])}" aria-label="الإعدادات"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></header>
  <section class="welcome"><div><b>أهلاً بك<br>في تطبيق طلابي</b><span>نحو مستقبل أفضل لأبنائنا</span></div><img src="${BOOKS}" alt=""></section>
  ${trialNote()}${onbCard()}${todayCard()}<section class="ctr"><div>${IC.people('#2AA05A')}<b>${S.students.length}</b><span>إجمالي الطلاب</span></div><div>${IC.cal('#2F6FD6')}<b>${p==null?'—':p+'%'}</b><span>نسبة الانتظام</span></div><div>${IC.trophy('#E8A317')}<b>${top}</b><span>متفوق</span></div></section>
  ${bkNote()}${cloudNote()}${followCard()}
  <div class="stitle">أقسام التطبيق</div><div class="grid">${grid}</div>
  <div class="stitle">أحدث الأنشطة</div><section class="card" style="padding:2px 14px">${acts||'<div class="act mut" style="border:0">لسه مفيش نشاط. ابدأ بإضافة مجموعة وطلاب.</div>'}</section>`;
}
function viewN(){
  const{A,P,W,R,K,cm}=alerts();
  const sec=(t,r,e)=>`<h4 style="margin:14px 0 6px">${t}</h4><section class="card">${r||`<div class="row mut" style="border:0">${e}</div>`}</section>`;
  return sec('غياب متكرر في '+ML[+cm.slice(5)-1],R.map(({s,c})=>`<button class="row" data-act="evalModal" data-args="${AJ([s.id])}"><span class="nm">${esc(s.name)}<div class="mut" style="font-size:12px">${gnm(s)}</div></span><span class="chip c-no">غاب ${c} مرات</span></button>`).join(''),'مفيش غياب متكرر الشهر ده')
  +sec('باقات حصص خلصت',K.map(s=>`<button class="row" data-act="evalModal" data-args="${AJ([s.id])}"><span class="nm">${esc(s.name)}<div class="mut" style="font-size:12px">${gnm(s)}</div></span><span class="chip c-no">خلصت</span></button>`).join(''),'مفيش باقات خلصت')
  +sec('تنبيهات الغياب',A.map(({s,t})=>`<button class="row" data-act="evalModal" data-args="${AJ([s.id])}"><span class="nm">${esc(s.name)}<div class="mut" style="font-size:12px">${gnm(s)}</div></span><span class="chip c-no">غاب ${t.a} مرات</span><span class="amt">${t.pct}%</span></button>`).join(''),'مفيش غياب متكرر')
  +sec('متأخرون في مصروفات '+ML[+cm.slice(5)-1],P.map(s=>`<button class="row" data-seq="${AJ([["monthPay",[cm,s.id]]])}"><span class="nm">${esc(s.name)}<div class="mut" style="font-size:12px">${gnm(s)}</div></span><span class="chip c-part">باقي ${n(due(s,cm)-paid(s,cm))}</span></button>`).join(''),'كل الطلاب مسددين')
  +sec('طلاب يحتاجون دعم دراسي',W.map(({s,a})=>`<button class="row" data-act="evalModal" data-args="${AJ([s.id])}"><span class="nm">${esc(s.name)}<div class="mut" style="font-size:12px">${gnm(s)}</div></span><span class="chip c-no">ضعيف</span><span class="amt">${a}%</span></button>`).join(''),'مفيش طلاب ضعاف المستوى');
}
function viewO(){
  const gopts='<option value="all">كل المجموعات</option>'+S.groups.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('');
  const offs=S.off.map((o,i)=>({o,i})).sort((a,b)=>a.o.d<b.o.d?1:-1).map(({o,i})=>`<div class="sl"><span>${fmtD(o.d)}${o.r?`، ${esc(o.r)}`:''}<div class="mut" style="font-size:12px">${o.g?esc((G(o.g)||{}).name||''):'كل المجموعات'}</div></span><button data-act="delOff" data-args="${AJ([i])}">حذف</button></div>`).join('');
  return `<section class="card" style="padding:12px 14px"><label style="margin-top:0">تاريخ الإجازة</label><input id="od" type="date" value="${ymd(new Date())}"><label>سبب الإجازة (اختياري)</label><input id="or" placeholder="مثال: عيد الأضحى، إجازة رسمية"><label>تنطبق على</label><select id="os">${gopts}</select><button class="pri" data-act="addOff" data-args="${AJ([])}">إضافة الإجازة</button></section><h4>الإجازات المسجلة</h4><section class="card" style="padding:4px 14px">${offs||'<div class="sl mut" style="border:0">مفيش إجازات مسجلة</div>'}</section><div class="mut">في أيام الإجازة مبيتسجلش حضور، ومش بتتحسب غياب على الطلاب.</div>`;
}
function bkHTML(){const st=bkStale(),a=bkAge();return `<h4>نسخة احتياطية</h4><p class="mut">البيانات محفوظة على الموبايل ده بس. نزّل نسخة كل فترة، ولو غيّرت الموبايل أو اتمسحت بيانات المتصفح تقدر ترجّعها.</p>
  <div class="mut" style="margin-bottom:8px">${a===null?'لسه ماخدتش نسخة احتياطية.':'آخر نسخة: '+(a===0?'النهاردة':'من '+dayWord(a))+'.'}</div>${st?`<div class="bknote" style="margin:0 0 10px;cursor:default">${st}</div>`:''}
  <div class="two"><button class="pri" style="margin:0" data-act="exportBk" data-args="${AJ([])}">تصدير نسخة</button><button class="sec" style="margin:0" data-act="clickBkf" data-args="${AJ([])}">استيراد نسخة</button></div>
  <input type="file" id="bkf" accept=".json,application/json" hidden data-act="pickBk" data-args="${AJ(['@@el'])}" data-on="change">
  <details style="margin-top:12px"><summary class="mut">طريقة تانية: نسخ ولصق كنص</summary><p class="mut">انسخ النص ده واحتفظ به، ولو احتجت ترجّعه الصقه هنا واضغط استرجاع.</p>
  <textarea id="bk">${esc(JSON.stringify(snapshot()))}</textarea>
  <div class="two"><button class="sec" data-act="copyBk" data-args="${AJ([])}">نسخ النص</button><button class="sec" data-act="restoreBk" data-args="${AJ(['@@el'])}">استرجاع</button></div><div id="bkm" class="mut"></div></details>`}
function viewS(){
  const _dk=(document.documentElement.getAttribute('data-theme')||'light')==='dark';
  const _th=`<section class="card" style="padding:14px"><b>الوضع الليلي</b><p class="mut" style="margin:6px 0 10px">مريح للعين بالليل. لو مختارتش حاجة، التطبيق بيمشي على إعداد الموبايل.</p><div style="display:flex;gap:8px"><button class="${_dk?'sec':'pri'}" style="flex:1" data-act="setTheme" data-args="${AJ(['light'])}">نهاري</button><button class="${_dk?'pri':'sec'}" style="flex:1" data-act="setTheme" data-args="${AJ(['dark'])}">ليلي</button></div></section>
  `;
  const ins=window.dp?`<button class="pri" data-act="installApp" data-args="${AJ([])}">تثبيت التطبيق على الموبايل</button>`:'';
  return _th+`<section class="card" style="padding:14px"><b>تثبيت التطبيق على الموبايل</b><p class="mut" style="margin:6px 0 0">أندرويد: نزّل ملف التثبيت (APK) من talabi.waadtech.com، أو من Chrome اضغط القائمة ⋮ ثم «تثبيت التطبيق».<br>آيفون (Safari): اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</p>${ins}</section>
  <section class="card" style="padding:14px">${remindHTML()}</section>
  ${pushHTML()}
  <section class="card" style="padding:14px">${lockHTML()}</section>
  <section class="card" style="padding:4px 14px 14px">${bkHTML()}</section>
  <section class="card" style="padding:4px 14px 14px">${cloudSec()}</section>
  <section class="card" style="padding:14px">${subCard()}</section>
  <section class="card" style="padding:14px"><p class="mut" style="margin:0 0 10px">ده بيمسح كل البيانات، وبيلغي القفل كمان (الرقم السري وكود الاسترجاع).</p><button class="dng" style="margin:0" data-act="wipe" data-args="${AJ(['@@el'])}">مسح كل البيانات</button></section><div class="mut" style="text-align:center">طلابي، الإصدار ${ard(window.TALABI_VERSION||'')}</div>`;
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.dp=e;if(S.tab==='s')render()});
function installApp(){if(window.dp){window.dp.prompt();window.dp=null}}
function wipe(b){
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغط تاني لمسح كل البيانات وإلغاء القفل';return}
  S.groups=[];S.students=[];S.pay={};S.pays=[];S.charges=[];S.moves=[];S.exams={};S.att={};S.off=[];S.log=[];S.hw=[];S.sum={};try{localStorage.removeItem(KEY)}catch(e){}try{localStorage.removeItem('talabi-auth-v1')}catch(e){}if(typeof AUTH!=='undefined'&&AUTH){AUTH.acc=null;AUTH.unlocked=false;AUTH.idToken='';AUTH.refresh='';AUTH.exp=0;}
  save();M.pin=null;M.rec=null;M.fails=0;M.until=0;saveM();try{localStorage.removeItem(CK)}catch(e){}C={email:'',uid:'',idToken:'',refresh:'',exp:0,last:0,pending:false,snooze:0};clearInterval(lockTick);lockBuf='';lockView='pin';
  toast('تم مسح البيانات وإلغاء القفل');setTab('home')}
const topBar=t=>`<header class="hdr sm"><button data-act="setTab" data-args="${AJ(['home'])}">رجوع</button><b>${TT[t]}</b></header>`;
function render(){
  const t=S.tab,V={home:viewHome,c:viewC,m:viewM,x:viewX,h:viewH,r:viewR,o:viewO,n:viewN,s:viewS,w:viewW,v:viewV,rp:viewRp,ce:viewCert};
  $('#app').innerHTML=(t==='home'?'':topBar(t))+V[t]();
  const c=alerts().n,nb=$('#nb');nb.textContent=c;nb.hidden=!c;
  if(t==='ce')try{certFit()}catch(e){}
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x.dataset.t===t||(x.dataset.t==='home'&&'cmxhow'.includes(t))));
}
/* ===== v3: meta, PIN lock, backup, WhatsApp ===== */
const MK='talabi-meta-v1';
let M={pin:null,rec:null,fails:0,until:0,lastBackup:0,remind:true,sent:[],push:null};
function loadM(){try{const r=localStorage.getItem(MK);if(r)M=Object.assign(M,JSON.parse(r))}catch(e){}}
function saveM(){try{localStorage.setItem(MK,JSON.stringify(M))}catch(e){}}
const sha256=m=>{const rr=(v,a)=>(v>>>a)|(v<<(32-a));const K=[],H=[];let c=0;for(let q=2;c<64;q++){let pr=1;for(let d=2;d*d<=q;d++)if(q%d===0){pr=0;break}if(pr){if(c<8)H[c]=(Math.sqrt(q)%1*4294967296)|0;K[c++]=(Math.cbrt(q)%1*4294967296)|0}}
  const by=Array.from(new TextEncoder().encode(m));const l=by.length*8;by.push(128);while(by.length%64!==56)by.push(0);for(let i=7;i>=0;i--)by.push(i>3?0:(l>>>(i*8))&255);
  for(let o=0;o<by.length;o+=64){const w=[];for(let i=0;i<16;i++)w[i]=(by[o+4*i]<<24|by[o+4*i+1]<<16|by[o+4*i+2]<<8|by[o+4*i+3])|0;
    for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(rr(a,7)^rr(a,18)^(a>>>3))+w[i-7]+(rr(b,17)^rr(b,19)^(b>>>10)))|0}
    let[a,b,c2,d,e,f,g,h]=H;
    for(let i=0;i<64;i++){const t1=(h+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^(~e&g))+K[i]+w[i])|0,t2=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b)^(a&c2)^(b&c2)))|0;h=g;g=f;f=e;e=(d+t1)|0;d=c2;c2=b;b=a;a=(t1+t2)|0}
    H[0]=(H[0]+a)|0;H[1]=(H[1]+b)|0;H[2]=(H[2]+c2)|0;H[3]=(H[3]+d)|0;H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0}
  return H.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')};
function hashPin(pin,salt){let h=sha256(salt+':'+pin);for(let i=0;i<2000;i++)h=sha256(h+salt+pin);return h}
function newSalt(){try{return Array.from(crypto.getRandomValues(new Uint8Array(16))).map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return uid()+uid()+uid()}}

/* lock (v5): PBKDF2, recovery code, escalating delays, auto-relock */
const KDF_IT=150000;
const hexToBytes=h=>{const a=new Uint8Array(h.length/2);for(let i=0;i<a.length;i++)a[i]=parseInt(h.substr(i*2,2),16);return a};
const bytesToHex=b=>Array.from(b).map(x=>x.toString(16).padStart(2,'0')).join('');
const K256=(()=>{const K=new Uint32Array(64);let c=0;for(let q=2;c<64;q++){let p=1;for(let d=2;d*d<=q;d++)if(q%d===0){p=0;break}if(p)K[c++]=Math.cbrt(q)%1*4294967296}return K})();
const H256=(()=>{const H=new Uint32Array(8);let c=0;for(let q=2;c<8;q++){let p=1;for(let d=2;d*d<=q;d++)if(q%d===0){p=0;break}if(p)H[c++]=Math.sqrt(q)%1*4294967296}return H})();
function sha256Compress(st,b,w){
  for(let i=0;i<16;i++)w[i]=b[i];
  for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(((x>>>7)|(x<<25))^((x>>>18)|(x<<14))^(x>>>3))+w[i-7]+(((y>>>17)|(y<<15))^((y>>>19)|(y<<13))^(y>>>10)))>>>0}
  let a=st[0],b1=st[1],c=st[2],d=st[3],e=st[4],f=st[5],g=st[6],h=st[7];
  for(let i=0;i<64;i++){const t1=(h+(((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7)))+((e&f)^(~e&g))+K256[i]+w[i])>>>0;const t2=((((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10)))+((a&b1)^(a&c)^(b1&c)))>>>0;h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b1;b1=a;a=(t1+t2)>>>0}
  st[0]+=a;st[1]+=b1;st[2]+=c;st[3]+=d;st[4]+=e;st[5]+=f;st[6]+=g;st[7]+=h;
}
function pbkdf2JS(pw,salt,iter){
  const w=new Uint32Array(64),blk=new Uint32Array(16),kb=new Uint8Array(64);kb.set(pw);
  const pad=x=>{const u=new Uint32Array(16);for(let i=0;i<64;i++)u[i>>2]|=(kb[i]^x)<<(24-8*(i&3));return u};
  const ist=new Uint32Array(H256),ost=new Uint32Array(H256);sha256Compress(ist,pad(0x36),w);sha256Compress(ost,pad(0x5c),w);
  const m=new Uint8Array(salt.length+4);m.set(salt);m[m.length-1]=1;
  const b1=new Uint32Array(16);for(let i=0;i<m.length;i++)b1[i>>2]|=m[i]<<(24-8*(i&3));b1[m.length>>2]|=0x80<<(24-8*(m.length&3));b1[15]=(64+m.length)*8;
  let st=new Uint32Array(ist);sha256Compress(st,b1,w);
  const outer=inner=>{const o=new Uint32Array(ost);blk.fill(0);blk.set(inner);blk[8]=0x80000000;blk[15]=768;sha256Compress(o,blk,w);return o};
  let U=outer(st);const T=new Uint32Array(U);
  for(let i=1;i<iter;i++){st=new Uint32Array(ist);blk.fill(0);blk.set(U);blk[8]=0x80000000;blk[15]=768;sha256Compress(st,blk,w);U=outer(st);for(let j=0;j<8;j++)T[j]^=U[j]}
  const out=new Uint8Array(32);for(let i=0;i<8;i++){out[4*i]=T[i]>>>24;out[4*i+1]=(T[i]>>>16)&255;out[4*i+2]=(T[i]>>>8)&255;out[4*i+3]=T[i]&255}return out;
}
async function kdfHex(secret,saltHex,it){
  const pw=new TextEncoder().encode(secret),salt=hexToBytes(saltHex);
  try{if(window.crypto&&crypto.subtle){const k=await crypto.subtle.importKey('raw',pw,'PBKDF2',false,['deriveBits']);const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:it},k,256);return bytesToHex(new Uint8Array(b))}}catch(e){}
  await new Promise(r=>setTimeout(r,20));return bytesToHex(pbkdf2JS(pw,salt,it));
}
async function mkRec(secret){const s=newSalt();return{v:2,s,it:KDF_IT,h:await kdfHex(secret,s,KDF_IT)}}
async function chkRec(r,secret){if(!r)return false;if(r.v===2)return (await kdfHex(secret,r.s,r.it))===r.h;return hashPin(secret,r.s)===r.h}
async function pinOk(p){return chkRec(M.pin,String(p))}
async function pinSet(p){M.pin=await mkRec(String(p));M.fails=0;M.until=0;saveM()}
const normCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
async function recSet(code){M.rec=await mkRec(normCode(code));saveM()}
function genCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let o='';try{const r=crypto.getRandomValues(new Uint8Array(12));for(let i=0;i<12;i++)o+=A[r[i]%32]}catch(e){for(let i=0;i<12;i++)o+=A[Math.floor(Math.random()*32)]}return o}
const fmtCode=c=>c.match(/.{4}/g).join('-');

/* escalating delay after wrong tries (kept across reloads) */
const LOCKS=[30,60,300,900];
const lockWait=()=>Math.max(0,Math.ceil(((M.until||0)-Date.now())/1000));
function regFail(){M.fails=(M.fails||0)+1;if(M.fails%5===0){M.until=Date.now()+LOCKS[Math.min(M.fails/5-1,LOCKS.length-1)]*1000}saveM();return lockWait()}
const waitTxt=s=>s>=60?Math.ceil(s/60)+' دقيقة':s+' ثانية';
let lockView='pin',lockBuf='',lockBusy=false,lockTick=null,hiddenAt=0,RELOCK_MS=60000;
function tickMsg(){const m=$('#lm');if(!m)return;const w=lockWait();m.textContent=w>0?'محاولات كتير. استنى '+waitTxt(w):''}
function startTick(){clearInterval(lockTick);tickMsg();lockTick=setInterval(()=>{tickMsg();if(!lockWait())clearInterval(lockTick)},1000)}
function lockHead(t){return `<img src="${LOGO}" alt="" style="width:84px;height:84px;border-radius:22px;box-shadow:0 0 0 3px rgba(242,176,30,.9)"><b style="font-size:30px;margin-top:10px">طلابي</b><div style="opacity:.85;margin:4px 0 14px">${t}</div>`}
function showLock(v){lockView=v||'pin';lockBuf='';closeM();document.body.classList.add('locked');renderLock();$('#lock').classList.add('on')}
function renderLock(){
  const L=$('#lock'),inp='style="direction:ltr;text-align:center;letter-spacing:4px;font-size:20px;max-width:300px;margin:6px 0"';
  if(lockView==='pin'){
    const k=[1,2,3,4,5,6,7,8,9].map(d=>`<button data-act="lockKey" data-args="${AJ([d])}">${d}</button>`).join('')+`<span></span><button data-act="lockKey" data-args="${AJ(['0'])}">0</button><button data-act="lockKey" data-args="${AJ(['<'])}" aria-label="مسح">⌫</button>`;
    L.innerHTML=lockHead('ادخل الرقم السري')+`<div class="dots"><i></i><i></i><i></i><i></i></div><div id="lm" class="lm"></div><div class="keys">${k}</div><button class="forgot" id="fg" data-act="setLockView" data-args="${AJ(['forgot'])}">نسيت الرقم</button>`;
    if(lockWait()>0)startTick();
  }else if(lockView==='forgot'){
    L.innerHTML=lockHead('استرجاع الدخول')+(M.rec?`<div style="max-width:300px;opacity:.9">اكتب كود الاسترجاع (١٢ حرف) اللي اتعرض لك وقت تفعيل القفل.</div><input id="rc" ${inp} autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX"><div id="lm" class="lm"></div><button class="lbtn" id="rv" data-act="lockRecover" data-args="${AJ([])}">تحقق</button>`:`<div style="max-width:300px;opacity:.9">مفيش كود استرجاع متسجل لقفل التطبيق ده. الطريقة الوحيدة هي مسح كل البيانات، وده هيلغي القفل كمان.</div><div id="lm" class="lm"></div>`)+`<button class="forgot" data-act="setLockView" data-args="${AJ(['wipe'])}">مسح كل البيانات</button><button class="forgot" data-act="setLockView" data-args="${AJ(['pin'])}">رجوع</button>`;
    if(lockWait()>0)startTick();
  }else if(lockView==='reset'){
    L.innerHTML=lockHead('الكود صحيح. اختار رقم سري جديد')+`<input id="n1" type="password" inputmode="numeric" maxlength="4" ${inp} placeholder="الرقم الجديد"><input id="n2" type="password" inputmode="numeric" maxlength="4" ${inp} placeholder="أكد الرقم"><div id="lm" class="lm"></div><button class="lbtn" data-act="lockResetSave" data-args="${AJ([])}">حفظ الرقم الجديد</button>`;
  }else if(lockView==='wipe'){
    L.innerHTML=lockHead('مسح كل البيانات')+`<div style="max-width:300px;color:#ffb4ac">هيتم مسح كل المجموعات والطلاب والمدفوعات والدرجات والحضور والواجبات من الموبايل ده نهائيًا، وهيتلغى القفل (الرقم السري وكود الاسترجاع). مش هتقدر ترجعهم إلا من ملف نسخة احتياطية.</div><div style="margin-top:10px">اكتب كلمة «مسح» للتأكيد</div><input id="wc" ${inp} autocomplete="off"><div id="lm" class="lm"></div><button class="lbtn bad" data-act="lockWipe" data-args="${AJ([])}">مسح كل البيانات نهائيًا</button><button class="forgot" data-act="setLockView" data-args="${AJ(['forgot'])}">رجوع</button>`;
  }
}
function unlockNow(){clearInterval(lockTick);$('#lock').classList.remove('on');document.body.classList.remove('locked');lockView='pin';render()}
function dotsShake(){const dd=$('#lock .dots');if(dd){dd.classList.add('shake');setTimeout(()=>dd.classList.remove('shake'),400)}}
function lockDots(){document.querySelectorAll('#lock .dots i').forEach((x,i)=>x.classList.toggle('on',i<lockBuf.length))}
async function lockKey(d){
  if(lockView!=='pin'||!$('#lock').classList.contains('on')||lockBusy)return;
  const m=$('#lm'),w=lockWait();if(w>0){startTick();return}
  if(d==='<'){lockBuf=lockBuf.slice(0,-1);lockDots();return}
  if(lockBuf.length>=4)return;
  lockBuf+=d;lockDots();m.textContent='';
  if(lockBuf.length===4){
    const p=lockBuf;lockBusy=true;let ok=false;try{ok=await pinOk(p)}catch(e){}
    if(ok){M.fails=0;M.until=0;saveM();if(!M.pin||M.pin.v!==2){try{await pinSet(p)}catch(e){}}lockBusy=false;unlockNow()}
    else{lockBusy=false;lockBuf='';lockDots();dotsShake();const w2=regFail();if(w2)startTick();else $('#lm').textContent='الرقم غلط'}
  }
}
async function lockRecover(){
  const m=$('#lm');if(lockWait()>0){startTick();return}
  const v=$('#rc').value;if(normCode(v).length!==12){m.textContent='الكود لازم يبقى ١٢ حرف/رقم';return}
  $('#rv').disabled=true;let ok=false;try{ok=await chkRec(M.rec,normCode(v))}catch(e){}
  $('#rv').disabled=false;
  if(ok){M.fails=0;M.until=0;saveM();lockView='reset';renderLock()}
  else{const w=regFail();if(w)startTick();else m.textContent='الكود غلط'}
}
async function lockResetSave(){
  const a=$('#n1').value,b=$('#n2').value,m=$('#lm');
  if(!/^\d{4}$/.test(a)){m.textContent='اكتب ٤ أرقام بالظبط';return}
  if(a!==b){m.textContent='الرقمين مش متطابقين';return}
  await pinSet(a);unlockNow();toast('تم تعيين رقم جديد');
}
function lockWipe(){
  if($('#wc').value.trim()!=='مسح'){$('#lm').textContent='اكتب كلمة «مسح» بالظبط';return}
  S.groups=[];S.students=[];S.pay={};S.pays=[];S.charges=[];S.moves=[];S.exams={};S.att={};S.off=[];S.log=[];S.hw=[];try{localStorage.removeItem(KEY)}catch(e){}
  save();M.pin=null;M.rec=null;M.fails=0;M.until=0;saveM();unlockNow();toast('تم مسح كل البيانات وإلغاء القفل');
}
document.addEventListener('keydown',e=>{if(!$('#lock').classList.contains('on')||lockView!=='pin')return;if(/^[0-9]$/.test(e.key))lockKey(e.key);else if(e.key==='Backspace')lockKey('<')});
function relockCheck(){const h=hiddenAt;hiddenAt=0;if(M.pin&&h&&Date.now()-h>RELOCK_MS&&!$('#lock').classList.contains('on'))showLock('pin')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else relockCheck()});
window.addEventListener('pagehide',()=>{hiddenAt=Date.now()});
window.addEventListener('pageshow',e=>{if(e.persisted)relockCheck()});

/* PIN settings */
const pinIn=(id,l)=>`<label>${l}</label><input id="${id}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" style="direction:ltr;text-align:center;letter-spacing:8px;font-size:20px">`;
const pinErr=t=>{$('#pe').textContent=t};
const pin4=v=>/^\d{4}$/.test(v);
let pinPend=null;
function pinSetupForm(){openM(`<h3>تفعيل القفل بالرقم السري</h3><div class="mut">رقم من ٤ أرقام هيتطلب كل ما تفتح التطبيق. بعد كده هتاخد كود استرجاع.</div>${pinIn('p1','الرقم السري الجديد')}${pinIn('p2','أكد الرقم')}<div id="pe" class="neg" style="min-height:22px;margin-top:8px"></div><button class="pri" data-act="pinSetupSave" data-args="${AJ([])}">التالي</button><button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">إلغاء</button>`)}
function pinSetupSave(){const a=$('#p1').value,b=$('#p2').value;if(!pin4(a))return pinErr('اكتب ٤ أرقام بالظبط');if(a!==b)return pinErr('الرقمين مش متطابقين');pinPend={mode:'setup',pin:a,code:genCode()};recShow()}
function recShow(){
  openM(`<h3>كود الاسترجاع</h3><div class="mut">ده الكود الوحيد اللي هيرجّعلك الدخول لو نسيت الرقم السري. بيظهر مرة واحدة بس ومش هتقدر تشوفه تاني.</div>
  <div class="reccode" id="rcode">${fmtCode(pinPend.code)}</div><button class="sec" style="width:100%;margin-top:0" data-act="recCopy" data-args="${AJ([])}">نسخ الكود</button>
  <div class="card" style="padding:10px 14px;margin-top:12px;background:var(--warnbg);color:var(--warn);border:0">احفظه برة التطبيق دلوقتي (ورقة أو رسالة لنفسك). لو نسيت الرقم وضاع الكود، الحل الوحيد هو مسح كل البيانات، وده هيمسح كل حاجة ويلغي القفل.</div>
  <label style="display:flex;align-items:center;gap:8px;color:var(--ink);font-size:15px"><input type="checkbox" id="rsv" style="width:auto" data-act="setRok" data-args="${AJ(['@@checked'])}" data-on="change"> حفظت الكود برة التطبيق</label>
  <button class="pri" id="rok" disabled data-act="recDone" data-args="${AJ([])}">${pinPend.mode==='setup'?'تأكيد وتفعيل القفل':'تأكيد وتغيير الكود'}</button><button class="sec" style="width:100%" data-act="recCancel" data-args="${AJ([])}">إلغاء</button>`);
  window.stickyM=true;
}
function recCopy(){const c=fmtCode(pinPend.code);try{navigator.clipboard.writeText(c).then(()=>toast('تم نسخ الكود'),()=>toast('انسخ الكود يدويًا'))}catch(e){toast('انسخ الكود يدويًا')}}
async function recDone(){const p=pinPend;if(!p)return;pinPend=null;if(p.mode==='setup')await pinSet(p.pin);await recSet(p.code);closeM();render();toast(p.mode==='setup'?'تم تفعيل القفل':'تم تغيير كود الاسترجاع')}
function recCancel(){pinPend=null;closeM()}
function pinChangeForm(){openM(`<h3>تغيير الرقم السري</h3>${pinIn('p0','الرقم الحالي')}${pinIn('p1','الرقم الجديد')}${pinIn('p2','أكد الرقم الجديد')}<div id="pe" class="neg" style="min-height:22px;margin-top:8px"></div><button class="pri" data-act="pinChangeSave" data-args="${AJ([])}">حفظ الرقم الجديد</button><button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">إلغاء</button>`)}
async function pinChangeSave(){const o=$('#p0').value,a=$('#p1').value,b=$('#p2').value;if(!(await pinOk(o)))return pinErr('الرقم الحالي غلط');if(!pin4(a))return pinErr('اكتب ٤ أرقام بالظبط');if(a!==b)return pinErr('الرقمين مش متطابقين');await pinSet(a);closeM();render();toast('تم تغيير الرقم')}
function pinOffForm(){openM(`<h3>إلغاء القفل</h3><div class="mut">اكتب الرقم الحالي لتأكيد إلغاء القفل. كود الاسترجاع هيتمسح كمان.</div>${pinIn('p0','الرقم الحالي')}<div id="pe" class="neg" style="min-height:22px;margin-top:8px"></div><button class="dng" data-act="pinOffSave" data-args="${AJ([])}">إلغاء القفل</button><button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">رجوع</button>`)}
async function pinOffSave(){if(!(await pinOk($('#p0').value)))return pinErr('الرقم الحالي غلط');M.pin=null;M.rec=null;saveM();closeM();render();toast('تم إلغاء القفل')}
function recNewForm(){openM(`<h3>كود استرجاع جديد</h3><div class="mut">الكود القديم (لو موجود) هيبطل. اكتب الرقم الحالي للمتابعة.</div>${pinIn('p0','الرقم الحالي')}<div id="pe" class="neg" style="min-height:22px;margin-top:8px"></div><button class="pri" data-act="recNewGo" data-args="${AJ([])}">إنشاء كود جديد</button><button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">إلغاء</button>`)}
async function recNewGo(){if(!(await pinOk($('#p0').value)))return pinErr('الرقم الحالي غلط');pinPend={mode:'regen',code:genCode()};recShow()}
function lockHTML(){return M.pin?`<b>قفل التطبيق: مفعّل</b><p class="mut" style="margin:6px 0 0">التطبيق بيطلب الرقم السري كل ما يتفتح، وبيتقفل تاني لو سيبته أكتر من دقيقة.</p><p class="${M.rec?'mut':'neg'}" style="margin:6px 0 0">${M.rec?'كود الاسترجاع: متسجل.':'مفيش كود استرجاع. ولّد كود دلوقتي عشان لو نسيت الرقم.'}</p><div class="two"><button class="sec" data-act="pinChangeForm" data-args="${AJ([])}">تغيير الرقم</button><button class="sec" data-act="pinOffForm" data-args="${AJ([])}">إلغاء القفل</button></div><button class="${M.rec?'sec':'pri'}" style="width:100%" data-act="recNewForm" data-args="${AJ([])}">${M.rec?'كود استرجاع جديد':'إنشاء كود استرجاع'}</button>`:`<b>قفل التطبيق</b><p class="mut" style="margin:6px 0 0">فيه درجات وفلوس طلاب. فعّل رقم سري من ٤ أرقام عشان محدش يفتح التطبيق غيرك.</p><button class="pri" data-act="pinSetupForm" data-args="${AJ([])}">تفعيل القفل</button>`}

/* backup */
const DAY=864e5;
function snapshot(){return{app:'talabi',version:4,exportedAt:new Date().toISOString(),del:S.del||{},upd:S.upd||{},sum:S.sum||{},groups:S.groups,students:S.students,pay:S.pay,pays:S.pays,charges:S.charges,moves:S.moves,exams:S.exams,att:S.att,off:S.off,log:S.log,hw:S.hw,settings:{lastBackup:M.lastBackup||0}}}
function bkAge(){return M.lastBackup?Math.floor((Date.now()-M.lastBackup)/DAY):null}
const dayWord=d=>d===1?'يوم':d===2?'يومين':d<=10?d+' أيام':d+' يوم';
function bkStale(){if(!S.groups.length&&!S.students.length)return'';const a=bkAge();if(a!==null&&a<=7)return'';return a===null?'لسه ماخدتش نسخة احتياطية من بياناتك.':'آخر نسخة احتياطية من '+dayWord(a)+'.'}
function bkNote(){const t=bkStale();return t?`<div class="bknote" data-act="setTab" data-args="${AJ(['s'])}">${t} <u>خد نسخة دلوقتي</u></div>`:''}
function exportBk(){
  const d=snapshot(),u=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:'application/json'}));
  const a=document.createElement('a');a.href=u;a.download='talabi-backup-'+ymd(new Date())+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);
  M.lastBackup=Date.now();saveM();toast('تم تنزيل النسخة');render();
}
let pendingBk=null;
function pickBk(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=()=>{try{const d=JSON.parse(r.result);bkValidate(d);pendingBk=d;bkConfirm(d,f.name)}catch(e){toast('الملف مش نسخة صالحة من طلابي')}inp.value=''};
  r.onerror=()=>toast('مقدرتش أقرأ الملف');
  r.readAsText(f);
}
function bkValidate(d){
  if(!d||typeof d!=='object'||!Array.isArray(d.groups)||!Array.isArray(d.students))throw 0;
  ['pay','exams','att'].forEach(k=>{if(d[k]!=null&&(typeof d[k]!=='object'||Array.isArray(d[k])))throw 0});
  ['off','log','hw','pays','charges','moves'].forEach(k=>{if(d[k]!=null&&!Array.isArray(d[k]))throw 0});
}
function fmtStamp(iso){const t=new Date(iso);if(isNaN(t))return'غير معروف';return fmtD(ymd(t))+'، '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')}
function bkConfirm(d,name){
  const days=Object.keys(d.att||{}).length;
  openM(`<h3>استيراد نسخة احتياطية</h3><div class="mut" style="direction:ltr;text-align:right">${esc(name)}</div>
  <section class="card" style="padding:4px 14px;margin-top:10px"><div class="sl" style="border:0"><span>تاريخ النسخة</span><b>${fmtStamp(d.exportedAt)}</b></div><div class="sl"><span>المجموعات</span><b>${d.groups.length}</b></div><div class="sl"><span>الطلاب</span><b>${d.students.length}</b></div><div class="sl"><span>أيام حضور مسجلة</span><b>${days}</b></div></section>
  <div class="mut">البيانات الحالية: ${S.groups.length} مجموعة، ${S.students.length} طالب.</div>
  <div class="card" style="padding:10px 14px;margin-top:10px;background:var(--badbg);color:var(--bad);border:0"><b>تنبيه:</b> هيتم استبدال كل البيانات الحالية بالنسخة دي. مش هتقدر ترجع للي كان موجود إلا لو كنت واخد نسخة منه.</div>
  <button class="dng" data-act="bkApply" data-args="${AJ([])}">استبدل البيانات بالنسخة دي</button><button class="sec" style="width:100%" data-act="clearPendingBk" data-args="${AJ([])}">إلغاء</button>`);
}
function bkApply(){
  const d=pendingBk;if(!d)return;
  S.groups=d.groups;S.students=d.students;S.pay=d.pay||{};S.pays=migratePay(d);S.charges=Array.isArray(d.charges)?d.charges:[];S.moves=Array.isArray(d.moves)?d.moves:[];S.exams=d.exams||{};S.att=d.att||{};S.off=d.off||[];S.log=d.log||[];S.hw=d.hw||[];
  pendingBk=null;save();M.lastBackup=Date.now();saveM();closeM();render();toast('تم استيراد النسخة');
}

/* WhatsApp */
function waNum(p){let d=String(p||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g,'');if(!d)return'';if(d.startsWith('00'))d=d.slice(2);else if(d.startsWith('0'))d='20'+d.slice(1);else if(d.length===10&&d[0]==='1')d='20'+d;return d.length>=10&&d.length<=15?d:'bad'}
function lastAbs(s){let l='';Object.entries(S.att).forEach(([d,m])=>{if(m&&m[s.id]==='a'&&!offOf(s.gid,d)&&d>l)l=d});return l}
const remain=(s,m)=>Math.max(0,due(s,m)-paid(s,m));
function waAvail(s,k){return k==='abs'?!!lastAbs(s):k==='owe'?remain(s,S.month)>0:k==='grade'?exs(s).length>0:true}
function waMsg(s,k){
  const g=(G(s.gid)||{}).name||'',t=ymd(new Date());
  let m='السلام عليكم ورحمة الله،\nولي أمر الطالب '+s.name+(g?' ('+g+')':'')+'\n';
  if(k==='abs'){const today=S.att[t]&&S.att[t][s.id]==='a',la=lastAbs(s);m+=today?'نعرّف حضرتك إن الطالب غاب النهاردة ('+fmtD(t)+').':'نعرّف حضرتك إن آخر غياب للطالب كان بتاريخ '+fmtD(la)+'.';m+='\nإجمالي أيام الغياب: '+attStats(s).a+'.\nبرجاء التواصل معنا لمعرفة سبب الغياب.'}
  else if(k==='owe'){const chs=S.charges.filter(c=>c.sid===s.id&&String(c.d).slice(0,7)===S.month);m+='المتبقي على الطالب من مصروفات شهر '+ML[+S.month.slice(5)-1]+' '+S.month.slice(0,4)+': '+n(remain(s,S.month))+' جنيه.';
    if(chs.length)m+='\nمنها مصاريف إضافية: '+chs.map(c=>c.t+' '+n(c.a)).join('، ')+'.';
    m+='\nبرجاء السداد في أقرب وقت.'}
  else if(k==='grade'){
    const e=exs(s),av=avg(s),le=e[e.length-1];
    m+='نتيجة الطالب في الامتحانات:\n';
    if(le)m+='- آخر امتحان ('+fmtD(le.d)+'): '+le.s+' من '+le.m+' ('+pc(le)+'%)\n';
    m+=av==null?'- المتوسط العام: لسه مفيش نتائج كفاية':'- المتوسط العام: '+av+'% (المستوى: '+lvl(av)[0]+')';
    const e2=e.slice(-3);if(e2.length>1)m+='\n- آخر '+e2.length+' امتحانات: '+e2.map(x=>pc(x)+'%').join('، ');
    m+='\nبرجاء متابعة الطالب في البيت، وأي استفسار أنا موجود.';
  }
  else{const a=attStats(s),av=avg(s),e=exs(s),le=e[e.length-1];m+='تقرير سريع عن الطالب:\n'+(a.pct==null?'- الحضور: لسه مفيش حضور مسجل':'- الحضور: حضر '+a.p+' يوم، غاب '+a.a+' (نسبة الحضور '+a.pct+'%)')+'\n'+(av==null?'- الدرجات: لسه مفيش نتائج امتحانات':'- متوسط الدرجات: '+av+'% (المستوى: '+lvl(av)[0]+')'+(le?'\n- آخر امتحان: '+le.s+' من '+le.m:''))+hwLine(s)+pkgLine(s)+(remain(s,S.month)>0?'\n- متبقي عليه من شهر '+mlabel(S.month)+': '+n(remain(s,S.month))+' جنيه':'')}
  return m+'\nشكرًا لحضرتك.'
}
const waLink=(s,k)=>'https://wa.me/'+waNum(waRaw(s))+'?text='+encodeURIComponent(waMsg(s,k));
const WAI='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 3a7 7 0 1 1-3.6 13l-.4-.2-2.400.6.600-2.300-.3-.4A7 7 0 0 1 12 5z" fill-rule="evenodd"/><path d="M9 8.500c.3-.5.8-.5 1 0l.6 1.400c.1.300 0 .500-.2.700l-.4.400c.5 1 1.300 1.700 2.300 2.200l.5-.5c.2-.2.400-.2.700-.1l1.300.6c.4.200.4.700 0 1.200-.6.600-1.400.8-2.300.5C10.400 14 8.400 12 8 10c-.1-.7.300-1.400 1-2z"/></svg>';
function waBadNum(s){const x=waNum(waRaw(s));return x===''?'مفيش رقم':x==='bad'?'رقم غير صالح':''}
function waSection(s){
  const bad=waBadNum(s);
  const ks=[['abs','غياب','مفيش غياب'],['owe','متبقي فلوس','مفيش متبقي'],['grade','درجات','مفيش درجات'],['rep','تقرير قصير','']];
  const btns=bad?`<span class="wa off">${bad}</span>`:ks.map(([k,l,no])=>waAvail(s,k)?`<a class="wa" data-k="${k}" href="${waLink(s,k)}" target="_blank" rel="noopener">${WAI}${l}</a>`:`<span class="wa off">${no}</span>`).join('');
  return `<h4>واتساب لولي الأمر</h4><div class="wabox">${btns}</div><div class="mut" style="font-size:12px;margin-top:6px">الرسالة بتفتح في واتساب جاهزة، وتقدر تعدّلها قبل الإرسال.</div>`;
}
function waSmart(s){
  const bad=waBadNum(s);if(bad)return `<span class="wasm off">${bad}</span>`;
  const t=ymd(new Date()),k=(S.att[t]&&S.att[t][s.id]==='a')?'abs':remain(s,S.month)>0?'owe':'rep';
  return `<a class="wasm" data-k="${k}" href="${waLink(s,k)}" target="_blank" rel="noopener" data-act="stopEv" data-args="${AJ(['@@el','@@event'])}">${WAI}واتساب</a>`;
}
const _payModal=payModal;payModal=function(id){_payModal(id);const s=S.students.find(x=>x.id===id);if(s)$('#sheet').insertAdjacentHTML('beforeend',waSection(s))};
const _evalModal=evalModal;evalModal=function(id){_evalModal(id);const s=S.students.find(x=>x.id===id);if(s)$('#sheet').insertAdjacentHTML('beforeend',waSection(s))};

/* ===== v4: homework, image report, class reminders ===== */
SEC.push(['w','الواجبات','book','#7B4FD6','linear-gradient(160deg,#f0eaff,#e2d8fb)']);
TT.w='الواجبات';
IC.book=c=>`<svg viewBox="0 0 48 48"><path d="M6 10c6-3 12-3 18 1v29c-6-4-12-4-18-1z" fill="${c}"/><path d="M42 10c-6-3-12-3-18 1v29c6-4 12-4 18-1z" fill="${c}" opacity=".7"/></svg>`;
AI.hw=['#E3DAFB',IC.book('#7B4FD6')];
const t12=t=>{const[h,m]=String(t).split(':').map(Number);return ((h%12)||12)+':'+String(m).padStart(2,'0')+(h<12?' ص':' م')};
const DN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],DORD=[6,0,1,2,3,4,5];
function schedTxt(g){return g.sched&&g.sched.days&&g.sched.days.length?g.sched.days.slice().sort((a,b)=>DORD.indexOf(a)-DORD.indexOf(b)).map(d=>DN[d]).join(' و')+' الساعة '+t12(g.sched.time):''}

/* homework */
function hwStat(s){const t=ymd(new Date());const rel=S.hw.filter(h=>h.gid===s.gid&&(h.d<=t||(h.sub||{})[s.id]));const done=rel.filter(h=>(h.sub||{})[s.id]);return{n:rel.length,d:done.length,miss:rel.filter(h=>!(h.sub||{})[s.id])}}
function hwLine(s){const h=hwStat(s);if(!h.n)return'';return '\n- الواجبات: سلّم '+h.d+' من '+h.n+(h.miss.length?' (لم يسلّم: '+h.miss.slice(0,3).map(x=>x.title).join('، ')+')':'')}
function viewW(){
  if(!S.groups.length)return `<div class="empty">ابدأ بإضافة مجموعة وطلاب، وبعدها سجّل الواجبات هنا.</div>`;
  if(!S.wg||!G(S.wg))S.wg=S.groups[0].id;
  const g=G(S.wg),n0=inG(g).length,list=S.hw.filter(h=>h.gid===g.id).sort((a,b)=>a.d<b.d?1:-1);
  const gopts=S.groups.map(x=>`<option value="${x.id}" ${x.id===g.id?'selected':''}>${esc(x.name)}</option>`).join('');
  const rows=list.map(h=>{const d=inG(g).filter(s=>(h.sub||{})[s.id]).length;const c=n0&&d>=n0?'c-ok':d?'c-part':'c-no';return `<button class="row" data-act="hwModal" data-args="${AJ([h.id])}"><span class="nm">${esc(h.title)}<div class="mut" style="font-size:12px">تاريخ التسليم ${fmtD(h.d)}</div></span><span class="chip ${c}">${d} / ${n0}</span></button>`}).join('');
  return `<section class="card" style="padding:12px 14px"><label style="margin-top:0">المجموعة</label><select data-act="pickHwGroup" data-args="${AJ(['@@value'])}" data-on="change">${gopts}</select>
  <label>عنوان الواجب</label><input id="ht" placeholder="مثال: حل تمارين الوحدة الثالثة">
  <label>تاريخ التسليم</label><input id="hd" type="date" value="${ymd(new Date())}">
  <button class="pri" data-act="addHw" data-args="${AJ([])}">إضافة الواجب</button></section>
  <h4>واجبات المجموعة</h4><section class="card">${rows||'<div class="row mut" style="border:0">لسه مفيش واجبات للمجموعة دي</div>'}</section>`;
}
function addHw(){const t=$('#ht').value.trim();if(!t){$('#ht').focus();return}S.hw.push({id:uid(),gid:S.wg,title:t,d:$('#hd').value||ymd(new Date()),sub:{}});log('hw','تم إضافة واجب: '+t);save();render();toast('تم إضافة الواجب')}
function hwModal(id){
  const h=S.hw.find(x=>x.id===id);if(!h)return;const st=inG(G(h.gid)).sort((a,b)=>a.name.localeCompare(b.name,'ar'));h.sub=h.sub||{};
  const d=st.filter(s=>h.sub[s.id]).length;
  openM(`<h3>${esc(h.title)}</h3><div class="mut">${esc((G(h.gid)||{}).name)}، تاريخ التسليم ${fmtD(h.d)}</div><div class="mut" style="margin:10px 0 4px">سلّم ${d} من ${st.length}</div>
  ${st.map(s=>{const v=h.sub[s.id];return `<div class="sl" style="gap:6px"><span>${esc(s.name)}</span><span class="seg"><button class="${v?'on p':''}" data-act="hwSet" data-args="${AJ([id,s.id,1])}">سلّم</button><button class="${v?'':'on a'}" data-act="hwSet" data-args="${AJ([id,s.id,0])}">لم يسلّم</button></span></div>`}).join('')||'<div class="mut">مفيش طلاب في المجموعة دي</div>'}
  <button class="sec" style="width:100%" data-act="hwAll" data-args="${AJ([id])}">الكل سلّم</button>
  <button class="dng" data-act="hwDel" data-args="${AJ(['@@el',id])}">حذف الواجب</button><button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">تم</button>`);
}
function hwSet(id,sid,v){const h=S.hw.find(x=>x.id===id);if(v)h.sub[sid]=1;else delete h.sub[sid];save();hwModal(id);render()}
function hwAll(id){const h=S.hw.find(x=>x.id===id);inG(G(h.gid)).forEach(s=>h.sub[s.id]=1);save();hwModal(id);render()}
function hwDel(b,id){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغط تاني للتأكيد';return}S.hw=S.hw.filter(x=>x.id!==id);save();closeM();render()}
function hwBox(s){const h=hwStat(s);if(!h.n)return'';return `<div class="card" style="padding:10px 14px;margin:10px 0"><div class="sl" style="border:0;padding:0"><b>الواجبات</b><span class="chip ${h.miss.length?'c-no':'c-ok'}">سلّم ${h.d} من ${h.n}</span></div>${h.miss.length?`<div class="mut">لم يسلّم: ${h.miss.slice(0,4).map(x=>esc(x.title)).join('، ')}</div>`:''}</div>`}

/* image report */
const loadImg=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
async function repCanvas(s){
  const W=1080,H=1710,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  const F=(w,px)=>`${w} ${px}px "Segoe UI",Tahoma,Arial,sans-serif`;c.direction='rtl';
  c.fillStyle='#EEF3FA';c.fillRect(0,0,W,H);
  const gr=c.createLinearGradient(0,0,W,300);gr.addColorStop(0,'#0A1F52');gr.addColorStop(1,'#133A86');c.fillStyle=gr;
  c.beginPath();c.moveTo(0,0);c.lineTo(W,0);c.lineTo(W,250);c.arcTo(W,320,W-70,320,70);c.lineTo(70,320);c.arcTo(0,320,0,250,70);c.closePath();c.fill();
  try{const im=await loadImg(LOGO);c.save();rrect(c,W-210,46,150,150,36);c.clip();c.drawImage(im,W-210,46,150,150);c.restore();c.strokeStyle='#F2B01E';c.lineWidth=5;rrect(c,W-210,46,150,150,36);c.stroke()}catch(e){}
  c.textAlign='right';c.fillStyle='#fff';c.font=F('800',72);c.fillText('طلابي',W-240,120);c.fillStyle='#F5C242';c.font=F('700',34);c.fillText('تقرير الطالب',W-240,176);
  // name card
  c.fillStyle='#fff';c.shadowColor='rgba(14,42,99,.15)';c.shadowBlur=24;c.shadowOffsetY=8;rrect(c,50,250,W-100,170,32);c.fill();c.shadowColor='transparent';
  c.fillStyle='#14213D';c.font=F('800',56);c.fillText(s.name,W-90,330,W-180);
  c.fillStyle='#6B7690';c.font=F('600',32);c.fillText(((G(s.gid)||{}).name||'')+'، '+mlabel(S.month),W-90,386,W-180);
  const card=(y,h,title,col)=>{c.fillStyle='#fff';c.shadowColor='rgba(14,42,99,.08)';c.shadowBlur=16;c.shadowOffsetY=4;rrect(c,50,y,W-100,h,28);c.fill();c.shadowColor='transparent';c.fillStyle=col;rrect(c,W-62,y+28,8,48,4);c.fill();c.fillStyle='#14213D';c.font=F('800',38);c.textAlign='right';c.fillText(title,W-90,y+68)};
  const row=(lab,val,y,col)=>{c.textAlign='right';c.fillStyle='#6B7690';c.font=F('600',32);c.fillText(lab,W-90,y);c.textAlign='left';c.fillStyle=col||'#14213D';c.font=F('800',34);c.fillText(val,90,y)};
  const bar=(y,pct,col)=>{c.fillStyle='#E1E7F1';rrect(c,90,y,W-180,16,8);c.fill();if(pct>0){c.fillStyle=col;rrect(c,W-90-(W-180)*Math.min(100,pct)/100,y,(W-180)*Math.min(100,pct)/100,16,8);c.fill()}};
  // attendance
  const a=attStats(s),al=attLvl(a.pct);let y=450;card(y,230,'الحضور','#1F9D63');
  row('نسبة الحضور',a.pct==null?'لا يوجد':a.pct+'%  ('+al[0]+')',y+120,a.pct==null?'#6B7690':a.pct>=75?'#1B7F52':'#B93A30');bar(y+140,a.pct||0,'#1F9D63');
  row('حضر / غاب / بعذر',a.p+' / '+a.a+' / '+a.e,y+205);
  // grades
  y+=250;const av=avg(s),ex=exs(s),le=ex[ex.length-1],lv=lvl(av);card(y,260,'الدرجات','#D6342C');
  row('متوسط الامتحانات',av==null?'لا يوجد':av+'%  ('+lv[0]+')',y+120,av==null?'#6B7690':av>=60?'#1B7F52':'#B93A30');bar(y+140,av||0,'#D6342C');
  row('آخر امتحان',le?le.s+' من '+le.m+' ('+fmtD(le.d)+')':'لا يوجد',y+205);
  // fees
  y+=280;const d=due(s,S.month),p=paid(s,S.month),r=Math.max(0,d-p);const pb=pkgBal(s);card(y,pb?310:250,'المصروفات','#E8820C');
  row('المطلوب',n(d)+' جنيه',y+115);row('المدفوع',n(p)+' جنيه',y+170);row('المتبقي',r>0?n(r)+' جنيه':(d>0||p>0?'مدفوع بالكامل':'—'),y+225,r>0?'#B93A30':(d>0||p>0?'#1B7F52':'#6B7690'));if(pb)row('رصيد الحصص',pb.left>0?'متبقي '+pb.left+' من '+pb.n:'خلصت الباقة',y+280,pb.left>0?'#14213D':'#B93A30');
  // homework
  y+=pb?330:270;const h=hwStat(s),mm=h.miss.slice(0,3);card(y,h.n?(mm.length?290:220):170,'الواجبات','#7B4FD6');
  if(!h.n)row('الواجبات','لا توجد واجبات',y+125);
  else{row('سلّم',h.d+' من '+h.n,y+120,h.miss.length?'#8A5E00':'#1B7F52');bar(y+140,h.n?h.d/h.n*100:0,'#7B4FD6');if(mm.length){c.textAlign='right';c.fillStyle='#B93A30';c.font=F('700',30);c.fillText('لم يسلّم: '+mm.map(x=>x.title).join('، '),W-90,y+215,W-180)}}
  c.textAlign='center';c.fillStyle='#6B7690';c.font=F('600',28);c.fillText('طلابي · '+fmtD(ymd(new Date())),W/2,H-40);
  return cv;
}
let repBlob=null,repName='';
async function repModal(id){
  const s=S.students.find(x=>x.id===id);if(!s)return;
  openM('<div class="empty">بجهز التقرير...</div>');
  try{const cv=await repCanvas(s);repBlob=await new Promise(r=>cv.toBlob(r,'image/png'));repName=('تقرير-'+s.name+'-'+ymd(new Date())+'.png').replace(/[\\/:*?"<>|\s]+/g,'-');
    const can=!!(navigator.canShare&&navigator.canShare({files:[new File([repBlob],repName,{type:'image/png'})]}));
    openM(`<h3>تقرير ${esc(s.name)}</h3><img id="repimg" src="${cv.toDataURL('image/png')}" alt="" style="width:100%;border-radius:12px;border:1px solid var(--line)">
    <div class="two">${can?`<button class="pri" data-act="repShare" data-args="${AJ([])}">مشاركة</button>`:''}<button class="${can?'sec':'pri'}" data-act="repSave" data-args="${AJ([])}">تنزيل الصورة</button></div>
    <button class="sec" style="width:100%" data-act="payModal" data-args="${AJ([id])}">رجوع</button>`)
  }catch(e){openM('<div class="empty">معرفتش أعمل التقرير.</div><button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">إغلاق</button>')}
}
function repSave(){if(!repBlob)return;const u=URL.createObjectURL(repBlob),a=document.createElement('a');a.href=u;a.download=repName;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('تم تنزيل الصورة')}
async function repShare(){if(!repBlob)return;try{await navigator.share({files:[new File([repBlob],repName,{type:'image/png'})],title:'تقرير الطالب'})}catch(e){if(e&&e.name!=='AbortError')repSave()}}

/* ===== v11.3: إشعارات حقيقية (Web Push) — بتوصل والتطبيق مقفول ===== */
const VAPID_PUBLIC='BPlwcECyx429aMNQCLxZCdpc7kW9EPW3t6XoIGIRbAIZgrYAQhEdB0DuNqM6w3vTL_FY3Q6wsCM57XhH_e3wYxQ';
/* v11.9.13: تشخيص أوضح للإشعارات — على الآيفون البوش مبيشتغلش غير بعد «إضافة للشاشة الرئيسية»،
   وأي فشل بيظهر برسالة مفهومة بدل كود المتصفح. */
function pushIsIOS(){try{return /iPad|iPhone|iPod/.test(navigator.userAgent||'')||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}catch(e){return false}}
function pushStandalone(){try{return !!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}catch(e){return false}}
function pushWhy(e){const m=String((e&&e.message)||e||'');
  if(/permission denied|NotAllowed/i.test(m))return 'المتصفح رفض إذن الإشعارات';
  if(/push service|Registration failed/i.test(m))return 'المتصفح مش قادر يسجّل مع خدمة الإشعارات';
  if(/NO_TOKEN_FOR_UID|USER_NOT_FOUND|NO_AUTH/i.test(m))return 'جلسة الحساب محتاجة تسجيل دخول تاني';
  if(/AbortError/i.test(m))return 'الإذن اتلغى';
  return (m.slice(0,80)||'خطأ غير معروف')}
function b64ToU8(s){var p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/')),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
async function pushTokenFor(kind){if(kind==='auth'){try{const t=await aFreshToken();if(t)return t}catch(e){}throw new Error('NO_TOKEN_FOR_UID')}if(!C.idToken)throw new Error('NO_AUTH');if(Date.now()>C.exp)await fbRefresh();if(!C.idToken)throw new Error('NO_AUTH');return C.idToken}
async function pushSave(sub){
  const ids=[];try{if(window.AUTH&&AUTH.acc&&AUTH.acc.uid)ids.push({uid:AUTH.acc.uid,kind:'auth'})}catch(e){}
  if(C.uid&&!ids.some(x=>x.uid===C.uid))ids.push({uid:C.uid,kind:'cloud'});
  if(!ids.length)return {ok:false,code:'NO_UID'};
  const codes=[];
  for(const ident of ids){
    try{
      const t=await pushTokenFor(ident.kind);
      const j=sub.toJSON();
      const id=String(j.endpoint||'').replace(/[^a-zA-Z0-9]/g,'').slice(-40);
      const du=(typeof fbUid==='function')?fbUid():((typeof C!=='undefined'&&C.uid)||ident.uid);
      const body={fields:{s:{stringValue:JSON.stringify(j)},u:{stringValue:du},ua:{stringValue:(navigator.userAgent||'').slice(0,200)},at:{timestampValue:new Date().toISOString()}}};
      const r=await fetch(fsDoc()+'users/'+encodeURIComponent(ident.uid)+'/push/'+id,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});
      if(r.ok)return {ok:true,code:'',uid:ident.uid,kind:ident.kind};
      let code='HTTP_'+r.status;try{const e=await r.json();const s=e&&e.error&&e.error.status;if(s)code=r.status+' '+s}catch(_){}
      codes.push(ident.kind+':'+code);
    }catch(e){codes.push(ident.kind+':'+((e&&e.message)||'ERR'))}
  }
  return {ok:false,code:codes.join(' | ')};
}
function pushOn(){return !!(M.push&&M.push.on)}
async function pushEnable(){
  try{
    if(pushIsIOS()&&!pushStandalone()){pushDiag('ios_not_installed');toast('على الآيفون: الإشعارات والتطبيق مقفول بتشتغل بس بعد ما تضيف التطبيق للشاشة الرئيسية (زرار المشاركة في Safari ← إضافة إلى الشاشة الرئيسية).');return}
    if(!('serviceWorker' in navigator)||!('PushManager' in window)){pushDiag('unsupported');toast('المتصفح ده مش بيدعم الإشعارات. على الآيفون لازم تضيف التطبيق على الشاشة الرئيسية الأول.');return}
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){pushDiag('perm_'+perm);toast(perm==='denied'?'الإشعارات محجوبة من إعدادات الموبايل. افتحها من: إعدادات الموبايل ← التطبيقات ← طلابي ← الإشعارات ← السماح، وبعدها اضغط «جرّب تاني».':'الإذن اتلغى — اضغط «فعّل الإشعارات» تاني واختار «السماح».');return}
    const reg=await navigator.serviceWorker.register('sw.js?v='+encodeURIComponent(typeof TALABI_VERSION!=='undefined'?TALABI_VERSION:''),{scope:'./',updateViaCache:'none'});
    await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    /* لو الاشتراك القديم اتعمل بمفتاح VAPID تاني، لازم يتلغى ويتعمل من جديد —
       الاشتراك القديم مستحيل يتوقّع بالمفتاح الحالي وكل إرسال هيرجع 403 */
    if(sub){
      const want=b64ToU8(VAPID_PUBLIC);
      let cur=null;
      try{const k=sub.options&&sub.options.applicationServerKey;if(k)cur=new Uint8Array(k)}catch(e){}
      let same=!!(cur&&cur.length===want.length);
      if(same)for(let i=0;i<want.length;i++){if(cur[i]!==want[i]){same=false;break}}
      if(!same&&cur){try{await sub.unsubscribe()}catch(e){}sub=null}
    }
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToU8(VAPID_PUBLIC)});
    let res={ok:false,code:'?'};
    for(let i=0;i<3&&!res.ok;i++){res=await pushSave(sub);if(!res.ok&&i<2)await new Promise(r=>setTimeout(r,1500*(i+1)))}
    /* v11.9.13: نتأكد إن الاشتراك اتسجل فعلًا على السيرفر قبل ما نقول «مفعّل» */
    if(res.ok&&res.uid){try{const t2=await pushTokenFor(res.kind);const sid=String(sub.toJSON().endpoint||'').replace(/[^a-zA-Z0-9]/g,'').slice(-40);const chk=await fetch(fsDoc()+'users/'+encodeURIComponent(res.uid)+'/push/'+sid+'?key='+FB.apiKey,{headers:{Authorization:'Bearer '+t2}});if(!chk.ok)res={ok:false,code:'CHK_'+chk.status}}catch(e){res={ok:false,code:'CHK_ERR'}}}
    if(!res.ok)pushDiag(res.code||'?');
    M.push=res.ok?{on:true,at:Date.now(),err:''}:{on:false,at:0,err:(res.code||'?')};saveM();
    toast(res.ok?'تم تفعيل الإشعارات — تذكير الحصص هيوصلك والتطبيق مقفول':('مش قادر أحفظ الاشتراك: '+(res.code||'?')+' — اضغط «إعادة التفعيل» تاني'));
    render();
  }catch(e){const w=pushWhy(e);pushDiag('throw_'+w);M.push={on:false,at:0,err:w};saveM();toast('مش قادر أفعّل الإشعارات: '+w);render()}
}
/* v11.9.13: إصلاح ذاتي — لو الإشعارات مفعّلة والاشتراك اتغيّر أو ضاع، بنسجله تاني في كل فتحة للتطبيق */
async function pushHeal(){
  try{
    if(!pushOn())return;
    if(!('serviceWorker' in navigator)||!('PushManager' in window))return;
    const reg=await navigator.serviceWorker.getRegistration();if(!reg)return;
    const sub=await reg.pushManager.getSubscription();if(!sub)return;
    const r=await pushSave(sub);
    if(!r.ok){M.push=Object.assign({},M.push||{},{err:(r.code||'?')});saveM()}
  }catch(e){}
}
window.pushEnable=pushEnable;
function pushPerm(){try{return ('Notification' in window)?Notification.permission:'unsupported'}catch(e){return 'unsupported'}}
/* v11.9.15: بنسجّل سبب فشل الإشعارات مرة في اليوم على حساب المدرس نفسه
   (users/{uid}/pushlog/{التاريخ}) عشان نعرف السبب الحقيقي بدل التخمين. */
function pushDiag(code){
  try{
    const day=ymd(new Date());
    (async()=>{try{
      const ids=[];try{if(window.AUTH&&AUTH.acc&&AUTH.acc.uid)ids.push({uid:AUTH.acc.uid,kind:'auth'})}catch(e){}
      if(C.uid&&!ids.some(x=>x.uid===C.uid))ids.push({uid:C.uid,kind:'cloud'});
      if(!ids.length)return;
      const ident=ids[0];
      const t=await pushTokenFor(ident.kind);
      await fetch(fsDoc()+'users/'+encodeURIComponent(ident.uid)+'/pushlog/'+day+'?key='+FB.apiKey,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({fields:{e:{stringValue:String(code||'').slice(0,120)},p:{stringValue:pushPerm()},ua:{stringValue:(navigator.userAgent||'').slice(0,200)},at:{timestampValue:new Date().toISOString()}}})});
    }catch(e){}})();
  }catch(e){}
}
function pushHTML(){
  const perm=pushPerm(),on=pushOn(),err=(M.push&&M.push.err)||'',ios=pushIsIOS()&&!pushStandalone();
  let body,btn;
  if(perm==='denied'){
    body='الإشعارات محجوبة من إعدادات الموبايل. طول ما هي محجوبة مفيش تذكير هيوصلك — لا من التطبيق ولا من السيرفر. افتحها من: إعدادات الموبايل ← التطبيقات ← طلابي ← الإشعارات ← السماح.';
    btn='<button class="pri" style="margin:0" data-act="pushEnable" data-args="[]">جرّب تاني بعد ما تسمح</button>';
  }else if(perm==='unsupported'){
    body='المتصفح ده مش بيدعم الإشعارات. حصص النهاردة ظاهرة دايمًا في الرئيسية.';
    btn='';
  }else if(on){
    body='الإشعارات مفعّلة على الجهاز ده — تذكير الحصص هيوصلك حتى والتطبيق مقفول.';
    btn='<button class="sec" style="margin:0" data-act="pushEnable" data-args="[]">إعادة التفعيل</button>';
  }else{
    body='فعّل الإشعارات عشان تذكير الحصص يوصلك حتى والتطبيق مقفول.';
    btn='<button class="pri" style="margin:0" data-act="pushEnable" data-args="[]">فعّل الإشعارات</button>';
  }
  const tip=ios?'<p class="mut" style="margin:6px 0 0;color:#B93A30">على الآيفون: الإشعارات والتطبيق مقفول بتشتغل بس بعد ما تضيف التطبيق للشاشة الرئيسية (زرار المشاركة في Safari ← إضافة إلى الشاشة الرئيسية).</p>':'';
  const bad=err?'<p class="mut" style="margin:6px 0 0;color:#B93A30">آخر محاولة: '+esc(err)+'</p>':'';
  return '<section class="card" style="padding:14px"><b>الإشعارات</b><p class="mut" style="margin:6px 0 10px">'+body+'</p>'+tip+bad+btn+'</section>';
}
/* class reminders */
function daySessions(ds){
  const wd=new Date(ds+'T12:00:00').getDay(),out=[];
  S.groups.forEach(g=>{
    if(!g.sched||!g.sched.days||!g.sched.days.length||!g.sched.time)return;
    if(S.moves.some(x=>x.gid===g.id&&x.from===ds))return;
    if(!g.sched.days.includes(wd))return;
    if(offOf(g.id,ds))return;
    out.push({g,time:g.sched.time,moved:false,d:ds});
  });
  S.moves.filter(x=>x.to===ds).forEach(x=>{const g=G(x.gid);if(!g||offOf(g.id,ds))return;out.push({g,time:x.time||(g.sched&&g.sched.time)||'16:00',moved:true,from:x.from,d:ds})});
  return out.sort((a,b)=>a.time<b.time?-1:1);
}
function todaySessions(now=new Date()){return daySessions(ymd(now))}
const notifSupported=()=>'Notification' in window;
const notifOK=()=>notifSupported()&&Notification.permission==='granted';
async function showNote(title,body,tag){const o={body,tag,icon:'icon-192.png',badge:'icon-192.png',lang:'ar',dir:'rtl',silent:false,vibrate:[300,120,300],renotify:true,requireInteraction:false,timestamp:Date.now()};try{const r=await navigator.serviceWorker.getRegistration();if(r){await r.showNotification(title,o);return true}}catch(e){}try{new Notification(title,o);return true}catch(e){return false}}
function checkReminders(now=new Date()){
  if(M.remind===false||!notifOK())return 0;const t=ymd(now);let c=0;M.sent=(M.sent||[]).filter(k=>k.startsWith(t));
  todaySessions(now).forEach(({g,time})=>{const[h,m]=time.split(':').map(Number),st=new Date(now);st.setHours(h,m,0,0);const diff=(st-now)/60000,key=t+'|'+g.id+'|'+time;
    if(diff>0&&diff<=15&&!M.sent.includes(key)){M.sent.push(key);c++;showNote('تذكير بالحصة: '+g.name,'الحصة الساعة '+t12(time)+' (بعد '+Math.ceil(diff)+' دقيقة)','talabi-'+key)}});
  if(c)saveM();return c;
}
function remindHTML(){
  const head='<b>تذكير الحصص</b>',noSch=S.groups.length&&!S.groups.some(g=>g.sched&&g.sched.days&&g.sched.days.length);
  const hint=noSch?'<p class="mut">حدد أيام وموعد الحصة من «تعديل» المجموعة عشان يوصلك التذكير.</p>':'';
  const lim='<p class="mut" style="margin:8px 0 0">التذكير بيوصل قبل الحصة بربع ساعة، وبيشتغل لما التطبيق يكون مفتوح أو شغال في الخلفية. لو الموبايل قفل التطبيق خالص ممكن التذكير مايوصلش، علشان كده حصص النهاردة ظاهرة دايمًا في الرئيسية.</p>';
  if(!notifSupported())return head+'<p class="mut">المتصفح ده مش بيدعم الإشعارات. هتلاقي حصص النهاردة في الصفحة الرئيسية.</p>'+hint;
  const p=Notification.permission;
  if(p==='denied')return head+'<p class="mut">الإشعارات مقفولة للتطبيق ده. فعّلها من إعدادات المتصفح للموقع (القفل جنب العنوان ← الإشعارات ← السماح). لحد وقتها هتلاقي حصص النهاردة في الصفحة الرئيسية.</p><button class="sec" style="width:100%;margin-top:8px" data-act="remindTest" data-args="${AJ([])}">جرّب إشعار دلوقتي</button>'+hint;
  if(p!=='granted')return head+'<p class="mut" style="margin:6px 0 0">فعّل الإشعارات عشان يجيلك تنبيه قبل كل حصة. هيظهر طلب إذن من المتصفح.</p><button class="pri" data-act="remindEnable" data-args="${AJ([])}">تفعيل التذكير</button><button class="sec" style="width:100%;margin-top:8px" data-act="remindTest" data-args="${AJ([])}">جرّب إشعار دلوقتي</button>'+hint+lim;
  const on=M.remind!==false;
  return head+`<p class="mut" style="margin:6px 0 0">${on?'التذكير شغّال: إشعار قبل كل حصة بربع ساعة.':'التذكير موقوف.'}</p><div class="two"><button class="sec" data-act="remindToggle" data-args="${AJ([])}">${on?'إيقاف التذكير':'تشغيل التذكير'}</button><button class="sec" data-act="remindTest" data-args="${AJ([])}">جرّب إشعار</button></div>`+hint+lim;
}
function remindEnable(){Notification.requestPermission().then(p=>{if(p==='granted'){M.remind=true;saveM();toast('تم تفعيل التذكير');checkReminders()}render()})}
function remindToggle(){M.remind=M.remind===false;saveM();render()}
async function remindTest(){
  if(!notifSupported()){toast('المتصفح ده مش بيدعم الإشعارات');return}
  try{if(Notification.permission!=='granted'){const p=await Notification.requestPermission();if(p!=='granted'){toast('الإشعارات مقفولة. فعّلها من إعدادات المتصفح');render();return}M.remind=true;saveM()}}catch(e){}
  const ok=await showNote('طلابي','ده إشعار تجريبي. لو سمعت الصوت يبقى الإشعارات شغالة بصوت.','talabi-test');
  toast(ok?'اتبعت إشعار تجريبي':'مقدرتش أبعت إشعار');render();
}
setInterval(checkReminders,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkReminders()});window.addEventListener('focus',()=>checkReminders());

/* wrap student cards: add homework box + image report button */
const _waSection=waSection;waSection=function(s){return hwBox(s)+_waSection(s)+`<button class="sec" style="width:100%;margin-top:8px" data-act="repModal" data-args="${AJ([s.id])}">تقرير صورة (PNG)</button>`};

/* ===== v5: guardian phone, packages, today screen, repeated absence ===== */
const waRaw=s=>String(s.gphone||'').trim()?s.gphone:s.phone;
const absMonth=(s,m)=>Object.entries(S.att).filter(([d,x])=>d.startsWith(m)&&x&&x[s.id]==='a'&&!offOf(s.gid,d)).length;
const curPkg=s=>s.pkgs&&s.pkgs.length?s.pkgs[s.pkgs.length-1]:null;
function pkgBal(s){const p=curPkg(s);if(!p)return null;let u=0;Object.entries(S.att).forEach(([d,m])=>{if(d>=p.from&&m&&m[s.id]==='p'&&!offOf(s.gid,d))u++});return{n:p.n,price:p.price,from:p.from,used:u,left:p.n-u}}
function pkgLine(s){const b=pkgBal(s);if(!b)return'';return '\n- رصيد الحصص: '+(b.left>0?'متبقي '+b.left+' من '+b.n+' حصة':'خلصت الباقة ('+b.n+' حصة)')}
function pkgBox(s){const b=pkgBal(s);if(!b)return'';const c=b.left<=0?['c-no','خلصت']:b.left===1?['c-part','متبقي حصة']:['c-ok','متبقي '+b.left+' من '+b.n];
  return `<div class="card" style="padding:10px 14px;margin:10px 0"><div class="sl" style="border:0;padding:0"><b>باقة الحصص</b><span class="chip ${c[0]}">${c[1]}</span></div><div class="mut">${b.n} حصة بـ ${n(b.price)} جنيه، بدأت ${fmtD(b.from)}. اتحضر ${b.used}.</div>${b.left<=0?'<div class="neg" style="font-size:13.5px;margin-top:4px">الباقة خلصت. جدد الباقة عشان الرصيد يرجع.</div>':''}<button class="sec" style="margin-top:8px;width:100%" data-act="pkgForm" data-args="${AJ([s.id])}">تجديد أو إلغاء الباقة</button></div>`}
function pkgForm(id){
  const s=S.students.find(x=>x.id===id),c=curPkg(s);
  openM(`<h3>باقة حصص: ${esc(s.name)}</h3><div class="mut">${c?'الباقة الحالية: '+c.n+' حصة بـ '+n(c.price)+' جنيه. تجديدها بيبدأ باقة جديدة من النهاردة.':'من غير باقة الطالب على النظام الشهري. ابدأ باقة عشان الرصيد ينقص مع كل حضور.'}</div>
  <label>عدد الحصص</label><input id="pkn" type="number" inputmode="numeric" min="1" value="${c?c.n:8}">
  <label>سعر الباقة (جنيه)</label><input id="pkp" type="number" inputmode="numeric" min="0" value="${c?c.price:''}">
  <div id="pke" class="neg" style="min-height:20px"></div>
  <button class="pri" data-act="pkgSave" data-args="${AJ([id])}">${c?'تجديد الباقة':'ابدأ الباقة'}</button>
  ${c?`<button class="dng" data-act="pkgOff" data-args="${AJ(['@@el',id])}">إلغاء الباقة والرجوع للنظام الشهري</button>`:''}<button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">إغلاق</button>`);
}
function pkgSave(id){const s=S.students.find(x=>x.id===id),k=Math.floor(Number($('#pkn').value)||0),p=Math.max(0,Number($('#pkp').value)||0);if(k<1){$('#pke').textContent='اكتب عدد الحصص';return}
  s.pkgs=s.pkgs||[];s.pkgs.push({n:k,price:p,from:ymd(new Date())});log('pay','تم تسجيل باقة '+k+' حصة للطالب: '+s.name,'pkg|'+id+'|'+ymd(new Date()));save();closeM();render();toast('تم تسجيل الباقة')}
function pkgOff(b,id){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغط تاني للتأكيد';return}const s=S.students.find(x=>x.id===id);delete s.pkgs;save();closeM();render();toast('رجع للنظام الشهري')}


/* ===== v7.14: first-use steps + today board ===== */
function onbState(){if(!M.onb){M.onb={hide:S.students.length>0};saveM()}const o=M.onb;const st=S.students.length>0,at=Object.keys(S.att||{}).some(d=>Object.keys(S.att[d]||{}).length>0),wa=!!o.wa;return{st,at,wa,hide:!!o.hide,n:(st?1:0)+(at?1:0)+(wa?1:0)}}
function onbCard(){
  const o=onbState();if(o.hide||o.n>=3)return '';
  const step=(i,done,lock,t,sub,act,args)=>`<button class="ostep${done?' done':''}${lock?' lock':''}" ${lock?'disabled':`data-act="${act}" data-args="${AJ(args||[])}"`}><span class="on_">${done?'✓':i}</span><span class="t">${t}<small>${sub}</small></span></button>`;
  return `<section class="onb"><div class="oh"><span>ابدأ في ٣ خطوات</span><button data-act="onbHide" data-args="${AJ([])}">إخفاء</button></div><div class="op"><i style="width:${Math.round(o.n/3*100)}%"></i></div>
  ${step(1,o.st,false,'أضف مجموعتك وطلابك',o.st?'تمام، فيه '+S.students.length+' طالب':'من قسم المجموعات والطلاب','setTab',['m'])}
  ${step(2,o.at,!o.st,'سجّل أول حضور','افتح قسم الحضور واختار الحاضرين','setTab',['h'])}
  ${step(3,o.wa,!o.at,'ابعت أول تذكير لولي أمر','افتح التنبيهات وابعت رسالة واتساب لولي الأمر','onbWa',[])}</section>`;
}
function onbHide(){M.onb=Object.assign(M.onb||{},{hide:true});saveM();render()}
function onbWa(){M.onb=Object.assign(M.onb||{},{wa:true});saveM();setTab('n')}
/* today card */
function todayCard(){
  const t=ymd(new Date()),lim=4;
  const ses=todaySessions(),abs=S.students.filter(s=>(S.att[t]||{})[s.id]==='a');
  const sec=(title,items,more,tab)=>items.length?`<div class="tsec"><b>${title}</b>${items.slice(0,lim).join('')}${items.length>lim?`<button class="trow mut" data-act="setTab" data-args="${AJ([tab])}">و ${items.length-lim} كمان</button>`:''}</div>`:'';
  const row=(act,args,name,sub,chip)=>`<button class="trow" data-act="${act}" data-args="${AJ(args)}"><span class="nm">${esc(name)}${sub?`<div class="mut" style="font-size:12px">${sub}</div>`:''}</span>${chip||''}</button>`;
  const now=new Date(),mins=now.getHours()*60+now.getMinutes();
  const soon=ses.map(x=>{const[h,m]=x.time.split(':').map(Number);return {x,left:h*60+m-mins}}).filter(o=>o.left>=-15&&o.left<=60);
  const soonHTML=soon.length?`<div class="soonbar">${soon.map(o=>`<button data-seq="${AJ([["setAttTab",[o.x.g.id,t]]])}">${o.left<=0?'حصة '+esc(o.x.g.name)+' دلوقتي':'حصة '+esc(o.x.g.name)+' بعد '+o.left+' دقيقة'}</button>`).join('')}</div>`:'';
  let h=soonHTML+sec('حصص النهاردة',ses.map(x=>row('setAttTab',[x.g.id,t],x.g.name,inG(x.g).length+' طالب',`<span class="chip c-part">${t12(x.time)}</span>`)),0,'h')
   +sec('الغايبين النهاردة',abs.map(s=>row('evalModal',[s.id],s.name,gnm(s),'<span class="chip c-no">غايب</span>')),0,'h');
  const F0=followData(),owe=F0.owe.length;
  const tiles=`<div class="tb3"><button class="${ses.length?'':'zero'}" data-act="setTab" data-args="${AJ(['v'])}"><b>${n(ses.length)}</b><span>حصص النهاردة</span></button><button class="${owe?'hot':'zero'}" data-act="setTab" data-args="${AJ(['n'])}"><b>${n(owe)}</b><span>عليهم فلوس</span></button><button class="${abs.length?'hot':'zero'}" data-act="setTab" data-args="${AJ(['h'])}"><b>${n(abs.length)}</b><span>غايبين النهاردة</span></button></div>`;
  return `<section class="tcard"><div class="th">النهاردة، ${fmtD(t)}</div>${S.students.length?tiles:''}${h||'<div class="mut" style="padding:6px 0 4px">مفيش حاجة النهاردة.</div>'}</section>`;
}
/* hook payModal / evalModal with package box */
const _pm2=payModal;payModal=function(id){_pm2(id);const s=S.students.find(x=>x.id===id),b=pkgBox(s||{});if(!s||!b)return;const h=Array.from(document.querySelectorAll('#sheet h4')).find(x=>x.textContent.indexOf('كشف حساب')>=0);if(h)h.insertAdjacentHTML('beforebegin',b);else $('#sheet').insertAdjacentHTML('beforeend',b)};
const _em2=evalModal;evalModal=function(id){_em2(id);const s=S.students.find(x=>x.id===id),b=pkgBox(s||{});if(!s||!b)return;const h=Array.from(document.querySelectorAll('#sheet h4')).find(x=>x.textContent.indexOf('واتساب')>=0);if(h)h.insertAdjacentHTML('beforebegin',b)};

/* ===== v7.2: متابعة ===== */
function consecAbs(s){
  const days=Object.keys(S.att).filter(d=>{const m=S.att[d];return m&&m[s.id]&&!offOf(s.gid,d)}).sort();
  let c=0;for(let i=days.length-1;i>=0;i--){if(S.att[days[i]][s.id]==='a')c++;else break}
  return c;
}
function followData(){
  const cm=ym(new Date());
  const act=S.students.filter(s=>!s.paused);
  const abs=act.map(s=>({s,c:consecAbs(s)})).filter(x=>x.c>=2).sort((a,b)=>b.c-a.c);
  const owe=act.filter(s=>s.start<=cm&&remain(s,cm)>0).map(s=>({s,r:remain(s,cm)})).sort((a,b)=>b.r-a.r);
  const drop=act.map(s=>{const e=exs(s);if(e.length<2)return null;const d=pc(e[e.length-1])-pc(e[e.length-2]);return d<=-5?{s,d:-d}:null}).filter(Boolean).sort((a,b)=>b.d-a.d);
  const hw=act.map(s=>({s,m:hwStat(s).miss.length})).filter(x=>x.m>0).sort((a,b)=>b.m-a.m);
  return {cm,abs,owe,drop,hw};
}
function followCard(){
  const F=followData(),cm=F.cm,T=total(cm),pct=T.due?Math.min(100,Math.round(T.paid/T.due*100)):0,rem=Math.max(0,T.due-T.paid);
  const row=(ic,bg,t,sub,cnt,act)=>`<button class="frow" ${cnt?`data-act="${act}" data-args="${AJ([act])}"`:'disabled'}><i class="ai" style="background:${bg}">${ic}</i><span class="fn"><b>${t}</b><small>${sub}</small></span><span class="fchip${cnt?'':' ok'}">${cnt?n(cnt):'تمام'}</span></button>`;
  const oweSum=sum(F.owe,x=>x.r);
  return `<section class="fcard"><div class="fh"><b>محتاج متابعة</b><span class="mut">${mlabel(cm)}</span></div>
  ${row(IC.cal('#2F6FD6'),'#DCE9FB','غياب متتالي','غابوا مرتين أو أكتر ورا بعض',F.abs.length,'abs')}
  ${row(IC.bag('#E8820C'),'#FFE3B8','متأخرين في الدفع','باقي عليهم '+(oweSum?n(oweSum)+' جنيه':'—'),F.owe.length,'owe')}
  ${row(IC.trophy('#E8A317'),'#FFE9A8','درجات نازلة','آخر امتحان أقل من اللي قبله',F.drop.length,'drop')}
  ${row(IC.book('#7B4FD6'),'#E3DAFB','واجبات مش مسلّمة','عندهم واجبات فاتت',F.hw.length,'hw')}
  <button class="frow fmoney" data-act="setTab" data-args="${AJ(['c'])}"><i class="ai" style="background:#E7F6EE">${IC.chk('#1B9E5A')}</i><span class="fn"><b>فلوس ${ML[+cm.slice(5)-1]}</b><small>محصّل ${n(T.paid)} من ${n(T.due)} جنيه${pct<100&&T.due?` (${pct}%)`:''}</small><div class="bar2" style="margin-top:6px"><i style="width:${pct}%"></i></div></span><span class="fchip${rem?'':' ok'}">${rem?n(rem):'مكتمل'}</span></button>
  </section>`;
}

/* ===== v7.6: كارت ولي الأمر الشهري ===== */
const mAtt=(s,m)=>{let p=0,a=0,e=0;Object.entries(S.att).forEach(([d,x])=>{if(!String(d).startsWith(m))return;if(offOf(s.gid,d))return;const v=x&&x[s.id];if(v==='p')p++;else if(v==='a')a++;else if(v==='e')e++});return{p,a,e,n:p+a+e,pct:p+a?Math.round(p/(p+a)*100):null}};
const mExams=(s,m)=>exs(s).filter(z=>String(z.d).startsWith(m));
async function monCanvas(s,m){
  const W=1080,H=1450,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
  const F=(w,px)=>`${w} ${px}px "Segoe UI",Tahoma,Arial,sans-serif`;c.direction='rtl';
  c.fillStyle='#EEF3FA';c.fillRect(0,0,W,H);
  const gr=c.createLinearGradient(0,0,W,300);gr.addColorStop(0,'#0A1F52');gr.addColorStop(1,'#133A86');c.fillStyle=gr;
  c.beginPath();c.moveTo(0,0);c.lineTo(W,0);c.lineTo(W,250);c.arcTo(W,320,W-70,320,70);c.lineTo(70,320);c.arcTo(0,320,0,250,70);c.closePath();c.fill();
  try{const im=await loadImg(LOGO);c.save();rrect(c,W-210,46,150,150,36);c.clip();c.drawImage(im,W-210,46,150,150);c.restore();c.strokeStyle='#F2B01E';c.lineWidth=5;rrect(c,W-210,46,150,150,36);c.stroke()}catch(e){}
  c.textAlign='right';c.fillStyle='#fff';c.font=F('800',72);c.fillText('طلابي',W-240,120);c.fillStyle='#F5C242';c.font=F('700',34);c.fillText('كشف شهر '+mlabel(m),W-240,176);
  c.fillStyle='#fff';c.shadowColor='rgba(14,42,99,.15)';c.shadowBlur=24;c.shadowOffsetY=8;rrect(c,50,250,W-100,150,32);c.fill();c.shadowColor='transparent';
  c.fillStyle='#14213D';c.font=F('800',54);c.textAlign='right';c.fillText(s.name,W-90,320,W-180);
  c.fillStyle='#6B7690';c.font=F('600',30);c.fillText(((G(s.gid)||{}).name||'')+'، '+mlabel(m),W-90,372,W-180);
  const card=(y,h,title,col)=>{c.fillStyle='#fff';c.shadowColor='rgba(14,42,99,.08)';c.shadowBlur=16;c.shadowOffsetY=4;rrect(c,50,y,W-100,h,28);c.fill();c.shadowColor='transparent';c.fillStyle=col;rrect(c,W-62,y+28,8,48,4);c.fill();c.fillStyle='#14213D';c.font=F('800',36);c.textAlign='right';c.fillText(title,W-90,y+66)};
  const row=(lab,val,y,col)=>{c.textAlign='right';c.fillStyle='#6B7690';c.font=F('600',30);c.fillText(lab,W-90,y);c.textAlign='left';c.fillStyle=col||'#14213D';c.font=F('800',32);c.fillText(val,90,y)};
  const bar=(y,pct,col)=>{c.fillStyle='#E1E7F1';rrect(c,90,y,W-180,16,8);c.fill();if(pct>0){c.fillStyle=col;const w=(W-180)*Math.min(100,pct)/100;rrect(c,W-90-w,y,w,16,8);c.fill()}};
  const a=mAtt(s,m),al=attLvl(a.pct);let y=430;card(y,200,'الحضور','#1F9D63');
  row('نسبة الحضور',a.pct==null?'لا يوجد تسجيل':a.pct+'%  ('+al[0]+')',y+112,a.pct==null?'#6B7690':a.pct>=75?'#1B7F52':'#B93A30');
  bar(y+132,a.pct||0,'#1F9D63');if(a.n)row('حضر '+a.p+' · غاب '+a.a+' · بعذر '+a.e,'',y+188);
  y=650;const ex=mExams(s,m),av=ex.length?Math.round(sum(ex,pc)/ex.length):null,le=ex[ex.length-1],lv=lvl(av);
  card(y,250,'الدرجات','#D6342C');
  row('امتحانات الشهر',ex.length?ex.length+' امتحان':'لا يوجد',y+110);
  if(ex.length){row('متوسط الشهر',av+'%  ('+lv[0]+')',y+160,av>=60?'#1B7F52':'#B93A30');bar(y+178,av,'#D6342C');row('آخر امتحان',le.s+' من '+le.m+' ('+fmtD(le.d)+')',y+238)}
  y=920;const chs=S.charges.filter(x=>x.sid===s.id&&String(x.d).slice(0,7)===m),d=due(s,m),p=paid(s,m),r=Math.max(0,d-p);
  const pays=S.pays.filter(x=>x.sid===s.id&&x.m===m).sort((a,b)=>a.d<b.d?-1:1);
  card(y,310,'المصروفات','#E8820C');
  row('المطلوب',n(d)+' جنيه',y+110);row('المدفوع',n(p)+' جنيه',y+160);row('المتبقي',r>0?n(r)+' جنيه':(d>0||p>0?'مدفوع بالكامل':'—'),y+210,r>0?'#B93A30':(d>0||p>0?'#1B7F52':'#6B7690'));
  let yy=y+210;
  if(chs.length){yy+=44;c.textAlign='right';c.fillStyle='#6B7690';c.font=F('600',27);c.fillText('مصاريف إضافية: '+chs.map(x=>x.t+' '+n(x.a)).join('، '),W-90,yy,W-180)}
  if(pays.length){yy+=44;c.textAlign='right';c.fillStyle='#6B7690';c.font=F('600',27);c.fillText('دفعات: '+pays.slice(-3).map(x=>n(x.a)+' ('+fmtD(x.d)+')').join('، '),W-90,yy,W-180)}
  c.textAlign='center';c.fillStyle='#6B7690';c.font=F('600',27);c.fillText('كشف شهري من تطبيق طلابي · '+fmtD(ymd(new Date())),W/2,H-46);
  return cv;
}
function pdfBytes(jpg,w,h){
  const pw=595.28,ph=Math.round(pw*h/w*100)/100;
  const enc=t=>{const a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i)&255;return a};
  const parts=[];let len=0;const offs={};const push=u=>{parts.push(u);len+=u.length};
  push(enc('%PDF-1.4\n'));
  offs[1]=len;push(enc('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));
  offs[2]=len;push(enc('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'));
  offs[3]=len;push(enc('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n'));
  offs[4]=len;push(enc('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n'));push(jpg);push(enc('\nendstream\nendobj\n'));
  const cs='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q';
  offs[5]=len;push(enc('5 0 obj\n<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream\nendobj\n'));
  const xref=len;let x='xref\n0 6\n0000000000 65535 f \n';
  for(let i=1;i<=5;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
  x+='trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';
  push(enc(x));
  const out=new Uint8Array(len);let q=0;parts.forEach(u=>{out.set(u,q);q+=u.length});
  return new Blob([out],{type:'application/pdf'});
}
let monPng=null,monPdf=null,monName='';
async function monModal(sid){
  const s=S.students.find(x=>x.id===sid);if(!s)return;
  openM('<div class="empty">بجهز الكارت...</div>');
  try{
    const m=S.month,cv=await monCanvas(s,m);
    monPng=await new Promise(r=>cv.toBlob(r,'image/png'));
    const jpg=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));
    monPdf=pdfBytes(new Uint8Array(await jpg.arrayBuffer()),cv.width,cv.height);
    monName=('كشف-'+s.name+'-'+m).replace(/[\\/:*?"<>|\s]+/g,'-');
    const f=new File([monPng],monName+'.png',{type:'image/png'});
    const can=!!(navigator.canShare&&navigator.canShare({files:[f]}));
    openM(`<h3>كارت ${esc(s.name)} — ${mlabel(m)}</h3><div class="mut">فيه حضور الشهر ودرجاته وفلوسه. ابعته لولي الأمر صورة أو PDF.</div>
    <img src="${cv.toDataURL('image/png')}" alt="" style="width:100%;border-radius:12px;border:1px solid var(--line);margin-top:8px">
    ${can?`<button class="pri" data-act="monShare" data-args="${AJ([])}">إرسال في واتساب</button>`:''}
    <div class="two"><button class="${can?'sec':'pri'}" data-act="monSavePng" data-args="${AJ([])}">تنزيل صورة</button><button class="sec" data-act="monSavePdf" data-args="${AJ([])}">تنزيل PDF</button></div>
    ${can?'':'<div class="mut" style="font-size:12px">المشاركة المباشرة مش متاحة هنا، نزّل الصورة وابعتها من واتساب.</div>'}
    <button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">رجوع</button>`);
  }catch(e){closeM();toast('مقدرتش أجهز الكارت')}
}
function dlBlob(b,name){const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
function monSavePng(){if(monPng)dlBlob(monPng,monName+'.png')}
function monSavePdf(){if(monPdf)dlBlob(monPdf,monName+'.pdf')}
async function monShare(){
  try{const f=new File([monPng],monName+'.png',{type:'image/png'});await navigator.share({files:[f],title:monName})}
  catch(e){toast('المشاركة اتلغت. تقدر تنزّل الصورة وتبعتها')}
}

/* ===== v7.7: حساب + نسخ احتياطي تلقائي على فايربيز (الباقة المجانية) ===== */
const FB={apiKey:'AIzaSyAG5M-m8NXnYgUBKrkUs0848QzK0iFqTqQ',authDomain:'talabi-app-49ab7.firebaseapp.com',projectId:'talabi-app-49ab7'}; /* ← تتعبى من إعدادات مشروع فايربيز */
const fbOn=()=>!!(FB.apiKey&&FB.projectId);
const CK='talabi-cloud-v1';
let C={email:'',uid:'',idToken:'',refresh:'',exp:0,last:0,pending:false,snooze:0};
function loadC(){try{const r=localStorage.getItem(CK);if(r)C=Object.assign(C,JSON.parse(r))}catch(e){}}
function saveC(){try{localStorage.setItem(CK,JSON.stringify(C))}catch(e){}}
function fbErr(m){const t=String(m||'');
  if(/EMAIL_EXISTS/.test(t))return 'الإيميل ده متسجل قبل كده، جرّب تسجيل الدخول.';
  if(/EMAIL_NOT_FOUND|INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|MISSING_PASSWORD/.test(t))return 'الإيميل أو كلمة السر غلط.';
  if(/WEAK_PASSWORD/.test(t))return 'كلمة السر لازم ٦ حروف على الأقل.';
  if(/INVALID_EMAIL/.test(t))return 'اكتب إيميل صح.';
  if(/TOO_MANY_ATTEMPTS/.test(t))return 'محاولات كتير، استنى شوية وجرّب تاني.';
  if(/OPERATION_NOT_ALLOWED/.test(t))return 'تسجيل الدخول بالإيميل مش مفعّل في المشروع.';
  if(/NETWORK|Failed to fetch|Load failed|HTTP 5/.test(t))return 'مفيش نت. جرّب لما النت يرجع.';
  if(/PERMISSION_DENIED|HTTP 403|Missing or insufficient permissions/i.test(t)){let lk=true;try{lk=licOk()}catch(e){}return lk?'السيرفر رفض العملية (قواعد الصلاحيات).':'التجربة خلصت أو الاشتراك انتهى — الرفع للسحابة متوقف. بياناتك على الجهاز زي ما هي، وجدّد من صفحة الاشتراك عشان الرفع يرجع.'}
  if(/IDENTITY_MISMATCH/.test(t))return 'الحساب محتاج تسجيل دخول تاني عشان نزامن بياناتك (الإعدادات ← الحساب).';
  if(/DATA_TOO_LARGE|maximum allowed size|exceeds the maximum|too large|entity too large/i.test(t))return 'البيانات كبرت عن حد السحابة (مستند واحد ليه حد أقصى). خد نسخة احتياطية من الإعدادات، وامسح الطلاب القدامى أو الصور القديمة اللي مش محتاجها، وبعدين جرّب تاني.';
  return 'حصلت مشكلة، جرّب تاني.'}
async function fbPost(url,body){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));return j}
async function fbAuth(kind,email,pass){const j=await fbPost('https://identitytoolkit.googleapis.com/v1/accounts:'+kind+'?key='+FB.apiKey,{email:email,password:pass,returnSecureToken:true});
  C.email=j.email||email;C.uid=j.localId;C.idToken=j.idToken;C.refresh=j.refreshToken;C.exp=Date.now()+(Number(j.expiresIn||3600)-60)*1000;saveC();return j}
async function fbRefresh(){if(!C.refresh)throw new Error('NO_AUTH');const j=await fbPost('https://securetoken.googleapis.com/v1/token?key='+FB.apiKey,{grant_type:'refresh_token',refresh_token:C.refresh});
  C.idToken=j.id_token;C.refresh=j.refresh_token||C.refresh;C.exp=Date.now()+(Number(j.expires_in||3600)-60)*1000;saveC()}
function fbUid(){try{if(window.AUTH&&AUTH.acc&&AUTH.acc.uid)return AUTH.acc.uid}catch(e){}return C.uid}
function tokUid(t){try{const p=JSON.parse(atob(String(t).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));return String(p.user_id||p.sub||'')}catch(e){return ''}}
async function fbToken(){let accUid='';try{if(window.AUTH&&AUTH.acc&&AUTH.acc.uid)accUid=String(AUTH.acc.uid)}catch(e){}
  if(accUid&&typeof aFreshToken==='function'){try{return await aFreshToken()}catch(e){}}
  if(!C.idToken)throw new Error('NO_AUTH');if(Date.now()>C.exp)await fbRefresh();
  /* v11.9.8: ممنوع نكتب على السيرفر بتوكن تابع لحساب تاني */
  if(accUid&&tokUid(C.idToken)&&tokUid(C.idToken)!==accUid)throw new Error('IDENTITY_MISMATCH');
  return C.idToken}
async function fbCToken(){if(!C.idToken)throw new Error('NO_AUTH');if(Date.now()>C.exp)await fbRefresh();return C.idToken}
const fbDoc=()=>'https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/users/'+encodeURIComponent(fbUid());
async function fbPush(payload){const t=await fbToken();const now=new Date().toISOString();
  try{const raw=JSON.stringify(payload||snapshot());const bytes=(new TextEncoder().encode(raw)).length;if(bytes>900000)throw new Error('DATA_TOO_LARGE')}catch(e){if(String(e&&e.message)==='DATA_TOO_LARGE')throw e}
  try{localStorage.setItem('talabi-presync-v1',JSON.stringify(snapshot()))}catch(e){}
  /* v11.9.13: بنبعت عدد الطلاب كمان عشان السيرفر يقدر يفرض حد الخطة الأساسية */
  const _pl=payload||snapshot();
  const body={fields:{data:{stringValue:JSON.stringify(_pl)},updatedAt:{timestampValue:now},email:{stringValue:C.email||''},studentsCount:{integerValue:String((_pl&&_pl.students?_pl.students.length:(S.students||[]).length))}}};
  const r=await fetch(fbDoc()+'?updateMask.fieldPaths=data&updateMask.fieldPaths=updatedAt&updateMask.fieldPaths=email&updateMask.fieldPaths=studentsCount',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error((j.error&&j.error.message)||('HTTP '+r.status))}
  C.last=Date.now();C.pending=false;saveC()}
async function fbPull(){const t=await fbToken();const r=await fetch(fbDoc(),{headers:{Authorization:'Bearer '+t}});
  if(r.status===404)return null;const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));
  const v=j.fields&&j.fields.data&&j.fields.data.stringValue;return v?JSON.parse(v):null}
/* ترحيل الحسابات القديمة: لو فيه نسخة سحابة على الحساب القديم C.uid وحساب الموبايل لسه فاضي، انسخها مرة واحدة */
async function fbMigrateLegacy(){
  try{
    if(!(window.AUTH&&AUTH.acc&&AUTH.acc.uid)||!C.uid||C.uid===AUTH.acc.uid)return false;
    const base='https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/users/';
    const tOld=await fbCToken();
    const r=await fetch(base+encodeURIComponent(C.uid),{headers:{Authorization:'Bearer '+tOld}});
    if(!r.ok)return false;
    const j=await r.json().catch(()=>({}));
    const d=j.fields&&j.fields.data&&j.fields.data.stringValue;
    if(!d)return false;
    const tNew=await fbToken();
    const cur=await fetch(fbDoc(),{headers:{Authorization:'Bearer '+tNew}});
    if(cur.ok){const cj=await cur.json().catch(()=>({}));const cd=cj.fields&&cj.fields.data&&cj.fields.data.stringValue;if(cd)return false}
    const body={fields:{data:{stringValue:d},updatedAt:{timestampValue:new Date().toISOString()},email:{stringValue:C.email||''}}};
    const w=await fetch(fbDoc()+'?updateMask.fieldPaths=data&updateMask.fieldPaths=updatedAt&updateMask.fieldPaths=email',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tNew},body:JSON.stringify(body)});
    if(w.ok){try{toast('بياناتك القديمة اتنقلت على حسابك')}catch(e){};return true}
    return false;
  }catch(e){return false}
}
let cq=null,cBusy=false,cMuteTouch=false;
/* v7.15: دمج آمن — السحابة والمحمول بيتجمعوا بدل ما واحد يمسح التاني */
function snapWeight(d){if(!d)return 0;const n=a=>Array.isArray(a)?a.length:0;
  return n(d.students)*100+n(d.groups)*20+n(d.pays)*3+n(d.charges)*3+n(d.hw)*2+n(d.off)*2+Object.keys(d.att||{}).length*2+Object.keys(d.exams||{}).length}
function mergeById(a,b){const out=[],seen={};[].concat(a||[],b||[]).forEach(x=>{if(!x||!x.id||seen[x.id])return;seen[x.id]=1;out.push(x)});return out}
function mergeSnap(local,cloud){
  const L=local||{},K=cloud||{};
  /* v11.2: دمج بالأحدث — علامة حذف لكل نوع + وقت تعديل لكل سجل.
     الحذف (دفعة/مصروف/واجب/غياب/مبلغ شهري) بيسيب علامة، فمش بيرجع بعد المزامنة. */
  const KINDS=['students','groups','pays','charges','hw'];
  const dl={};KINDS.forEach(k=>dl[k]={});dl.att={};dl.pay={};
  const take=(dst,src)=>{Object.entries(src||{}).forEach(([k,ts])=>{if(!dst[k]||String(ts)>String(dst[k]))dst[k]=ts})};
  [K.del||{},L.del||{}].forEach(src=>{KINDS.forEach(k=>take(dl[k],src[k]));take(dl.att,src.att);take(dl.pay,src.pay)});
  const UL=L.upd||{},UK=K.upd||{};
  const U={};[UL,UK].forEach(src=>{Object.entries(src).forEach(([k,ts])=>{if(!U[k]||String(ts)>String(U[k]))U[k]=ts})});
  const tsOf=(m,k,id)=>String((m||{})[k+':'+id]||'');
  /* يختار النسخة الأحدث بين الاتنين لنفس السجل */
  const pick=(k,id,aRec,bRec)=>{
    const tl=tsOf(UL,k,id),tk=tsOf(UK,k,id);
    if(aRec&&bRec)return tl>tk?aRec:(tk>tl?bRec:aRec);
    return aRec||bRec;
  };
  const dead=(k,id)=>{
    const t=dl[k][id];if(!t)return false;
    const newest=String(tsOf(UL,k,id))>String(tsOf(UK,k,id))?tsOf(UL,k,id):tsOf(UK,k,id);
    return !newest||String(t)>=String(newest);
  };
  const arrOut={};
  KINDS.forEach(k=>{
    const m={};
    (K[k]||[]).forEach(x=>{if(x&&x.id)m[x.id]=x});
    (L[k]||[]).forEach(x=>{if(x&&x.id)m[x.id]=pick(k,x.id,x,m[x.id])});
    arrOut[k]=Object.values(m).filter(x=>!dead(k,x.id));
  });
  /* الحضور: لكل (يوم، طالب) القيمة الأحدث، والغياب المحذوف بيفضل محذوف */
  const attOut={};
  const adates=new Set([...Object.keys(L.att||{}),...Object.keys(K.att||{})]);
  adates.forEach(dt=>{
    const pm=(L.att||{})[dt]||{},km=(K.att||{})[dt]||{};
    const o={};
    new Set([...Object.keys(pm),...Object.keys(km)]).forEach(sid=>{
      const id=dt+'|'+sid;
      if(dead('att',id))return;
      const v=pick('att',id,pm[sid],km[sid]);
      if(v!==undefined&&v!=='')o[sid]=v;
    });
    if(Object.keys(o).length)attOut[dt]=o;
  });
  /* المدفوع الشهري: الأحدث بيفوز، وتخفيض المبلغ مش بيرجع للأعلى */
  const payOut={};
  const psids=new Set([...Object.keys(L.pay||{}),...Object.keys(K.pay||{})]);
  psids.forEach(sid=>{
    const pm=(L.pay||{})[sid]||{},km=(K.pay||{})[sid]||{};
    const o={};
    new Set([...Object.keys(pm),...Object.keys(km)]).forEach(mo=>{
      const id=sid+'|'+mo;
      if(dead('pay',id))return;
      const v=pick('pay',id,pm[mo],km[mo]);
      const n=Number(v||0);
      if(n>0)o[mo]=n;
    });
    if(Object.keys(o).length)payOut[sid]=o;
  });
  const gone=(id)=>!!(dl.students[id]||dl.groups[id]);
  const ex={},exKeys=new Set([...Object.keys(L.exams||{}),...Object.keys(K.exams||{})]);
  exKeys.forEach(sid=>{const m={};(K.exams&&K.exams[sid]||[]).forEach(e=>{if(e&&e.d)m[e.d]=e});(L.exams&&L.exams[sid]||[]).forEach(e=>{if(e&&e.d)m[e.d]=e});
    const arr=Object.values(m).sort((x,y)=>x.d<y.d?-1:1);if(arr.length)ex[sid]=arr});
  const offm={};[].concat(K.off||[],L.off||[]).forEach(o=>{if(o&&o.d)offm[o.d+'|'+(o.g||'')]=o});
  const logm={};[].concat(K.log||[],L.log||[]).forEach(x=>{if(x)logm[(x.k||'')+'|'+(x.key||'')+'|'+(x.w||'')]=x});
  const ex2={};Object.entries(ex).forEach(function(en){if(!gone(en[0]))ex2[en[0]]=en[1]});
  const hwOut=arrOut.hw.map(function(h){if(h&&h.sub){Object.keys(h.sub).forEach(function(sid){if(gone(sid))delete h.sub[sid]})}return h}).filter(function(h){return !(h&&dl.groups[h.gid])});
  const sumA=L.sum||{},sumB=K.sum||{};
  const sumOut={through:String(sumA.through||'')>String(sumB.through||'')?(sumA.through||''):(sumB.through||sumA.through||''),pruned:Math.max(Number(sumA.pruned)||0,Number(sumB.pruned)||0)};
  return {app:'talabi',version:4,exportedAt:new Date().toISOString(),del:dl,upd:U,sum:sumOut,
    groups:arrOut.groups.filter(function(g){return !dl.groups[g.id]}),
    students:arrOut.students.filter(function(s){return !dl.students[s.id]&&!dl.groups[s.gid]}),
    pays:arrOut.pays.filter(function(x){return !gone(x.sid)}),
    charges:arrOut.charges.filter(function(x){return !gone(x.sid)}),
    moves:mergeById(L.moves,K.moves),exams:ex2,att:attOut,
    off:Object.values(offm).filter(function(o){return !gone(o.sid)}),hw:hwOut,
    log:Object.values(logm).sort((a,b)=>String(a.w||0)<String(b.w||0)?1:-1),pay:payOut};
}
function applyMerged(d){cMuteTouch=true;try{applySnap(d)}finally{cMuteTouch=false}}
function cloudAllowed(){try{if(!licOk())return (M.gate&&M.gate.trialLeft>0)||trialLeft()>0;if(licInfo().plan==='P')return true;let x={};try{x=JSON.parse(localStorage.getItem('talabi-x9-v1')||'{}')||{}}catch(e){}if(!x.cg){if(!(C.idToken||C.email))return false;x.cg=Date.now()+7*864e5;try{localStorage.setItem('talabi-x9-v1',JSON.stringify(x))}catch(e){}}return Date.now()<x.cg}catch(e){return true}}
function cloudTouch(){if(cMuteTouch)return;if(!fbOn()||!C.idToken)return;if(navigator.onLine===false){C.pending=true;saveC();return}clearTimeout(cq);cq=setTimeout(()=>cloudSync(true),2500)}
async function cloudSync(quiet){
  if(!cloudAllowed())return;
  if(!fbOn()||!C.idToken||cBusy)return;
  if(navigator.onLine===false){C.pending=true;saveC();if(!quiet)toast('مفيش نت. هنحفظ أول ما النت يرجع');return}
  cBusy=true;
  try{
    let cloud=null;try{cloud=await fbPull()}catch(e){cloud=null}
    if(cloud){
      const local=snapshot(),merged=compactSnap(mergeSnap(local,cloud));
      if(snapWeight(local)<snapWeight(cloud)){
        applyMerged(merged);
        if(!quiet)toast('النسخة السحابية أكبر، رجّعناها وضفنا عليها اللي عندك');
      }else if(!quiet)toast('اتحفظت نسخة في السحابة');
      await fbPush(merged);
    }else{await fbPush(compactSnap(snapshot()));if(!quiet)toast('اتحفظت نسخة في السحابة')}
    if(S.tab==='s')render();
  }catch(e){C.pending=true;saveC();if(!quiet)toast(fbErr(e.message))}finally{cBusy=false}}
window.addEventListener('online',()=>{if(fbOn()&&C.idToken)cloudSync(true)});
function applySnap(d){S.del=(d&&d.del)||{};S.upd=(d&&d.upd)||{};S.sum=(d&&d.sum)||{};_prevCore=null;S.groups=d.groups||[];S.students=d.students||[];S.pay=d.pay||{};S.pays=migratePay(d);S.charges=Array.isArray(d.charges)?d.charges:[];S.moves=Array.isArray(d.moves)?d.moves:[];S.exams=d.exams||{};S.att=d.att||{};S.off=d.off||[];S.log=d.log||[];S.hw=d.hw||[];save();render()}
function fbMsg(t){const m=document.getElementById('fbm');if(m)m.textContent=t}
async function cloudSignUp(b){const e=(document.getElementById('fbE').value||'').trim(),p=document.getElementById('fbP').value||'';
  if(!e||!p)return fbMsg('اكتب الإيميل وكلمة السر.');b.disabled=true;fbMsg('بنجهز الحساب...');
  try{await fbAuth('signUp',e,p);render();toast('تم إنشاء الحساب');cloudAfterAuth()}catch(x){fbMsg(fbErr(x.message))}finally{b.disabled=false}}
async function cloudSignIn(b){const e=(document.getElementById('fbE').value||'').trim(),p=document.getElementById('fbP').value||'';
  if(!e||!p)return fbMsg('اكتب الإيميل وكلمة السر.');b.disabled=true;fbMsg('بنسجل الدخول...');
  try{await fbAuth('signInWithPassword',e,p);render();toast('تم تسجيل الدخول');cloudAfterAuth()}catch(x){fbMsg(fbErr(x.message))}finally{b.disabled=false}}
async function cloudAfterAuth(){
  try{
    const d=await fbPull();
    if(d&&((d.students&&d.students.length)||(d.groups&&d.groups.length))){
      const before=snapWeight(snapshot());
      applyMerged(mergeSnap(snapshot(),d));
      if(snapWeight(d)>before)toast('رجّعت بياناتك من السحابة');
    }
  }catch(e){}
  try{await licSync()}catch(e){}
  cloudSync(true)}
async function cloudReset(b){
  const e=(document.getElementById('fbE').value||'').trim();
  if(!e)return fbMsg('اكتب إيميلك في خانة الإيميل فوق، وبعدين اضغط «نسيت كلمة السر؟».');
  b.disabled=true;fbMsg('بنبعت لينك تغيير كلمة السر…');
  try{
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key='+FB.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestType:'PASSWORD_RESET',email:e})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok){const m=(j.error&&j.error.message)||'';throw new Error(/EMAIL_NOT_FOUND/.test(m)?'NOTFOUND':(/TOO_MANY_ATTEMPTS/.test(m)?'MANY':'ERR'))}
    fbMsg('بعتنالك لينك تغيير كلمة السر على '+e+'. افتح الإيميل (وشوف السبام كمان)، غيّر كلمة السر، وارجع سجّل دخول من هنا.');
  }catch(x){
    const m=String(x&&x.message||'');
    fbMsg(m==='NOTFOUND'?'الإيميل ده مش متسجل عندنا. اتأكد منه، أو اعمل حساب جديد.':(m==='MANY'?'محاولات كتير، استنى شوية وجرّب تاني.':'مش قادر أبعت اللينك دلوقتي. اتأكد من النت وجرّب تاني.'));
  }
  b.disabled=false}
async function fbTrialGet(){const t=await fbToken();const r=await fetch(fbDoc(),{headers:{Authorization:'Bearer '+t}});
  if(r.status===404)return '';const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error('HTTP '+r.status);
  const v=j.fields&&j.fields.trialStart;return (v&&(v.timestampValue||v.stringValue))||''}
async function fbTrialSet(iso){const t=await fbToken();
  const r=await fetch(fbDoc()+'?updateMask.fieldPaths=trialStart',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify({fields:{trialStart:{timestampValue:iso}}})});
  if(!r.ok)throw new Error('HTTP '+r.status);return true}
function cloudOut(){if(!confirm('تسجيل الخروج؟ البيانات هتفضل على الموبايل زي ما هي.'))return;
  C={email:'',uid:'',idToken:'',refresh:'',exp:0,last:0,pending:false,snooze:0};saveC();render();toast('تم تسجيل الخروج')}
async function cloudRestore(b){
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='اضغط تاني للتأكيد (هيستبدل بيانات الموبايل)';return}
  delete b.dataset.sure;b.textContent='استرجاع من السحابة';
  try{const d=await fbPull();if(!d)return fbMsg('مفيش نسخة في السحابة لسه.');applySnap(d);toast('تم الاسترجاع من السحابة')}catch(x){fbMsg(fbErr(x.message))}}
function cloudNote(){
  if(!fbOn()||C.idToken)return '';
  if(C.snooze&&Date.now()-C.snooze<7*864e5)return '';
  return `<section class="bknote" style="cursor:default;display:flex;gap:8px;align-items:center;justify-content:space-between"><span>بياناتك على الموبايل ده بس ومش محفوظة في السحابة.</span><span style="display:flex;gap:6px;align-items:center"><button class="sec" style="margin:0;padding:6px 10px" data-act="setTab" data-args="${AJ(['s'])}">تفعيل</button><button style="background:transparent;color:inherit;padding:2px 6px;font-size:18px" aria-label="إخفاء" data-act="snoozeCloud" data-args="${AJ([])}">×</button></span></section>`}
function cloudSec(){
  if(!fbOn())return '';
  if(!C.idToken)return `<h4>الحساب والنسخ الاحتياطي</h4><p class="mut">اعمل حساب بإيميل وكلمة سر، وبياناتك بتتحفظ في السحابة أول ما النت يبقى موجود، وترجعها على أي موبايل. الحساب اختياري والتطبيق شغال عادي من غيره، بس من غير حساب بياناتك مش محفوظة في السحابة.</p>
  <label style="margin-top:6px">الإيميل</label><input id="fbE" type="email" inputmode="email" autocomplete="username" placeholder="name@example.com">
  <label>كلمة السر</label><input id="fbP" type="password" autocomplete="current-password" placeholder="٦ حروف على الأقل">
  <div class="two"><button class="pri" style="margin:0" data-act="cloudSignUp" data-args="${AJ(['@@el'])}">تسجيل حساب جديد</button><button class="sec" style="margin:0" data-act="cloudSignIn" data-args="${AJ(['@@el'])}">تسجيل الدخول</button></div>
  <button class="sec" style="width:100%" data-act="cloudReset" data-args="${AJ(['@@el'])}">نسيت كلمة السر؟</button><div id="fbm" class="mut"></div>`;
  const st=C.pending?'فيه تعديلات مستنية النت عشان تتحفظ.':(C.last?'آخر نسخة: '+(ago(C.last)||'دلوقتي'):'لسه مفيش نسخة محفوظة');
  return `<h4>الحساب والنسخ الاحتياطي</h4><p class="mut">مسجل دخول: <span dir="ltr">${esc(C.email||'')}</span><br>${st}</p>
  <div class="two"><button class="pri" style="margin:0" data-act="cloudSync" data-args="${AJ([false])}">نسخ دلوقتي</button><button class="sec" style="margin:0" data-act="cloudRestore" data-args="${AJ(['@@el'])}">استرجاع من السحابة</button></div>
  <button class="sec" style="width:100%" data-act="cloudOut" data-args="${AJ([])}">تسجيل خروج</button><div id="fbm" class="mut"></div>`}

/* ===== v7.8: جروب واتساب لكل مجموعة ===== */
function waGroupCode(v){const t=String(v||'').trim();const m=t.match(/chat\.whatsapp\.com\/(?:invite\/)?([A-Za-z0-9_-]{8,})/);return m?m[1]:''}
function waGroupLink(g){const c=waGroupCode(g&&g.wa);return c?'https://chat.whatsapp.com/'+c:''}
function copyText(t){
  try{navigator.clipboard.writeText(t).catch(()=>{})}catch(e){}
  try{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;top:-1000px;left:-1000px';document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}catch(e){}}
function wgTop(g){return inG(g).filter(s=>avg(s)!=null).sort((a,b)=>avg(b)-avg(a))}
function waGMsg(gid,kind){
  const g=G(gid)||{},d=($('#wgD')&&$('#wgD').value)||S.xd||ymd(new Date()),mx=$('#wgM')?Math.max(1,Number($('#wgM').value)||20):(S.xm||20),sub=$('#wgS')?$('#wgS').value.trim():'';
  if(kind==='ex')return 'إعلان امتحان\nالمجموعة: '+(g.name||'')+'\n'+(sub?'المادة: '+sub+'\n':'')+'التاريخ: '+fmtD(d)+'\nالدرجة النهائية: '+mx+'\nبرجاء المذاكرة والحضور في الموعد.';
  if(kind==='res'){
    const sel=($('#wgR')&&$('#wgR').value)||'top';
    if(sel==='top'){const r=wgTop(g).slice(0,3);
      return 'نتيجة امتحان'+(S.xd?' '+fmtD(S.xd):'')+'\nالمجموعة: '+(g.name||'')+(r.length?'\nأوائل المجموعة:\n'+r.map((s,i)=>(i+1)+'. '+s.name+' ('+avg(s)+'%)').join('\n'):'\nلسه مفيش نتائج مسجلة')+'\nباقي النتائج مع المدرس.'}
    const s=S.students.find(x=>x.id===sel);
    if(s){const e=exs(s),le=e[e.length-1];
      return 'نتيجة الطالب '+s.name+'\nالمجموعة: '+(g.name||'')+(le?'\nآخر امتحان ('+fmtD(le.d)+'): '+le.s+' من '+le.m+' ('+pc(le)+'%)':'')+(avg(s)!=null?'\nالمتوسط العام: '+avg(s)+'% ('+lvl(avg(s))[0]+')':'')+'\nباقي التفاصيل مع المدرس.'}
    return ''}
  const txt=($('#wgG')&&$('#wgG').value.trim())||'';
  return 'رسالة لمجموعة '+(g.name||'')+'\n\n'+txt+(txt?'\n\nشكرًا لحضراتكم.':'');
}
function wgFields(gid,kind){
  const g=G(gid)||{};
  if(kind==='ex')return `<label>المادة / عنوان الامتحان</label><input id="wgS" value="" placeholder="مثال: رياضيات" data-act="wgText" data-args="${AJ([gid])}" data-on="input"><div class="two"><div><label>التاريخ</label><input id="wgD" type="date" value="${S.xd||ymd(new Date())}" data-act="wgText" data-args="${AJ([gid])}" data-on="change"></div><div><label>الدرجة النهائية</label><input id="wgM" type="number" inputmode="numeric" min="1" value="${S.xm||20}" data-act="wgText" data-args="${AJ([gid])}" data-on="change"></div></div>`;
  if(kind==='res'){const st=inG(g).slice().sort((a,b)=>a.name.localeCompare(b.name,'ar'));
    return `<label>الشكل</label><select id="wgR" data-act="wgText" data-args="${AJ([gid])}" data-on="change"><option value="top">أوائل المجموعة (أول ٣)</option>${st.map(s=>`<option value="${s.id}">درجات ${esc(s.name)}</option>`).join('')}</select>`}
  return `<label>نص الرسالة</label><textarea id="wgG" data-act="wgText" data-args="${AJ([gid])}" data-on="input" placeholder="مثال: الحصة النهاردة الساعة ٥، وياريت كل الطلاب يجيبوا الكشكول."></textarea>`;
}
function wgText(gid){const k=$('#wgk'),t=$('#wgt');if(k&&t)t.value=waGMsg(gid,k.value)}
function wgFieldsRender(gid){const k=$('#wgk'),w=$('#wgf');if(k&&w)w.innerHTML=wgFields(gid,k.value);wgText(gid)}
function waGroupModal(gid,kind){
  const g=G(gid);if(!g)return;kind=kind||'ex';const link=waGroupLink(g);
  openM(`<h3>ابعت لمجموعة ${esc(g.name)}</h3>
  <div class="mut">${link?'الجروب مربوط. الرسالة بتتنسخ وواتساب بيفتح على الجروب، وتلصقها وتبعت.':'لسه مفيش لينك جروب محفوظ للمجموعة دي. الرسالة هتفتح في واتساب جاهزة، بس الأحسن تحفظ اللينك من «تعديل» المجموعة.'}</div>
  <label>نوع الرسالة</label><select id="wgk" data-act="wgFieldsRender" data-args="${AJ([gid])}" data-on="change"><option value="ex" ${kind==='ex'?'selected':''}>إعلان امتحان</option><option value="res" ${kind==='res'?'selected':''}>نتيجة امتحان</option><option value="gen" ${kind==='gen'?'selected':''}>رسالة عامة</option></select>
  <div id="wgf"></div>
  <label>الرسالة</label><textarea id="wgt" style="min-height:130px"></textarea>
  <button class="pri" data-act="waGroupSend" data-args="${AJ([gid])}">انسخ وافتح واتساب</button>
  ${link?'':`<button class="sec" style="width:100%" data-seq="${AJ([["closeM",[]],["groupForm",[gid]]])}">احفظ لينك الجروب</button>`}
  <button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">رجوع</button>`);
  wgFieldsRender(gid);
}
function waGroupSend(gid){
  const g=G(gid),text=(($('#wgt')&&$('#wgt').value)||'').trim();if(!text)return toast('اكتب الرسالة الأول');
  const link=waGroupLink(g);
  copyText(text);
  window.open(link||('https://wa.me/?text='+encodeURIComponent(text)),'_blank','noopener');
  closeM();
  toast(link?'الرسالة اتنسخت. الصقها في الجروب':'مفيش لينك جروب. احفظه من تعديل المجموعة');
}

/* ===== v7.10: تجربة + اشتراك متحقق منه على السيرفر (Firestore rules) ===== */
const TRIAL_DAYS=14,SUB_WA='201287218082',SUB_PHONE='01287218082';
const RECHECK_DAYS=14;
function devId(){
  if(M.dev)return M.dev;
  let raw='';
  try{raw=[navigator.userAgent,screen.width+'x'+screen.height,screen.colorDepth,Intl.DateTimeFormat().resolvedOptions().timeZone,(navigator.language||''),(navigator.hardwareConcurrency||0),(navigator.platform||'')].join('|')}catch(e){raw=String(Date.now())}
  M.dev=sha256(raw).slice(0,20);saveM();return M.dev;
}
const fsDoc=()=>'https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/';
async function fsGetDoc(path){
  const r=await fetch(fsDoc()+path+'?key='+FB.apiKey,{headers:fsAuth()});
  if(r.status===404)return null;
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));
  return j;
}
async function fsCreateDoc(coll,id,fields){
  const r=await fetch(fsDoc()+coll+'?documentId='+encodeURIComponent(id)+'&key='+FB.apiKey,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},fsAuth()),body:JSON.stringify({fields})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));
  return j;
}
const sVal=(f,k)=>{const v=f&&f[k];return v?(v.stringValue!==undefined?v.stringValue:v.booleanValue!==undefined?v.booleanValue:v.timestampValue):undefined};
function trialStartISO(){
  if(M.trial&&M.trial.start)return M.trial.start;
  if(M.trialStart)return new Date(M.trialStart).toISOString();
  return '';
}
function trialLeft(){
  const st=trialStartISO();if(!st)return TRIAL_DAYS;
  const end=new Date(st).getTime()+TRIAL_DAYS*864e5;
  return Math.max(0,Math.ceil((end-Date.now())/864e5));
}
/* v11.9.3: مصدر واحد لعدد أيام التجربة — حكم السيرفر لو موجود، وإلا المحلي.
   قبل كده بانر الرئيسية كان بيقرأ المحلي وشاشة الاشتراك بتقرأ السيرفر، فكانوا يتناقضوا. */
function trialLeftEff(){
  const g=M.gate;
  return (g&&g.at&&typeof g.trialLeft==='number')?g.trialLeft:trialLeft();
}
/* v11.9.13: حد طلاب الخطة الأساسية — برو بلا حد، وغير برو ١٠٠ طالب */
const BASIC_MAX=100;
function stCap(){try{if(licOk()&&licInfo()&&licInfo().plan==='P')return Infinity}catch(e){}return BASIC_MAX}
function licOk(){
  const _d=M.licDoc;if(_d&&_d.until&&_d.until>=ymd(new Date()))return true;
  const l=M.lic;if(!l||!l.code||!l.until)return false;
  if(l.until<ymd(new Date()))return false;
  if(l.dev&&l.dev!==deviceKey()&&l.dev!==devId())return false;
  if(navigator.onLine===false)return (Date.now()-(l.checkedAt||0))<RECHECK_DAYS*864e5;
  return true;
}
/* v11.9: القفل بقى بحكم السيرفر — مسح بيانات المتصفح مبقاش يفتح التطبيق،
   لأن مفيش حكم محفوظ = مفيش فتح لحد ما السيرفر يرد. */
function gateState(){
  const g=M.gate;
  if(!g||!g.at)return navigator.onLine===false?'offline':'first';
  return g.ok?'open':'locked';
}
function gateLocked(){return gateState()!=='open'}
function showGate(t,busy){
  const s2=document.getElementById('sub');if(!s2)return;
  const tail=busy
    ?'<style>@keyframes tlspin{to{transform:rotate(360deg)}}</style><div style="margin:20px auto 0;width:34px;height:34px;border:3px solid rgba(255,255,255,.25);border-top-color:#f2b01e;border-radius:50%;animation:tlspin .9s linear infinite"></div>'
    :'<button class="pri" style="width:100%;margin-top:16px" data-act="gateRetry" data-args="'+AJ([])+'">جرّب تاني</button>';
  s2.innerHTML='<img src="'+LOGO+'" alt="" style="width:76px;height:76px;border-radius:20px;box-shadow:0 0 0 3px rgba(242,176,30,.9);margin:0 auto;display:block">'
  +'<div style="font-size:24px;font-weight:800;margin-top:10px">طلابي</div>'
  +'<div class="mut" style="line-height:1.9;margin:12px auto 0;max-width:320px;text-align:center">'+t+'</div>'
  +tail;
  s2.classList.add('on');document.body.classList.add('locked');
}
function gateRetry(){
  showGate('بنتأكد من حسابك…',true);
  licSync().then(function(){
    const st=gateState();
    if(st==='open'){const s2=document.getElementById('sub');if(s2)s2.classList.remove('on');document.body.classList.remove('locked');render()}
    else if(st==='locked')showSub();
    else showGate('محتاجين نت مرة واحدة عشان نتأكد من حسابك. افتح النت واضغط «جرّب تاني».');
  });
}
const earliestISO=(a,b)=>{if(!a)return b||'';if(!b)return a;return a<b?a:b};
/* v7.15: بداية التجربة بتتاخد من أقدم مصدر معروف — الحساب أولًا، والجهاز مساعد.
   يعني نفس المدرس على نفس الحساب = نفس تاريخ الانتهاء، ومسح بيانات المتصفح أو تغيير الموبايل مبيجدّدش التجربة */
async function licSyncTrial(){
  let best=trialStartISO();
  try{ if(window.AUTH&&AUTH.acc&&AUTH.acc.trialStart) best=earliestISO(best,AUTH.acc.trialStart); }catch(e){}
  await devSignIn();
  const id=deviceKey();
  try{
    let d=await fsGetDoc('devices/'+id);
    if(!d){
      const now=best||new Date().toISOString();
      d=await fsCreateDoc('devices',id,{deviceId:{stringValue:id},trialStart:{timestampValue:now}});
    }
    best=earliestISO(best,sVal(d.fields,'trialStart'));
  }catch(e){}
  if(C.idToken&&C.uid){
    try{
      const acc=await fbTrialGet();
      if(acc)best=earliestISO(best,acc);
      else { if(!best)best=new Date().toISOString(); await fbTrialSet(best); }
    }catch(e){}
  }
  if(!best)best=new Date().toISOString();
  M.trial={start:best,checkedAt:Date.now()};saveM();
  return true;
}
async function licSyncLic(){
  const c=M.lic&&M.lic.code;if(!c)return true;
  try{
    const d=await fsGetDoc('lic_codes/'+c);
    if(!d){M.lic=null;saveM();return true}
    const f=d.fields||{},used=sVal(f,'used'),dev=sVal(f,'deviceId'),until=sVal(f,'until'),plan=sVal(f,'plan');
    if(!used||(dev!==deviceKey()&&dev!==devId())||!until||until<ymd(new Date())){M.lic=null;saveM();return true}
    M.lic={code:c,plan:plan||M.lic.plan,until,dev,checkedAt:Date.now()};saveM();
    return true;
  }catch(e){return false}
}
/* v11.6: ترخيص الحساب من lic/{fbUid()} — نفس المفتاح اللي اللوحة بتكتب بيه،
   والأكواد القديمة (lic_codes) تفضل شغالة كرجوع لحد ما الترحيل يخلص. */
async function licDocSync(){
  const u=fbUid();if(!u)return true;
  try{
    let h=fsAuth();
    try{ const t=await fbToken(); if(t)h={Authorization:'Bearer '+t}; }catch(e){}
    const r=await fetch(fsDoc()+'lic/'+encodeURIComponent(u)+'?key='+FB.apiKey,{headers:h});
    if(r.status===404){M.licDoc=null;saveM();return true}
    if(!r.ok)return false;
    const d=await r.json().catch(()=>({}));
    const f=d.fields||{},until=sVal(f,'untilTs')||'',plan=sVal(f,'plan')||'B';
    M.licDoc={until:String(until).slice(0,10),plan,checkedAt:Date.now()};saveM();
    return true;
  }catch(e){return false}
}
let licSyncing=false;
/* v11.9.6: مفيش أي حكم تجربة/اشتراك على الشاشة قبل ما التحقق من السيرفر يخلص —
   شاشة التحقق هي اللي تظهر، مش بانر بحكم قديم. */
let gateSynced=false;
async function licSync(){
  if(licSyncing)return;licSyncing=true;
  try{if(fbOn()){
    await licSyncTrial();await licSyncLic();await licDocSync();
    /* v11.9: الحكم من السيرفر: ترخيص ساري (lic/{uid} أو كود قديم) أو تجربة محسوبة
       من users/{uid}.trialStart — مش من تاريخ على الجهاز. */
    let licUntil='',plan='';
    if(M.licDoc&&M.licDoc.until){licUntil=M.licDoc.until;plan=M.licDoc.plan||'B'}
    if(M.lic&&M.lic.until&&(!licUntil||M.lic.until>licUntil)){licUntil=M.lic.until;plan=M.lic.plan||'B'}
    const licActive=!!(licUntil&&licUntil>=ymd(new Date()));
    let accTrial='';
    try{accTrial=fbUid()?await fbTrialGet():''}catch(e){accTrial=''}
    const tEnd=accTrial?new Date(accTrial).getTime()+TRIAL_DAYS*864e5:0;
    const trialLeftSrv=tEnd?Math.max(0,Math.ceil((tEnd-Date.now())/864e5)):0;
    const hasAcct=!!(C.idToken&&C.uid);
    let devStart='';try{devStart=(M.trial&&M.trial.start)||trialStartISO()||''}catch(e){}
    const devLeft=devStart?Math.max(0,Math.ceil((new Date(devStart).getTime()+TRIAL_DAYS*864e5-Date.now())/864e5)):0;
    /* v11.9.2: جهاز جديد لسه مالهوش حساب = باب التسجيل مفتوح (مفيش مستند users لسه).
       ولو مفيش حساب خالص، التجربة بتحسب من تاريخ الجهاز زي الأول. */
    const gateOk=!!(licActive||trialLeftSrv>0||(!hasAcct&&(devLeft>0||!devStart)));
    /* v11.9.4: لسه مفيش حساب = التجربة محسوبة من تاريخ الجهاز، فلازم تتسجّل في الحكم
       كده، وإلا شاشة الاشتراك تقول «خلصت» والرئيسية تقول «باقي ١٤ يوم». */
    const shownLeft=trialLeftSrv>0?trialLeftSrv:(!hasAcct?devLeft:0);
    const shownStart=accTrial||(!hasAcct?devStart:'');
    M.gate={ok:gateOk,at:Date.now(),licUntil:licUntil,plan:plan,trialStart:shownStart,trialLeft:shownLeft,noAcct:!hasAcct};saveM();gateSynced=true;
  }}finally{licSyncing=false}
}
/* v11.9: الترخيص بقى على الحساب (lic/{uid}) — والكود القديم لسه بيشتغل كرجوع */
function licInfo(){
  const d=M.licDoc||{},l=M.lic||{};
  const until=(d.until&&(!l.until||d.until>l.until))?d.until:(l.until||d.until||'');
  const plan=(d.until===until&&d.plan)?d.plan:(l.plan||d.plan||'B');
  return {until:until,plan:plan};
}
async function devSignIn(){
  if(!fbOn()||navigator.onLine===false)return false;
  if(M.devUid&&M.devToken&&Date.now()<(M.devExp||0))return true;
  try{
    if(M.devRefresh){
      const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+FB.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(M.devRefresh)});
      const j=await r.json().catch(()=>({}));
      if(r.ok&&j.id_token){M.devToken=j.id_token;M.devRefresh=j.refresh_token||M.devRefresh;M.devExp=Date.now()+(Number(j.expires_in||3600)-60)*1000;saveM();return true}
    }
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key='+FB.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({returnSecureToken:true})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok||!j.localId)return false;
    M.devUid=j.localId;M.devToken=j.idToken;M.devRefresh=j.refreshToken;M.devExp=Date.now()+(Number(j.expiresIn||3600)-60)*1000;saveM();return true;
  }catch(e){return false}
}
function deviceKey(){return M.devUid||devId()}
function fsAuth(){return M.devToken?{'Authorization':'Bearer '+M.devToken}:{}}
function licBoot(){
  render();
  if(M.pin)showLock('pin');
  const st0=gateState();
  if(st0==='locked')showSub();
  else if(st0==='offline')showGate('محتاجين نت مرة واحدة عشان نتأكد من حسابك واشتراكك. افتح النت واضغط «جرّب تاني».');
  else if(st0==='first')showGate('بنتأكد من حسابك…',true);
  setTimeout(function(){const s3=gateState();if(s3!=='open'&&s3!=='locked')showGate('محتاجين نت مرة واحدة عشان نتأكد من حسابك واشتراكك. افتح النت واضغط «جرّب تاني».');},15000);
  licSync().then(()=>{
    const st=gateState();
    /* v11.9.7: بعد التحقق بنعيد الرسم دايمًا — البانر مبقى يترسم قبل الحكم،
       فلازم يتعاد رسمه أول ما الحكم يوصل وإلا يفضل مخفي. */
    if(st==='open'){const s2=document.getElementById('sub');if(s2)s2.classList.remove('on');document.body.classList.remove('locked');render()}
    else if(st==='locked')showSub();
    else showGate('محتاجين نت مرة واحدة عشان نتأكد من حسابك واشتراكك. افتح النت واضغط «جرّب تاني».');
  });
}
const PLAN_NAME=p=>p==='P'?'برو':'أساسي';
function ard(x){return String(x==null?'':x).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})}
function licMsg(t){const m=document.getElementById('licm');if(m)m.textContent=t}
async function licClaim(raw){
  const code=String(raw||'').toUpperCase().replace(/[\s-]/g,'');
  if(!/^[A-Z0-9]{7,20}$/.test(code))throw new Error('BAD_CODE');
  await devSignIn();
  const id=deviceKey(),now=new Date().toISOString();
  const r=await fetch(fsDoc()+'lic_codes/'+code+'?key='+FB.apiKey+'&updateMask.fieldPaths=used&updateMask.fieldPaths=deviceId&updateMask.fieldPaths=claimedAt',{method:'PATCH',headers:Object.assign({'Content-Type':'application/json'},fsAuth()),body:JSON.stringify({fields:{used:{booleanValue:true},deviceId:{stringValue:id},claimedAt:{timestampValue:now}}})});
  if(!r.ok)throw new Error(r.status===403?'TAKEN':('HTTP '+r.status));
  const d=await fsGetDoc('lic_codes/'+code);
  if(!d)throw new Error('MISSING');
  const f=d.fields||{},used=sVal(f,'used'),dev=sVal(f,'deviceId'),until=sVal(f,'until'),plan=sVal(f,'plan');
  if(!used||dev!==id||!until)throw new Error('TAKEN');
  if(until<ymd(new Date()))throw new Error('EXPIRED');
  M.lic={code,plan:plan||'B',until,dev:id,checkedAt:Date.now()};saveM();
  return {plan:M.lic.plan,until};
}
async function activateCode(){
  const el=document.getElementById('licc'),v=el?el.value:'';
  if(!v.trim())return licMsg('اكتب كود التفعيل.');
  const now=Date.now();M.licTries=(M.licTries||[]).filter(t=>now-t<3600e3);
  if(M.licTries.length>=5){saveM();return licMsg('حاولت كتير. استنى ساعة وجرّب تاني أو كلمنا على واتساب.')}
  M.licTries.push(now);saveM();
  licMsg('بنتأكد من الكود...');
  try{
    const r=await licClaim(v);
    const sb=document.getElementById('sub');if(sb)sb.classList.remove('on');
    document.body.classList.remove('locked');
    toast('تم التفعيل: '+PLAN_NAME(r.plan)+' لحد '+fmtD(r.until));
    closeM();
    if(M.pin)showLock('pin');else render();
  }catch(e){
    const m=String(e&&e.message||'');
    if(m==='BAD_CODE')return licMsg('الكود مش صح. راجعه تاني.');
    if(m==='TAKEN')return licMsg('الكود ده مستخدم قبل كده على جهاز تاني. كلمنا على واتساب.');
    if(m==='EXPIRED')return licMsg('الكود ده تاريخه خلص. كلمنا على واتساب للتجديد.');
    if(m==='MISSING')return licMsg('الكود مش موجود على السيرفر. راجعه أو كلمنا.');
    return licMsg('مفيش نت أو السيرفر مش متاح. جرّب لما النت يرجع.');
  }
}
function subSteps(){
  return `<div class="card" style="margin-top:14px;padding:14px;text-align:right"><b>إزاي تشترك؟ ٣ خطوات</b>
  <div class="steps">
    <div class="st"><span class="n">١</span><div class="tx"><b>اختار الخطة وادفع</b>حوّل قيمة الاشتراك اللي اخترتها فوق.</div></div>
    <div class="st"><span class="n">٢</span><div class="tx"><b>ابعت صورة إثبات الدفع</b>على واتساب ${SUB_PHONE}.</div></div>
    <div class="st"><span class="n">٣</span><div class="tx"><b>نفعّلك الاشتراك على حسابك</b>من عندنا على طول — من غير أي كود تدخله.</div></div>
  </div></div>`;
}
function subPlans(){
  return `<div class="plan best"><b>⭐ أساسي</b><div class="pr">99 جنيه / شهر</div><div class="ft">لحد 100 طالب · حضور وغياب ودرجات وفلوس وواجبات · إرسال نتيجة الامتحان للجروب · شغل كامل أوفلاين وقفل برقم سري</div></div>
  <div class="plan"><b>✦ برو</b><div class="pr">199 جنيه / شهر</div><div class="ft">طلاب غير محدودين · كل مميزات أساسي + التقارير والنسخ الاحتياطي السحابي · دعم بأولوية</div></div>
  <div class="plan" style="border:2px solid #1F9D63"><b>📅 سنوي — وفّر شهرين</b><div class="pr">أساسي 990 جنيه / سنة · برو 1990 جنيه / سنة</div><div class="ft">نفس المميزات بسعر 10 شهور بدل 12 — وده اللي بننصح بيه لو المدرس مستمر.</div></div>`;
}
function renderSub(){
  const S2=document.getElementById('sub');if(!S2)return;
  /* v11.9.1: العنوان بيتبع حالة الحساب الفعلية — مش دايمًا «خلصت» */
  let hT='',hS='';
  if(licOk()){
    const l=licInfo(),dl=daysTo(l.until);
    hT='اشتراكك '+PLAN_NAME(l.plan);
    hS='مفعّل لحد '+fmtD(l.until)+(dl!==null&&dl>=0?' — باقي '+ard(dl)+' يوم.':'.')+' التجديد على نفس الحساب.';
  }else{
    const tl=trialLeftEff();
    if(tl>0){
      const st=trialStartISO(),end=st?ymd(new Date(new Date(st).getTime()+TRIAL_DAYS*864e5)):'';
      hT='باقي '+ard(tl)+' يوم في التجربة المجانية';
      hS='التجربة شغالة على حسابك'+(end?' لحد '+fmtD(end):'')+'. اشترك في أي وقت عشان تكمّل من غير توقف.';
    }else if(M.lic&&M.lic.code){hT='اشتراكك انتهى';hS='بياناتك كلها زي ما هي، وهترجع تفتح بمجرد ما تجدّد الاشتراك.';}
    else{hT='فترة التجربة المجانية خلصت';hS='بياناتك كلها زي ما هي، وهترجع تفتح بمجرد ما تشترك.';}
  }
  S2.innerHTML=`<img src="${LOGO}" alt="" style="width:76px;height:76px;border-radius:20px;box-shadow:0 0 0 3px rgba(242,176,30,.9)">
  <div style="font-size:26px;font-weight:800;margin-top:8px">طلابي</div>
  <div style="font-size:20px;font-weight:800;margin:14px 0 6px">${hT}</div><div class="mut" style="line-height:1.8">${hS}</div>
  ${subSteps()}${subPlans()}
  <a class="pri" style="display:block;text-decoration:none;margin-top:14px;padding:14px;border-radius:14px;background:#1F9D63;color:#fff;font-weight:800" href="https://wa.me/${SUB_WA}?text=${encodeURIComponent('عايز أشترك في تطبيق طلابي')}" target="_blank" rel="noopener">للاشتراك على واتساب ${SUB_PHONE}</a>
  <div class="mut" style="margin-top:8px;font-size:13px;line-height:1.8">ادفع وابعت صورة إثبات الدفع على الرقم ده، وهنفعّل اشتراكك على حسابك على طول.</div>
  <a style="display:block;text-decoration:none;margin-top:10px;padding:12px;border-radius:14px;background:#EEF3FA;color:#14213D;font-weight:700;font-size:14px;text-align:center" href="https://wa.me/${SUB_WA}?text=${encodeURIComponent('عندي مشكلة في تفعيل تطبيق طلابي')}" target="_blank" rel="noopener">عندي مشكلة في التفعيل — كلمنا واتساب</a>
  <div class="mut" style="margin-top:14px;font-size:13px;line-height:1.9">الاشتراك بيتفعّل على حسابك من الإدارة — مفيش كود بتكتبه. عندك كود قديم من قبل التحديث؟ <u data-act="licForm" data-args="${AJ([])}" style="cursor:pointer">فعّله من هنا</u>.</div>
  <button class="sec" style="width:100%;margin-top:10px" data-act="exportBk" data-args="${AJ([])}">نزّل نسخة احتياطية من بياناتي</button>`;
}
function showSub(){renderSub();const s2=document.getElementById('sub');if(s2)s2.classList.add('on');document.body.classList.add('locked');closeM()}
function subCard(){
  if(licOk()){const l=licInfo();return `<b>الاشتراك: ${PLAN_NAME(l.plan)}</b><p class="mut" style="margin:6px 0 0">مفعّل لحد ${fmtD(l.until)}.</p>${(daysTo(l.until)!==null&&daysTo(l.until)<=14)?`<a class="pri" style="display:block;text-align:center;text-decoration:none;margin-top:8px;padding:12px;border-radius:12px;background:#1F9D63;color:#fff;font-weight:800" href="${renewLink(daysTo(l.until))}" target="_blank" rel="noopener">جدّد على واتساب</a>`:''}`}
  const d=trialLeftEff();
  return `<b>التجربة المجانية</b><p class="mut" style="margin:6px 0 0">${d>0?'باقي '+ard(d)+' يوم في التجربة المجانية.':'التجربة خلصت.'}</p><button class="pri" style="width:100%" data-act="showSub" data-args="${AJ([])}">${d>0?'خطط الاشتراك':'فعّل الاشتراك'}</button>`;
}
function licForm(){
  openM(`<h3>كود التفعيل</h3><div class="mut">الصق الكود اللي وصلك بعد الاشتراك.</div><input id="licc" dir="ltr" autocapitalize="characters" placeholder="مثال: TLB7K2M9QX4"><div id="licm" class="neg" style="min-height:18px"></div><button class="pri" style="width:100%" data-act="activateCode" data-args="${AJ([])}">تفعيل</button><button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">رجوع</button>`);
}
function renewLink(d){
  const l=licInfo();
  const t='عايز أجدد اشتراك طلابي ('+PLAN_NAME(l.plan)+'). '+(d<=0?'الاشتراك انتهى':'الاشتراك ينتهي بعد '+d+' يوم')+' (لحد '+(l.until||'')+').';
  return 'https://wa.me/'+SUB_WA+'?text='+encodeURIComponent(t);
}
function trialNote(){
  if(!gateSynced)return '';
  if(licOk()){
    const d=daysTo(licInfo().until);
    if(d!==null&&d<=7){
      const late=d<=0,msg=late?'اشتراكك انتهى النهاردة':d===1?'اشتراكك ينتهي بكرة':'اشتراكك ينتهي بعد '+ard(d)+' أيام';
      return `<section class="rnbar${late?' late':''}"><b>${msg}</b><small>جدّد دلوقتي عشان التطبيق يفضل شغال من غير توقف. السنوي بيوفّر شهرين.</small><div class="rb"><a href="${renewLink(d)}" target="_blank" rel="noopener">جدّد على واتساب</a><button data-act="showSub" data-args="${AJ([])}">الخطط والأسعار</button></div></section>`;
    }
    if(d!==null&&d<=14)return `<section class="bknote" style="cursor:pointer" data-act="showSub" data-args="${AJ([])}">اشتراكك ينتهي بعد ${ard(d)} يوم — <u>شوف خطط التجديد</u></section>`;
    return '';
  }
  const d=trialLeftEff();
  if(d<=0)return `<section class="bknote" style="cursor:pointer" data-act="showSub" data-args="${AJ([])}">${M.lic&&M.lic.code?'اشتراكك انتهى.':'التجربة المجانية خلصت.'} <u>اشترك عشان تفتح التطبيق</u></section>`;
  if(d<=3)return `<section class="bknote" style="cursor:pointer" data-act="showSub" data-args="${AJ([])}">باقي ${ard(d)} ${d===1?'يوم':'أيام'} على نهاية التجربة — <u>اشترك سنوي ووفّر شهرين</u></section>`;
  return `<section class="bknote" style="cursor:default;display:flex;gap:8px;align-items:center;justify-content:space-between"><span>باقي <b>${ard(d)}</b> يوم في التجربة المجانية.</span><button class="sec" style="margin:0;padding:6px 10px" data-act="showSub" data-args="${AJ([])}">اشترك</button></section>`;
}

/* ===== v7.5: جدول الأسبوع + تأجيل حصة ===== */
function weekDates(base){
  const d=new Date(base||new Date()),back=(d.getDay()+1)%7,s=new Date(d);
  s.setDate(d.getDate()-back);s.setHours(12,0,0,0);
  return Array.from({length:7},(_,i)=>{const x=new Date(s);x.setDate(s.getDate()+i);return x});
}
function viewV(){
  if(!S.groups.length)return `<div class="empty">ضيف مجموعة وأيام الحصص الأول، وبعدها الجدول هيظهر هنا.</div>`;
  const wo=S.wo||0,base=new Date();base.setDate(base.getDate()+wo*7);
  const wk=weekDates(base),t=ymd(new Date());
  const noSch=S.groups.filter(g=>!g.sched||!g.sched.days||!g.sched.days.length).length;
  let h=`<div class="wkbar"><button data-seq="${AJ([["setWo",[wo-1]]])}">الأسبوع اللي فات</button><b>${fmtD(ymd(wk[0]))}<br>${fmtD(ymd(wk[6]))}</b><button data-seq="${AJ([["setWo",[wo+1]]])}">الأسبوع الجاي</button></div>`;
  if(wo!==0)h+=`<button class="sec" style="width:100%;margin-bottom:10px" data-act="setWo" data-args="${AJ([0])}">رجّعني للأسبوع ده</button>`;
  wk.forEach(dt=>{
    const ds=ymd(dt),ss=daySessions(ds),isT=ds===t;
    const skipped=S.groups.filter(g=>{const wd=dt.getDay();return g.sched&&g.sched.days&&g.sched.days.includes(wd)&&offOf(g.id,ds)&&!S.moves.some(x=>x.gid===g.id&&x.from===ds)});
    h+=`<section class="card wday${isT?' today':''}"><div class="wdh"><b>${DN[dt.getDay()]}</b><span>${fmtD(ds)}</span>${isT?'<span class="chip c-ok" style="margin-inline-start:auto">النهاردة</span>':''}</div>`;
    if(!ss.length&&!skipped.length)h+=`<div class="mut" style="padding:4px 0">مفيش حصص</div>`;
    ss.forEach(x=>{const cnt=inG(x.g).filter(s=>!s.paused).length;
      h+=`<button class="sessrow" data-act="sessModal" data-args="${AJ([x.g.id,ds,x.time])}"><span class="tm">${t12(x.time)}</span><span class="nm">${esc(x.g.name)}<small>${cnt} طالب${x.moved?' — متأجلة من '+fmtD(x.from):''}</small></span></button>`});
    skipped.forEach(g=>{const o=offOf(g.id,ds);h+=`<div class="sessrow" style="background:var(--warnbg);color:var(--warn)"><span class="tm">${t12(g.sched.time)}</span><span class="nm">${esc(g.name)}<small>${o&&o.r?esc(o.r):'إجازة'}</small></span></div>`});
    h+=`</section>`;
  });
  h+=`<div class="mut" style="margin-top:8px">اضغط على أي حصة عشان تسجل حضورها أو تأجلها.${noSch?`<br>${noSch} مجموعة من غير أيام حصص، حدّدها من «تعديل» المجموعة.`:''}</div>`;
  return h;
}
function sessModal(gid,ds,time){
  const g=G(gid);if(!g)return;
  const mv=S.moves.find(x=>x.gid===gid&&x.from===ds),off=offOf(gid,ds);
  openM(`<h3>${esc(g.name)}</h3><div class="mut">${DN[new Date(ds+'T12:00:00').getDay()]} ${fmtD(ds)}، الساعة ${t12(time)}${mv?' — متأجلة لـ '+fmtD(mv.to)+' '+t12(mv.time):''}</div>
  ${off?`<div class="card" style="padding:10px 12px;margin-top:8px;background:var(--warnbg);color:var(--warn);border:0">اليوم ده إجازة للمجموعة${off.r?': '+esc(off.r):''} <button class="sec" data-seq="${AJ([["delOff",[S.off.indexOf(off)]],["closeM",[]]])}">إلغاء الإجازة</button></div>`:''}
  <button class="pri" style="margin-top:10px" data-seq="${AJ([["closeM",[]],["setAttTab",[gid,ds]]])}">سجّل الحضور</button>
  <h4>تأجيل الحصة</h4>
  <label>لليوم</label><input id="mvd" type="date" value="${ds}">
  <label>الساعة</label><input id="mvt" type="time" value="${time}">
  <button class="pri" data-act="moveSess" data-args="${AJ([gid,ds])}">تأجيل الحصة</button>
  ${mv?`<button class="sec" style="width:100%" data-act="undoMove" data-args="${AJ([mv.id])}">إلغاء التأجيل ورجوعها لموعدها</button>`:''}
  <h4>إلغاء الحصة</h4>
  <button class="sec" style="width:100%" data-act="cancelSess" data-args="${AJ([gid,ds])}">الحصة ملغية (إجازة للمجموعة)</button>
  <button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">رجوع</button>`);
}
function moveSess(gid,from){
  const to=$('#mvd').value,tm=$('#mvt').value||'16:00';
  if(!to){toast('اختار اليوم');return}
  if(to===from){toast('نفس اليوم. غيّر التاريخ أو الساعة');return}
  S.moves=S.moves.filter(x=>!(x.gid===gid&&x.from===from));
  S.moves.push({id:uid(),gid,from,to,time:tm});
  log('off','تم تأجيل حصة '+((G(gid)||{}).name||'')+' من '+fmtD(from)+' إلى '+fmtD(to),null);
  save();closeM();render();toast('تم تأجيل الحصة');
}
function undoMove(id){S.moves=S.moves.filter(x=>x.id!==id);save();closeM();render();toast('رجعت الحصة لموعدها')}
function cancelSess(gid,ds){
  if(!S.off.some(o=>o.d===ds&&o.g===gid))S.off.push({d:ds,g:gid,r:'الحصة ملغية'});
  log('off','تم إلغاء حصة '+((G(gid)||{}).name||'')+' يوم '+fmtD(ds),null);
  save();closeM();render();toast('الحصة اتلغت (إجازة للمجموعة)');
}

/* ===== v7.12: تقرير الأسبوع لولي الأمر + تذكير التجديد ===== */
function daysTo(ds){if(!ds)return null;const a=new Date(ymd(new Date())+'T00:00:00'),b=new Date(String(ds)+'T00:00:00');if(isNaN(b))return null;return Math.round((b-a)/86400000)}
function lastDays(n0){const out=[],t=new Date();for(let i=n0-1;i>=0;i--){const d=new Date(t);d.setDate(d.getDate()-i);out.push(ymd(d))}return out}
function wkStats(s){
  const days=lastDays(7),from=days[0],to=days[6];let p=0,a=0,e=0;
  days.forEach(d=>{const v=(S.att[d]||{})[s.id];if(!v||offOf(s.gid,d))return;if(v==='p')p++;else if(v==='a')a++;else e++});
  const ex=exs(s).filter(x=>x.d>=from&&x.d<=to);
  const hw=S.hw.filter(h=>h.gid===s.gid&&h.d>=from&&h.d<=to);
  const hd=hw.filter(h=>(h.sub||{})[s.id]).length;
  return {from,to,p,a,e,ex,hw:hw.length,hd,rm:remain(s,S.month)};
}
function wkMsg(s){
  const w=wkStats(s),g=(G(s.gid)||{}).name||'';
  let m='السلام عليكم ورحمة الله،\nتقرير الأسبوع عن الطالب '+s.name+(g?' ('+g+')':'')+'\nمن '+fmtD(w.from)+' إلى '+fmtD(w.to)+'\n\n';
  if(w.p+w.a+w.e)m+='- الحضور: '+(w.p?'حضر '+w.p+' يوم':'مفيش حضور')+(w.a?'، غاب '+w.a:'')+(w.e?'، بعذر '+w.e:'')+'\n';
  else m+='- الحضور: مفيش حضور مسجل الأسبوع ده\n';
  if(w.ex.length)m+='- الدرجات: '+w.ex.map(x=>fmtD(x.d)+' '+x.s+'/'+x.m+' ('+pc(x)+'%)').join('، ')+'\n';
  if(w.hw)m+='- الواجبات: سلّم '+w.hd+' من '+w.hw+'\n';
  if(w.rm>0)m+='- متبقي عليه من شهر '+mlabel(S.month)+': '+n(w.rm)+' جنيه\n';
  if(!w.ex.length&&!w.hw)m+='- مفيش امتحانات أو واجبات الأسبوع ده.\n';
  return m+'شكرًا لحضرتك.';
}
let WR={gid:null,i:0};
function weekRepBtn(){return `<button class="pri" style="width:100%;margin:0 0 12px" data-act="weekRep" data-args="${AJ([null])}">تقرير الأسبوع لأولياء الأمور (واتساب)</button>`}
function weekRepNext(){WR.i++;weekRep()}
function weekRep(gid){
  if(gid){WR={gid,i:0}}
  if(!WR.gid)WR.gid=S.groups.length?S.groups[0].id:'';
  const list=inG(G(WR.gid)).filter(s=>!s.paused);
  if(!list.length){openM('<h3>تقرير الأسبوع</h3><div class="mut">مفيش طلاب في المجموعة دي.</div><button class="pri" data-act="closeM" data-args="${AJ([])}">قفل</button>');return}
  if(WR.i>=list.length){openM('<h3>خلصت</h3><div class="mut">عدّيت على '+ard(list.length)+' طالب في المجموعة دي.</div><button class="pri" data-act="closeM" data-args="${AJ([])}">تم</button>');return}
  const s=list[WR.i],m=wkMsg(s),ph=waNum(s.gphone||s.phone||'');
  const gopts=S.groups.map(x=>`<option value="${x.id}" ${x.id===WR.gid?'selected':''}>${esc(x.name)}</option>`).join('');
  openM(`<h3>تقرير الأسبوع — ${ard(WR.i+1)} من ${ard(list.length)}</h3>
  <label>المجموعة</label><select data-act="weekRep" data-args="${AJ(['@@value'])}" data-on="change">${gopts}</select>
  <div class="card" style="margin-top:10px;padding:12px;text-align:right"><b>${esc(s.name)}</b><div class="mut" style="white-space:pre-wrap;font-size:13px;margin-top:6px;max-height:220px;overflow:auto">${esc(m)}</div></div>
  ${ph&&ph!=='bad'?`<a class="pri" style="display:block;text-align:center;text-decoration:none;padding:14px;border-radius:14px;background:#1F9D63;color:#fff;font-weight:800" href="https://wa.me/${ph}?text=${encodeURIComponent(m)}" target="_blank" rel="noopener" data-act="weekRepLater" data-args="${AJ([])}">ابعت على واتساب</a>`:`<div class="mut" style="margin:10px 0">مفيش رقم لولي الأمر لـ${esc(s.name)} — تقدر تنسخ الرسالة من غير رقم.</div>`}
  <button class="sec" style="width:100%" data-act="weekRepNext" data-args="${AJ([])}">تخطي للطالب اللي بعده</button>
  <button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">قفل</button>`);
}

/* ===== v7.4: استيراد + إيقاف + نقل ===== */
function togglePause(id){
  const s=S.students.find(x=>x.id===id);if(!s)return;
  if(s.paused){s.paused=false;delete s.pausedFrom;log('stu','تم رجوع الطالب للدراسة: '+s.name,null);toast('الطالب رجع للدراسة')}
  else{s.paused=true;s.pausedFrom=S.month;log('stu','تم إيقاف الطالب: '+s.name,null);toast('اتوقف، ومش هيتحسب عليه مصروفات من الشهر ده')}
  save();closeM();render();
}
function parseStudents(txt){
  const clean=x=>String(x||'').replace(/[\u200b-\u200f\u202a-\u202e\ufeff\u00a0]/g,' ').replace(/^[~]+/,'').trim();
  const phoneOf=x=>{const raw=clean(x).replace(/[^\d+]/g,'');const d=raw.replace(/\D/g,'');if(d.length<8)return '';return raw.startsWith('+')?('+'+d):d};
  const rows=[];let last=null;
  String(txt||'').split(/\r?\n/).forEach(line=>{
    const raw=clean(line);if(!raw)return;
    if(/^[+\d][\d\s\-()]{6,}$/.test(raw)){
      const ph=phoneOf(raw);
      if(ph&&last){if(!last.phone)last.phone=ph;else if(!last.gphone)last.gphone=ph}
      return;
    }
    let cols=raw.includes('\t')?raw.split('\t'):raw.includes(';')?raw.split(';'):raw.includes('،')?raw.split('،'):raw.split(',');
    cols=cols.map(clean);
    if(cols.length===1){
      const m2=raw.match(/^(.*?)\s*[~–-]\s*([+\d][\d\s\-()]{6,})$/);
      if(m2)cols=[m2[1],m2[2]];
    }
    const name=(cols[0]||'').trim();if(!name)return;
    if(/^(الاسم|اسم الطالب|اسم|name|student)$/i.test(name))return;
    const row={name,phone:phoneOf(cols[1]||''),gphone:phoneOf(cols[2]||''),fee:Math.max(0,Math.round(Number(cols[3])||0))};
    rows.push(row);last=row;
  });
  return rows;
}
function importForm(){
  const gopts=S.groups.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('');
  openM(`<h3>استيراد طلاب</h3><div class="mut">كل طالب في سطر: الاسم، رقم الطالب، رقم ولي الأمر (الأرقام اختيارية).<br>ينفع تلصق خلايا من إكسل، أو أسماء من واتساب (الاسم في سطر والرقم في السطر اللي بعده)، أو اسم ورقم في سطر واحد.</div>
  <label>المجموعة</label><select id="ig" data-act="prevImport" data-args="${AJ([])}" data-on="change">${gopts}</select>
  <label>الطلاب</label><textarea id="itxt" style="min-height:130px;direction:rtl;font-size:15px" data-act="prevImport" data-args="${AJ([])}" data-on="input" placeholder="أحمد محمد، 01011111111، 01222222222
سارة علي
عمر خالد، 01033333333"></textarea>
  <button class="sec" style="width:100%;margin-top:6px" data-act="clickIfile" data-args="${AJ([])}">أو استورد ملف CSV</button>
  <input id="ifile" type="file" accept=".csv,.txt,text/csv,text/plain" hidden data-act="readCsv" data-args="${AJ(['@@el'])}" data-on="change">
  <div id="iprev" class="mut" style="margin-top:8px">لسه مفيش طلاب</div>
  <button class="pri" data-act="importGo" data-args="${AJ([])}">استيراد</button>`);
}
function readCsv(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  const r=new FileReader();r.onload=()=>{const t=$('#itxt');if(t){t.value=String(r.result||'');prevImport()}};r.onerror=()=>toast('مقدرتش أقرأ الملف');r.readAsText(f);inp.value='';
}
function prevImport(){
  const el=$('#iprev');if(!el)return;
  const list=parseStudents($('#itxt')?$('#itxt').value:''),gid=$('#ig')?$('#ig').value:'';
  if(!list.length){el.innerHTML='لسه مفيش طلاب';return}
  const dup=list.filter(x=>S.students.some(s=>s.gid===gid&&s.name===x.name)).length;
  const noPh=list.filter(x=>!x.phone&&!x.gphone).length;
  el.innerHTML=`هيتضاف <b>${list.length}</b> طالب: ${list.slice(0,4).map(x=>esc(x.name)).join('، ')}${list.length>4?' و...':''}`
    +(dup?`<br><span class="neg">${dup} منهم اسمه موجود بالفعل في المجموعة</span>`:'')
    +(noPh?`<br>${noPh} من غير أي رقم`:'');
}
function importGo(){
  const list=parseStudents($('#itxt')?$('#itxt').value:''),gid=$('#ig')?$('#ig').value:'';
  if(!list.length){toast('مفيش طلاب في النص');return}
  const g=G(gid);let added=0;const cap=stCap(),room=Math.max(0,cap-S.students.length);
  list.forEach(x=>{if(added>=room)return;S.students.push({id:uid(),name:x.name,phone:x.phone,gphone:x.gphone,gid,fee:x.fee||0,start:S.month,startDay:S.month+'-01'});added++});
  const skipped=list.length-added;
  log('stu','تم استيراد '+added+' طالب لمجموعة '+((g&&g.name)||''),null);
  save();closeM();render();
  toast(skipped>0?('اتضاف '+added+' طالب، و'+skipped+' مااتضافوش — الخطة الأساسية لحد '+cap+' طالب'):('تم استيراد '+added+' طالب'));
}

loadM();loadC();load();licBoot();setTimeout(function(){try{pushHeal()}catch(e){}},7000);if(fbOn()&&C.idToken)cloudSync(true);setTimeout(function(){try{fbMigrateLegacy()}catch(e){}},4000);

/* ===== مساعدين تحويل الهاندلرز (CSP من غير inline) ===== */
function modalBackdrop(el,ev){if(ev&&ev.target===el&&!window.stickyM)closeM()}
function stopEv(el,ev){if(ev)ev.stopPropagation()}
function clearAmt(){const el=$('#amt');if(el)el.value=''}
function setRok(v){const el=$('#rok');if(el)el.disabled=!v}
function clickBkf(){const el=$('#bkf');if(el)el.click()}
function clickIfile(){const el=$('#ifile');if(el)el.click()}
function pickExamGroup(v){S.xg=v;render()}
function pickExamDate(v){S.xd=v||S.xd;render()}
function pickExamMax(v){S.xm=Math.max(1,Number(v)||20);render()}
function pickAttGroup(v){S.ag=v;render()}
function pickAttDate(v){S.ad=v||S.ad;render()}
function pickHwGroup(v){S.wg=v;render()}
function setLockView(v){lockView=v;renderLock()}
function clearPendingBk(){pendingBk=null;closeM()}
function snoozeCloud(){C.snooze=Date.now();saveC();render()}
function weekRepLater(){setTimeout(weekRepNext,800)}
function exSetC(i,k){__exDraft[i].c=k}

/* ===== تشغيل السيرفس وركر بعد التحميل (كان inline قبل كده) ===== */
window.addEventListener("load",function(){if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js?v='+encodeURIComponent(TALABI_VERSION),{scope:'./',updateViaCache:'none'});});


/* v10 — الوضع الليلي */
function themePref(){try{return localStorage.getItem('talabi-theme')||''}catch(e){return ''}}
function themeApply(){try{const p=themePref();const d=p==='dark'||(!p&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-theme',d?'dark':'light')}catch(e){}}
function setTheme(t){try{localStorage.setItem('talabi-theme',t)}catch(e){};themeApply();render();toast(t==='dark'?'الوضع الليلي اتفعّل':'رجعنا للوضع النهاري')}
themeApply();

/* ===== v11: تقرير الشهر لولي الأمر (PDF) ===== */
function repAtt(s,m){
  let p=0,a=0,e=0;const rows=[];
  Object.keys(S.att).sort().forEach(d=>{
    if(String(d).slice(0,7)!==m)return;
    const v=(S.att[d]||{})[s.id];if(!v||offOf(s.gid,d))return;
    if(v==='p'){p++;rows.push({d,v:'حضر'})}else if(v==='a'){a++;rows.push({d,v:'غاب'})}else{e++;rows.push({d,v:'بعذر'})}
  });
  const tot=p+a;return{p,a,e,rows,pct:tot?Math.round(p/tot*100):null};
}
function repArrears(s,m){
  if(!s.start||s.start>=m)return 0;
  let t=0,mm=s.start,guard=0;
  while(mm<m&&guard++<60){const r=due(s,mm)-paid(s,mm);if(r>0)t+=r;mm=shift(mm,1)}
  return Math.max(0,t);
}
function repHTML(s,m){
  const g=G(s.gid)||{},a=repAtt(s,m),d=due(s,m),p=paid(s,m),rest=Math.max(0,d-p),arr=repArrears(s,m);
  const ex=exs(s).filter(x=>String(x.d).slice(0,7)===m),exAvg=ex.length?Math.round(sum(ex,pc)/ex.length):null;
  const hws=S.hw.filter(h=>h.gid===s.gid&&String(h.d).slice(0,7)===m),hwDone=hws.filter(h=>(h.sub||{})[s.id]).length;
  const l=lvl(exAvg);
  const payState=rest<=0&&d>0?'مدفوع بالكامل':p>0?'مدفوع جزئيًا':d>0?'لم يُدفع بعد':'مفيش مستحقات';
  const attRows=a.rows.map(r=>`<tr><td>${fmtD(r.d)}</td><td>${DN[new Date(r.d+'T12:00:00').getDay()]}</td><td class="${r.v==='غاب'?'rno':r.v==='بعذر'?'rwarn':'rok'}">${r.v}</td></tr>`).join('');
  const exRows=ex.map(x=>`<tr><td>${fmtD(x.d)}</td><td>${x.s} من ${x.m}</td><td>${pc(x)}%</td></tr>`).join('');
  return `<section class="paper">
   <div class="rhead"><div><b class="rlogo">طلابي</b><span class="rmut">إدارة شاملة للطلاب</span></div><div class="rtitle"><b>تقرير شهري</b><span>${mlabel(m)}</span></div></div>
   <div class="rwho"><div><b>${esc(s.name)}</b><span class="rmut">${esc(g.name||'')}${g.stage?' — '+esc(g.stage):''}</span></div><div class="rmut">${s.paused?'الحساب موقوف مؤقتًا':''}</div></div>
   <div class="rgrid">
     <div class="rbox"><span>الانتظام في الحضور</span><b>${a.pct==null?'—':a.pct+'%'}</b><small>حضر ${a.p}، غاب ${a.a}${a.e?'، بعذر '+a.e:''}</small></div>
     <div class="rbox"><span>المستوى</span><b>${exAvg==null?'—':exAvg+'%'}</b><small>${ex.length?l[0]+'، '+ex.length+' امتحان':'مفيش امتحانات الشهر ده'}</small></div>
     <div class="rbox"><span>الواجبات</span><b>${hws.length?hwDone+' من '+hws.length:'—'}</b><small>${hws.length?'واجبات اتسلّمت':'مفيش واجبات مسجلة'}</small></div>
     <div class="rbox"><span>مصروفات ${mlabel(m)}</span><b>${n(rest)} <small class="runit">جنيه</small></b><small>${payState}</small></div>
   </div>
   <h3 class="rh">الحضور والغياب</h3>
   ${a.rows.length?`<table><tr><th>التاريخ</th><th>اليوم</th><th>الحالة</th></tr>${attRows}</table>`:'<div class="rmut">مفيش حضور مسجل في الشهر ده.</div>'}
   <h3 class="rh">الدرجات</h3>
   ${ex.length?`<table><tr><th>الامتحان</th><th>الدرجة</th><th>النسبة</th></tr>${exRows}<tr class="rtot"><td>المتوسط</td><td></td><td>${exAvg}%</td></tr></table>`:'<div class="rmut">مفيش امتحانات مسجلة في الشهر ده.</div>'}
   <h3 class="rh">المصروفات</h3>
   <table>
     <tr><td>المطلوب عن ${mlabel(m)}</td><td class="rnum">${n(d)} جنيه</td></tr>
     <tr><td>المدفوع</td><td class="rnum">${n(p)} جنيه</td></tr>
     <tr><td>المتبقي عن الشهر</td><td class="rnum ${rest>0?'rno':'rok'}">${n(rest)} جنيه</td></tr>
     ${arr>0?`<tr><td>متأخرات شهور سابقة</td><td class="rnum rno">${n(arr)} جنيه</td></tr>`:''}
   </table>
   ${(s.note||s.rating)?`<h3 class="rh">ملاحظة المدرس</h3>${s.rating?`<div class="rstars">${stars(s.rating)}</div>`:''}${s.note?`<div class="rnote">${esc(s.note)}</div>`:''}`:''}
   <div class="rfoot"><span>اتعمل بواسطة تطبيق طلابي</span><span>${fmtD(ymd(new Date()))}</span></div>
  </section>`;
}
function viewRp(){
  const s=S.students.find(x=>x.id===S.repSid);
  if(!s)return `<div class="empty">اختار طالب من تبويب التقارير الأول، وبعدها تقدر تشوف تقرير الشهر وتحفظه PDF.</div>`;
  const m=S.repM||S.month;
  return `<div class="mbar noprint"><button data-act="repMv" data-args="${AJ([-1])}">الشهر اللي فات</button><b>${mlabel(m)}</b><button data-act="repMv" data-args="${AJ([1])}">الشهر الجاي</button></div>
  <div class="noprint" style="display:flex;gap:8px;margin:0 0 10px"><button class="pri" style="flex:1;margin:0" data-act="repPrint" data-args="${AJ([])}">احفظ PDF / اطبع</button><button class="sec" style="flex:1;margin:0" data-act="repBack" data-args="${AJ([])}">رجوع</button></div>
  ${repHTML(s,m)}`;
}
function repPick(sid){if(!sid)return;S.repSid=sid;S.repM=S.month;setTab('rp')}
function repMv(k){S.repM=shift(S.repM||S.month,k);render();window.scrollTo(0,0)}
function repBack(){setTab('r')}
function repPrint(){document.body.classList.add('printing');setTimeout(function(){try{window.print()}catch(e){};setTimeout(function(){document.body.classList.remove('printing')},500)},80)}

/* ===== v11.2: شهادة تقدير (تصميمين) ===== */
const CERT_R=['تفوق','حضور','تحسن','اجتهاد'];
const CERT_L={'تفوق':'لتفوّقه وحصوله على أعلى الدرجات','حضور':'لانتظامه وحضوره المستمر','تحسن':'لتحسّنه الملحوظ في مستواه','اجتهاد':'لاجتهاده ومشاركته في الحصة'};
const CERT_CORNER='<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#C9A227" stroke-linecap="round"><path d="M28 0A36 36 0 0 1 64 36" stroke-width="2"/><path d="M34 0A30 30 0 0 1 64 30" stroke-width="1.1"/><path d="M40 0A24 24 0 0 1 64 24" stroke-width="1.1" stroke-opacity=".65"/></g><circle cx="47" cy="47" r="2.4" fill="#C9A227"/></svg>';
const CERT_SEAL='<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="gld" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6D77A"/><stop offset=".5" stop-color="#D4A62A"/><stop offset="1" stop-color="#A97C15"/></linearGradient></defs><circle cx="60" cy="60" r="52" fill="url(#gld)" stroke="#8C6510" stroke-width="2"/><circle cx="60" cy="60" r="44" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/><circle cx="60" cy="60" r="36" fill="none" stroke="#8C6510" stroke-opacity=".5" stroke-width="1"/><path d="M60 30l6.5 13.5 14.8 2-10.8 10.4 2.6 14.7L60 63.4 46.9 70.6l2.6-14.7L38.7 45.5l14.8-2z" fill="#fff" fill-opacity=".92"/><text x="60" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#5C4308" font-family="Cairo,Tahoma,sans-serif">تقدير</text></svg>';
const CERT_RIBBON='<svg viewBox="0 0 120 60" aria-hidden="true"><path d="M46 0h12l14 54-20-11-20 11z" fill="#B23A2E"/><path d="M60 0h8l6 54-14-8z" fill="#8E2C22"/></svg>';
function certOpen(sid){S.certSid=sid;S.certReason=S.certReason||'تفوق';S.certStyle=S.certStyle||'modern';setTab('ce')}
function certReason(r){S.certReason=r;render()}
function certStyle(k){S.certStyle=k;render()}
function certName(v){M.tname=String(v||'');saveM()}
function certTitle(v){M.ttitle=String(v||'');saveM()}
function certPrint(){document.body.classList.add('printing');setTimeout(function(){try{window.print()}catch(e){};setTimeout(function(){document.body.classList.remove('printing')},500)},80)}
function certFit(){
  try{
    const f=document.getElementById('certfit'),p=document.getElementById('certpage');
    if(!f||!p)return;
    const w=f.clientWidth||340,k=w/702.99;
    p.style.transform='scale('+k+')';
    f.style.height=(994.2*k)+'px';
    const nm=p.querySelector('.cname');
    if(nm){
      nm.style.fontSize='';
      const max=nm.clientWidth||640;
      let fs=15;
      while(nm.scrollWidth>max&&fs>8){fs-=0.5;nm.style.fontSize=fs+'mm'}
    }
    const cl=p.querySelector('.cline');
    if(cl){cl.style.fontSize='';const m2=cl.clientWidth||600;let f2=5.6;while(cl.scrollWidth>m2&&f2>4){f2-=0.2;cl.style.fontSize=f2+'mm'}}
  }catch(e){}
}
function certHTML(s){
  const g=G(s.gid)||{},r=S.certReason||'تفوق',line=CERT_L[r]||CERT_L['تفوق'];
  const cls=S.certStyle==='modern'?'modern':'classic';
  const nm=esc(s.name),gn=esc(g.name||''),st=esc(g.stage||''),dt=fmtD(ymd(new Date()));
  const hasN=!!String(M.tname||'').trim(),hasT=!!String(M.ttitle||'').trim();
  const tn=hasN?esc(M.tname):'اسم المدرس',tt=hasT?esc(M.ttitle):'المنصب';
  const body=`<div class="clead">تُمنح هذه الشهادة إلى</div><div class="cname">${nm}</div><div class="cline">${line}${gn?` في ${gn}`:''}.</div>${st?`<div class="cstage">${st}</div>`:''}`;
  const wish='<div class="cwish">مع أطيب التمنيات بدوام التوفيق</div>';
  const sig=`<div class="csig${(hasN||hasT)?'':' ph'}"><div class="csigline"></div><b>${tn}</b><span>${tt}</span></div>`;
  if(cls==='modern'){
    return `<div class="certbox" id="certfit"><div class="cpage modern" id="certpage">
      <div class="mhead"><img class="mlogo" src="${LOGO}" alt=""><div class="mt"><b>شهادة تقدير</b><span>تطبيق طلابي</span></div></div>
      <div class="mwm"></div>
      <div class="mbody">${body}</div>${wish}
      <div class="mfoot"><div class="mseal">${CERT_SEAL}</div><div class="msigbox">${sig}<div class="mdate">${dt}</div></div></div>
      <div class="mbar"></div>
    </div></div>`;
  }
  return `<div class="certbox" id="certfit"><div class="cpage classic" id="certpage">
    <div class="cfo"></div>
    <div class="cwm"></div>
    <div class="ccorner tl">${CERT_CORNER}</div><div class="ccorner tr">${CERT_CORNER}</div><div class="ccorner bl">${CERT_CORNER}</div><div class="ccorner br">${CERT_CORNER}</div>
    <div class="ctitle"><div class="csmall">تطبيق طلابي</div><h1>شهادة تقدير</h1><div class="crule"></div></div>
    <div class="cbody">${body}</div>
    <div class="cseal">${CERT_SEAL}<div class="crib">${CERT_RIBBON}</div></div>
    ${wish}
    ${sig}
    <div class="cdate">${dt}</div>
  </div></div>`;
}
function viewCert(){
  const s=S.students.find(x=>x.id===S.certSid);
  if(!s)return `<div class="empty">اختار طالب من شيت الطالب، وبعدها تطلّع له شهادة تقدير.</div>`;
  const r=S.certReason||'تفوق',st=S.certStyle||'modern';
  return `<div class="noprint" style="display:flex;gap:8px;margin:0 0 10px"><button class="pri" style="flex:1;margin:0" data-act="certPrint" data-args="${AJ([])}">احفظ PDF / اطبع</button><button class="sec" style="flex:1;margin:0" data-act="setTab" data-args="${AJ(['home'])}">رجوع</button></div>
   <div class="noprint card" style="padding:12px 14px;margin-bottom:10px">
     <label style="margin-top:0">شكل الشهادة</label>
     <div class="chips"><button class="${st==='modern'?'pri':'sec'}" style="margin:0" data-act="certStyle" data-args="${AJ(['modern'])}">حديث نضيف</button><button class="${st==='classic'?'pri':'sec'}" style="margin:0" data-act="certStyle" data-args="${AJ(['classic'])}">كلاسيكي فخم</button></div>
     <label>سبب التقدير</label>
     <div class="chips">${CERT_R.map(x=>`<button class="${x===r?'pri':'sec'}" style="margin:0" data-act="certReason" data-args="${AJ([x])}">${x}</button>`).join('')}</div>
     <label>اسم المدرس</label><input value="${esc(M.tname||'')}" data-act="certName" data-args="${AJ(['@@value'])}" data-on="input" placeholder="اسمك زي ما تحب يظهر">
     <label>المنصب</label><input value="${esc(M.ttitle||'')}" data-act="certTitle" data-args="${AJ(['@@value'])}" data-on="input" placeholder="مثال: مدرس اللغة الإنجليزية">
   </div>
   ${certHTML(s)}`;
}
try{window.addEventListener('resize',function(){try{if(S.tab==='ce')certFit()}catch(e){}})}catch(e){}
