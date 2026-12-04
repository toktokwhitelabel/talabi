/* Talabi: welcome message offer after a teacher adds a NEW student (free, one tap, opens WhatsApp). */
(function(){
  function welcomeMsg(s){var g=(G(s.gid)||{}).name||'';return '\u0627\u0644\u0633\u0644\u0627\u0645 \u0639\u0644\u064a\u0643\u0645 \u0648\u0631\u062d\u0645\u0629 \u0627\u0644\u0644\u0647\u060c\n\u0623\u0647\u0644\u0627\u064b \u0628\u0627\u0644\u0637\u0627\u0644\u0628 '+s.name+(g?' \u0641\u064a \u0645\u062c\u0645\u0648\u0639\u0629 '+g:'')+' \ud83c\udf1f\n\u064a\u0633\u0639\u062f\u0646\u0627 \u0627\u0646\u0636\u0645\u0627\u0645\u0647\u060c \u0648\u0647\u0646\u0643\u0648\u0646 \u0645\u0639\u0627\u0647 \u062e\u0637\u0648\u0629 \u0628\u062e\u0637\u0648\u0629.\n\u0647\u062a\u0648\u0635\u0644\u0643\u0645 \u0647\u0646\u0627 \u0645\u062a\u0627\u0628\u0639\u0629 \u0627\u0644\u062d\u0636\u0648\u0631 \u0648\u0627\u0644\u062f\u0631\u062c\u0627\u062a. \u0648\u0623\u064a \u0627\u0633\u062a\u0641\u0633\u0627\u0631 \u0623\u0646\u0627 \u0645\u0648\u062c\u0648\u062f.\n\u0634\u0643\u0631\u064b\u0627 \u0644\u062d\u0636\u0631\u062a\u0643.'}
  window.welcomeSend=function(num){var t=(document.getElementById('wmt')||{}).value||'';window.open('https://wa.me/'+num+'?text='+encodeURIComponent(t),'_blank','noopener');closeM()};
  function offer(id){var s=S.students.find(function(x){return x.id===id});if(!s)return;var num=waNum(waRaw(s));if(!num||num==='bad')return;
    openM('<h3>\u0631\u0633\u0627\u0644\u0629 \u062a\u0631\u062d\u064a\u0628</h3><div class="mut">\u0627\u0628\u0639\u062a\u0647\u0627 \u0644\u0640'+esc(s.name)+' \u0639\u0644\u0649 \u0648\u0627\u062a\u0633\u0627\u0628 (\u062a\u0642\u062f\u0631 \u062a\u0639\u062f\u0644 \u0627\u0644\u0646\u0635)</div><textarea id="wmt" rows="7" style="width:100%;margin-top:8px">'+esc(welcomeMsg(s))+'</textarea><button class="pri" onclick="welcomeSend(\''+num+'\')">\u0627\u0628\u0639\u062a \u0639\u0644\u0649 \u0648\u0627\u062a\u0633\u0627\u0628</button><button class="sec" style="width:100%" onclick="closeM()">\u0644\u0627\u062d\u0642\u064b\u0627</button>')}
  var orig=window.saveStudent;
  window.saveStudent=function(id){
    var before=S.students.length;
    orig.apply(this,arguments);
    if(!id&&S.students.length>before){var nid=S.students[S.students.length-1].id;setTimeout(function(){offer(nid)},250)}
  };
})();
