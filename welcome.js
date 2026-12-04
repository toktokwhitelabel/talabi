/* Talabi extension: welcome offer for new students + teacher profile page (free, no server). */
(function(){
  var PK='talabi-profile-v1',BASE=location.origin+location.pathname.replace(/[^\/]*$/,'');
  function getP(){try{return JSON.parse(localStorage.getItem(PK))||{}}catch(e){return{}}}
  function setP(p){try{localStorage.setItem(PK,JSON.stringify(p))}catch(e){}}
  function b64u(str){var b=btoa(unescape(encodeURIComponent(str)));return b.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function rid(){var a='abcdefghjkmnpqrstuvwxyz23456789',s='',r=new Uint8Array(8);crypto.getRandomValues(r);for(var i=0;i<8;i++)s+=a[r[i]%a.length];return s}
 function pLink(p){return p.pid?BASE+'t.html?id='+p.pid:BASE+'t.html#'+b64u(JSON.stringify({n:p.name||'',s:p.subject||'',p:p.phone||''}))}
 function publish(p,im){return new Promise(function(res){try{p=p||getP();if(!p.name||typeof C==='undefined'||!C.uid||(!C.refresh&&!C.idToken))return res();var own=p.pid&&p.po===C.uid;if(im&&own)return res();var id=own?p.pid:rid();
 fbToken().then(function(t){var F=function(v,n){return{stringValue:String(v||'').slice(0,n)}};var body={fields:{owner:F(C.uid,100),n:F(p.name,80),s:F(p.subject,80),b:F(p.bio,600),p:F(p.phone,20),u:{timestampValue:new Date().toISOString()}}};
 return fetch('https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/teacherPages/'+id,{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)}).then(function(r){if(r.ok){var q=getP();q.pid=id;q.po=C.uid;setP(q)}res()})}).catch(function(){res()})}catch(e){res()}})}
  function welcomeMsg(s){var p=getP(),g=(G(s.gid)||{}).name||'';
    return '\u0627\u0644\u0633\u0644\u0627\u0645 \u0639\u0644\u064a\u0643\u0645 \u0648\u0631\u062d\u0645\u0629 \u0627\u0644\u0644\u0647\u060c\n\u0623\u0647\u0644\u0627\u064b \u0628\u0627\u0644\u0637\u0627\u0644\u0628 '+s.name+(g?' \u0641\u064a \u0645\u062c\u0645\u0648\u0639\u0629 '+g:'')+' \ud83c\udf1f\n'+(p.name?'\u0623\u0646\u0627 '+p.name+(p.subject?' \u0645\u062f\u0631\u0633 '+p.subject:'')+'\u060c \u064a\u0633\u0639\u062f\u0646\u064a \u0627\u0646\u0636\u0645\u0627\u0645\u0647 \u0648\u0647\u0643\u0648\u0646 \u0645\u0639\u0627\u0647 \u062e\u0637\u0648\u0629 \u0628\u062e\u0637\u0648\u0629.':'\u064a\u0633\u0639\u062f\u0646\u0627 \u0627\u0646\u0636\u0645\u0627\u0645\u0647\u060c \u0648\u0647\u0646\u0643\u0648\u0646 \u0645\u0639\u0627\u0647 \u062e\u0637\u0648\u0629 \u0628\u062e\u0637\u0648\u0629.')+'\n\u0647\u062a\u0648\u0635\u0644\u0643\u0645 \u0647\u0646\u0627 \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u062d\u0636\u0648\u0631 \u0648\u0627\u0644\u062f\u0631\u062c\u0627\u062a. \u0648\u0623\u064a \u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0623\u0646\u0627 \u0645\u0648\u062c\u0648\u062f.'+(p.name?'\n\u0635\u0641\u062d\u062a\u064a \u0627\u0644\u0634\u062e\u0635\u064a\u0629: '+pLink(p):'')+'\n\u0634\u0643\u0631\u064b\u0627 \u0644\u062d\u0636\u0631\u062a\u0643.'}
  window.welcomeSend=function(num){var t=(document.getElementById('wmt')||{}).value||'';window.open('https://wa.me/'+num+'?text='+encodeURIComponent(t),'_blank','noopener');closeM()};
  function offer(id){var s=S.students.find(function(x){return x.id===id});if(!s)return;var num=waNum(waRaw(s));if(!num||num==='bad')return;
    openM('<h3>\u0631\u0633\u0627\u0644\u0629 \u062a\u0631\u062d\u064a\u0628</h3><div class="mut">\u0627\u0628\u0639\u062a\u0647\u0627 \u0644\u0640'+esc(s.name)+' \u0639\u0644\u0649 \u0648\u0627\u062a\u0633\u0627\u0628 (\u062a\u0642\u062f\u0631 \u062a\u0639\u062f\u0644 \u0627\u0644\u0646\u0635)</div><textarea id="wmt" rows="7" style="width:100%;margin-top:8px">'+esc(welcomeMsg(s))+'</textarea><button class="pri" onclick="welcomeSend(\''+num+'\')">\u0627\u0628\u0639\u062a \u0639\u0644\u0649 \u0648\u0627\u062a\u0633\u0627\u0628</button><button class="sec" style="width:100%" onclick="closeM()">\u0644\u0627\u062d\u0642\u064b\u0627</button>')}
  var orig=window.saveStudent;
  window.saveStudent=function(id){var before=S.students.length;orig.apply(this,arguments);
    if(!id&&S.students.length>before){var nid=S.students[S.students.length-1].id;setTimeout(function(){publish(getP(),1).then(function(){offer(nid)})},250)}};
  /* profile */
  window.profileForm=function(){var p=getP();
    openM('<h3>\u0635\u0641\u062d\u062a\u064a \u0627\u0644\u0634\u062e\u0635\u064a\u0629</h3><div class="mut">\u0627\u0644\u0637\u0644\u0627\u0628 \u0647\u064a\u0634\u0648\u0641\u0648\u0627 \u0627\u0644\u0635\u0641\u062d\u0629 \u062f\u064a \u0648\u064a\u0639\u0631\u0641\u0648\u0627 \u0645\u064a\u0646 \u0645\u062f\u0631\u0633\u0647\u0645</div>'+
    '<label>\u0627\u0633\u0645\u0643</label><input id="pfn" value="'+esc(p.name||'')+'" maxlength="60">'+
    '<label>\u0627\u0644\u0645\u0627\u062f\u0629</label><input id="pfs" value="'+esc(p.subject||'')+'" maxlength="40">'+
    '<label>\u0646\u0628\u0630\u0629 \u0639\u0646\u0643 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)</label><textarea id="pfb" rows="4" maxlength="400" style="width:100%">'+esc(p.bio||'')+'</textarea>'+
    '<label>\u0631\u0642\u0645 \u0648\u0627\u062a\u0633\u0627\u0628 \u0644\u0644\u062a\u0648\u0627\u0635\u0644</label><input id="pfp" type="tel" inputmode="tel" value="'+esc(p.phone||'')+'">'+
    '<label>\u0635\u0648\u0631\u062a\u0643 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)</label><input id="pfi" type="file" accept="image/*" onchange="profilePhoto(this)"><div id="pfv" style="margin-top:6px">'+(p.photo?'<img src="'+p.photo+'" style="width:64px;height:64px;border-radius:50%;object-fit:cover">':'')+'</div>'+
    '<button class="pri" onclick="profileSave()">\u062d\u0641\u0638</button>'+
    '<button class="sec" style="width:100%" onclick="profileShare()">\u0634\u0627\u0631\u0643 \u0631\u0627\u0628\u0637 \u0635\u0641\u062d\u062a\u064a</button>'+
    '<button class="sec" style="width:100%" onclick="profilePreview()">\u0634\u0648\u0641 \u0635\u0641\u062d\u062a\u064a</button>'+
    '<button class="sec" style="width:100%" onclick="closeM()">\u0625\u063a\u0644\u0627\u0642</button>')};
  window.profilePhoto=function(inp){var f=inp.files&&inp.files[0];if(!f)return;var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var c=document.createElement('canvas');c.width=c.height=96;var x=c.getContext('2d'),m=Math.min(im.width,im.height);x.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,96,96);var d=c.toDataURL('image/jpeg',0.5),p=getP();p.photo=d;setP(p);document.getElementById('pfv').innerHTML='<img src="'+d+'" style="width:64px;height:64px;border-radius:50%;object-fit:cover">'};im.src=r.result};r.readAsDataURL(f)};
  function read(){var p=getP();p.name=document.getElementById('pfn').value.trim();p.subject=document.getElementById('pfs').value.trim();p.bio=document.getElementById('pfb').value.trim();p.phone=document.getElementById('pfp').value.trim();return p}
  window.profileSave=function(){setP(read());closeM();render();toast('\u062a\u0645 \u062d\u0641\u0638 \u0635\u0641\u062d\u062a\u0643')};
  window.profilePreview=function(){var p=read();setP(p);if(!p.name){toast('\u0627\u0643\u062a\u0628 \u0627\u0633\u0645\u0643 \u0627\u0644\u0623\u0648\u0644');return}window.open(pLink(p),'_blank','noopener')};
  window.profileShare=function(){var p=read();setP(p);if(!p.name){toast('\u0627\u0643\u062a\u0628 \u0627\u0633\u0645\u0643 \u0627\u0644\u0623\u0648\u0644');return}var l=pLink(p),t='\u0635\u0641\u062d\u062a\u064a \u0627\u0644\u0634\u062e\u0635\u064a\u0629 \u0639\u0644\u0649 \u0637\u0644\u0627\u0628\u064a';
    if(navigator.share){navigator.share({title:t,text:t,url:l}).catch(function(){})}else{window.open('https://wa.me/?text='+encodeURIComponent(t+'\n'+l),'_blank','noopener')}};
  var ov=window.viewS;
  window.viewS=function(){var p=getP();
    var card='<div class="card" style="padding:14px;margin-bottom:12px"><b>\u0635\u0641\u062d\u062a\u064a \u0627\u0644\u0634\u062e\u0635\u064a\u0629</b><div class="mut" style="margin:4px 0 8px">'+(p.name?esc(p.name)+(p.subject?' - '+esc(p.subject):''):'\u0644\u0633\u0647 \u0645\u0627 \u0643\u062a\u0628\u062a\u0634 \u0628\u064a\u0627\u0646\u0627\u062a\u0643. \u0627\u0644\u0637\u0644\u0627\u0628 \u0647\u064a\u0634\u0648\u0641\u0648\u0627 \u0627\u0633\u0645\u0643 \u0648\u0635\u0648\u0631\u062a\u0643 \u0648\u0646\u0628\u0630\u0629 \u0639\u0646\u0643.')+'</div><button class="pri" style="margin:0" onclick="profileForm()">'+(p.name?'\u062a\u0639\u062f\u064a\u0644 \u0635\u0641\u062d\u062a\u064a':'\u0627\u0639\u0645\u0644 \u0635\u0641\u062d\u062a\u064a')+'</button></div>';
    return card+ov.apply(this,arguments)};
 var _sv=window.profileSave;window.profileSave=function(){var p=read();_sv();publish(p)};
 var _sh=window.profileShare;window.profileShare=function(){var p=read();setP(p);if(!p.name)return _sh();publish(p).then(function(){_sh()})};
 var _pv=window.profilePreview;window.profilePreview=function(){var p=read();setP(p);if(!p.name)return _pv();publish(p).then(function(){_pv()})};
})();
