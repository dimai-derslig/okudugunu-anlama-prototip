
/* Puan kartı paket uyumu (DERSLIG v1.6.6 dl-kabuk skorPopCiz ile birebir; kullanıcı 10.10).
   Halka fonksiyonu yazar; bu katman kartı paket kurallarına çeker:
   tam=YEŞİL "Doğru cevap!" · ≥%50 TURKUAZ "Güzel iş, az kaldı!" · <%50 SARI "İyi deneme!" (0 puan: "Henüz doğru cevap yok.")
   sayı metin rengi · halka 106px, iz #E9EFF2, kalınlık 9 · başlık "Puanını Gör". */
(function(){
  /* Derslig HTML Block Shadow DOM'da çalışır: aramalar betiğin kendi kökünde yapılır */
  var KOK=(function(){ var sc=document.currentScript, r=null; try{ var B=window.DersligHtmlBlockFor&&window.DersligHtmlBlockFor(sc); if(B&&B.root&&B.root.querySelectorAll) r=B.root; }catch(e){} if(!r&&sc&&sc.getRootNode) r=sc.getRootNode(); return (r&&r.querySelectorAll)?r:document; })();
  if(KOK.__dlPuanUyum) return; KOK.__dlPuanUyum=1;
  function kademe(s,m){ var y=m>0?Math.round(s/m*100):0;
    if(s===m) return ['#2FB673','rgba(47,182,115,.5)','Doğru cevap!'];
    if(y>=50) return ['#0DBFC7','rgba(13,191,199,.5)','Güzel iş, az kaldı!'];
    return ['#FCD638','rgba(252,214,56,.6)', s===0?'Henüz doğru cevap yok.':'İyi deneme!']; }
  function kls(e){ return (e.getAttribute && e.getAttribute('class')) || ''; }
  function kartBul(svg){ var e=svg; for(var i=0;i<9&&e&&e!==document.body;i++){ var k=kls(e)+' '+(e.id||'');
      if(/(^|[\s-])(skorPop|qSkor|skorKart|puanKart)(\s|$)/i.test(k)) return e; e=e.parentElement; } return null; }
  function at(el,a,v){ if(el.getAttribute(a)!==v) el.setAttribute(a,v); }
  function st(el,p,v,imp){ if(el.style.getPropertyValue(p)!==v || (imp && el.style.getPropertyPriority(p)!=='important')) el.style.setProperty(p,v,imp?'important':''); }
  /* ölçek: paket px değerleri 1280x640 sahnede ekrandaki boyuttur; sahnesi farklı ölçekli içerikte aynı ekran boyutu korunur */
  function oran(kart){ var e=kart.parentElement; while(e && e!==document.body && e.offsetWidth<500) e=e.parentElement;
    if(!e || !e.offsetWidth) return 1; var s=e.getBoundingClientRect().width/e.offsetWidth; var ref=Math.min(window.innerWidth/1280, window.innerHeight/640);
    if(!(s>0) || !(ref>0)) return 1; var f=ref/s; return (f>0.4 && f<2.5)? f : 1; }
  function px(n,f){ return (Math.round(n*f*10)/10)+'px'; }
  function uygula(){
    var S=null; var ozet=KOK.querySelector("#skorOzet,#qSkorOzet,.ex-skorAlt"); var metin=ozet&&ozet.textContent; var mm=metin&&metin.match(/(\d+)\s*\/\s*(\d+)/); if(mm) S=[+mm[1],+mm[2]]; if(!S) { var kart=KOK.querySelector(".ex-skorPopGov"); if(kart) { var num=kart.querySelector(".ex-skorSayi"), max=kart.querySelector(".ex-skorBolen"); var mx=max&&max.textContent.match(/\d+/); if(num&&mx) S=[+num.textContent,+mx[0]]; } } if(!S||S.length<2) return;
    var s=+S[0], m=+S[1]; if(!(m>0)||isNaN(s)) return; var K=kademe(s,m); pilUygula();
    var svgs=KOK.querySelectorAll('svg');
    for(var i=0;i<svgs.length;i++){
      var svg=svgs[i], cs=svg.querySelectorAll('circle'); if(cs.length<2) continue;
      var kart=kartBul(svg); if(!kart) continue; var f=oran(kart), R=String(Math.round(106*f));
      var dolu=svg.querySelector('circle[class*="Dolu"],circle[class*="dolu"]')||cs[cs.length-1], iz=cs[0]; if(dolu===iz) continue;
      var vb=(svg.getAttribute('viewBox')||'0 0 100 100').split(/[\s,]+/), W=+vb[2]||100, sw=String(Math.round(9*W/10)/10);
      at(dolu,'stroke',K[0]); if(dolu.style.stroke) st(dolu,'stroke',K[0]);
      at(iz,'stroke','#E9EFF2'); at(iz,'stroke-width',sw); at(dolu,'stroke-width',sw);
      at(svg,'width',R); at(svg,'height',R);
      var hk=svg.parentElement; if(hk&&hk!==kart){ st(hk,'width',R+'px',1); st(hk,'height',R+'px',1); }
      st(kart,'--cizgi',K[0]); st(kart,'--parla',K[1]); st(kart,'--parlaR',K[1]); st(kart,'--p05',K[1]); st(kart,'--dlcizgi',K[0]); st(kart,'--dlparla',K[1]);
      var mes=kart.querySelector('[class*="Mesaj"],[class*="mesaj"]');
      if(mes){ if(mes.textContent!==K[2]) mes.textContent=K[2]; st(mes,'color',K[0],1); }
      var num=(hk&&hk!==kart&&hk.querySelector('b'))||kart.querySelector('[class*="Sayi"],[id*="Sayi"]');
      if(num) st(num,'color','#1A2B3C',1);
      var sp=hk&&hk!==kart&&hk.querySelector('span'); var sm='/ '+m+' puan';
      if(sp && /\//.test(sp.textContent) && sp.textContent!==sm) sp.textContent=sm;
      var tit=kart.querySelector('[class*="Baslik"],[class*="baslik"]');
      if(!tit){ var ad=kart.querySelectorAll('div,span,h2,h3,p,b'); for(var j=0;j<ad.length;j++){ if(ad[j].children.length===0 && /^Puan(ını|ımı|ın) ?G[öo]r$/i.test(ad[j].textContent.trim())){ tit=ad[j]; break; } } }
      if(tit){ if(tit.textContent.trim()!=='Puanını Gör') tit.textContent='Puanını Gör'; st(tit,'color','#7c8a8d',1); st(tit,'font-size',px(18,f),1); st(tit,'font-weight','700',1); }
      var kp=kart.querySelector('[class*="Kapat"],[class*="kapat"],[id*="Kapat"]');
      if(kp && kp.tagName==='BUTTON'){ st(kp,'background','#f0f4f5',1); st(kp,'color','#7c8a8d',1); }
      if(mes){ st(mes,'font-size',px(18,f),1); st(mes,'font-weight','800',1); }
      if(num){ st(num,'font-size',px(28,f),1); st(num,'font-weight','900',1); }
      if(sp && /\//.test(sp.textContent)){ st(sp,'font-size',px(18,f),1); st(sp,'font-weight','800',1); st(sp,'color','#7c8a8d',1); }
    }
  }
  function pilUygula(){
    var ps=KOK.querySelectorAll('button[id*="PopAc"],button[class*="PopAc"],button[id*="skorAc"],button[class*="skorAc"]');
    for(var i=0;i<ps.length;i++){ var p=ps[i];
      if(p.textContent.trim()!=='Puanını Gör') p.textContent='Puanını Gör';
      st(p,'background','#fff',1); st(p,'color','#0a9aa0',1); }
  }
  (function(){ var s=document.createElement('style'); s.id='dl-puan-uyum-css';
    s.textContent='button[id*="PopAc"]::before,button[id*="PopAc"]::after,button[class*="PopAc"]::before,button[class*="PopAc"]::after,button[id*="skorAc"]::before,button[id*="skorAc"]::after{content:none!important;display:none!important}'+
      'button[id*="PopAc"]:hover,button[class*="PopAc"]:hover,button[id*="skorAc"]:hover{background:#fff!important;color:#0a9aa0!important;filter:none!important}';
    if(KOK!==document) KOK.appendChild(s); else (document.head||document.documentElement).appendChild(s); })();
  var bekle=false;
  function tetik(){ if(bekle) return; bekle=true; setTimeout(function(){ bekle=false; try{uygula();}catch(e){} },0); }
  window.__dlPuanUyumUygula=uygula;
  if(window.MutationObserver) new MutationObserver(tetik).observe(KOK===document?document.documentElement:KOK,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['stroke','style','class']});
})();
