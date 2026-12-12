
(function(){
var _dlBlock=(window.DersligHtmlBlockFor||function(){return null;})(document.currentScript);
var _dlRoot=(_dlBlock&&_dlBlock.root)||document;

var _dlOld=_dlRoot.__dlLegacyOwner,_dlReattach=_dlOld&&_dlOld.block===_dlBlock&&_dlOld.state?_dlOld.state():null;
if(_dlOld&&_dlOld.dispose)_dlOld.dispose();
var _dlOwner={active:true,block:_dlBlock,listeners:[],frames:[]};_dlRoot.__dlLegacyOwner=_dlOwner;
function _dlListen(target,name,fn,opt){var guarded=function(){if(_dlOwner.active)return fn.apply(this,arguments);};target.addEventListener(name,guarded,opt);_dlOwner.listeners.push(function(){target.removeEventListener(name,guarded,opt);});}
function _dlHostOn(target,name,fn){if(!target)return;target.on(name,function(){if(!_dlOwner.active)return;if(name==='showSolutions'){if(!_dlTeacher)_dlTeacherRecord=JSON.parse(JSON.stringify(_dlState()));_dlTeacher=true;_dlRestoring=true;}if(name==='reset'){_dlTeacher=false;_dlTeacherRecord=null;}return fn.apply(this,arguments);});}
function _dlFrame(fn){var n=requestAnimationFrame(function(t){if(_dlOwner.active)fn(t);});_dlOwner.frames.push(n);return n;}
_dlOwner.state=function(){if(_dlTeacher)return _dlTeacherRecord;if(!_dlCapture||!_dlReady)return null;return JSON.parse(JSON.stringify(_dlState()));};
_dlOwner.dispose=function(){if(!_dlOwner.active)return;_dlRestoring=true;_dlTimers.forEach(clearTimeout);_dlOwner.frames.forEach(cancelAnimationFrame);_dlTimers=[];if(_dlReset)_dlReset();_dlOwner.listeners.forEach(function(off){off();});_dlOwner.listeners=[];var e=_dlRoot.querySelector('#ilerleme');if(e)e.textContent='';_dlOwner.active=false;};

var _dlId=function(id){return _dlRoot.querySelector('[id="'+id+'"]');};
var _dlK=window.DersligKabuk.kur({block:_dlBlock,root:_dlRoot,kurulumSessiz:true,yasGrubu:'ilkokul'});
var _dlCurrent=null;if(_dlBlock&&_dlBlock.getCurrentState)try{_dlCurrent=_dlBlock.getCurrentState();}catch(_){}
var _dlPrev=_dlReattach||_dlCurrent||(_dlBlock&&_dlBlock.previousState)||null;
if(_dlPrev){_dlPrev=JSON.parse(JSON.stringify(_dlPrev));delete _dlPrev.__dhb;}
var _dlLegacyState=null,_dlLegacyRestore=null;

/* ============================================================
   İÇERİK AYARLARI - İÇERİK EDİTÖRÜ SADECE BU BLOĞU DÜZENLER
   ============================================================
   Kurallar:
   - Sadece tırnak "..." içindeki yazıları değiştir. Tırnak/virgül SİLME.
   - Her soru bir nesnedir; istediğin kadar soru ekleyebilirsin (sorular[] dizisi).
   - ifade    : öğrencinin DOĞRU/YANLIŞ diye değerlendireceği cümle (ekranda ortada büyük görünür).
   - dogru    : ifadenin doğru cevabı.  true = ifade DOĞRU · false = ifade YANLIŞ.
                >>> SORUYA GÖRE DEĞİŞEN TEK MANTIK BURASI. Doğru cevap YALNIZCA bu alandadır. <<<
   - baglam   : (OPSİYONEL) soru açıklaması. Varsa, mavi gradyan divde, bold ifadenin ÜSTÜNDE gösterilir.
                Yoksa yaz: baglam:"" (boş) ya da alanı hiç ekleme.
   - aciklama : kontrol sonrası geri bildirimde gösterilen gerekçe (<b> ile vurgu serbest).
   - baslik   : etkinlik başlığı (sekme başlığında kullanılır).
   - mesajlar : skor kartı eşik mesajları (tamPuan / yariUstu / dusuk).
   ============================================================ */
var ICERIK = {"baslik":"Gece Açılan Kütüphane: Doğru mu, yanlış mı?","sorular":[{"ifade":"Nil, kütüphanede pencere kenarındaki minderde uyuyakaldı.","dogru":true,"aciklama":"Doğru: Nil pencere kenarındaki minderde uyuyakaldı."},{"ifade":"Kütüphaneci Hu küçük bir tilkidir.","dogru":false,"aciklama":"Hu, gözlüklü ve yeşil atkılı bir \u003cb>baykuştur\u003c/b>."},{"ifade":"Kapılar, kitaplara özen gösterenlere açılır.","dogru":true,"aciklama":"Doğru: kapılar yalnızca kitaplara \u003cb>özen gösterenlere\u003c/b> açılır."},{"ifade":"Prensesin yolu fırtına yüzünden kaybolmuştu.","dogru":false,"aciklama":"Yol, katlanmış sayfa yüzünden kelimeler dolandığı için kaybolmuştu; sebep \u003cb>katlanmış sayfaydı\u003c/b>."},{"ifade":"Kitabın sırtındaki etiket, kitabın hangi rafta durduğunu söyler.","dogru":true,"aciklama":"Doğru: etiket kitabın \u003cb>rafını\u003c/b> gösterir."}],"mesajlar":{"tamPuan":"Harika! Tam puan!","yariUstu":"Güzel iş, az kaldı!","dusuk":"İyi deneme, tekrar bakalım!"}};
/* ============================================================
   İÇERİK AYARLARI SONU - BUNDAN SONRASINA DOKUNMA
   ============================================================ */

var _dlCapture=null,_dlRestore=null,_dlReset=null,_dlRestoring=true,_dlReady=false,_dlDone=false,_dlScore=0,_dlPublished=0,_dlMax=1,_dlTimers=[];
function _dlDelay(fn,ms){if(_dlRestoring){fn();return 0;}var t=setTimeout(function(){if(_dlOwner.active)fn();},ms);_dlTimers.push(t);return t;}
function _dlState(){if(_dlLegacyState){var legacy=JSON.parse(JSON.stringify(_dlLegacyState));legacy.schema='ilkokul-legacy-score-only-v1';legacy.score=_dlScore;legacy.max=_dlMax;legacy.completed=true;legacy.restoration='SCORE_ONLY_LEGACY';return legacy;}var s=_dlCapture();s.schema='ilkokul-typed-v1';s.score=_dlScore;s.max=_dlMax;s.completed=_dlDone;return s;}
var _dlTeacher=false,_dlTeacherRecord=null;
function _dlSave(){if(_dlTeacher)return;if(!_dlOwner.active||!_dlReady||_dlRestoring)return;var s=_dlState();if(s.score!==_dlPublished&&!s.completed){_dlK.bildir(s);_dlPublished=s.score;}else _dlK.durumYaz(s);}
function _dlFinal(score,max){_dlScore=score;_dlMax=max;if(_dlRestoring||_dlDone)return;var s=_dlState();s.completed=false;_dlDone=true;_dlPublished=score;_dlK.tamamla(s,score===max);}
function _dlInit(max){_dlMax=max;
 if(_dlPrev&&_dlPrev.schema==='ilkokul-typed-v1'){
  _dlScore=Number(_dlPrev.score)||0;_dlDone=!!_dlPrev.completed;_dlRestore(_dlPrev);
 }else if(_dlPrev&&_dlPrev.completed){
  var oldScore=Number(_dlPrev.score!==undefined?_dlPrev.score:_dlPrev.puan),oldMax=Number(_dlPrev.max!==undefined?_dlPrev.max:max);
  if(Number.isFinite(oldScore)&&oldScore>=0&&oldScore<=max&&oldMax===max){_dlLegacyState=_dlPrev;_dlScore=oldScore;_dlDone=true;_dlLegacyRestore(oldScore,max);}
 }
 _dlPublished=_dlScore;_dlK.baslangicBildir(_dlState());_dlK.kurulumBitir();_dlRestoring=false;_dlReady=true;
 ['click','input','change','keydown'].forEach(function(type){_dlListen(_dlRoot,type,function(){queueMicrotask(_dlSave);});});
 if(_dlBlock&&_dlBlock.on){_dlHostOn(_dlBlock,'leave',_dlSave);_dlHostOn(_dlBlock,'reset',function(){_dlTimers.forEach(clearTimeout);_dlOwner.frames.forEach(cancelAnimationFrame);_dlOwner.frames=[];_dlTimers=[];_dlRestoring=true;_dlReady=false;_dlDone=false;_dlScore=0;_dlPublished=0;_dlLegacyState=null;_dlReset();_dlRestoring=false;_dlReady=true;_dlK.bildir(_dlState());});}
}

/* ===== Derslig Ses (Web Audio sentez; dosya yok) ===== */
var DersligSes=(function(){var AC=null,master=null,lpf=null,vol=.45;
 function ctx(){if(!AC){var K=window.AudioContext||window.webkitAudioContext;AC=new K();master=AC.createGain();master.gain.value=vol;lpf=AC.createBiquadFilter();lpf.type='lowpass';lpf.frequency.value=3400;master.connect(lpf);lpf.connect(AC.destination);}if(AC.state==='suspended'&&AC.resume)AC.resume();return AC;}
 function zarf(g,t,a,d,p){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
 function ton(f,t,dur,p){var c=ctx(),o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.connect(g);g.connect(master);zarf(g,t,.008,dur,p||.32);o.start(t);o.stop(t+dur+.08);}
 function gurultu(t,dur,p,f0,f1){var c=ctx(),n=Math.max(1,Math.floor(c.sampleRate*dur)),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;var s=c.createBufferSource();s.buffer=b;var bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(f0,t);bp.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);var g=c.createGain();zarf(g,t,.01,dur,p||.3);s.connect(bp);bp.connect(g);g.connect(master);s.start(t);s.stop(t+dur+.05);}
 function now(){return ctx().currentTime;}var N={C5:523.25,E5:659.25,G5:783.99,A5:880,C6:1046.5,D6:1174.66,E6:1318.51,G6:1568,D4:293.66,A3:220};
 return{setVolume:function(v){vol=v;if(master)master.gain.value=v;},
  sec:function(){ton(N.A5,now(),.06,.22);},
  dogru:function(){var t=now();ton(N.E5,t,.13,.3);ton(N.G5,t+.09,.13,.3);ton(N.C6,t+.18,.2,.34);},
  yanlis:function(){var t=now();ton(N.D4,t,.15,.3);ton(N.A3,t+.11,.2,.3);},
  kutlama:function(){var t=now();[N.C5,N.E5,N.G5,N.A5,N.C6,N.E6].forEach(function(f,i){ton(f,t+i*.055,.18,.3);});},
  konfeti:function(){var t=now(),no=[N.C6,N.D6,N.E6,N.G6,N.E5,N.G5];for(var k=0;k<9;k++)ton(no[k%6],t+Math.random()*.5,.1,.16);gurultu(t,.45,.08,3000,5200);}};
})();

/* ============================================================ ETKİNLİK MOTORU (DOKUNMA) ============================================================ */
(function(){
  "use strict";
  var $=function(s,r){return (r||_dlRoot).querySelector(s);};

  var SES=DersligSes;try{SES.setVolume(.45);}catch(e){}

  var sahne=$("#sahne");
  var SORULAR=ICERIK.sorular;
  var TOPLAM_SORU=SORULAR.length;
  var MAKS_TOPLAM=TOPLAM_SORU;            /* her soru tek doğru cevap = 1 puan */

  /* ölçek */
  function olcekle(){ if(_dlBlock){ sahne.style.position='relative';sahne.style.left='auto';sahne.style.top='auto';sahne.style.transform='none';sahne.style.margin='0 auto';return; }var s=Math.min(window.innerWidth/918, window.innerHeight/465);
    sahne.style.transform="translate(-50%,-50%) scale("+s+")";}
  _dlListen(window,"resize",olcekle);olcekle();


  function vurgula(t){var p=(t||"").split("**"),h="";for(var i=0;i<p.length;i++)h+=(i%2===1)?"<b>"+p[i]+"</b>":p[i];return h;}

  /* DOM */
  var ifadeEl=$("#ifade"), baglamDiv=$("#baglamDiv"), btnDogru=$("#btnDogru"), btnYanlis=$("#btnYanlis"), butonlar=$("#butonlar");
  var btn=$("#btnKontrol"), btnYazi=$(".btnYazi");
  var tost=$("#tost"),tostBaslik=$("#tostBaslik"),tostGovde=$("#tostGovde"),tostAc=$("#tostAc");
  var skorPop=$("#skorPop"),skorPopAc=$("#skorPopAc");

  /* durum - her sorunun seçimi ve sonucu (geri dönüş için) */
  var durumlar=SORULAR.map(function(){return {cozuldu:false,secim:null,puan:0};});
  var aktif=0, frontier=0, toplamPuan=0, tamamlandi=false;
  var btnMod="kontrol", hazirTost=false;

  function tiklanabilir(i){ return durumlar[i].cozuldu || i===frontier; }

  function ilermeCiz(){
    var h="";
    for(var i=0;i<TOPLAM_SORU;i++){
      var cls="nokta";
      if(durumlar[i].cozuldu)cls+=(durumlar[i].puan>0?" tamam dogru":" tamam yanlis");
      else if(i===frontier && !tamamlandi)cls+=" aktif";
      if(tiklanabilir(i))cls+=" tiklanir";
      if(i===aktif)cls+=" gosterilen";
      h+='<button type="button" class="'+cls+'" data-i="'+i+'" aria-label="Soru '+(i+1)+'"'+(tiklanabilir(i)?'':' disabled')+'></button>';
    }
    $("#ilerleme").innerHTML=h;
  }
  _dlListen($("#ilerleme"),"click",function(e){
    var b=e.target.closest&&e.target.closest(".nokta");if(!b)return;
    goSoru(parseInt(b.getAttribute("data-i"),10));
  });

  function goSoru(i){ if(i<0||i>=TOPLAM_SORU||(!cozumModu&&!tiklanabilir(i)))return; aktif=i; soruCiz(); }

  function soruCiz(){ if(cozumModu){ cozumCiz(); return; }
    var s=SORULAR[aktif], d=durumlar[aktif];
    hazirTost=false;

    /* soru açıklaması (opsiyonel): varsa mavi gradyan divde, ifadenin üstünde */
    if(s.baglam){ baglamDiv.innerHTML=s.baglam; baglamDiv.classList.add("gorunur"); }
    else { baglamDiv.classList.remove("gorunur"); baglamDiv.innerHTML=""; }

    ifadeEl.innerHTML=s.ifade;
    ifadeEl.classList.remove("titre");

    /* butonları sıfırla */
    [btnDogru,btnYanlis].forEach(function(b){
      b.className="dy "+(b===btnDogru?"dogruBtn":"yanlisBtn");
      b.setAttribute("aria-checked","false");
    });

    if(d.cozuldu){
      /* inceleme modu: kilitli, kayıtlı seçim işaretli */
      [btnDogru,btnYanlis].forEach(function(b){b.classList.add("kilit");});
      var dogruBtnEl = s.dogru ? btnDogru : btnYanlis;
      var secilenEl  = d.secim===true ? btnDogru : (d.secim===false ? btnYanlis : null);
      if(secilenEl===dogruBtnEl){ dogruBtnEl.classList.add("dogru"); }
      else {
        if(secilenEl){ secilenEl.classList.add("yanlis"); }
        dogruBtnEl.classList.add("kacirilan");
      }
      if(secilenEl)secilenEl.setAttribute("aria-checked","true");
    }

    if(!d.cozuldu&&d.secim!==null){var draft=d.secim?btnDogru:btnYanlis;draft.classList.add("secili");draft.setAttribute("aria-checked","true");}
    /* alt butonları/tostu/skoru sıfırla */
    btn.classList.remove("gorunur");btn.style.display="";btn.style.pointerEvents="";
    tost.classList.remove("acik");tostAc.classList.remove("gorunur","acildi");
    skorPop.classList.remove("acik","beliriyor");skorPopAc.classList.remove("gorunur");

    if(!d.cozuldu){
      btnMod="kontrol"; if(btnYazi)btnYazi.textContent="Kontrol Et";
      guncelleButon();
    } else {
      if(d.secim!==s.dogru) geriBildirimHazirla(aktif);  /* yalnızca YANLIŞ cevapta geri bildirim */
      if(tamamlandi){
        skorPopCiz(toplamPuan,MAKS_TOPLAM);
        btn.style.display="none";
        skorPopAc.classList.add("gorunur");
      } else {
        btnMod="devam"; if(btnYazi)btnYazi.textContent="Sonraki Soru";
        btn.classList.add("gorunur");
      }
    }
    ilermeCiz();
  }

  function tikla(b){ if(cozumModu) return;
    var d=durumlar[aktif]; if(d.cozuldu)return;
    var zaten=b.classList.contains("secili");
    [btnDogru,btnYanlis].forEach(function(x){x.classList.remove("secili");x.setAttribute("aria-checked","false");});
    if(!zaten){b.classList.add("secili");b.setAttribute("aria-checked","true");}
    d.secim=zaten?null:(b===btnDogru);SES.sec();guncelleButon();
  }
  _dlListen(btnDogru,"click",function(){tikla(btnDogru);});
  _dlListen(btnYanlis,"click",function(){tikla(btnYanlis);});
  _dlListen(butonlar,"keydown",function(e){
    if(durumlar[aktif].cozuldu)return;var b=e.target.closest&&e.target.closest(".dy");if(!b)return;
    if(e.key===" "||e.key==="Enter"){e.preventDefault();tikla(b);}
  });

  function secimVar(){ return btnDogru.classList.contains("secili")||btnYanlis.classList.contains("secili"); }
  function guncelleButon(){ if(btnMod!=="kontrol")return; btn.classList.toggle("gorunur",secimVar()); }

  _dlListen(btn,"click",function(){
    if(btnMod==="devam"){goSoru(frontier);} else {kontrolEt();}
  });

  function kontrolEt(){ if(cozumModu) return;
    var d=durumlar[aktif]; if(d.cozuldu)return;
    if(!secimVar())return;
    var s=SORULAR[aktif];
    var secim = btnDogru.classList.contains("secili"); /* true=DOĞRU seçildi, false=YANLIŞ */
    var dogruMu = (secim===s.dogru);
    var dogruBtnEl = s.dogru ? btnDogru : btnYanlis;
    var secilenEl  = secim ? btnDogru : btnYanlis;

    [btnDogru,btnYanlis].forEach(function(b){b.classList.remove("secili");b.classList.add("kilit");});

    if(dogruMu){
      secilenEl.classList.add("dogru");
      konfeti(secilenEl);
    } else {
      secilenEl.classList.add("yanlis");
      ifadeEl.classList.add("titre");
      dogruBtnEl.classList.add("kacirilan"); /* doğru cevabı kesikli yeşille göster */
    }

    var puan = dogruMu ? 1 : 0;
    d.cozuldu=true; d.secim=secim; d.puan=puan;
    toplamPuan+=puan;_dlScore=toplamPuan;
    if(aktif>=frontier)frontier=aktif+1;

    if(dogruMu)SES.dogru(); else SES.yanlis();

    var hepsiBitti=(frontier>=TOPLAM_SORU);
    if(hepsiBitti){tamamlandi=true;_dlFinal(toplamPuan,MAKS_TOPLAM);}
    ilermeCiz();
    if(!dogruMu) geriBildirimHazirla(aktif);  /* doğru cevapta geri bildirim gösterilmez */

    if(!hepsiBitti){
      btnMod="devam"; btn.style.pointerEvents="none"; btn.classList.remove("gorunur");
      _dlDelay(function(){
        if(btnYazi)btnYazi.textContent="Sonraki Soru";
        btn.style.pointerEvents="";
        btn.classList.add("gorunur");
      },1050);
    } else {
      btn.style.pointerEvents="none";
      _dlDelay(function(){
        if(toplamPuan===MAKS_TOPLAM){konfetiPatlama();SES.kutlama();}
        skorPopGoster(toplamPuan,MAKS_TOPLAM);
      },1050);
    }
  }

  /* ---- skor kartı (butondan morph) ---- */
  function skorPopCiz(puan,toplam){ 
    var yuzde=toplam>0?Math.round(puan/toplam*100):0,r=52,C=2*Math.PI*r,cizgi;
    if(puan===toplam){cizgi="#2FB673";skorPop.style.setProperty("--parla","rgba(47,182,115,.5)");}
    else if(yuzde>=50){cizgi="#0DBFC7";skorPop.style.setProperty("--parla","rgba(13,191,199,.5)");}
    else{cizgi="#FCD638";skorPop.style.setProperty("--parla","rgba(252,214,56,.6)");}
    skorPop.style.setProperty("--cizgi",cizgi);
    var mesaj=puan===toplam?ICERIK.mesajlar.tamPuan:(yuzde>=50?ICERIK.mesajlar.yariUstu:ICERIK.mesajlar.dusuk);
    skorPop.querySelector(".skorPopGov").innerHTML=
      '<div class="skorHalka"><svg width="88" height="88" viewBox="0 0 120 120">'+
      '<circle cx="60" cy="60" r="'+r+'" fill="none" stroke="var(--bar-bos)" stroke-width="11"/>'+
      '<circle class="skorHalkaDolu" cx="60" cy="60" r="'+r+'" fill="none" stroke="'+cizgi+'" stroke-width="11" stroke-linecap="round" stroke-dasharray="'+C+'" stroke-dashoffset="'+C+'" transform="rotate(-90 60 60)"/>'+
      '</svg><div class="skorHalkaIc"><b id="skorSayi">0</b><span>/ '+toplam+' puan</span></div></div>'+
      '<div class="skorMesaj" style="color:'+cizgi+'">'+mesaj+'</div>';
    var dolu=skorPop.querySelector(".skorHalkaDolu"),say=skorPop.querySelector("#skorSayi");
    _dlDelay(function(){dolu.style.strokeDashoffset=C*(1-yuzde/100);
      var t0=null;function ad(ts){if(t0===null)t0=ts;var k=Math.min(1,(ts-t0)/850);
        say.textContent=Math.round((1-Math.pow(1-k,2))*puan);if(k<1)_dlFrame(ad);}
      _dlFrame(ad);},380);
  }
  function skorPopAcMorph(){skorPop.classList.add("beliriyor");
    _dlFrame(function(){_dlFrame(function(){skorPop.classList.add("acik");});});
    skorPopAc.classList.remove("gorunur");}
  var BLOCK=_dlBlock;var _dlTamam=false;
  function skorPopGoster(puan,toplam){_dlFinal(puan,toplam); skorPopCiz(puan,toplam);btn.style.display="none";skorPopAcMorph();}

  function skorPopKapat(){skorPop.classList.remove("acik");
    _dlDelay(function(){skorPop.classList.remove("beliriyor");skorPopAc.classList.add("gorunur");},300);}
  _dlListen($("#skorPopKapat"),"click",skorPopKapat);
  _dlListen(skorPopAc,"click",skorPopAcMorph);

  /* ---- geri bildirim (otomatik açılmaz; butonla açılır) ---- */
  function acTost(){tost.classList.add("acik");tostAc.classList.remove("gorunur");tostAc.classList.add("acildi");}
  function kapatTost(){tost.classList.remove("acik");if(hazirTost)tostAc.classList.add("gorunur");}
  _dlListen($("#tostKapat"),"click",kapatTost);
  _dlListen(tostAc,"click",acTost);

  var IKON_INFO='<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="rgba(255,255,255,.25)"/><path d="M12 7v6M12 16.5v.01" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var IKON_TIK='<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="rgba(255,255,255,.25)"/><path d="M7.5 12.5l3 3 6-7" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function geriBildirimHazirla(qi){
    var s=SORULAR[qi], d=durumlar[qi];
    hazirTost=true;
    var dogruMu=(d.secim===s.dogru);
    var dogruEtiket = s.dogru ? "DOĞRU" : "YANLIŞ";
    if(dogruMu){
      tostBaslik.innerHTML=IKON_TIK+' Doğru cevap! Nedenini inceleyelim';
      tostGovde.innerHTML='Bu ifade <b>'+dogruEtiket+'</b>. '+(s.aciklama||"");
    } else {
      tostBaslik.innerHTML=IKON_INFO+' Cevabını birlikte inceleyelim';
      tostGovde.innerHTML='Doğru cevap <b>'+dogruEtiket+'</b> olmalıydı. '+(s.aciklama||"");
    }
    tostAc.classList.add("gorunur");
  }

  /* ---- Konfeti ---- */
  var renkler=["#2FB673","#FCD638","#0DBFC7","#E5484D","#15cdd5"];
  function konfeti(el){var r=el.getBoundingClientRect();for(var i=0;i<10;i++)parcaAt(r.left+r.width/2,r.top+r.height/2);}
  function konfetiPatlama(){var r=sahne.getBoundingClientRect();for(var i=0;i<80;i++)parcaAt(r.left+r.width/2,r.top+r.height*0.3);}
  function parcaAt(x,y){var p=document.createElement("div");p.className="parca";p.style.left=x+"px";p.style.top=y+"px";
    p.style.background=renkler[Math.floor(Math.random()*renkler.length)];
    p.style.setProperty("--dx",(Math.random()*260-130)+"px");p.style.setProperty("--dy",(Math.random()*220+90)+"px");
    _dlRoot.appendChild(p);_dlDelay(function(){p.remove();},1150);}


  document.title=ICERIK.baslik+" - Doğru / Yanlış";
  soruCiz();

function _dlClean(){
 ['#skorPop','#tost','#geripanel','#gbPanel','#gb-panel'].forEach(function(q){var e=_dlRoot.querySelector(q);if(e)e.classList.remove('acik','beliriyor','gor');});
 ['#skorPopAc','#tostAc','#geri','#gbBtn','#gb-btn'].forEach(function(q){var e=_dlRoot.querySelector(q);if(e)e.classList.remove('gorunur','gor','acildi');});
 ['#btnKontrol','#kontrol','#kontrolBtn','#aksiyon'].forEach(function(q){var e=_dlRoot.querySelector(q);if(e){e.style.display='';e.style.pointerEvents='';}});
}

/*dl-cozum-gorunumu*/
  /* Derslig "Çözümleri göster": doğru cevaplı son hâl, animasyonsuz; kayıt/puan çağrısı yok */
  var cozumModu=false;
  function cozumStil(){ var K=(typeof _dlRoot!=='undefined'&&_dlRoot)?_dlRoot:document; if(K.__dlCozumStil) return; K.__dlCozumStil=1;
    var st=document.createElement('style'); st.textContent=".dl-cozum-gorunumu,.dl-cozum-gorunumu *,.dl-cozum-gorunumu *::before,.dl-cozum-gorunumu *::after{transition:none!important;animation:none!important}.dl-cozum-kilit{pointer-events:none!important}.dl-cozum-dogru{position:relative}.dl-cozum-dogru::after{content:'\\2713';position:absolute;top:-11px;right:-11px;width:28px;height:28px;border-radius:50%;background:#2FB673;color:#fff;font-weight:800;font-size:17px;line-height:28px;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.18);z-index:3}.dl-cozum-soluk{opacity:.5}"; (K===document?document.head:K).appendChild(st); }
  function cozumCiz(){
    var s=SORULAR[aktif];
    if(s.baglam){ baglamDiv.innerHTML=s.baglam; baglamDiv.classList.add("gorunur"); } else { baglamDiv.classList.remove("gorunur"); baglamDiv.innerHTML=""; }
    ifadeEl.innerHTML=s.ifade; ifadeEl.classList.remove("titre");
    var dogruEl=s.dogru?btnDogru:btnYanlis;
    [btnDogru,btnYanlis].forEach(function(b){
      b.className="dy "+(b===btnDogru?"dogruBtn":"yanlisBtn")+" kilit "+(b===dogruEl?"dogru dl-cozum-dogru":"dl-cozum-soluk");
      b.setAttribute("aria-checked",b===dogruEl?"true":"false");
    });
    butonlar.classList.add("dl-cozum-kilit");
    btn.classList.remove("gorunur"); btn.style.display="none";
    tost.classList.remove("acik"); tostAc.classList.remove("gorunur","acildi");
    skorPop.classList.remove("acik","beliriyor");
    var h=""; for(var i=0;i<TOPLAM_SORU;i++){ h+='<button type="button" class="nokta tamam dogru tiklanir'+(i===aktif?' gosterilen':'')+'" data-i="'+i+'" aria-label="Soru '+(i+1)+'"></button>'; }
    $("#ilerleme").innerHTML=h;
  }
  if(_dlBlock&&_dlBlock.on){
    _dlHostOn(_dlBlock,'showSolutions',function(){ cozumStil(); cozumModu=true; sahne.classList.add("dl-cozum-gorunumu");
      [].forEach.call(((typeof _dlRoot!=='undefined'&&_dlRoot)||document).querySelectorAll('.parca'),function(p){p.remove();});
      cozumCiz(); });
    _dlHostOn(_dlBlock,'reset',function(){ cozumModu=false; sahne.classList.remove("dl-cozum-gorunumu"); butonlar.classList.remove("dl-cozum-kilit");
      durumlar=SORULAR.map(function(){return {cozuldu:false,secim:null,puan:0};}); aktif=0; frontier=0; toplamPuan=0; tamamlandi=false; btnMod="kontrol";
      skorPopAc.classList.remove("gorunur"); soruCiz(); });
  }
_dlCapture=function(){return {questions:durumlar,active:aktif,frontier:frontier,total:toplamPuan,finished:tamamlandi};};
_dlRestore=function(v){if(Array.isArray(v.questions)&&v.questions.length===SORULAR.length){durumlar=v.questions;aktif=Math.max(0,Math.min(SORULAR.length-1,v.active|0));frontier=Math.max(0,Math.min(SORULAR.length,v.frontier|0));toplamPuan=Number(v.total)||0;tamamlandi=!!v.finished;soruCiz();}};
_dlReset=function(){durumlar=SORULAR.map(function(){return {cozuldu:false,secim:null,puan:0};});aktif=0;frontier=0;toplamPuan=0;tamamlandi=false;_dlClean();soruCiz();};
_dlLegacyRestore=function(score,max){tamamlandi=true;durumlar.forEach(function(d){d.cozuldu=true;});_dlRoot.querySelectorAll('.secenek,.dy').forEach(function(e){e.classList.add('kilit');});btn.style.display='none';skorPopGoster(score,max);};
_dlInit(MAKS_TOPLAM);
})();

})();
