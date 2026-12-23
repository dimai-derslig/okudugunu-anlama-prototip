
/* v3 · EKRAN DEĞİŞİNCE İÇERİK DURUR (kullanıcı 11.10 · v2'nin yerine)
   KURAL: Genel zamanlayıcılara (setTimeout / setInterval / requestAnimationFrame), AudioContext'e ve
   DersligHtmlBlockFor'a DOKUNULMAZ. Derslig oynatıcısıyla aynı pencere paylaşılır; oynatıcıya ait hiçbir iş kuyruğa alınmaz.
   Tetikleyici YALNIZ bu bloğun kendi 'leave' ve 'enter' olaylarıdır (ekran konumu yoklanmaz, ortak kutu yoktur).
   leave: yalnız bu bloğun kökündeki CSS/Web animasyonları ve video/ses öğeleri duraklatılır; içerik çözümünü
   kapatsın diye window'a 'dl-ekran-gizlendi' (detail.kok = bu bloğun kökü) yayınlanır.
   enter: duraklatılanlar sürdürülür, 'dl-ekran-goruldu' yayınlanır. */
(function(){
  var s=document.currentScript; if(!s) return;
  var kok=(s.getRootNode&&s.getRootNode())||document;
  if(kok.__dlEkranV3) return; kok.__dlEkranV3=true;
  var anim=[], medya=[], durdu=false;
  function animler(){
    try{ if(kok.getAnimations) return kok.getAnimations(); }catch(e){}
    try{ return document.getAnimations().filter(function(a){ var t=a.effect&&a.effect.target; return t&&(kok===document||kok.contains(t)); }); }catch(e){ return []; }
  }
  function yay(ad){ try{ window.dispatchEvent(new CustomEvent(ad,{detail:{kok:kok}})); }catch(e){} }
  function dur(){
    if(durdu) return; durdu=true;
    animler().forEach(function(a){ try{ if(a.playState==='running'){ a.pause(); anim.push(a); } }catch(e){} });
    try{ [].forEach.call(kok.querySelectorAll('video,audio'),function(m){ if(!m.paused){ m.pause(); medya.push(m); } }); }catch(e){}
    yay('dl-ekran-gizlendi');
  }
  function don(){
    if(!durdu) return; durdu=false;
    anim.splice(0).forEach(function(a){ try{ a.play(); }catch(e){} });
    medya.splice(0).forEach(function(m){ try{ m.play(); }catch(e){} });
    yay('dl-ekran-goruldu');
  }
  var B=null; try{ if(typeof window.DersligHtmlBlockFor==='function') B=window.DersligHtmlBlockFor(s); }catch(e){}
  if(B && typeof B.on==='function'){ try{ B.on('leave',dur); B.on('enter',don); }catch(e){} }
})();
