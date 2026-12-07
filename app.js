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
function snapshot(){return{app:'talabi',version:4,exportedAt:new Date().toISOString(),del:S.del||{students:{},groups:{}},groups:S.groups,students:S.students,pay:S.pay,pays:S.pays,charges:S.charges,moves:S.moves,exams:S.exams,att:S.att,off:S.off,log:S.log,hw:S.hw,settings:{lastBackup:M.lastBackup||0}}}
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
function sessLine(){const s=todaySessions();if(!s.length)return'';return `<div class="sessline"><b>حصص النهاردة:</b> ${s.map(x=>esc(x.g.name)+' الساعة '+t12(x.time)).join('، ')}</div>`}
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
const FKM={abs:'غياب متتالي',owe:'متأخرين في الدفع',drop:'درجات نازلة',hw:'واجبات مش مسلّمة'};
function fItem(s,sub,act,args,wk,wl){
  const bad=waBadNum(s);
  const wa=bad?`<span class="wa off" style="flex:none;min-width:auto;padding:6px 9px;font-size:12px">${bad}</span>`:`<a class="wa" style="flex:none;min-width:auto;padding:6px 9px;font-size:12px" href="${waLink(s,wk)}" target="_blank" rel="noopener">${WAI}${wl}</a>`;
  return `<div class="fitem"><button class="fname" data-seq="${AJ([['closeM',[]],[act,args]])}"><b>${esc(s.name)}</b><small>${gnm(s)}، ${sub}</small></button>${wa}</div>`;
}
function followOpen(k){
  const F=followData(),cm=F.cm;
  let rows='';
  if(k==='abs')rows=F.abs.map(x=>fItem(x.s,'غاب '+x.c+' مرات ورا بعض','evalModal',[x.s.id],'abs','غياب')).join('');
  if(k==='owe')rows=F.owe.map(x=>fItem(x.s,'باقي '+n(x.r)+' جنيه','monthPay',[cm,x.s.id],'owe','فلوس')).join('');
  if(k==='drop')rows=F.drop.map(x=>fItem(x.s,'نزل '+x.d+' نقطة','evalModal',[x.s.id],'grade','درجات')).join('');
  if(k==='hw')rows=F.hw.map(x=>fItem(x.s,x.m+' واجب مش مسلّم','evalModal',[x.s.id],'rep','تقرير')).join('');
  const hint={abs:'الطلاب اللي غابوا مرتين أو أكتر ورا بعض.',owe:'الطلاب اللي عليهم متبقي في شهر '+ML[+cm.slice(5)-1]+'.',drop:'الطلاب اللي درجاتهم نزلت ٥ نقط أو أكتر في آخر امتحان.',hw:'الطلاب اللي عندهم واجبات فات ميعادها ومتسلّمتش.'}[k];
  openM(`<h3>${FKM[k]}</h3><div class="mut" style="margin-bottom:8px">${hint}</div>${rows||'<div class="mut">مفيش حد في القايمة دي.</div>'}<button class="sec" style="width:100%;margin-top:10px" data-act="closeM" data-args="${AJ([])}">رجوع</button>`);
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
  if(/PERMISSION_DENIED|HTTP 403/.test(t))return 'السيرفر رفض العملية (قواعد الصلاحيات).';
  return 'حصلت مشكلة، جرّب تاني.'}
async function fbPost(url,body){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));return j}
async function fbAuth(kind,email,pass){const j=await fbPost('https://identitytoolkit.googleapis.com/v1/accounts:'+kind+'?key='+FB.apiKey,{email:email,password:pass,returnSecureToken:true});
  C.email=j.email||email;C.uid=j.localId;C.idToken=j.idToken;C.refresh=j.refreshToken;C.exp=Date.now()+(Number(j.expiresIn||3600)-60)*1000;saveC();return j}
async function fbRefresh(){if(!C.refresh)throw new Error('NO_AUTH');const j=await fbPost('https://securetoken.googleapis.com/v1/token?key='+FB.apiKey,{grant_type:'refresh_token',refresh_token:C.refresh});
  C.idToken=j.id_token;C.refresh=j.refresh_token||C.refresh;C.exp=Date.now()+(Number(j.expires_in||3600)-60)*1000;saveC()}
function fbUid(){try{if(window.AUTH&&AUTH.acc&&AUTH.acc.uid)return AUTH.acc.uid}catch(e){}return C.uid}
async function fbToken(){try{if(window.AUTH&&AUTH.acc&&AUTH.acc.uid&&typeof aFreshToken==='function')return await aFreshToken()}catch(e){}
  if(!C.idToken)throw new Error('NO_AUTH');if(Date.now()>C.exp)await fbRefresh();return C.idToken}
async function fbCToken(){if(!C.idToken)throw new Error('NO_AUTH');if(Date.now()>C.exp)await fbRefresh();return C.idToken}
const fbDoc=()=>'https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/users/'+encodeURIComponent(fbUid());
async function fbPush(payload){const t=await fbToken();const now=new Date().toISOString();
  try{localStorage.setItem('talabi-presync-v1',JSON.stringify(snapshot()))}catch(e){}
  const body={fields:{data:{stringValue:JSON.stringify(payload||snapshot())},updatedAt:{timestampValue:now},email:{stringValue:C.email||''}}};
  const r=await fetch(fbDoc()+'?updateMask.fieldPaths=data&updateMask.fieldPaths=updatedAt&updateMask.fieldPaths=email',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});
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
  /* v9.9: الحذف بيسيب علامة (del) محفوظة على الجهاز وفي السحابة — أي دمج أو سحب بيحترمها فمش بيرجّع المحذوف */
  const dl={students:{},groups:{}};
  [K.del||{},L.del||{}].forEach(function(src){['students','groups'].forEach(function(k){Object.entries((src&&src[k])||{}).forEach(function(en){const id=en[0],ts=en[1];if(!dl[k][id]||String(ts)>String(dl[k][id]))dl[k][id]=ts})})});
  const gone=function(id){return !!(dl.students[id]||dl.groups[id])};
  const ex={},exKeys=new Set([...Object.keys(L.exams||{}),...Object.keys(K.exams||{})]);
  exKeys.forEach(sid=>{const m={};(K.exams&&K.exams[sid]||[]).forEach(e=>{if(e&&e.d)m[e.d]=e});(L.exams&&L.exams[sid]||[]).forEach(e=>{if(e&&e.d)m[e.d]=e});
    const arr=Object.values(m).sort((x,y)=>x.d<y.d?-1:1);if(arr.length)ex[sid]=arr});
  const att={},dates=new Set([...Object.keys(L.att||{}),...Object.keys(K.att||{})]);
  dates.forEach(dt=>{const m=Object.assign({},(K.att&&K.att[dt])||{},(L.att&&L.att[dt])||{});if(Object.keys(m).length)att[dt]=m});
  const offm={};[].concat(K.off||[],L.off||[]).forEach(o=>{if(o&&o.d)offm[o.d+'|'+(o.g||'')]=o});
  const hwm={};(K.hw||[]).forEach(h=>{if(h&&h.id)hwm[h.id]=Object.assign({},h,{sub:Object.assign({},h.sub||{})})});
  (L.hw||[]).forEach(h=>{if(!h||!h.id)return;const b=hwm[h.id]||{};hwm[h.id]=Object.assign({},b,h,{sub:Object.assign({},b.sub||{},h.sub||{})})});
  const logm={};[].concat(K.log||[],L.log||[]).forEach(x=>{if(x)logm[(x.k||'')+'|'+(x.key||'')+'|'+(x.w||'')]=x});
  const pay={};[K.pay||{},L.pay||{}].forEach(src=>Object.entries(src).forEach(([sid,mm])=>Object.entries(mm||{}).forEach(([mo,v])=>{pay[sid]=pay[sid]||{};pay[sid][mo]=Math.max(Number(pay[sid][mo]||0),Number(v)||0)})));
  const att2={};Object.entries(att).forEach(function(en){const dt=en[0],m=en[1],o={};Object.entries(m||{}).forEach(function(e2){if(!gone(e2[0]))o[e2[0]]=e2[1]});if(Object.keys(o).length)att2[dt]=o});
  const ex2={};Object.entries(ex).forEach(function(en){if(!gone(en[0]))ex2[en[0]]=en[1]});
  const pay2={};Object.entries(pay).forEach(function(en){if(!gone(en[0]))pay2[en[0]]=en[1]});
  const hw2=Object.values(hwm).map(function(h){if(h&&h.sub){Object.keys(h.sub).forEach(function(sid){if(gone(sid))delete h.sub[sid]})}return h}).filter(function(h){return !(h&&dl.groups[h.gid])});
  return {app:'talabi',version:4,exportedAt:new Date().toISOString(),del:dl,
    groups:mergeById(L.groups,K.groups).filter(function(g){return !dl.groups[g.id]}),students:mergeById(L.students,K.students).filter(function(s){return !dl.students[s.id]&&!dl.groups[s.gid]}),pays:mergeById(L.pays,K.pays).filter(function(p){return !gone(p.sid)}),
    charges:mergeById(L.charges,K.charges).filter(function(c){return !gone(c.sid)}),moves:mergeById(L.moves,K.moves),exams:ex2,att:att2,
    off:Object.values(offm).filter(function(o){return !gone(o.sid)}),hw:hw2,log:Object.values(logm).sort((a,b)=>String(a.w||0)<String(b.w||0)?1:-1),pay:pay2};
}
function applyMerged(d){cMuteTouch=true;try{applySnap(d)}finally{cMuteTouch=false}}
function cloudAllowed(){try{if(!licOk())return trialLeft()>0;if(M.lic.plan==='P')return true;let x={};try{x=JSON.parse(localStorage.getItem('talabi-x9-v1')||'{}')||{}}catch(e){}if(!x.cg){if(!(C.idToken||C.email))return false;x.cg=Date.now()+7*864e5;try{localStorage.setItem('talabi-x9-v1',JSON.stringify(x))}catch(e){}}return Date.now()<x.cg}catch(e){return true}}
function cloudTouch(){if(cMuteTouch)return;if(!fbOn()||!C.idToken)return;if(navigator.onLine===false){C.pending=true;saveC();return}clearTimeout(cq);cq=setTimeout(()=>cloudSync(true),2500)}
async function cloudSync(quiet){
  if(!cloudAllowed())return;
  if(!fbOn()||!C.idToken||cBusy)return;
  if(navigator.onLine===false){C.pending=true;saveC();if(!quiet)toast('مفيش نت. هنحفظ أول ما النت يرجع');return}
  cBusy=true;
  try{
    let cloud=null;try{cloud=await fbPull()}catch(e){cloud=null}
    if(cloud){
      const local=snapshot(),merged=mergeSnap(local,cloud);
      if(snapWeight(local)<snapWeight(cloud)){
        applyMerged(merged);
        if(!quiet)toast('النسخة السحابية أكبر، رجّعناها وضفنا عليها اللي عندك');
      }else if(!quiet)toast('اتحفظت نسخة في السحابة');
      await fbPush(merged);
    }else{await fbPush(snapshot());if(!quiet)toast('اتحفظت نسخة في السحابة')}
    if(S.tab==='s')render();
  }catch(e){C.pending=true;saveC();if(!quiet)toast(fbErr(e.message))}finally{cBusy=false}}
window.addEventListener('online',()=>{if(fbOn()&&C.idToken)cloudSync(true)});
function applySnap(d){S.del=(d&&d.del)||{students:{},groups:{}};S.groups=d.groups||[];S.students=d.students||[];S.pay=d.pay||{};S.pays=migratePay(d);S.charges=Array.isArray(d.charges)?d.charges:[];S.moves=Array.isArray(d.moves)?d.moves:[];S.exams=d.exams||{};S.att=d.att||{};S.off=d.off||[];S.log=d.log||[];S.hw=d.hw||[];save();render()}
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
function licOk(){
  const l=M.lic;if(!l||!l.code||!l.until)return false;
  if(l.until<ymd(new Date()))return false;
  if(l.dev&&l.dev!==deviceKey()&&l.dev!==devId())return false;
  if(navigator.onLine===false)return (Date.now()-(l.checkedAt||0))<RECHECK_DAYS*864e5;
  return true;
}
function gateLocked(){return !licOk()&&trialLeft()<=0}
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
      else if(best)await fbTrialSet(best);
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
let licSyncing=false;
async function licSync(){
  if(licSyncing)return;licSyncing=true;
  try{if(fbOn()){await licSyncTrial();await licSyncLic()}}finally{licSyncing=false}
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
  licSync().then(()=>{
    if(gateLocked())showSub();
    else if(S.tab==='s')render();
  });
}
const PLAN_NAME=p=>p==='P'?'برو':'أساسي';
const ard=x=>String(x).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
function licMsg(t){const m=document.getElementById('licm');if(m)m.textContent=t}
async function licClaim(raw){
  const code=String(raw||'').toUpperCase().replace(/[\s-]/g,'');
  if(!/^[A-Z0-9]{8,20}$/.test(code))throw new Error('BAD_CODE');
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
    <div class="st"><span class="n">٣</span><div class="tx"><b>استلم كود التفعيل</b>الصقه في خانة «عندك كود تفعيل؟» تحت، والتطبيق هيفتح على طول.</div></div>
  </div></div>`;
}
function subPlans(){
  return `<div class="plan best"><b>⭐ أساسي</b><div class="pr">٩٩ جنيه / شهر</div><div class="ft">لحد ٥٠ طالب · حضور وغياب ودرجات وفلوس وواجبات · إرسال نتيجة الامتحان للجروب · شغل كامل أوفلاين وقفل برقم سري</div></div>
  <div class="plan"><b>✦ برو</b><div class="pr">١٩٩ جنيه / شهر</div><div class="ft">طلاب غير محدودين · كل مميزات أساسي + التقارير والنسخ الاحتياطي السحابي · دعم بأولوية</div></div>
  <div class="plan" style="border:2px solid #1F9D63"><b>📅 سنوي — وفّر شهرين</b><div class="pr">أساسي ٩٩٠ جنيه / سنة · برو ١٩٩٠ جنيه / سنة</div><div class="ft">نفس المميزات بسعر ١٠ شهور بدل ١٢ — وده اللي بننصح بيه لو المدرس مستمر.</div></div>`;
}
function renderSub(){
  const S2=document.getElementById('sub');if(!S2)return;
  S2.innerHTML=`<img src="${LOGO}" alt="" style="width:76px;height:76px;border-radius:20px;box-shadow:0 0 0 3px rgba(242,176,30,.9)">
  <div style="font-size:26px;font-weight:800;margin-top:8px">طلابي</div>
  ${M.lic&&M.lic.code?'<div style="font-size:20px;font-weight:800;margin:14px 0 6px">اشتراكك انتهى</div><div class="mut" style="line-height:1.8">بياناتك كلها زي ما هي، وهترجع تفتح بمجرد ما تجدّد الاشتراك.</div>':'<div style="font-size:20px;font-weight:800;margin:14px 0 6px">فترة التجربة المجانية خلصت</div><div class="mut" style="line-height:1.8">شكرًا إنك جربت طلابي ١٤ يوم. بياناتك كلها زي ما هي، وهترجع تفتح بمجرد ما تفعّل الاشتراك.</div>'}
  ${subSteps()}${subPlans()}
  <a class="pri" style="display:block;text-decoration:none;margin-top:14px;padding:14px;border-radius:14px;background:#1F9D63;color:#fff;font-weight:800" href="https://wa.me/${SUB_WA}?text=${encodeURIComponent('عايز أشترك في تطبيق طلابي')}" target="_blank" rel="noopener">للاشتراك على واتساب ${SUB_PHONE}</a>
  <div class="mut" style="margin-top:8px;font-size:13px;line-height:1.8">ادفع وابعت صورة إثبات الدفع على الرقم ده، وهيوصلك كود التفعيل.</div>
  <a style="display:block;text-decoration:none;margin-top:10px;padding:12px;border-radius:14px;background:#EEF3FA;color:#14213D;font-weight:700;font-size:14px;text-align:center" href="https://wa.me/${SUB_WA}?text=${encodeURIComponent('عندي مشكلة في تفعيل تطبيق طلابي')}" target="_blank" rel="noopener">عندي مشكلة في التفعيل — كلمنا واتساب</a>
  <div class="card" style="margin-top:16px;padding:14px;text-align:right"><b>عندك كود تفعيل؟</b><input id="licc" dir="ltr" autocapitalize="characters" placeholder="مثال: TLB7K2M9QX4P" style="margin-top:8px"><button class="pri" style="width:100%" data-act="activateCode" data-args="${AJ([])}">تفعيل</button><div id="licm" class="neg" style="min-height:18px;margin-top:6px"></div><div class="mut" style="font-size:12px">التفعيل محتاج نت مرة واحدة، وبعدها التطبيق شغال أوفلاين عادي.</div></div>
  <button class="sec" style="width:100%;margin-top:10px" data-act="exportBk" data-args="${AJ([])}">نزّل نسخة احتياطية من بياناتي</button>`;
}
function showSub(){renderSub();const s2=document.getElementById('sub');if(s2)s2.classList.add('on');document.body.classList.add('locked');closeM()}
function subCard(){
  if(licOk()){const l=M.lic;return `<b>الاشتراك: ${PLAN_NAME(l.plan)}</b><p class="mut" style="margin:6px 0 0">مفعّل لحد ${fmtD(l.until)}.</p>${(daysTo(l.until)!==null&&daysTo(l.until)<=14)?`<a class="pri" style="display:block;text-align:center;text-decoration:none;margin-top:8px;padding:12px;border-radius:12px;background:#1F9D63;color:#fff;font-weight:800" href="${renewLink(daysTo(l.until))}" target="_blank" rel="noopener">جدّد على واتساب</a>`:''}<button class="sec" style="width:100%" data-act="licForm" data-args="${AJ([])}">تغيير كود التفعيل</button>`}
  const d=trialLeft();
  return `<b>التجربة المجانية</b><p class="mut" style="margin:6px 0 0">${d>0?'باقي '+ard(d)+' يوم في التجربة المجانية.':'التجربة خلصت.'}</p><button class="pri" style="width:100%" data-act="showSub" data-args="${AJ([])}">${d>0?'خطط الاشتراك':'فعّل الاشتراك'}</button>`;
}
function licForm(){
  openM(`<h3>كود التفعيل</h3><div class="mut">الصق الكود اللي وصلك بعد الاشتراك.</div><input id="licc" dir="ltr" autocapitalize="characters" placeholder="مثال: TLB7K2M9QX4P"><div id="licm" class="neg" style="min-height:18px"></div><button class="pri" style="width:100%" data-act="activateCode" data-args="${AJ([])}">تفعيل</button><button class="sec" style="width:100%" data-act="closeM" data-args="${AJ([])}">رجوع</button>`);
}
function renewLink(d){
  const l=M.lic||{};
  const t='عايز أجدد اشتراك طلابي ('+PLAN_NAME(l.plan)+'). '+(d<=0?'الاشتراك انتهى':'الاشتراك ينتهي بعد '+d+' يوم')+' (لحد '+(l.until||'')+').';
  return 'https://wa.me/'+SUB_WA+'?text='+encodeURIComponent(t);
}
function trialNote(){
  if(licOk()){
    const d=daysTo(M.lic&&M.lic.until);
    if(d!==null&&d<=7){
      const late=d<=0,msg=late?'اشتراكك انتهى النهاردة':d===1?'اشتراكك ينتهي بكرة':'اشتراكك ينتهي بعد '+ard(d)+' أيام';
      return `<section class="rnbar${late?' late':''}"><b>${msg}</b><small>جدّد دلوقتي عشان التطبيق يفضل شغال من غير توقف. السنوي بيوفّر شهرين.</small><div class="rb"><a href="${renewLink(d)}" target="_blank" rel="noopener">جدّد على واتساب</a><button data-act="showSub" data-args="${AJ([])}">الخطط والأسعار</button></div></section>`;
    }
    if(d!==null&&d<=14)return `<section class="bknote" style="cursor:pointer" data-act="showSub" data-args="${AJ([])}">اشتراكك ينتهي بعد ${ard(d)} يوم — <u>شوف خطط التجديد</u></section>`;
    return '';
  }
  const d=trialLeft();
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
  const g=G(gid);let added=0;
  list.forEach(x=>{S.students.push({id:uid(),name:x.name,phone:x.phone,gphone:x.gphone,gid,fee:x.fee||0,start:S.month,startDay:S.month+'-01'});added++});
  log('stu','تم استيراد '+added+' طالب لمجموعة '+((g&&g.name)||''),null);
  save();closeM();render();toast('تم استيراد '+added+' طالب');
}

loadM();loadC();load();licBoot();if(fbOn()&&C.idToken)cloudSync(true);setTimeout(function(){try{fbMigrateLegacy()}catch(e){}},4000);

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
function repPicker(){
  const opts=S.groups.map(g=>{const st=inG(g).filter(s=>!s.paused).sort((a,b)=>a.name.localeCompare(b.name,'ar'));if(!st.length)return'';return `<optgroup label="${esc(g.name)}">`+st.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')+`</optgroup>`}).join('');
  if(!opts)return '';
  return `<section class="card" style="padding:12px 14px;margin-bottom:10px"><b>تقرير الشهر لولي الأمر (PDF)</b><p class="mut" style="margin:6px 0 8px">اختار الطالب، راجع التقرير، وبعدها احفظه PDF أو اطبعه.</p><select data-act="repPick" data-on="change" data-args="${AJ(['@@value'])}"><option value="">اختار طالب…</option>${opts}</select></section>`;
}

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
