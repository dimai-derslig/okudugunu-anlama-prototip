

(function(){
  // Derslig 1.7: root-local lifetime and typed pedagogical state; native game logic is retained.
  var __SC=document.currentScript;
  var __B=(window.DersligHtmlBlockFor||function(){return null;})(__SC);
  var __ROOT=(__B&&__B.root)||(__SC&&__SC.getRootNode?__SC.getRootNode():document);
  var __old=__ROOT.__ynLifetime,__latest=null;
  if(__old&&__old.block===__B&&__old.state)try{__latest=__old.state();}catch(_){}
  if(!__latest&&__B&&__B.getCurrentState)try{__latest=__B.getCurrentState();}catch(_){}
  if(!__latest&&__B)__latest=__B.previousState;
  var __previous=__latest?JSON.parse(JSON.stringify(__latest)):null;
  if(__previous&&typeof __previous==='object')delete __previous.__dhb;
  if(__old) __old.dispose();
  var __life={block:__B,state:function(){return __boot?null:JSON.parse(JSON.stringify(__sync()));},active:true,paused:false,readonly:false,clean:[],audios:[],animations:[],timers:[],frames:[],intervals:[],dispose:function(){this.active=false;this.cancel();this.audios.forEach(function(a){try{a.close();}catch(_){}});this.clean.splice(0).forEach(function(f){try{f();}catch(_){}});},cancel:function(){this.animations.splice(0).forEach(function(a){try{a.cancel();}catch(_){}});this.timers.splice(0).forEach(clearTimeout);this.frames.splice(0).forEach(cancelAnimationFrame);this.intervals.splice(0).forEach(clearInterval);}};
  __ROOT.__ynLifetime=__life;
  if(__ROOT.host&&window.MutationObserver){var __detach=new MutationObserver(function(){if(!__ROOT.host.isConnected)__life.dispose();});__detach.observe(document,{childList:true,subtree:true});__life.clean.push(function(){__detach.disconnect();});}
  function __animate(node,frames,options){var a=node.animate(frames,options);__life.animations.push(a);a.oncancel=function(){node.remove();};return a;}
  function __later(fn,ms){var id=setTimeout(function(){var i=__life.timers.indexOf(id);if(i>=0)__life.timers.splice(i,1);if(__life.active&&!__life.paused)fn();},ms);__life.timers.push(id);return id;}
  function __raf(fn){var id=requestAnimationFrame(function(t){var i=__life.frames.indexOf(id);if(i>=0)__life.frames.splice(i,1);if(__life.active&&!__life.paused)fn(t);});__life.frames.push(id);return id;}
  function __interval(fn,ms){var id=setInterval(function(){if(__life.active&&!__life.paused)fn();},ms);__life.intervals.push(id);return id;}
  function __listen(node,type,fn,opt){if(!node)return;node.addEventListener(type,fn,opt);__life.clean.push(function(){node.removeEventListener(type,fn,opt);});}
  function __event(name,fn){if(!__B||!__B.on)return;var f=function(e){if(__life.active)fn(e);};__B.on(name,f);__life.clean.push(function(){if(__B.off)__B.off(name,f);});}
  function __media(value){if(typeof value!=='string'||!value||/^(?:[a-z]+:|\/\/|#)/i.test(value))return value;try{return new URL(value,(__B&&__B.zipBaseUrl)||document.baseURI).href;}catch(_){return value;}}
  function __background(value){return String(value).replace(/url\(\s*(['"]?)([^'"\)]+)\1\s*\)/gi,function(_,q,u){return 'url('+JSON.stringify(__media(u))+')';});}
  var K=window.DersligKabuk.kur({block:__B,root:__ROOT,kurulumSessiz:true,yasGrubu:'ilkokul'});
  var __boot=true,__score=(__previous&&typeof __previous.score==='number')?__previous.score:0,__max=1,__completed=!!(__previous&&__previous.completed);
  function __state(){return state;}
  function __sync(){var s=__state();if(!s)return {};s.score=__score;s.max=__max;s.kontrolEdildi=!!s.kontrol;s.completed=__completed;return s;}
  function __save(){if(__life.active&&!__boot&&!__life.readonly)K.durumYaz(__sync());}
  function __scoreWrite(score,max){if(!__life.active||__life.readonly)return;__score=Math.max(0,Math.min(Number(max)||__max,Number(score)||0));__max=Number(max)||__max;var s=__sync();if(__boot)K.baslangicBildir(s);else K.bildir(s);}
  function __complete(success){if(!__life.active||__life.readonly||__boot||__completed)return;var s=__sync();s.completed=false;K.tamamla(s,success);__completed=true;}
  function __resetState(){__life.cancel();__life.readonly=false;__life.paused=false;__completed=false;__score=0;K.zamanTemizle();}
  __event('showSolutions',function(){__life.readonly=true;__life.cancel();});
  __listen(__ROOT,'click',function(e){if(__life.readonly||__life.paused){e.preventDefault();e.stopImmediatePropagation();}},true);
  __listen(__ROOT,'pointerdown',function(e){if(__life.readonly||__life.paused){e.preventDefault();e.stopImmediatePropagation();}},true);
  __listen(__ROOT,'keydown',function(e){if(__life.readonly||__life.paused){e.preventDefault();e.stopImmediatePropagation();}},true);

  "use strict";
  /* sesler: keşifli çözüm (YN67) ile aynı set (kullanıcı 10.10) */
  var SES=(function(){var AC=null,m=null;function c(){if(!AC){var KK=window.AudioContext||window.webkitAudioContext;if(!KK)return null;AC=new KK();__life.audios.push(AC);m=AC.createGain();m.gain.value=.4;m.connect(AC.destination);}if(AC.state==='suspended'&&AC.resume)AC.resume();return AC;}
    function ton(f,t,d,p){var a=c();if(!a)return;var o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(f,a.currentTime+t);o.connect(g);g.connect(m);g.gain.setValueAtTime(.0001,a.currentTime+t);g.gain.linearRampToValueAtTime(p||.28,a.currentTime+t+.01);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t+d);o.start(a.currentTime+t);o.stop(a.currentTime+t+d+.05);}
    return{sec:function(){ton(880,0,.07,.18);},tik:function(){ton(1200,0,.04,.12);},rozet:function(){ton(784,0,.12,.22);ton(1046,.08,.16,.22);},
      ucus:function(){ton(440,0,.25,.16);ton(660,.08,.2,.12);},tok:function(){ton(330,0,.09,.24);ton(220,.03,.1,.18);},
      dogru:function(){ton(659,0,.14,.3);ton(784,.09,.14,.3);ton(1046,.18,.22,.32);},yanlis:function(){ton(294,0,.16,.28);ton(220,.11,.22,.28);},
      kutlama:function(){[523,659,784,880,1046,1318].forEach(function(f,i){ton(f,i*.055,.18,.28);});},
      /* bu içerikteki adlar */ snap:function(){ton(1200,0,.04,.12);},yerlestir:function(){ton(330,0,.09,.24);ton(220,.03,.1,.18);}};})();

  var _SC=document.currentScript;
  var BLOCK=(window.DersligHtmlBlockFor||function(){return null;})(_SC)||null;
  var ROOT=document;
  function _bul(c){return !!(c&&c.querySelector&&c.querySelector('#mkw-root'));}
  function resolveRoot(){ ROOT=__ROOT; return _bul(ROOT); }
  var $=function(s){try{return ROOT.querySelector(s);}catch(e){return null;}};

  var BAZ=((BLOCK&&BLOCK.zipBaseUrl)||'')+'img/';
  /* =================== İÇERİK (YALNIZ BU BLOK DÜZENLENİR) ===================
     kartlar: DOĞRU SIRADA yazılır (ekranda havuzda karışık gelir). 3-5 kart önerilir.
       etiket   : kartın altındaki kısa cümle
       gorsel   : img/ klasöründeki dosya adı (webp). Boş bırakılırsa ('') kart YAZI kartı olur
       aciklama : çözüm ekranında bu aşama yerine giderken gösterilen açıklama
     ======================================================================== */
  var ICERIK={"yonerge":"Hikâyedeki olayları oluş sırasına göre dizelim.","rozet":"Gece Açılan Kütüphane","kartlar":[{"etiket":"Nil minderde uyuyakaldı.","gorsel":"","aciklama":"Hikâye, Nil'in masal kitabını okurken uyuyakalmasıyla başlar."},{"etiket":"Gece yarısı kitaplar parlamaya başladı.","gorsel":"","aciklama":"Saat on ikiyi vurunca kitaplar ışıldadı."},{"etiket":"Nil masal kitabını rafa koydu.","gorsel":"","aciklama":"Kitabı yerine koyunca gümüş kapı belirdi."},{"etiket":"Nil prensesin yolunu görünür kıldı.","gorsel":"","aciklama":"Katlanmış sayfayı düzeltip kelimeleri yerine koydu."},{"etiket":"Nil ansiklopediyi doğru rafa koydu.","gorsel":"","aciklama":"Etiketi okuyup kitabı doğru rafa taşıdı."}],"cozBaslik":"Birlikte çözelim. Her olay doğru sırasına yerleşiyor.","cozSon":"Olayları hikâyedeki sırasıyla birlikte hatırladık."};
  /* ======================================================================== */
  var ITEMS=ICERIK.kartlar.map(function(k){ return {label:k.etiket, img:k.gorsel||'', aciklama:k.aciklama||''}; });
  var N=ITEMS.length;
  var TOP=N;          // puan kart sayısı üzerinden

  function karistir(n){ var a=[]; for(var i=0;i<n;i++)a.push(i); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; }
    var ayni=true; for(var k=0;k<n;k++){ if(a[k]!==k){ayni=false;break;} } if(ayni&&n>1){ var t2=a[0];a[0]=a[1];a[1]=t2; } return a; }

  function bosDizi(n){ var a=[]; for(var i=0;i<n;i++) a.push(null); return a; }
  function fresh(){
    return {
      havuzSira:karistir(N),
      yerlesim:bosDizi(N),
      kontrol:false,
      puan:0,
      secili:null,
      bitti:false
    };
  }
  function gecerliDurum(s){ return s && s.yerlesim && s.havuzSira && s.yerlesim.length===N && (typeof s.kontrol!=='undefined'); }
  var state=(BLOCK && __previous && gecerliDurum(__previous)) ? __previous : fresh();
  var _completed=false;

  var wrap,havuzEl,yuvalarEl,btn,btnYazi,tostAc,tost,tostBaslik,tostGovde,skorPop,skorPopAc;
  var drag={id:null,on:false,ghost:null,sx:0,sy:0,el:null};

  var OK='<svg class="ok" width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function pl(){ return state.yerlesim; }
  function kartYuvasi(id){ var p=pl(); for(var i=0;i<N;i++) if(p[i]===id) return i; return -1; }
  function hepsiDolu(){ var p=pl(); for(var i=0;i<N;i++) if(p[i]==null) return false; return true; }
  function kilitli(){ return !!state.kontrol; }

  function kartDom(id, kucuk){
    var it=ITEMS[id];
    var d=document.createElement('div');
    d.className='karti'+(kucuk?' kucuk':'');
    d.setAttribute('data-id',id);
    /* görsel yoksa YAZI kartı (yalnız cümle, büyük punto) */
    if(it.img){ d.innerHTML='<img src="'+BAZ+it.img+'" alt="'+it.label+'"><span class="etk">'+it.label+'</span>'; }
    else { d.classList.add('yaziKart'); d.innerHTML='<span class="etk">'+it.label+'</span>'; }
    return d;
  }

  function ciz(){
    // YUVALAR (USTTE, pembe zon)
    yuvalarEl.innerHTML='';
    var p=gosterilen();
    for(var s=0;s<N;s++){
      var y=document.createElement('div'); y.className='yuva'; y.setAttribute('data-slot',s);
      var num=document.createElement('div'); num.className='numara'; num.textContent=(s+1); y.appendChild(num);
      var id=p[s];
      if(id==null){ /* bos yuva: temiz gorunum, isaret yok */ }
      else{
        y.classList.add('dolu');
        var kd=kartDom(id,true);
        if(state.kontrol){ kd.classList.add((gorunum==='dogru'||id===s)?'dogru':'yanlis','kilit'); }
        if(!kilitli()) baglaKart(kd,id);
        y.appendChild(kd);
      }
      if(!kilitli()) baglaYuva(y,s);
      yuvalarEl.appendChild(y);
      if(s<N-1 && (s+1)%SUTUN!==0) yuvalarEl.insertAdjacentHTML('beforeend',OK);
    }
    // HAVUZ (ALTTA): yerlesmemis kartlar
    havuzEl.innerHTML='';
    var sirali=state.havuzSira;
    var havuzda=[];
    for(var i=0;i<sirali.length;i++){ var hid=sirali[i]; if(kartYuvasi(hid)<0) havuzda.push(hid); }
    /* her kartın havuzda SABİT yeri vardır: kart alınınca yeri boş kalır, alan küçülmez ve kartlar kaymaz (kullanıcı 11.10) */
    havuzEl.classList.toggle('bos', havuzda.length===0);
    sirali.forEach(function(id){
      var yer=document.createElement('div'); yer.className='havuzYer';
      if(kartYuvasi(id)<0){
        var d=kartDom(id,false);
        if(state.secili===id) d.classList.add('secili');
        if(!kilitli()) baglaKart(d,id);
        yer.appendChild(d);
      }
      havuzEl.appendChild(yer);
    });
    kontrolBtnGuncelle();
  }

  // --- Koordinat yardimcilari (olceklemeye dayanikli) ---
  function yerelNokta(cx,cy){
    var r=wrap.getBoundingClientRect();
    var sx=(r.width>0)?(wrap.offsetWidth/r.width):1;
    var sy=(r.height>0)?(wrap.offsetHeight/r.height):1;
    return {x:(cx-r.left)*sx, y:(cy-r.top)*sy, sx:sx, sy:sy, r:r};
  }
  function yerelDik(el,ref){
    var r=el.getBoundingClientRect();
    return {left:(r.left-ref.r.left)*ref.sx, top:(r.top-ref.r.top)*ref.sy,
            right:(r.right-ref.r.left)*ref.sx, bottom:(r.bottom-ref.r.top)*ref.sy};
  }
  function icinde(rc,x,y){ return x>=rc.left&&x<=rc.right&&y>=rc.top&&y<=rc.bottom; }

  function hitTest(cx,cy){
    var ref=yerelNokta(cx,cy);
    var pt={x:ref.x,y:ref.y};
    var yuvalar=yuvalarEl.querySelectorAll('.yuva');
    for(var i=0;i<yuvalar.length;i++){
      if(icinde(yerelDik(yuvalar[i],ref),pt.x,pt.y)) return {tip:'yuva',slot:parseInt(yuvalar[i].getAttribute('data-slot'),10)};
    }
    if(icinde(yerelDik(havuzEl,ref),pt.x,pt.y)) return {tip:'havuz'};
    return {tip:'yok'};
  }

  function vurgulaTemizle(){
    yuvalarEl.querySelectorAll('.yuva.hedef').forEach(function(y){y.classList.remove('hedef');});
    havuzEl.classList.remove('hedef');
  }
  function vurgula(cx,cy){
    vurgulaTemizle();
    var h=hitTest(cx,cy);
    if(h.tip==='yuva'){ var y=yuvalarEl.querySelector('.yuva[data-slot="'+h.slot+'"]'); if(y) y.classList.add('hedef'); }
    else if(h.tip==='havuz'){ havuzEl.classList.add('hedef'); }
  }

  // --- Yerlestirme mantigi ---
  function yerlestir(id, slot){
    if(id==null) return;
    var p=pl();
    for(var i=0;i<N;i++) if(p[i]===id) p[i]=null;
    p[slot]=id;
    state.secili=null;
    SES.yerlestir();
    if(BLOCK) __save();
    ciz();
  }
  function havuzaDon(id){
    if(id==null) return;
    var p=pl(); var vardi=false;
    for(var i=0;i<N;i++) if(p[i]===id){ p[i]=null; vardi=true; }
    state.secili=null;
    if(vardi) SES.snap();
    if(BLOCK) __save();
    ciz();
  }
  function secTikla(id){
    if(state.secili===id){ state.secili=null; }
    else{ state.secili=id; SES.sec(); }
    if(BLOCK) __save();
    ciz();
  }

  // --- Pointer baglama ---
  function baglaKart(el,id){
    __listen(el,'pointerdown',function(e){
      if(kilitli()) return;
      e.preventDefault(); e.stopPropagation();
      drag.id=id; drag.on=false; drag.sx=e.clientX; drag.sy=e.clientY; drag.el=el;
      __listen(window,'pointermove',onMove,true);
      __listen(window,'pointerup',onUp,true);
      __listen(window,'pointercancel',onUp,true);
    });
  }
  function baglaYuva(y,slot){
    __listen(y,'pointerup',function(e){
      if(drag.on) return;
      if(state.secili!=null){ yerlestir(state.secili, slot); }
    });
  }

  function ghostYap(){
    if(!drag.el) return;
    var g=drag.el.cloneNode(true);
    g.className='karti ghost';
    g.style.width=drag.el.offsetWidth+'px';
    g.style.height=drag.el.offsetHeight+'px';
    wrap.appendChild(g);
    drag.ghost=g;
    drag.el.classList.add('suruk');
  }
  function ghostKonum(cx,cy){
    if(!drag.ghost) return;
    var p=yerelNokta(cx,cy);
    drag.ghost.style.left=p.x+'px';
    drag.ghost.style.top=p.y+'px';
  }
  function ghostSil(){
    if(drag.ghost&&drag.ghost.parentNode) drag.ghost.parentNode.removeChild(drag.ghost);
    drag.ghost=null;
    if(drag.el) drag.el.classList.remove('suruk');
  }

  function onMove(e){
    if(drag.id==null) return;
    var dx=e.clientX-drag.sx, dy=e.clientY-drag.sy;
    if(!drag.on){
      if(Math.abs(dx)<6 && Math.abs(dy)<6) return;
      drag.on=true; state.secili=null; ghostYap();
      var sec=havuzEl.querySelector('.karti.secili'); if(sec) sec.classList.remove('secili');
    }
    e.preventDefault();
    ghostKonum(e.clientX,e.clientY);
    vurgula(e.clientX,e.clientY);
  }
  function onUp(e){
    window.removeEventListener('pointermove',onMove,true);
    window.removeEventListener('pointerup',onUp,true);
    window.removeEventListener('pointercancel',onUp,true);
    var id=drag.id;
    if(drag.on){
      var h=hitTest(e.clientX,e.clientY);
      ghostSil(); vurgulaTemizle();
      if(h.tip==='yuva') yerlestir(id,h.slot);
      else if(h.tip==='havuz') havuzaDon(id);
      else ciz();
    } else {
      if(kartYuvasi(id)>=0) havuzaDon(id);
      else secTikla(id);
    }
    drag.id=null; drag.on=false; drag.el=null;
  }

  // --- Doğruyu gör / Cevabını gör ---
  function gosterilen(){ if(state.kontrol && gorunum==='dogru'){ var a=[]; for(var i=0;i<N;i++) a.push(i); return a; } return pl(); }
  function kartKonumlari(){ var m={}; yuvalarEl.querySelectorAll('.yuva .karti').forEach(function(k){ m[k.getAttribute('data-id')]=k.getBoundingClientRect(); }); return m; }
  function animasyonluCiz(){
    var once=kartKonumlari(); var wr=wrap.getBoundingClientRect(); var olc=(wr.width>0)?(wrap.offsetWidth/wr.width):1;
    ciz();
    var kartlar=yuvalarEl.querySelectorAll('.yuva .karti'), gecikme=0;
    kartlar.forEach(function(k){ var id=k.getAttribute('data-id'), a=once[id]; if(!a) return; var b=k.getBoundingClientRect();
      var dx=(a.left-b.left)*olc, dy=(a.top-b.top)*olc; if(Math.abs(dx)<1&&Math.abs(dy)<1) return;
      k.style.transition='none'; k.style.transform='translate('+dx+'px,'+dy+'px)'; k.classList.add('ucuyor');
      (function(el,g){ __later(function(){ el.style.transition='transform .75s cubic-bezier(.45,.05,.2,1)'; el.style.transform='translate(0,0)'; __later(function(){ el.classList.remove('ucuyor'); el.style.transition=''; el.style.transform=''; },800); }, 40+g*180); })(k,gecikme); gecikme++; });
    if(gecikme) SES.yerlestir();
  }
  var gorunum='ogrenci';
  function gorunumAyarla(g,anim){ if(_dlCoz)return; gorunum=g;
    var gs=$('#gorunumSec'); if(gs) gs.querySelectorAll('.gsBtn').forEach(function(b){ b.classList.toggle('aktif',b.getAttribute('data-g')===g); });
    if(anim) animasyonluCiz(); else ciz(); }
  function gorunumGoster(){ var gs=$('#gorunumSec'); if(!gs) return; gs.classList.add('gorunur'); gs.querySelectorAll('.gsBtn').forEach(function(b){ b.onclick=function(){ var g=b.getAttribute('data-g'); if(g!==gorunum){ SES.snap(); gorunumAyarla(g,true); } }; }); gorunumAyarla(gorunum||'ogrenci',false); }

  // --- Kontrol / puan ---
  function kontrolBtnGuncelle(){
    if(kilitli()){ return; }
    btn.className='btnKontrol gorunur';
    if(btnYazi) btnYazi.textContent='Kontrol Et';
    btn.onclick=function(){ kontrolEt(); };
    btn.disabled=!hepsiDolu();
  }

  function dogruSayisi(){ var p=pl(),n=0; for(var i=0;i<N;i++) if(p[i]===i) n++; return n; }

  function kontrolEt(){
    if(kilitli()||!hepsiDolu()) return;
    state.kontrol=true;
    var ds=dogruSayisi();
    var tam=(ds===N);
    state.puan=ds;
    state.bitti=true;
    ciz();
    if(!tam){ pl().forEach(function(id,s){ if(id!==s){ var y=yuvalarEl.querySelector('.yuva[data-slot="'+s+'"] .karti'); if(y) y.classList.add('titre'); } }); }
    if(!tam) ilkCozum=true;
    geriBildirim(tam);
    if(BLOCK){ try{ __scoreWrite(ds,TOP); }catch(e){} __save(); }
    btn.className='btnKontrol'; btn.onclick=null;
    if(BLOCK){ if(!_completed && BLOCK.complete){ _completed=true; try{ __complete(tam); }catch(e){} } }
    __later(function(){ skorPopGoster(ds); },700);
    if(!tam){ gorunum='ogrenci'; cozZamanla(); }
  }

  // --- Tost (geri bildirim) ---
  function siraMetni(){ return ITEMS.map(function(it){ return it.label; }).join(' → '); }
  /*dl-duzelt-5*/ function __dlNokta(s){ return /[.!?…:]\s*$/.test(String(s))?'':'.'; }
  function acTost(){ tost.classList.add('acik'); tostAc.classList.remove('gorunur'); tostAc.classList.add('acildi'); }
  function kapatTost(){ tost.classList.remove('acik'); tostAc.classList.add('gorunur'); }
  function geriBildirim(ok){
    var ds=dogruSayisi();
    if(ok){
      tostBaslik.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="rgba(255,255,255,.25)"/><path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg> Doğru sıraladın!';
      tostGovde.innerHTML='Doğru sıra: <b>'+siraMetni()+'</b>'+__dlNokta(siraMetni());
      SES.dogru(); __later(function(){ try{SES.kutlama();}catch(_e){} },450);
    } else {
      tostBaslik.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="rgba(255,255,255,.25)"/><path d="M12 7v6M12 16.5v.01" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg> Sırayı gözden geçirelim';
      tostGovde.innerHTML=N+' karttan <b>'+ds+'</b> tanesi doğru yerde. Doğru sıra: <b>'+siraMetni()+'</b>'+__dlNokta(siraMetni());
      SES.yanlis();
      tostAc.classList.add('gorunur');
    }
  }

  // --- Skor pop (standart) ---
  function skorPopCiz(dogruSay,toplam,animasyonlu){
    if(!skorPop) return;
    /* paket (DERSLIG v1.6.6 dl-kabuk skorPopCiz) birebir: 3 kademe */
    var yuzde=toplam>0?Math.round(dogruSay/toplam*100):0, r=42, C=2*Math.PI*r, cizgi, parla, mesaj;
    if(dogruSay===toplam){ cizgi='#2FB673'; parla='rgba(47,182,115,.5)'; mesaj='Doğru cevap!'; }
    else if(yuzde>=50){ cizgi='#0DBFC7'; parla='rgba(13,191,199,.5)'; mesaj='Güzel iş, az kaldı!'; }
    else { cizgi='#FCD638'; parla='rgba(252,214,56,.6)'; mesaj=dogruSay===0?'Henüz doğru cevap yok.':'İyi deneme!'; }
    skorPop.style.setProperty('--cizgi',cizgi); skorPop.style.setProperty('--parla',parla);
    var gov=skorPop.querySelector('.skorPopGov'); if(!gov) return;
    gov.innerHTML='<div class="skorHalka"><svg width="106" height="106" viewBox="0 0 100 100">'+
      '<circle cx="50" cy="50" r="'+r+'" fill="none" stroke="#E9EFF2" stroke-width="9"/>'+
      '<circle class="skorHalkaDolu" cx="50" cy="50" r="'+r+'" fill="none" stroke="'+cizgi+'" stroke-width="9" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+C+'" transform="rotate(-90 50 50)"/></svg>'+
      '<div class="skorHalkaIc"><b class="skorSayi">0</b><span>/ '+toplam+' puan</span></div></div>'+
      '<div class="skorMesaj" style="color:'+cizgi+'">'+mesaj+'</div>';
    var dolu=gov.querySelector('.skorHalkaDolu'), say=gov.querySelector('.skorSayi');
    if(!dolu||!say) return;
    if(animasyonlu){ __later(function(){ dolu.style.strokeDashoffset=C*(1-yuzde/100); var t0=null; function ad(ts){ if(t0===null)t0=ts; var k=Math.min(1,(ts-t0)/850); say.textContent=Math.round((1-Math.pow(1-k,2))*dogruSay); if(k<1) __raf(ad); else say.textContent=dogruSay; } __raf(ad); },380); }
    else { dolu.style.transition='none'; dolu.style.strokeDashoffset=C*(1-yuzde/100); say.textContent=dogruSay; }
  }
  function skorPopGoster(puan){
    if(!skorPop) return;
    skorPop.classList.add('beliriyor');
    skorPopCiz(puan, TOP, false);
    __raf(function(){ __raf(function(){
      if(!skorPop) return;
      skorPop.classList.add('acik');
      skorPopCiz(puan, TOP, true);
    }); });
    if(skorPopAc) skorPopAc.classList.remove('gorunur');
  }
  function skorPopKapatFn(){
    if(!skorPop) return;
    SES.snap();
    skorPop.classList.remove('acik');
    __later(function(){ if(skorPop) skorPop.classList.remove('beliriyor'); },460);
    if(skorPopAc) skorPopAc.classList.add('gorunur');
  }
  function skorPopAcFn(){
    if(!skorPop) return;
    SES.snap();
    skorPop.classList.add('beliriyor');
    skorPop.classList.add('acik');
    skorPopCiz(state.puan, TOP, true);
    if(skorPopAc) skorPopAc.classList.remove('gorunur');
  }

  /* ================= ÇÖZÜM EKRANI (yanlışta; eşleştirme deseni) =================
     Kontrol → puan kartı ~1600 ms → "Puanını Gör"e kapanır → çözüm ekranı açılır.
     Her aşama sırayla doğru yuvasına gider ve açıklaması alttaki kutuda yazılır.
     Bitince kartlara dokunarak açıklama yeniden okunur. "Cevaplarıma dön" →
     doğru sıralama + Geri bildirim, Cevabımı gör / Doğru cevabı gör, Çözümü izle. */
  var COZ_JETON=0, cozEkran=null, cozIzleBtn=null, ilkCozum=false;
  function cozHazirla(){
    if(cozEkran) return;
    cozEkran=document.createElement('div'); cozEkran.className='cozEkran'; cozEkran.setAttribute('role','dialog'); cozEkran.setAttribute('aria-label','Çözüm');
    cozEkran.innerHTML='<div class="cozBaslik"></div><div class="cozSira"></div><div class="cozHavuz"></div><div class="cozAciklama" aria-live="polite"></div>'+
      '<button class="cozDon" type="button"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Cevaplarıma dön</button>';
    cozEkran.querySelector('.cozBaslik').textContent=ICERIK.cozBaslik||'Birlikte çözelim.';
    wrap.appendChild(cozEkran);
    __listen(cozEkran.querySelector('.cozDon'),'click',function(e){ e.stopPropagation(); try{SES.snap();}catch(_e){} cozKapat(); });
    cozIzleBtn=document.createElement('button'); cozIzleBtn.className='cozIzle'; cozIzleBtn.type='button';
    cozIzleBtn.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Çözümü izle';
    __listen(cozIzleBtn,'click',function(e){ e.stopPropagation(); try{SES.snap();}catch(_e){} cozAc(); });
    wrap.appendChild(cozIzleBtn);
  }
  function cozOlcek(){ var r=wrap.getBoundingClientRect(); return (wrap.offsetWidth? r.width/wrap.offsetWidth : 1)||1; }
  function cozAcPerde(){
    if(!state.kontrol) return;
    cozHazirla(); var jeton=++COZ_JETON;
    cozIzleBtn.classList.remove('gorunur');
    var sira=cozEkran.querySelector('.cozSira'), havuz=cozEkran.querySelector('.cozHavuz'), ac=cozEkran.querySelector('.cozAciklama');
    sira.innerHTML=''; havuz.innerHTML=''; ac.innerHTML=''; ac.classList.remove('gorunur');
    /* çözüm SIFIRDAN: yuvalar boş, kartlar alttaki havuzda; her kart sırayla alttan alınıp yerine taşınır (kullanıcı 11.10) */
    var yuva=[], kart={};
    for(var s=0;s<N;s++){
      var y=document.createElement('div'); y.className='cozYuva';
      var nm=document.createElement('div'); nm.className='numara'; nm.textContent=(s+1); y.appendChild(nm);
      sira.appendChild(y); yuva.push(y);
      if(s<N-1 && (s+1)%SUTUN!==0) sira.insertAdjacentHTML('beforeend',OK);
    }
    (state.havuzSira||[]).forEach(function(id){
      var yer=document.createElement('div'); yer.className='havuzYer'; havuz.appendChild(yer);
      var k=kartDom(id,true); k.classList.add('kilit'); k.__id=id; yer.appendChild(k); kart[id]=k;
    });
    cozEkran.classList.add('acik');
    function yaz(i){ ac.innerHTML=''; var sp=document.createElement('span'), b=document.createElement('b'); b.textContent=(i+1)+'. '+ITEMS[i].label; sp.appendChild(b); sp.appendChild(document.createTextNode(' '+(ITEMS[i].aciklama||''))); ac.appendChild(sp); ac.classList.add('gorunur'); }
    function ucur(el,hedef){ var sc=cozOlcek(), r0=el.getBoundingClientRect(); hedef.appendChild(el); var r1=el.getBoundingClientRect();
      el.style.transition='none'; el.style.transform='translate('+((r0.left-r1.left)/sc)+'px,'+((r0.top-r1.top)/sc)+'px)'; void el.offsetWidth;
      el.style.transition='transform .9s cubic-bezier(.22,1,.36,1), background .3s, border-color .3s'; el.style.transform='translate(0,0)'; }
    var n=0;
    function adim(){
      if(jeton!==COZ_JETON) return;
      if(n>=N){
        ac.innerHTML=''; ac.appendChild(document.createTextNode(ICERIK.cozSon||'Bütün aşamalar doğru sırasına yerleşti.'));
        var ip=document.createElement('span'); ip.className='cozIpucu'; ip.textContent='Açıklamayı tekrar görmek için kartlara dokun.'; ac.appendChild(ip); ac.classList.add('gorunur');
        Object.keys(kart).forEach(function(key){ var el=kart[key]; el.classList.remove('vurgu'); el.classList.add('dokun'); el.setAttribute('role','button'); el.setAttribute('tabindex','0');
          var goster=function(){ if(jeton!==COZ_JETON) return; Object.keys(kart).forEach(function(o){ kart[o].classList.remove('vurgu'); }); el.classList.add('vurgu'); try{SES.sec();}catch(_e){} yaz(el.__id); };
          el.onclick=function(e){ e.stopPropagation(); goster(); }; el.onkeydown=function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); goster(); } }; });
        try{SES.kutlama();}catch(_e){}
        return;
      }
      var i=n++, el=kart[i];
      Object.keys(kart).forEach(function(o){ kart[o].classList.remove('vurgu'); });
      el.classList.add('vurgu'); yaz(i); ucur(el,yuva[i]); try{SES.ucus();}catch(_e){}
      __later(function(){ if(jeton!==COZ_JETON) return; el.classList.add('dogru'); try{SES.rozet();}catch(_e){} __later(adim,1700); },950);
    }
    __later(adim,700);
  }
  function cozKapatEski(){
    COZ_JETON++;
    if(cozEkran) cozEkran.classList.remove('acik');
    if(state.kontrol && dogruSayisi()!==N){
      if(ilkCozum){ ilkCozum=false; tostAc.classList.add('gorunur'); gorunum='dogru'; }
      gorunumGoster(); wrap.classList.add('gorAcik');
      if(cozIzleBtn) cozIzleBtn.classList.add('gorunur');
    }
  }
  function cozSifirlaEski(){
    COZ_JETON++; ilkCozum=false;
    if(cozEkran) cozEkran.classList.remove('acik');
    if(cozIzleBtn) cozIzleBtn.classList.remove('gorunur');
    if(wrap) wrap.classList.remove('gorAcik');
  }
  function cozZamanla(){
    cozHazirla(); ilkCozum=true; var j=COZ_JETON;
    __later(function(){ if(j!==COZ_JETON || !state.kontrol) return; if(skorPop && skorPop.classList.contains('acik')) skorPopKapatFn();
      __later(function(){ if(j===COZ_JETON && state.kontrol) cozAc(); },360); },700+1600);
  }
  __listen(window,'dl-ekran-gizlendi',(function(_k){/*__dlYerel*/return function(e){ if(_k&&e&&e.detail&&e.detail.kok&&e.detail.kok!==_k) return; if(cozEkran && cozEkran.classList.contains('acik')) cozKapat(); };})(document.currentScript&&document.currentScript.getRootNode?document.currentScript.getRootNode():null));

  /*dl-cozum-yerinde*/
  /* Cozum SORU EKRANINDA (kullanici 12.10): ayri perde acilmaz. Yanlis yerdeki kartlar dogru yuvalarina sirayla kayar
     (yuvadaki kart, gelen kartin bosalttigi yere gecer); aciklama alt seritte: solda Geri bildirim (gorunur, basilabilir) |
     serit | sagda Puanini Gor. Cozum oynarken kayit degismez; bitince gorunum 'dogru' olarak bir kez yazilir (eski donusle ayni). */
  var _yerAktif=false, _yerBitti=false, cozSerit=null, _yerMetin=null, _yerGecis=null, _yerTekrar=null, _yerPilGen=0, _yerAlanZ=0;
  var YER_BOSLUK=12, YER_KENAR=31, YER_KART_GEN=220;
  function _yerHazirla(){
    if(cozSerit) return;
    cozSerit=document.createElement('div'); cozSerit.className='cozSerit'; cozSerit.setAttribute('role','status'); cozSerit.setAttribute('aria-live','polite');
    cozSerit.innerHTML='<div class="cozSeritMetin"></div><div class="cozSeritDug"><button type="button" class="cozSeritBtn cozGecis"></button>'+
      '<button type="button" class="cozSeritBtn cozTekrar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Tekrar izle</button></div>';
    wrap.appendChild(cozSerit);
    _yerMetin=cozSerit.querySelector('.cozSeritMetin'); _yerGecis=cozSerit.querySelector('.cozGecis'); _yerTekrar=cozSerit.querySelector('.cozTekrar');
    __listen(_yerGecis,'click',function(e){ e.stopPropagation(); if(_dlCoz||!_yerBitti) return; try{SES.snap();}catch(_e){} _hvGecis(); });
    __listen(_yerTekrar,'click',function(e){ e.stopPropagation(); if(_dlCoz) return; try{SES.snap();}catch(_e){} cozAc(); });
    /* cozum bitince bir karta dokununca vurgulanir, aciklamasi seritte yeniden yazilir */
    __listen(yuvalarEl,'click',function(e){ if(!_yerBitti||_dlCoz) return; var k=e.target&&e.target.closest?e.target.closest('.karti'):null; if(!k) return;
      var id=parseInt(k.getAttribute('data-id'),10); if(isNaN(id)) return; _yerVurguTemizle(); k.classList.add('vurgu'); try{SES.sec();}catch(_e){} _yerYazId(id); });
    /* tost, puan karti ve pil degisince serit yeniden yerlesir (cakisma olmasin) */
    if(window.MutationObserver){ var mo=new MutationObserver(function(){ if(__life.active)_yerDuzen(); }); __life.clean.push(function(){mo.disconnect();}); [tost,tostAc,skorPop,skorPopAc].forEach(function(el){ if(el) mo.observe(el,{attributes:true,attributeFilter:['class']}); }); }
  }


  function _yerGecisYaz(){ if(!_yerGecis) return; var d=(HV.gor==='dogru');
    _yerGecis.innerHTML='<span class="nokta" style="background:'+(d?'#E5484D':'#2FB673')+'"></span>'+(d?'Cevaplarım':'Doğru cevap'); }
  function _yerVurguTemizle(){ if(wrap) wrap.querySelectorAll('.karti.vurgu').forEach(function(e){ e.classList.remove('vurgu'); }); }
  /* serit: Geri bildirim (ya da acik tost) ile Puanini Gor (ya da acik puan karti) ARASINDA */
  function _yerDuzen(){
    if(!cozSerit||!cozSerit.classList.contains('gorunur')) return;
    var W=wrap.clientWidth, tostAcik=!!(tost&&tost.classList.contains('acik')), L, R;
    if(tostAcik) L=tost.offsetLeft+tost.offsetWidth; else if(tostAc&&tostAc.offsetWidth) L=tostAc.offsetLeft+tostAc.offsetWidth; else L=YER_KENAR;
    if(skorPopAc&&skorPopAc.offsetWidth) _yerPilGen=Math.max(_yerPilGen,skorPopAc.offsetWidth);
    var sag=skorPop?parseFloat(getComputedStyle(skorPop).right):NaN; if(isNaN(sag)) sag=YER_KENAR;
    if(skorPop&&skorPop.classList.contains('acik')) R=W-sag-YER_KART_GEN;
    else if(skorPopAc&&skorPopAc.offsetWidth) R=skorPopAc.offsetLeft;
    else if(skorPop&&skorPop.classList.contains('beliriyor')) R=W-sag-Math.max(_yerPilGen,skorPop.offsetWidth);
    else R=W-YER_KENAR;
    cozSerit.style.left=(L+YER_BOSLUK)+'px'; cozSerit.style.right=(W-R+YER_BOSLUK)+'px';
    cozSerit.classList.toggle('tostYaninda',tostAcik);
    _yerAlan(); clearTimeout(_yerAlanZ); _yerAlanZ=__later(_yerAlan,380);
  }
  /* emniyet: serit soru alanina (havuz/yuvalar) yaklasirsa sahne bos ust payi kadar yukari kayar (cakisma olmaz) */
  function _yerAlan(){
    var sh=wrap.querySelector('.sahne'); if(!sh) return; sh.style.position='relative'; sh.style.top='';
    if(!cozSerit||!cozSerit.classList.contains('gorunur')) return;
    var sc=(wrap.getBoundingClientRect().width/(wrap.offsetWidth||1))||1, st=cozSerit.getBoundingClientRect().top, alt=0, ust=1e9;
    sh.querySelectorAll('.hedefZon,.havuz,.hvCozum').forEach(function(e){ var b=e.getBoundingClientRect(); if(b.height<1) return; alt=Math.max(alt,b.bottom); ust=Math.min(ust,b.top); });
    var tasma=(alt-st)/sc+8; if(!(tasma>0)) return;
    var yz=wrap.querySelector('.yonerge'), pay=yz?((ust-yz.getBoundingClientRect().bottom)/sc-4):0;
    sh.style.top=(-Math.max(0,Math.min(tasma,pay)))+'px';
  }


  function _yerDurdurYuvada(){
    COZ_JETON++; _yerAktif=false; _yerBitti=false; if(wrap) wrap.classList.remove('yerDokun');
    if(cozSerit){ cozSerit.classList.remove('gorunur','bitti','tostYaninda'); cozSerit.style.left=''; cozSerit.style.right=''; }
    var sh=wrap&&wrap.querySelector('.sahne'); if(sh) sh.style.top='';
    _yerVurguTemizle();
  }
  /* leave / ekran gizlenince: oynayan cozum sona atlar (dogru hal + serit); bitmisse dokunulmaz */
  function cozKapat(){ if(_yerAktif){ COZ_JETON++; _yerBitir(); return; } if(_yerBitti) return; cozKapatEski(); }
  function cozSifirla(){ cozSifirlaEski(); _yerDurdur(); }
  __listen(window,'dl-ekran-gizlendi',(function(_k){/*__dlYerel*/return function(e){ if(_k&&e&&e.detail&&e.detail.kok&&e.detail.kok!==_k) return; if(_yerAktif) cozKapat(); };})(document.currentScript&&document.currentScript.getRootNode?document.currentScript.getRootNode():null));

  /*dl-cozum-havuzda*/ /*dl-cozum-havuzda-v3*/ /*dl-cozum-havuzda-v4*/
  /* Çözüm, öğrencinin kartları sürüklediği ÜST YUVALARDA oynar (kullanıcı 14.10): öğrencinin dizilişinden başlanır; 1. sırada
     olması gereken kart kalkar, yay çizerek 1. yuvaya iner (oradaki kart onun boşalttığı yuvaya kayar), sonra 2. kart ... Yerine
     oturan kart yeşile döner (hamle başına ~1,3 sn + 0,4 sn ara, toplam en çok ~10 sn; prefers-reduced-motion: doğrudan doğru hâl).
     Her adımın açıklaması, kartların sorunun başında durduğu alttaki boş HAVUZ KUTUSUNDA büyük puntoyla yazılır.
     Şeritte yalnız Cevabım / Doğru cevap ve Tekrar izle durur. Geçiş ve Tekrar izle kayıt yazmaz. */
  var HV={kap:null,yazi:null,gor:'dogru',ucan:null,ro:null};
  function _hvHazirla(){
    if(HV.kap&&HV.kap.parentNode) return;
    var sar=havuzEl&&havuzEl.parentNode; if(!sar) return;
    HV.kap=document.createElement('div'); HV.kap.className='hvCozum'; HV.kap.setAttribute('aria-live','polite');
    HV.yazi=document.createElement('div'); HV.yazi.className='hvYazi'; HV.kap.appendChild(HV.yazi); sar.appendChild(HV.kap);
  }
  /* yazı kutuya sığmazsa punto en çok 20px'e kadar küçülür */
  function _hvSigdir(){
    if(!HV.kap||!HV.yazi) return;
    if(!(wrap.offsetWidth>0)||!(HV.kap.offsetWidth>0)){ if(!HV.ro && window.ResizeObserver){ HV.ro=new ResizeObserver(function(){ if(wrap.offsetWidth>0&&HV.kap&&HV.kap.offsetWidth>0) _hvSigdir(); }); HV.ro.observe(wrap); __life.clean.push(function(){if(HV.ro)HV.ro.disconnect();}); } return; }
    var e=HV.yazi, f=26; e.style.fontSize='';
    while(f>20 && (HV.kap.scrollHeight>HV.kap.clientHeight+1 || e.scrollWidth>e.clientWidth+1)){ f-=1; e.style.fontSize=f+'px'; }
  }
  function _hvYaz(html){ _hvHazirla(); if(!HV.yazi) return; HV.yazi.innerHTML=html; HV.yazi.classList.remove('hvYeni'); void HV.yazi.offsetWidth; HV.yazi.classList.add('hvYeni'); _hvSigdir(); }
  function _hvKac(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  /* açıklamalar artık havuz kutusuna yazılır (şeritte metin yok) */
  function _yerYazId(i){ _hvYaz('<b>'+(i+1)+'. sırada: '+_hvKac(ITEMS[i].label)+'</b> '+_hvKac(ITEMS[i].aciklama||'')); }
  function _yerYazMetin(m,kalin){ _hvYaz((kalin?'<b>'+_hvKac(kalin)+'</b> ':'')+_hvKac(m||'')); }
  function _hvAc(){ _hvHazirla(); if(wrap) wrap.classList.add('hvAcik'); if(cozSerit) cozSerit.classList.add('hvMetinsiz'); _hvSigdir(); }
  function _hvUcusTemizle(){ if(HV.ucan&&HV.ucan.parentNode) HV.ucan.parentNode.removeChild(HV.ucan); HV.ucan=null;
    if(yuvalarEl) yuvalarEl.querySelectorAll('.yuva .karti').forEach(function(e){ e.classList.remove('hvGizli'); e.style.transition=''; e.style.transform=''; }); }
  function _hvKapat(){ _hvUcusTemizle(); if(wrap) wrap.classList.remove('hvAcik'); if(HV.yazi) HV.yazi.innerHTML=''; }
  /* üst yuvalar: g='ogrenci' öğrencinin dizilişi (işaretli), g='dogru' doğru sıra (kayıt yazılmaz) */
  function _hvUst(g){ gorunum=g; ciz(); }
  function _hvAnim(k,kf,d,e){ try{ __animate(k,kf,{duration:d,easing:e||'ease-out',fill:'forwards'}); }catch(_e){ k.style.transform=kf[kf.length-1].transform; } }
  function _hvKart(id){ return yuvalarEl.querySelector('.yuva .karti[data-id="'+id+'"]'); }
  /* bir hamle: p. sıradaki kart kalkar, yay çizerek p. yuvaya iner; o yuvadaki kart boşalan yuvaya kayar */
  function _hvTasi(p,T,jeton,cb){
    var el=_hvKart(p), hedef=yuvalarEl.querySelector('.yuva[data-slot="'+p+'"]'); if(!el||!hedef){ cb(); return; }
    var kaynak=el.parentNode, diger=hedef.querySelector('.karti');
    var sc=cozOlcek(), wr=wrap.getBoundingClientRect(), a=el.getBoundingClientRect(), d0=diger?diger.getBoundingClientRect():null;
    var lift=Math.round(T*300), glide=Math.round(T*700), drop=Math.round(T*300);   /* daha yavaş (kullanıcı 14.10): kalk 0,3 sn, kay 0,7 sn, bırak 0,3 sn */
    var k=el.cloneNode(true); k.classList.remove('dogru','yanlis','vurgu','titre','hvOtur'); k.classList.add('hvUcan'); k.setAttribute('aria-hidden','true');
    k.style.left=((a.left-wr.left)/sc)+'px'; k.style.top=((a.top-wr.top)/sc)+'px'; k.style.width=(a.width/sc)+'px'; k.style.height=(a.height/sc)+'px';
    var pm=document.createElement('span'); pm.className='hvParmak'; k.appendChild(pm);
    wrap.appendChild(k); HV.ucan=k; el.classList.add('hvGizli'); el.classList.remove('dogru','yanlis','titre');
    _yerVurguTemizle(); _yerYazId(p);
    try{SES.sec();}catch(_e){}
    _hvAnim(k,[{transform:'translate(0px,0px) scale(1)'},{transform:'translate(0px,-14px) scale(1.05)'}],lift);
    __later(function(){
      if(jeton!==COZ_JETON) return;
      hedef.appendChild(el); hedef.classList.add('dolu'); if(diger){ kaynak.appendChild(diger); diger.classList.remove('dogru','yanlis','titre'); }
      var b=el.getBoundingClientRect(), dx=(b.left-a.left)/sc, dy=(b.top-a.top)/sc, yuk=Math.min(70,30+Math.abs(dx)*.05);
      if(diger&&d0){ var c=diger.getBoundingClientRect(); diger.style.transition='none'; diger.style.transform='translate('+((d0.left-c.left)/sc)+'px,'+((d0.top-c.top)/sc)+'px)'; void diger.offsetWidth;
        diger.style.transition='transform '+Math.round(glide*.85)+'ms ease'; diger.style.transform=''; }
      _hvAnim(k,[{transform:'translate(0px,-14px) scale(1.05)'},{transform:'translate('+(dx/2)+'px,'+(dy/2-14+yuk)+'px) scale(1.07)',offset:.5},{transform:'translate('+dx+'px,'+(dy-14)+'px) scale(1.05)'}],glide,'ease-in-out');
      try{SES.ucus();}catch(_e){}
      __later(function(){
        if(jeton!==COZ_JETON) return;
        _hvAnim(k,[{transform:'translate('+dx+'px,'+(dy-14)+'px) scale(1.05)'},{transform:'translate('+dx+'px,'+dy+'px) scale(1)'}],drop,'ease-in');
        __later(function(){ if(jeton!==COZ_JETON) return; _hvUcusTemizle(); el.classList.add('dogru','hvOtur'); __later(function(){ el.classList.remove('hvOtur'); },340); try{SES.rozet();}catch(_e){} cb(); },drop);
      },glide);
    },lift);
  }
  function _hvAzHareket(){ try{ return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; } }
  function cozAc(){
    if(_dlCoz) return;
    if(!state.kontrol) return;
    _yerHazirla(); var jeton=++COZ_JETON;
    if(cozEkran) cozEkran.classList.remove('acik'); if(cozIzleBtn) cozIzleBtn.classList.remove('gorunur');
    wrap.classList.remove('gorAcik','yerDokun'); var gs=$('#gorunumSec'); if(gs) gs.classList.remove('gorunur');
    if(skorPop && skorPop.classList.contains('acik')) skorPopKapatFn();
    if(tostAc && !(tost&&tost.classList.contains('acik'))) tostAc.classList.add('gorunur');
    _yerAktif=true; _yerBitti=false; ilkCozum=false; HV.gor='dogru';
    _hvUcusTemizle(); _hvUst('ogrenci'); _hvAc();
    cozSerit.classList.remove('bitti'); cozSerit.classList.add('gorunur');
    _yerYazMetin('', ICERIK.cozBaslik||'Birlikte çözelim.');
    if(_hvAzHareket()){ COZ_JETON++; _yerBitir(); return; }
    var p0=pl(), sim=p0.slice(), hamle=0;
    for(var q=0;q<N;q++){ if(sim[q]!==q){ var j=sim.indexOf(q); sim[j]=sim[q]; sim[q]=q; hamle++; } }
    var T=1.3, p=0, OKU=3000; /*dl-siralama-anlat*/   /* hamle başına ~1,3 sn + 0,4 sn ara; toplam en çok ~10 sn */
    function sonraki(){
      if(jeton!==COZ_JETON) return;
      if(p>=N){ __later(function(){ if(jeton===COZ_JETON) _yerBitir(); },1200); return; }
      var e=_hvKart(p), y=e&&e.parentNode;
      if(y&&parseInt(y.getAttribute('data-slot'),10)===p){ /* zaten doğru yerde: yerinde parlar, açıklaması yazılır */
        _yerVurguTemizle(); e.classList.add('dogru','vurgu'); _yerYazId(p); try{SES.sec();}catch(_e){}
        p++; __later(function(){ if(jeton!==COZ_JETON) return; e.classList.remove('vurgu'); sonraki(); },OKU); return; }
      _hvTasi(p,T,jeton,function(){ p++; __later(sonraki,OKU); });
    }
    /* önce öğrencinin işaretli dizilişi görünür, sonra işaretler kalkar ve kartlar sırayla yerine sürüklenir */
    __later(function(){ if(jeton!==COZ_JETON) return; yuvalarEl.querySelectorAll('.yuva .karti').forEach(function(e){ e.classList.remove('dogru','yanlis','titre'); }); __later(sonraki,500); },1500);
  }
  function _yerBitir(){
    _hvUcusTemizle(); _yerAktif=false; _yerBitti=true; ilkCozum=false; HV.gor='dogru';
    _yerVurguTemizle(); _hvUst('dogru'); _yerHazirla(); _hvAc();
    if(cozSerit){ cozSerit.classList.add('gorunur','bitti'); _yerGecisYaz(); }
    _yerYazMetin(ICERIK.cozSon||'Bütün aşamalar doğru sırasına yerleşti.');
    wrap.classList.add('yerDokun');
    if(tostAc && !(tost&&tost.classList.contains('acik'))) tostAc.classList.add('gorunur');
    if(typeof _yerDuzen==='function') _yerDuzen();
  }
  /* Cevabım: yuvalarda öğrencinin dizilişi (yeşil/kırmızı); Doğru cevap: yuvalarda doğru sıra */
  function _hvGecis(){ HV.gor=(HV.gor==='dogru')?'ogrenci':'dogru'; _yerVurguTemizle();
    if(HV.gor==='dogru'){ _hvUst('dogru'); _yerYazMetin(ICERIK.cozSon||'Bütün aşamalar doğru sırasına yerleşti.'); }
    else { _hvUst('ogrenci'); _yerYazMetin('Yeşil kartlar doğru sırada, kırmızı kartlar yanlış sırada.','Senin sıralaman.'); }
    _yerGecisYaz(); }
  /* kayıttan açılışta (yanlış çözülmüş): animasyonsuz doğru sıra, açıklama özeti, geçiş ve Tekrar izle hazır */
  function _hvStatik(){ if(_dlCoz||!state.kontrol) return; COZ_JETON++; _yerBitir(); }
  /* showSolutions: yuvalarda doğru sıra (dlCozumGoster kurar), havuz kutusunda özet; animasyonsuz, şeritsiz */
  function _hvDogruGoster(){ _hvAc(); _yerYazMetin(ICERIK.cozSon||'Bütün aşamalar doğru sırasına yerleşti.'); }
  function _yerDurdur(){ _yerDurdurYuvada(); _hvKapat(); if(cozSerit) cozSerit.classList.remove('hvMetinsiz'); }

  /*dl-cozum-gorunumu*/
  /* Derslig showSolutions: dogru son hal, animasyonsuz; kayit degismez */
  var _dlCoz=false;
  var DL_COZ_CSS='.dl-cozum-gorunumu,.dl-cozum-gorunumu *,.dl-cozum-gorunumu *::before,.dl-cozum-gorunumu *::after{transition:none!important;animation:none!important}.dl-cozum-gorunumu .btnKontrol,.dl-cozum-gorunumu .tostAc,.dl-cozum-gorunumu .tost,.dl-cozum-gorunumu .cozIzle,.dl-cozum-gorunumu .cozEkran,.dl-cozum-gorunumu #gorunumSec,.dl-cozum-gorunumu .gorunumSec,.dl-cozum-gorunumu .ghost{display:none!important}.dl-cozum-gorunumu #yuvalar,.dl-cozum-gorunumu #havuz{pointer-events:none!important}';
  function _dlStil(kok){ try{ var k=(kok&&kok.querySelector)?kok:document; if(k.querySelector('style[data-dl-cozum="YN78"]'))return; var s=document.createElement('style'); s.setAttribute('data-dl-cozum','YN78'); s.textContent=DL_COZ_CSS; (k.head||k).appendChild(s); }catch(e){} }
  function _dlYerinde(o,k){ if(!o||!k||typeof o!=='object')return; Object.keys(o).forEach(function(x){ if(!(x in k)) delete o[x]; }); Object.keys(k).forEach(function(x){ o[x]=k[x]; }); }
  function dlCozumGoster(){ _yerDurdur();
    if(!wrap||!yuvalarEl||!havuzEl) return;
    var _k=null; try{ _k=JSON.parse(JSON.stringify(state)); }catch(e){}
    _dlCoz=true; _dlStil(ROOT); wrap.classList.add('dl-cozum-gorunumu');
    COZ_JETON++; if(cozEkran) cozEkran.classList.remove('acik'); if(cozIzleBtn) cozIzleBtn.classList.remove('gorunur'); wrap.classList.remove('gorAcik');
    var gs=$('#gorunumSec'); if(gs) gs.classList.remove('gorunur');
    try{ window.removeEventListener('pointermove',onMove,true); window.removeEventListener('pointerup',onUp,true); window.removeEventListener('pointercancel',onUp,true); }catch(e){}
    ghostSil(); vurgulaTemizle(); drag.id=null; drag.on=false; drag.el=null;
    /* her kart doğru yuvasında, yeşil; havuz boş */
    yuvalarEl.innerHTML='';
    for(var s=0;s<N;s++){
      var y=document.createElement('div'); y.className='yuva dolu'; y.setAttribute('data-slot',s);
      var num=document.createElement('div'); num.className='numara'; num.textContent=(s+1); y.appendChild(num);
      var kd=kartDom(s,true); kd.classList.add('dogru','kilit'); y.appendChild(kd);
      yuvalarEl.appendChild(y);
      if(s<N-1 && (s+1)%SUTUN!==0) yuvalarEl.insertAdjacentHTML('beforeend',OK);
    }
    havuzEl.innerHTML=''; (state.havuzSira||[]).forEach(function(){ var yer=document.createElement('div'); yer.className='havuzYer'; havuzEl.appendChild(yer); }); havuzEl.classList.add('bos');
    if(btn){ btn.className='btnKontrol'; btn.onclick=null; btn.disabled=true; }
    if(skorPop) skorPop.classList.remove('acik','beliriyor'); if(skorPopAc && state.kontrol) skorPopAc.classList.add('gorunur');
    if(tost) tost.classList.remove('acik'); if(tostAc) tostAc.classList.remove('gorunur');
    _hvDogruGoster(); if(_k) _dlYerinde(state,_k);
  }
  function _dlCozKapat(){ _dlCoz=false; if(wrap) wrap.classList.remove('dl-cozum-gorunumu'); }
  function reset(){
    _dlCozKapat();
    cozSifirla();
    state=fresh();
    _completed=false;
    if(BLOCK){ try{ __scoreWrite(0,TOP); }catch(e){} if(BLOCK.setState){ try{ __save(); }catch(e){} } }
    if(skorPop){ skorPop.className='skorPop'; }
    if(skorPopAc) skorPopAc.classList.remove('gorunur');
    if(tost) tost.classList.remove('acik');
    if(tostAc) tostAc.className='tostAc';
    var gs=$('#gorunumSec'); if(gs) gs.classList.remove('gorunur');
    ciz();
    kontrolBtnGuncelle();
  }

  /* ===== kart sayısı serbest: en büyük kart boyutunu veren sütun sayısı seçilir ===== */
  var SUTUN=N;
  function olcuKur(){
    var GEN=1156, YUK=416, OKW=34, en=null;   /* iç genişlik, kullanılabilir yükseklik, ok+boşluk */
    for(var c=1;c<=N;c++){
      var r=Math.ceil(N/c);
      var kW=Math.min(222,(GEN-(c-1)*OKW)/c);
      var kH=Math.min(198,(YUK-(r-1)*24-(r-1)*12)/(2*r));
      if(kW<60||kH<60) continue;
      var puan=Math.min(kW,kH*1.1);
      if(!en||puan>en.puan+0.5) en={c:c,kW:kW,kH:kH,puan:puan};
    }
    if(!en) en={c:N,kW:100,kH:100};
    SUTUN=en.c;
    var kW=Math.floor(en.kW), kH=Math.floor(en.kH), s=wrap.style;
    s.setProperty('--kW',kW+'px'); s.setProperty('--kH',kH+'px');
    s.setProperty('--yW',kW+'px'); s.setProperty('--yH',kH+'px');   /* yuva = kart boyutu */
    s.setProperty('--img',Math.max(48,Math.min(128,kH-62,kW-24))+'px');
    s.setProperty('--etkF',Math.max(18,Math.min(20,kW/10))+'px');
    s.setProperty('--yaziF',Math.max(18,Math.min(24,kW/8.5))+'px');
  }

  function init(){
    wrap=$('#mkw-root');
    olcuKur();
    havuzEl=$('#havuz'); yuvalarEl=$('#yuvalar');
    btn=$('#btnKontrol'); btnYazi=$('.btnYazi');
    tostAc=$('#tostAc'); tost=$('#tost'); tostBaslik=$('#tostBaslik'); tostGovde=$('#tostGovde');
    skorPop=$('#skorPop'); skorPopAc=$('#skorPopAc');

    var tk=$('#tostKapat'); if(tk) __listen(tk,'click',kapatTost);
    if(tostAc) __listen(tostAc,'click',function(){ if(tost && tost.classList.contains('acik')) kapatTost(); else acTost(); });
    var spk=$('#skorPopKapat'); if(spk) __listen(spk,'click',skorPopKapatFn);
    if(skorPopAc) __listen(skorPopAc,'click',skorPopAcFn);
    if(BLOCK && BLOCK.on){ try{ __event('reset',function(){__resetState();reset();__max=ITEMS.length;K.baslangicBildir(__sync());}); }catch(e){} }
    if(BLOCK){ try{ __scoreWrite(state.puan||0, TOP); }catch(e){} }

    var yz=$('#yonerge'); if(yz) yz.textContent=ICERIK.yonerge||'';
    var rz=$('#soruRozet'); if(rz) rz.textContent=ICERIK.rozet||'';
    ciz();
    if(state.kontrol){
      geriBildirim(dogruSayisi()===N);
      btn.className='btnKontrol'; btn.onclick=null;
      if(dogruSayisi()!==N){ cozHazirla(); _hvStatik(); }
    } else {
      kontrolBtnGuncelle();
    }
    if(state.bitti){ skorPopGoster(state.puan||0); }
  }

  var _booted=false;
  function boot(){
    if(_booted) return;
    if(!resolveRoot()) return;
    if(!$('#mkw-root')) return;
    _booted=true;
    init();
  }

  boot();
  if(!_booted){
    if(document.addEventListener) __listen(document,'DOMContentLoaded',boot);
    __later(boot,60);
    __later(boot,250);
    __later(boot,800);
  }

  __max=ITEMS.length;
  __completed=!!(__previous&&(__previous.completed||!!__previous.kontrol));
  K.baslangicBildir(__sync());K.kurulumBitir();__boot=false;
  __event('leave',function(){ cozKapat();__save();__life.paused=true;__life.cancel();__life.audios.forEach(function(a){try{a.suspend();}catch(_){}});K.zamanTemizle();});
  __event('enter',function(){__life.paused=false;if(!__life.readonly&&!_yerAktif&&!_yerBitti){ciz();}});
  __event('showSolutions',dlCozumGoster);
})();

