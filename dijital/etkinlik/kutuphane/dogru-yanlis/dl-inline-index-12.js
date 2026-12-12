
/* Puan halkası açıldıktan sonra (son soru çözülünce) "Sonraki Soru" düğmesi görünmez; sorular arası geçiş
   yalnız ilerleme çizgilerinden yapılır. Sıfırlanınca (puan öğeleri gizlenince) düğme eski hâline döner. (kullanıcı 11.10) */
(function(){
  var KOK0=(function(){ var sc=document.currentScript, r=null; try{ var B=window.DersligHtmlBlockFor&&window.DersligHtmlBlockFor(sc); if(B&&B.root&&B.root.querySelectorAll) r=B.root; }catch(e){} if(!r&&sc&&sc.getRootNode) r=sc.getRootNode(); return (r&&r.querySelectorAll)?r:document; })();
  if(KOK0.__dlSonrakiGizle) return; KOK0.__dlSonrakiGizle=1;
  function gorunur(e){ if(!e||!e.getBoundingClientRect) return false; var r=e.getBoundingClientRect(); if(r.width<2||r.height<2) return false;
    for(var x=e;x&&x.nodeType===1;x=x.parentElement){ var cs=getComputedStyle(x); if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)<0.05) return false; } return true; }
  function kok(){ return [KOK0]; }
  function puanAcik(R){
    var p=R.querySelectorAll('button[id*="PopAc"],button[class*="PopAc"],button[id*="skorAc"],button[class*="skorAc"]');
    for(var i=0;i<p.length;i++) if(gorunur(p[i])) return true;
    var s=R.querySelectorAll('svg'); for(var j=0;j<s.length;j++){ if(s[j].querySelectorAll('circle').length<2) continue;
      var e=s[j]; for(var n=0;n<9&&e&&e.nodeType===1;n++){ var k=(e.getAttribute('class')||'')+' '+(e.id||''); if(/(^|[\s-])(skorPop|qSkor|skorKart|puanKart)(\s|$)/i.test(k)) break; e=e.parentElement; }
      if(e && e.nodeType===1 && /skorPop|qSkor|skorKart|puanKart/i.test((e.getAttribute('class')||'')+' '+(e.id||'')) && gorunur(s[j])) return true; }
    return false;
  }
  function uygula(){
    kok().forEach(function(R){
      var acik=puanAcik(R);
      var b=R.querySelectorAll('button,[role="button"],.devam');
      for(var i=0;i<b.length;i++){ var el=b[i];
        var sonraki=(el.textContent||'').replace(/\s+/g,' ').trim()==='Sonraki Soru';
        if(sonraki && acik){ if(!el.hasAttribute('data-dl-sg')){ el.setAttribute('data-dl-sg',el.style.getPropertyValue('display')+'|'+el.style.getPropertyPriority('display')); }
          if(el.style.getPropertyValue('display')!=='none'||el.style.getPropertyPriority('display')!=='important') el.style.setProperty('display','none','important'); }
        else if(el.hasAttribute('data-dl-sg') && (!acik || !sonraki)){ var o=el.getAttribute('data-dl-sg').split('|'); el.removeAttribute('data-dl-sg');
          if(o[0]) el.style.setProperty('display',o[0],o[1]||''); else el.style.removeProperty('display'); }
      }
    });
  }
  var bekle=false; function tetik(){ if(bekle) return; bekle=true; setTimeout(function(){ bekle=false; try{uygula();}catch(e){} },30); }
  if(window.MutationObserver) new MutationObserver(tetik).observe(KOK0,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','hidden']});
  window.addEventListener('resize',tetik); tetik();
})();
