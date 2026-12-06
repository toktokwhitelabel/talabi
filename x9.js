/* ================= طلابي v9 =================
   ١) تصدير Excel / CSV للحضور والمدفوعات
   ٢) إيصالات دفع قابلة للطباعة
   ٣) النسخ الاحتياطي السحابي في خطة برو
   ============================================ */
(function(){
'use strict';
var XK='talabi-x9-v1';
function xget(){try{return JSON.parse(localStorage.getItem(XK)||'{}')||{}}catch(e){return {}}}
function xput(o){try{localStorage.setItem(XK,JSON.stringify(o))}catch(e){}}
function g$(id){return document.getElementById(id)}
function E(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function N(x){return Number(x||0)}
function money(x){return Number(x||0).toLocaleString('en-US')}

/* ---------- كتابة ملف xlsx ---------- */
var CRC=null;
function crc32(u8){
  if(!CRC){CRC=new Uint32Array(256);for(var i=0;i<256;i++){var c=i;for(var k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);CRC[i]=c>>>0}}
  var r=0xFFFFFFFF;for(var j=0;j<u8.length;j++)r=CRC[(r^u8[j])&255]^(r>>>8);
  return (r^0xFFFFFFFF)>>>0;
}
function u8(s){return new TextEncoder().encode(s)}
function zip(files){
  var parts=[],cen=[],off=0;
  function w16(a,v){a.push(v&255,(v>>>8)&255)}
  function w32(a,v){a.push(v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255)}
  files.forEach(function(f){
    var nm=u8(f.name),d=f.data,crc=crc32(d),h=[];
    w32(h,0x04034b50);w16(h,20);w16(h,0x0800);w16(h,0);w16(h,0);w16(h,0x21);
    w32(h,crc);w32(h,d.length);w32(h,d.length);w16(h,nm.length);w16(h,0);
    parts.push(new Uint8Array(h),nm,d);
    var c=[];
    w32(c,0x02014b50);w16(c,20);w16(c,20);w16(c,0x0800);w16(c,0);w16(c,0);w16(c,0x21);
    w32(c,crc);w32(c,d.length);w32(c,d.length);w16(c,nm.length);w16(c,0);w16(c,0);w16(c,0);w16(c,0);w32(c,0);w32(c,off);
    cen.push(new Uint8Array(c),nm);
    off+=h.length+nm.length+d.length;
  });
  var cl=0;cen.forEach(function(x){cl+=x.length});
  var e=[];w32(e,0x06054b50);w16(e,0);w16(e,0);w16(e,files.length);w16(e,files.length);w32(e,cl);w32(e,off);w16(e,0);
  var all=parts.concat(cen,[new Uint8Array(e)]),tot=0;all.forEach(function(x){tot+=x.length});
  var out=new Uint8Array(tot),p=0;all.forEach(function(x){out.set(x,p);p+=x.length});
  return out;
}
function colName(i){var s='';i++;while(i>0){var m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
function xmlEsc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'')}
function sheetXml(rows,hdrRows,totRows){
  var widths=[];
  rows.forEach(function(r){r.forEach(function(v,i){var l=String(v==null?'':v).length;if(l>(widths[i]||0))widths[i]=l})});
  var cols='<cols>'+widths.map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.min(40,Math.max(10,w+4))+'" customWidth="1"/>'}).join('')+'</cols>';
  var sd='';
  rows.forEach(function(r,ri){
    var st=hdrRows&&hdrRows.indexOf(ri)>=0?1:(totRows&&totRows.indexOf(ri)>=0?2:0);
    sd+='<row r="'+(ri+1)+'">';
    r.forEach(function(v,ci){
      if(v===null||v===undefined||v==='')return;
      var ref=colName(ci)+(ri+1);
      if(typeof v==='number'&&isFinite(v))sd+='<c r="'+ref+'"'+(st?' s="'+st+'"':' s="3"')+'><v>'+v+'</v></c>';
      else sd+='<c r="'+ref+'" t="inlineStr"'+(st?' s="'+st+'"':' s="4"')+'><is><t xml:space="preserve">'+xmlEsc(v)+'</t></is></c>';
    });
    sd+='</row>';
  });
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>'+cols+'<sheetData>'+sd+'</sheetData></worksheet>';
}
function safeName(n,used){
  var s=String(n).replace(/[\[\]\:\*\?\/\\]/g,' ').slice(0,31)||'Sheet';
  var b=s,i=2;while(used.indexOf(s)>=0){s=b.slice(0,28)+' '+i;i++}
  used.push(s);return s;
}
function buildXlsx(sheets){
  var used=[],names=sheets.map(function(s){return safeName(s.name,used)});
  var files=[];
  files.push({name:'[Content_Types].xml',data:u8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map(function(s,i){return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'}).join('')+'</Types>')});
  files.push({name:'_rels/.rels',data:u8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')});
  files.push({name:'xl/workbook.xml',data:u8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+names.map(function(n,i){return '<sheet name="'+xmlEsc(n)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>'}).join('')+'</sheets></workbook>')});
  files.push({name:'xl/_rels/workbook.xml.rels',data:u8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map(function(s,i){return '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>'}).join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')});
  files.push({name:'xl/styles.xml',data:u8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE9FB"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="right"/></xf></cellXfs></styleSheet>')});
  sheets.forEach(function(s,i){files.push({name:'xl/worksheets/sheet'+(i+1)+'.xml',data:u8(sheetXml(s.rows,[0],s.tot||[]))})});
  return zip(files);
}
function csvCell(v){
  if(v===null||v===undefined)return '';
  if(typeof v==='number')return String(v);
  var s=String(v);
  if(/^0\d{6,}$/.test(s))return '="'+s+'"';
  if(/^[=+\-@\t\r]/.test(s))s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
}
function buildCsv(sheets){
  var out='\ufeffsep=,\r\n';
  sheets.forEach(function(s,i){
    if(sheets.length>1)out+=csvCell(s.name)+'\r\n';
    s.rows.forEach(function(r){out+=r.map(csvCell).join(',')+'\r\n'});
    if(i<sheets.length-1)out+='\r\n';
  });
  return out;
}

/* ---------- تجهيز البيانات ---------- */
function selStudents(gid){
  var st=S.students.filter(function(s){return !gid||s.gid===gid});
  var gi={};S.groups.forEach(function(g,i){gi[g.id]=i});
  st.sort(function(a,b){var x=(gi[a.gid]==null?999:gi[a.gid])-(gi[b.gid]==null?999:gi[b.gid]);return x||String(a.name).localeCompare(String(b.name),'ar')});
  return st;
}
function gname(s){var g=S.groups.find(function(x){return x.id===s.gid});return g?g.name:''}
function phoneCell(p){return p?String(p):''}
function paySheet(gid,m){
  var rows=[['المجموعة','الطالب','تليفون ولي الأمر','المطلوب','مصاريف إضافية','المدفوع','المتبقي','الحالة']];
  var td=0,tp=0,tr=0,tc=0;
  selStudents(gid).forEach(function(s){
    if(s.start&&s.start>m&&!paid(s,m))return;
    var d=due(s,m),p=paid(s,m),r=Math.max(0,d-p),c=chgOf(s,m);
    var stt=s.paused?'موقوف':(p>=d&&d>0)?'مدفوع':p>0?'جزئي':(d>0?'لم يدفع':'-');
    td+=d;tp+=p;tr+=r;tc+=c;
    rows.push([gname(s),s.name||'',phoneCell(s.gphone),N(d),N(c),N(p),N(r),stt]);
  });
  rows.push(['','الإجمالي','',td,tc,tp,tr,'']);
  return {name:'المدفوعات',rows:rows,tot:[rows.length-1]};
}
function logSheet(gid,m,all){
  var ids={};selStudents(gid).forEach(function(s){ids[s.id]=s});
  var l=S.pays.filter(function(p){return ids[p.sid]&&(all||p.m===m)});
  l.sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0});
  var rows=[['التاريخ','الطالب','المجموعة','عن شهر','المبلغ','ملاحظة']],t=0;
  l.forEach(function(p){var s=ids[p.sid];t+=N(p.a);rows.push([String(p.d||''),s.name||'',gname(s),mlabel(p.m),N(p.a),p.t||''])});
  rows.push(['','','','الإجمالي',t,'']);
  return {name:'سجل الدفعات',rows:rows,tot:[rows.length-1]};
}
function attSheet(gid,m){
  var st=selStudents(gid),ids={};st.forEach(function(s){ids[s.id]=1});
  var dates=Object.keys(S.att||{}).filter(function(d){
    if(String(d).slice(0,7)!==m)return false;
    var x=S.att[d]||{};return Object.keys(x).some(function(k){return ids[k]});
  }).sort();
  var head=['المجموعة','الطالب'].concat(dates).concat(['حضور','غياب','بعذر','نسبة الحضور %']);
  var rows=[head];
  st.forEach(function(s){
    var p=0,a=0,e=0,r=[gname(s),s.name||''];
    dates.forEach(function(d){
      var v=(S.att[d]||{})[s.id],off=offOf(s.gid,d);
      if(off){r.push('إجازة');return}
      if(!v){r.push('');return}
      if(v==='p'){p++;r.push('حاضر')}else if(v==='a'){a++;r.push('غائب')}else{e++;r.push('بعذر')}
    });
    r.push(p,a,e,(p+a)?Math.round(p/(p+a)*100):'');
    rows.push(r);
  });
  return {name:'الحضور',rows:rows};
}
function monthsList(){
  var min=S.month||ym(new Date()),cur=ym(new Date());
  S.students.forEach(function(s){if(s.start&&s.start<min)min=s.start});
  S.pays.forEach(function(p){if(p.m&&p.m<min)min=p.m});
  Object.keys(S.att||{}).forEach(function(d){var k=String(d).slice(0,7);if(k<min)min=k});
  var max=cur>S.month?cur:S.month,out=[],y=+min.slice(0,4),mo=+min.slice(5,7);
  var guard=0;
  while(guard++<120){var k=y+'-'+String(mo).padStart(2,'0');out.push(k);if(k>=max)break;mo++;if(mo>12){mo=1;y++}}
  return out.reverse();
}
function x9Modal(){
  var ms=monthsList(),cur=S.month;
  var gs='<option value="">كل المجموعات</option>'+S.groups.map(function(g){return '<option value="'+E(g.id)+'">'+E(g.name)+'</option>'}).join('');
  var mo=ms.map(function(k){return '<option value="'+k+'"'+(k===cur?' selected':'')+'>'+E(mlabel(k))+'</option>'}).join('');
  openM('<h3>تصدير إلى Excel</h3><div class="mut">الملف بيفتح في Excel بالعربي، والبيانات بتتنزّل على موبايلك.</div>'
   +'<label>المجموعة</label><select id="x9g">'+gs+'</select>'
   +'<label>الشهر</label><select id="x9m">'+mo+'</select>'
   +'<label>سجل الدفعات</label><select id="x9p"><option value="m">الشهر ده بس</option><option value="a">كل الشهور</option></select>'
   +'<label>الصيغة</label><select id="x9f"><option value="x">Excel (‎.xlsx)</option><option value="c">CSV</option></select>'
   +'<button class="pri" data-act="x9Go" data-args="[&quot;all&quot;]">تصدير الحضور والمدفوعات</button>'
   +'<div class="two"><button class="sec" style="margin:0" data-act="x9Go" data-args="[&quot;att&quot;]">الحضور بس</button><button class="sec" style="margin:0" data-act="x9Go" data-args="[&quot;pay&quot;]">المدفوعات بس</button></div>'
   +'<div class="mut" id="x9msg" style="margin-top:8px;font-size:13px"></div>');
}
function x9Data(kind,gid,m,all){
  var sh=[];
  if(kind==='all'||kind==='pay'){sh.push(paySheet(gid,m));sh.push(logSheet(gid,m,all))}
  if(kind==='all'||kind==='att')sh.push(attSheet(gid,m));
  return sh;
}
function dl(bytes,name,type){
  var u=URL.createObjectURL(new Blob([bytes],{type:type}));
  var a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},8000);
}
function x9Go(kind){
  try{
    var gid=g$('x9g').value,m=g$('x9m').value,all=g$('x9p').value==='a',f=g$('x9f').value;
    if(!S.students.length){toast('مفيش طلاب لسه');return}
    var sh=x9Data(kind,gid,m,all);
    var base='talabi-'+(kind==='all'?'export':kind==='att'?'attendance':'payments')+'-'+m;
    if(f==='c'){dl(buildCsv(sh),base+'.csv','text/csv;charset=utf-8')}
    else{dl(buildXlsx(sh),base+'.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
    var mg=g$('x9msg');if(mg)mg.textContent='تم تنزيل الملف: '+base+(f==='c'?'.csv':'.xlsx');
    toast('تم تنزيل الملف');
  }catch(e){toast('حصلت مشكلة في التصدير');try{console.error(e)}catch(_){}}
}

/* ---------- الإيصالات ---------- */
function teacherName(){
  var t='';
  try{t=(JSON.parse(localStorage.getItem('talabi-v8-v1')||'{}').tname)||''}catch(e){}
  var x=xget();
  return String(x.tn||t||'');
}
function rcData(pid){
  var p=S.pays.find(function(x){return x.id===pid});if(!p)return null;
  var s=S.students.find(function(x){return x.id===p.sid});if(!s)return null;
  var m=p.m,l=S.pays.filter(function(x){return x.sid===s.id&&x.m===m});
  var idx=l.indexOf(p),sorted=l.map(function(x,i){return {x:x,i:i}}).sort(function(a,b){return a.x.d<b.x.d?-1:a.x.d>b.x.d?1:a.i-b.i});
  var cum=0;for(var i=0;i<sorted.length;i++){cum+=N(sorted[i].x.a);if(sorted[i].x===p)break}
  var d=due(s,m);
  return {p:p,s:s,g:gname(s),m:m,amt:N(p.a),due:d,cum:cum,rest:Math.max(0,d-cum),no:'R-'+String(pid).slice(-6).toUpperCase()};
}
function rcHtml(r,tn){
  var rows=[['اسم الطالب',E(r.s.name)],['المجموعة',E(r.g||'-')],['عن شهر',E(mlabel(r.m))],['إجمالي المطلوب عن الشهر',money(r.due)+' جنيه'],['إجمالي المدفوع حتى الآن',money(r.cum)+' جنيه'],['المتبقي',r.rest>0?money(r.rest)+' جنيه':'لا يوجد (مدفوع بالكامل)']];
  if(r.p.t)rows.push(['ملاحظة',E(r.p.t)]);
  return '<div class="x9r"><div class="x9h"><div class="x9t">إيصال دفع</div><div class="x9s">'+(tn?E(tn):'طلابي')+'</div></div>'
   +'<div class="x9m"><span>رقم الإيصال: <b dir="ltr">'+E(r.no)+'</b></span><span>التاريخ: '+E(fmtD(String(r.p.d||ymd(new Date()))))+'</span></div>'
   +'<div class="x9a"><small>المبلغ المدفوع</small><b>'+money(r.amt)+' جنيه</b></div>'
   +'<table class="x9tb">'+rows.map(function(x){return '<tr><td>'+x[0]+'</td><td>'+x[1]+'</td></tr>'}).join('')+'</table>'
   +'<div class="x9f"><span>توقيع المدرس: ____________</span><span>تم استلام المبلغ بالكامل</span></div></div>';
}
function x9Receipt(pid){
  var r=rcData(pid);if(!r){toast('الدفعة مش موجودة');return}
  var tn=teacherName();
  openM('<h3>إيصال دفع</h3><div id="x9prev">'+rcHtml(r,tn)+'</div>'
   +'<label style="margin-top:10px">اسم المدرس على الإيصال</label><input id="x9tn" value="'+E(tn)+'" placeholder="مثال: أ. محمد أحمد" data-act="x9Tn" data-args="'+AJ([pid])+'" data-on="input">'
   +'<button class="pri" data-act="x9Print" data-args="'+AJ([pid])+'">طباعة / حفظ PDF</button>'
   +'<button class="sec" style="width:100%" data-act="x9Wa" data-args="'+AJ([pid])+'">إرسال الإيصال واتساب لولي الأمر</button>');
}
function x9Tn(pid){
  var v=(g$('x9tn').value||'').slice(0,80),x=xget();x.tn=v;xput(x);
  var r=rcData(pid),el=g$('x9prev');if(r&&el)el.innerHTML=rcHtml(r,v);
}
function x9Print(pid){
  var r=rcData(pid);if(!r)return;
  var old=g$('x9print');if(old)old.remove();
  var d=document.createElement('div');d.id='x9print';d.dir='rtl';d.innerHTML=rcHtml(r,teacherName());
  document.body.appendChild(d);
  var clean=function(){var e=g$('x9print');if(e)e.remove();window.removeEventListener('afterprint',clean)};
  window.addEventListener('afterprint',clean);
  setTimeout(function(){try{window.print()}catch(e){clean()}},60);
}
function waNum(p){var d=String(p||'').replace(/[^0-9]/g,'');if(!d)return '';if(d.indexOf('00')===0)d=d.slice(2);if(d.charAt(0)==='0')d='2'+d;else if(d.length===10&&d.indexOf('20')!==0)d='20'+d;return d}
function x9Wa(pid){
  var r=rcData(pid);if(!r)return;
  var tn=teacherName();
  var t='إيصال دفع'+(tn?' - '+tn:'')+'\nرقم الإيصال: '+r.no+'\nالتاريخ: '+fmtD(String(r.p.d||ymd(new Date())))+'\nالطالب: '+r.s.name+'\nالمجموعة: '+(r.g||'-')+'\nعن شهر: '+mlabel(r.m)+'\nالمبلغ المدفوع: '+money(r.amt)+' جنيه\nإجمالي المطلوب: '+money(r.due)+' جنيه\nالمتبقي: '+money(r.rest)+' جنيه\nشكرًا لحضرتك.';
  var u='https://wa.me/'+waNum(r.s.gphone)+'?text='+encodeURIComponent(t);
  try{window.open(u,'_blank')}catch(e){location.href=u}
}

/* ---------- النسخ السحابي: خطة برو ---------- */
function isPlanBasic(){try{return !!(licOk()&&M.lic&&M.lic.plan!=='P')}catch(e){return false}}
function graceEnd(){return xget().cg||0}
function upLink(){
  try{return 'https://wa.me/'+SUB_WA+'?text='+encodeURIComponent('عايز أرقّي اشتراكي لخطة برو في طلابي')}catch(e){return '#'}
}
function daysLeft(){return Math.max(1,Math.ceil((graceEnd()-Date.now())/864e5))}
function ard9(x){return String(x).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})}
function lockedCard(){
  var signed=false;try{signed=!!(C.idToken||C.email)}catch(e){}
  return '<h4>النسخ الاحتياطي السحابي</h4><p class="mut">النسخ الاحتياطي السحابي في خطة برو. بياناتك شغالة عادي على موبايلك في الخطة الأساسية، وتقدر تنزّل نسخة على موبايلك في أي وقت.</p>'
   +(signed?'<p class="mut">المزامنة مع السحابة وقفت. بياناتك اللي اتحفظت قبل كده في السحابة متأمنة، وبترجع لما تترقّى لبرو.</p>':'')
   +'<a class="pri" style="display:block;text-align:center;text-decoration:none;padding:12px;border-radius:12px;font-weight:800;margin-top:6px" href="'+upLink()+'" target="_blank" rel="noopener">ترقية لخطة برو على واتساب</a>'
   +'<button class="sec" style="width:100%" data-act="exportBk" data-args="[]">تنزيل نسخة على الموبايل</button>';
}
function graceCard(){
  var dt=new Date(graceEnd());
  return '<div style="background:var(--warnbg);color:var(--warn);border-radius:12px;padding:12px;margin-bottom:10px;line-height:1.8"><b>النسخ السحابي هيقف بعد '+ard9(daysLeft())+' يوم</b><br>النسخ الاحتياطي السحابي بقى في خطة برو. اتأكد إن بياناتك محفوظة عندك: نزّل نسخة على الموبايل دلوقتي، أو رقّي لبرو عشان المزامنة تفضل شغالة. بياناتك على الموبايل مش هتتأثر.'
   +'<button class="sec" style="width:100%;margin-top:8px" data-act="exportBk" data-args="[]">تنزيل نسخة على الموبايل</button>'
   +'<a style="display:block;text-align:center;text-decoration:none;margin-top:8px;padding:10px;border-radius:12px;background:#fff;color:var(--ink);font-weight:700" href="'+upLink()+'" target="_blank" rel="noopener">ترقية لخطة برو</a></div>';
}
var _cs=window.cloudSec;
window.cloudSec=function(){
  try{
    if(!fbOn())return _cs();
    if(isPlanBasic()){
      if(cloudAllowed())return graceCard()+_cs();
      return lockedCard();
    }
  }catch(e){}
  return _cs();
};
var _cn=window.cloudNote;
window.cloudNote=function(){
  try{
    if(!fbOn())return '';
    if(isPlanBasic()){
      var signed=!!(C.idToken||C.email);
      if(signed&&cloudAllowed())return '<section class="bknote" data-act="setTab" data-args="[&quot;s&quot;]">النسخ السحابي هيقف بعد '+ard9(daysLeft())+' يوم (بقى في خطة برو). <u>خد نسخة دلوقتي</u></section>';
      return '';
    }
  }catch(e){}
  return _cn();
};
function wrapGate(name){
  var f=window[name];if(typeof f!=='function')return;
  window[name]=function(b){
    try{
      if(!cloudAllowed()){
        var m=g$('fbm');if(m)m.textContent='النسخ الاحتياطي السحابي في خطة برو.';
        toast('النسخ الاحتياطي السحابي في خطة برو');
        return;
      }
    }catch(e){}
    return f.apply(this,arguments);
  };
}
wrapGate('cloudSignUp');wrapGate('cloudSignIn');wrapGate('cloudRestore');

/* ---------- ربط مع التطبيق ---------- */
var st=document.createElement('style');
st.textContent='#x9print{display:none}'
 +'.x9r{border:2px solid #14213D;border-radius:14px;padding:16px;background:#fff;color:#14213D;line-height:1.7}'
 +'.x9h{text-align:center;border-bottom:2px solid #F2B01E;padding-bottom:8px;margin-bottom:10px}.x9t{font-size:22px;font-weight:800}.x9s{font-size:16px;color:#6B7690}'
 +'.x9m{display:flex;justify-content:space-between;gap:8px;font-size:14px;margin-bottom:10px;flex-wrap:wrap}'
 +'.x9a{text-align:center;background:#EEF3FA;border-radius:12px;padding:10px;margin-bottom:10px}.x9a small{display:block;color:#6B7690}.x9a b{font-size:26px}'
 +'.x9tb{width:100%;border-collapse:collapse;font-size:15px}.x9tb td{padding:7px 4px;border-bottom:1px solid #E1E7F1}.x9tb td:first-child{color:#6B7690;width:48%}'
 +'.x9f{display:flex;justify-content:space-between;gap:8px;margin-top:26px;font-size:13px;color:#6B7690;flex-wrap:wrap}'
 +'@media print{body>*:not(#x9print){display:none!important}#x9print{display:block!important}body{background:#fff!important;padding:0!important;max-width:none!important}.x9r{border-color:#000;max-width:680px;margin:0 auto;font-size:19px}.x9a b{font-size:32px}.x9tb{font-size:18px}@page{margin:14mm}}';
document.head.appendChild(st);
var _pm=window.payModal;
window.payModal=function(id){
  _pm(id);
  try{
    document.querySelectorAll('#sheet .sl').forEach(function(row){
      var b=row.querySelector('button[onclick^="delPay("]');if(!b)return;
      var mt=/delPay\('([^']+)'\)/.exec(b.getAttribute('onclick')||'');if(!mt)return;
      var rb=document.createElement('button');rb.textContent='إيصال';rb.style.margin='0 10px';rb.setAttribute('onclick',"x9Receipt('"+mt[1]+"')");
      row.insertBefore(rb,b);
    });
  }catch(e){}
};
var _render=window.render;
window.render=function(){
  _render();
  try{
    var t=S.tab;
    if(t==='c'||t==='h'||t==='r'||t==='s'){
      var h=document.querySelector('#app>header');
      var html='<button class="sec" style="width:100%;margin:0 0 10px" data-act="x9Modal" data-args="[]">📊 تصدير Excel (الحضور والمدفوعات)</button>';
      if(h)h.insertAdjacentHTML('afterend',html);
    }
  }catch(e){}
};
window.x9Modal=x9Modal;window.x9Go=x9Go;window.x9Receipt=x9Receipt;window.x9Print=x9Print;window.x9Wa=x9Wa;window.x9Tn=x9Tn;
window.__x9=window.__x9||{buildXlsx:buildXlsx,buildCsv:buildCsv,x9Data:x9Data,rcData:rcData};
try{render()}catch(e){}
})();
