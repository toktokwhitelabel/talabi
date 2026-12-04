(function(){
  function $(i){return document.getElementById(i)}

document.getElementById('wa').textContent='\u062a\u0648\u0627\u0635\u0644 \u0645\u0639\u064a \u0639\u0644\u0649 \u0648\u0627\u062a\u0633\u0627\u0628';document.querySelector('.ft').textContent='\u0635\u0641\u062d\u0629 \u0645\u062f\u0631\u0633 \u0639\u0644\u0649 \u062a\u0637\u0628\u064a\u0642 \u0637\u0644\u0627\u0628\u064a';document.getElementById('empty').textContent='\u0627\u0644\u0631\u0627\u0628\u0637 \u062f\u0647 \u0645\u0634 \u0643\u0627\u0645\u0644. \u0627\u0637\u0644\u0628 \u0645\u0646 \u0627\u0644\u0645\u062f\u0631\u0633 \u064a\u0628\u0639\u062a\u0647\u0648\u0644\u0643 \u062a\u0627\u0646\u064a.';
  var o={};var qid=(location.search.match(/[?&]id=([A-Za-z0-9]{4,32})/)||[])[1];if(qid){fetch('https://firestore.googleapis.com/v1/projects/talabi-app-49ab7/databases/(default)/documents/teacherPages/'+qid).then(function(r){return r.ok?r.json():null}).then(function(j){var f=(j&&j.fields)||{};function g(k){return f[k]&&f[k].stringValue||''}run({n:g('n'),s:g('s'),b:g('b'),p:g('p')})}).catch(function(){run({})});return}
 try{var h=location.hash.slice(1).replace(/-/g,'+').replace(/_/g,'/');while(h.length%4)h+='=';o=JSON.parse(decodeURIComponent(escape(atob(h))))}catch(e){}
 run(o);function run(o){
  if(!o.n){$('card').style.display='none';$('empty').style.display='block';return}
  document.title=o.n+' - \u0637\u0644\u0627\u0628\u064a';
  $('nm').textContent=o.n;$('sb').textContent=o.s||'';$('bio').textContent=o.b||'';
  if(!o.s)$('sb').style.display='none';if(!o.b)$('bio').style.display='none';
  if(/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(o.i||'')){$('ph').src=o.i;$('ph').style.display='block'}else{$('ph').style.display='none';$('av').textContent=o.n.trim().charAt(0);$('av').style.display='flex'}
  var d=String(o.p||'').replace(/[\u0660-\u0669]/g,function(c){return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.indexOf(c)}).replace(/\D/g,'');
  if(d.indexOf('00')===0)d=d.slice(2);else if(d.charAt(0)==='0')d='20'+d.slice(1);else if(d.length===10&&d.charAt(0)==='1')d='20'+d;
  if(d.length>=10&&d.length<=15){$('wa').href='https://wa.me/'+d;$('wa').style.display='block'}
}
})();
