/* Kulaktan Kulağa · 3D Gözlüklü Horoz ZO kitap zenginleştirmesi
   Puansız oyun. Bu dosya derleme betiğiyle ortak çekirdek + oyun parçasından üretilir.
   window'a hiçbir şey yazılmaz; blok bağı kap.__HM üzerindedir. */
(function(){
'use strict';
var SCR=document.currentScript;
var BLK=(window.DersligHtmlBlockFor||function(){return null;})(SCR);
var ROOT=(BLK&&BLK.root)||(SCR&&SCR.getRootNode?SCR.getRootNode():document);
var BASE=(BLK&&BLK.zipBaseUrl)||'';
function $(s){return ROOT.querySelector(s);}
var kap=$('#hmKap'),stage=$('#hmStage'),cv=$('#hmTuval');
if(!kap||!cv)return;
if(kap.__HM){try{kap.__HM.dispose();}catch(e){}}
var CANLI=true,temizle=[],zaman=[],raf=0;
var HM={dispose:function(){CANLI=false;cancelAnimationFrame(raf);zaman.forEach(clearTimeout);zaman=[];temizle.splice(0).forEach(function(f){try{f();}catch(e){}});}};
kap.__HM=HM;
function sonra(fn,ms){var id=setTimeout(function(){var i=zaman.indexOf(id);if(i>=0)zaman.splice(i,1);if(CANLI)fn();},ms);zaman.push(id);return id;}
function dinle(el,ad,fn,o){el.addEventListener(ad,fn,o);temizle.push(function(){el.removeEventListener(ad,fn,o);});}
var UC=cv.getAttribute('data-uc')==='1';
var g=UC?null:cv.getContext('2d');

/* ---------- ölçek: sahne 1280x720, kap host oranına uyar ---------- */
var W=1280,H=720,ZEM=612,SC=1,OX=0,OY=0,DPR=1,VX0=0,VW=1280,boyutDinle=null;
function fit(){
  /* kap, içinde durduğu alanın oranına uyar (16:9 ile 2:1 arası; İçerik Merkezi tuvali 1280x640 = 2:1).
     Derslig bloğunda alan gölge kökün sahibidir; tek başına açılınca pencerenin kendisidir. */
  try{var rn=kap.getRootNode&&kap.getRootNode();var ho=rn&&rn.host;
    var aw=ho?ho.clientWidth:window.innerWidth,ah=ho?ho.clientHeight:window.innerHeight;
    if(aw>60&&ah>60){var ar=aw/ah;ar=Math.max(16/9,Math.min(2,ar));var c=ar.toFixed(4);if(kap.dataset.ar!==c){kap.dataset.ar=c;kap.style.aspectRatio=c;}}}catch(e){}
  var w=kap.clientWidth||1280,h=kap.clientHeight||720;
  SC=Math.min(w/W,h/H)||1;OX=(w-W*SC)/2;OY=(h-H*SC)/2;
  stage.style.transform='translate(-50%,-50%) scale('+SC+')';
  DPR=Math.min(2,window.devicePixelRatio||1);
  if(!UC){cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR);}
  VX0=-OX/SC;VW=w/SC;
  if(boyutDinle)boyutDinle(w,h);
}
if(window.ResizeObserver){var ro=new ResizeObserver(fit);ro.observe(kap);try{var rn0=kap.getRootNode();if(rn0&&rn0.host)ro.observe(rn0.host);}catch(e){}temizle.push(function(){ro.disconnect();});}
dinle(window,'resize',fit);
fit();
var F='sans-serif';
try{var ff=getComputedStyle(kap).fontFamily;if(ff)F=ff;}catch(e){}

/* ---------- ses ---------- */
var AC=null,sesAcik=true;
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
temizle.push(function(){if(AC)try{AC.close();}catch(e){}});
function ton(f,d,tip,vol,f2,gec){var a=ac();if(!a||!sesAcik)return;var t=a.currentTime+(gec||0);var o=a.createOscillator(),q=a.createGain();o.type=tip||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(0.0001,t);q.gain.exponentialRampToValueAtTime(vol||.15,t+.015);q.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(q);q.connect(a.destination);o.start(t);o.stop(t+d+.05);}
function hisirti(d,vol,fr,gec){var a=ac();if(!a||!sesAcik)return;var t=a.currentTime+(gec||0);var n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),v=b.getChannelData(0);for(var i=0;i<n;i++)v[i]=(Math.random()*2-1)*(1-i/n);var s=a.createBufferSource();s.buffer=b;var fl=a.createBiquadFilter();fl.type='bandpass';fl.frequency.value=fr||2000;fl.Q.value=.8;var q=a.createGain();q.gain.value=vol||.2;s.connect(fl);fl.connect(q);q.connect(a.destination);s.start(t);}
// ElevenLabs ile üretilen hayvan sesleri (ses/*.mp3); çalınamazsa aşağıdaki sentez ses kullanılır
var SDOS={};
['horoz','gidak','kaz','hindi','civciv','kanat','alarm','horlama'].forEach(function(a){var s=new Audio();s.preload='auto';s.src=BASE+'../ortak/ses/'+a+'.mp3';SDOS[a]=s;});
temizle.push(function(){Object.keys(SDOS).forEach(function(a){try{SDOS[a].pause();}catch(e){}});});
function dosyaSes(ad,vol){var s=SDOS[ad];if(!sesAcik)return true;if(!s||s.error||s.readyState<2)return false;
  var c=s.paused||s.ended?s:s.cloneNode();c.volume=vol==null?.8:vol;try{c.currentTime=0;}catch(e){}
  try{var p=c.play();if(p&&p.catch)p.catch(function(){});}catch(e){return false;}return true;}
var SES={
  kanat:function(){dosyaSes('kanat',.5)||hisirti(.2,.15,900);},
  alarm:function(){dosyaSes('alarm',.7)||[0,1,2,3,4,5,6,7].forEach(function(i){ton(1700+(i%2)*400,.09,'square',.05,0,i*.12);});},
  zipla:function(){ton(380,.16,'triangle',.12,720);},
  dus:function(){hisirti(.12,.18,700);},
  al:function(){ton(880,.09,'triangle',.13);ton(1320,.14,'triangle',.12,0,.07);},
  yakala:function(){[784,988,1319].forEach(function(f,i){ton(f,.16,'sine',.12,0,i*.06);});},
  carp:function(){ton(220,.22,'triangle',.18,120);hisirti(.25,.25,1800);},
  cik:function(){if(dosyaSes('civciv',.6))return;for(var i=0;i<6;i++)ton(2300+i%2*300,.07,'sine',.09,2900,i*.11);},
  gidak:function(){if(dosyaSes('gidak',.6))return;ton(520,.1,'square',.06,420);ton(560,.14,'square',.06,380,.13);},
  gulu:function(){if(dosyaSes('hindi',.6))return;for(var i=0;i<4;i++)ton(300,.08,'square',.05,220,i*.09);},
  kak:function(){if(dosyaSes('kaz',.6))return;ton(420,.12,'sawtooth',.06,330);ton(420,.12,'sawtooth',.06,330,.18);},
  puf:function(){hisirti(.3,.22,600);ton(300,.25,'sine',.08,120);},
  horla:function(){if(dosyaSes('horlama',.35))return;hisirti(.6,.1,260);},
  bitti:function(){[523,659,784,1047].forEach(function(f,i){ton(f,.3,'triangle',.15,0,i*.12);});},
  horoz:function(zayif){if(dosyaSes('horoz',zayif?.3:.85))return;var a=ac();if(!a||!sesAcik)return;var t=a.currentTime;var o=a.createOscillator(),o2=a.createOscillator(),q=a.createGain(),fl=a.createBiquadFilter();o.type='sawtooth';o2.type='square';fl.type='lowpass';fl.frequency.value=2400;
    var P=[[0,480],[.18,720],[.32,660],[.5,700],[.62,980],[1.05,940],[1.35,620]];P.forEach(function(p,i){if(i===0){o.frequency.setValueAtTime(p[1],t);o2.frequency.setValueAtTime(p[1]*1.005,t);}else{o.frequency.linearRampToValueAtTime(p[1],t+p[0]);o2.frequency.linearRampToValueAtTime(p[1]*1.005,t+p[0]);}});
    var v=zayif?.04:.09;q.gain.setValueAtTime(.0001,t);q.gain.exponentialRampToValueAtTime(v,t+.05);q.gain.setValueAtTime(v,t+.28);q.gain.exponentialRampToValueAtTime(v*.35,t+.34);q.gain.exponentialRampToValueAtTime(v*1.1,t+.45);q.gain.setValueAtTime(v*1.1,t+1.15);q.gain.exponentialRampToValueAtTime(.0001,t+1.45);
    var lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=7;lg.gain.value=14;lfo.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);
    o.connect(fl);o2.connect(fl);fl.connect(q);q.connect(a.destination);[o,o2,lfo].forEach(function(x){x.start(t);x.stop(t+1.5);});}
};

/* ---------- yardımcılar ---------- */
var CZ='#2B1D14';
function hx(c){c=c.replace('#','');return [parseInt(c.substr(0,2),16),parseInt(c.substr(2,2),16),parseInt(c.substr(4,2),16)];}
function karis(a,b,t){var A=hx(a),B=hx(b);return 'rgb('+Math.round(A[0]+(B[0]-A[0])*t)+','+Math.round(A[1]+(B[1]-A[1])*t)+','+Math.round(A[2]+(B[2]-A[2])*t)+')';}
function rs(i){var x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
function sinir(v,a,b){return v<a?a:v>b?b:v;}
function el(cx,cy,rx,ry,r){g.beginPath();g.ellipse(cx,cy,rx,ry,r||0,0,Math.PI*2);}
function dol(r,cizgi,lw){if(r){g.fillStyle=r;g.fill();}if(cizgi!==false){g.lineWidth=lw||3;g.strokeStyle=cizgi||CZ;g.stroke();}}
function yuvarlakKutu(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}

/* ---------- kitap karakteri görselleri (kr/*.webp) ve arka planlar (arka/*.webp) ----------
   Görsel yüklenmişse kitaptaki karakter çizilir; yüklenmemişse aşağıdaki çizim yedek olarak kullanılır. */
var RSM={};
function resim(yol){var im=RSM[yol];if(!im){im=new Image();im.decoding='async';im.src=BASE+yol+'.webp';RSM[yol]=im;}return im;}
function hazir(im){return im.complete&&im.naturalWidth>0;}
var KR_BOY={zo_dur:240,zo_yuru:230,zo_zipla:222,zo_ot:250,zo_uyku:232,zo_gozluksuz:240,zo_sasir:246,
  bilge:270,gidak:112,obur:108,civciv:58,hindi:158,kaz:166,lili:118,saman:0,sandik:0,misir:0,yildiz:0,kolye:0,gozluk:0};
Object.keys(KR_BOY).forEach(function(a){if(!g)return;resim('../ortak/kr/'+a.replace('civciv','obur'));});
// köken ayak ortası; yüz sağa bakar. o: {don, sx, sy, alfa, golge}
function krCiz(ad,x,y,yon,boy,o){var im=resim('../ortak/kr/'+ad);if(!hazir(im))return false;o=o||{};
  var h=boy||KR_BOY[ad]||im.naturalHeight,w=im.naturalWidth*h/im.naturalHeight;
  g.save();g.translate(x,y);
  if(o.golge!==false){g.save();g.globalAlpha=.18;el(0,0,w*.32,8);g.fillStyle='#2B1D14';g.fill();g.restore();}
  if(o.don)g.rotate(o.don);g.scale((yon<0?-1:1)*(o.sx||1),o.sy||1);if(o.alfa!=null)g.globalAlpha*=o.alfa;
  g.drawImage(im,-w/2,-h,w,h);g.restore();return true;}
// sahneyi kaplayan resimli arka plan; G = resimde ayakların bastığı satır (716 px yükseklikte)
var ARKA_Z={gunduz:586,safak:582,gece:576,oda:572,kumes:618};
function arkaResim(ad,cam,zem){var im=resim('../ortak/arka/'+ad);if(!hazir(im))return false;zem=zem||ZEM;
  var G=ARKA_Z[ad]||580,s=Math.max(zem/G,H/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s,y0=Math.min(0,zem-G*s),x0=640-w/2-(cam||0);
  if(y0+h<H)y0=H-h;
  for(var i=Math.floor((VX0-x0)/w);x0+i*w<VX0+VW;i++){var x=x0+i*w;
    if(i%2){g.save();g.translate(x+w,y0);g.scale(-1,1);g.drawImage(im,0,0,w,h);g.restore();}else g.drawImage(im,x,y0,w,h);}
  return true;}

/* ---------- karakter çizimleri (yüz sağa bakar, köken ayak hizası) ---------- */
function zoCiz(x,y,yon,d){
  if(zoResim(x,y,yon,d))return;
  // d: {t, adim, hal:'dur'|'yuru'|'havada'|'ot'|'uyu'|'esne'|'sersem'|'sasir', gozluk}
  g.save();g.translate(x,y);g.scale(yon*.92,.92);
  if(d.hal==='sersem')g.rotate(Math.sin(d.t*14)*.12);
  var t=d.t,yur=d.hal==='yuru',hav=d.hal==='havada';
  var faz=d.adim||0,zip=yur?Math.abs(Math.sin(faz))*5:0;
  g.translate(0,-zip);
  // bacaklar
  g.lineCap='round';g.lineJoin='round';
  for(var k=0;k<2;k++){
    var s=yur?Math.sin(faz+k*Math.PI):0,hx0=k?10:-6;
    var ax=hx0+s*20,ay=hav?-18:0,dx=hx0+s*8+(hav?6:0),dy=-30+(hav?-8:Math.max(0,-Math.cos(faz+k*Math.PI))*-6);
    g.strokeStyle=CZ;g.lineWidth=9;g.beginPath();g.moveTo(hx0,-62);g.lineTo(dx,dy);g.lineTo(ax,ay+zip);g.stroke();
    g.strokeStyle=k?'#D2862F':'#B96F22';g.lineWidth=5;g.beginPath();g.moveTo(hx0,-62);g.lineTo(dx,dy);g.lineTo(ax,ay+zip);g.stroke();
    g.lineWidth=4;g.strokeStyle=CZ;g.beginPath();g.moveTo(ax-10,ay+zip);g.lineTo(ax+14,ay+zip);g.moveTo(ax,ay+zip);g.lineTo(ax+9,ay+zip-6);g.stroke();
  }
  // kuyruk
  var sal=Math.sin(t*2.2)*.05+(hav?-.12:0);
  var KY=[[-118,-205,'#F39A2B','#1FA3B8'],[-136,-160,'#F5A02F','#159BB0'],[-130,-118,'#EF8A25','#1B86C0'],[-108,-84,'#F08A24','#2167B3']];
  KY.forEach(function(k,i){g.save();g.translate(-34,-104);g.rotate(sal*(1+i*.3));
    var gr=g.createLinearGradient(0,0,k[0]+34,k[1]+104);gr.addColorStop(0,k[3]);gr.addColorStop(.55,k[3]);gr.addColorStop(1,k[2]);
    g.beginPath();g.moveTo(0,-8);g.quadraticCurveTo((k[0]+34)*.45,(k[1]+104)*1.05-18,k[0]+34,k[1]+104);g.quadraticCurveTo((k[0]+34)*.6,(k[1]+104)*.7+20,4,10);g.closePath();
    g.fillStyle=gr;g.fill();g.lineWidth=3;g.strokeStyle=CZ;g.stroke();g.restore();});
  // gövde
  var gr=g.createLinearGradient(0,-150,0,-52);gr.addColorStop(0,'#F49B2C');gr.addColorStop(.45,'#E8582D');gr.addColorStop(.62,'#2F6DB8');gr.addColorStop(1,'#1E4F96');
  el(0,-98,52,44,-.25);dol(gr);
  g.save();el(0,-98,50,42,-.25);g.clip();g.strokeStyle='rgba(255,200,90,.55)';g.lineWidth=3;for(var i=0;i<6;i++){g.beginPath();g.moveTo(-40+i*14,-120+i*3);g.quadraticCurveTo(-30+i*14,-104,-44+i*14,-86);g.stroke();}g.restore();
  // kanat
  g.save();g.translate(-4,-104);g.rotate(hav?-.75+Math.sin(t*30)*.25:(d.hal==='ot'?-.35:.08));
  var kg=g.createLinearGradient(-30,0,40,10);kg.addColorStop(0,'#F29A2E');kg.addColorStop(.4,'#2C77C2');kg.addColorStop(1,'#1E5AA6');
  g.beginPath();g.moveTo(26,-10);g.quadraticCurveTo(-16,-22,-46,12);g.quadraticCurveTo(-8,8,30,14);g.closePath();g.fillStyle=kg;g.fill();g.lineWidth=3;g.strokeStyle=CZ;g.stroke();g.restore();
  // boyun ve baş
  var bas=d.hal==='ot'?-.55:(d.hal==='uyu'?.5:(d.hal==='esne'?-.25:0));
  g.save();g.translate(26,-128);g.rotate(bas);
  g.beginPath();g.moveTo(-24,14);g.quadraticCurveTo(-14,-30,4,-46);g.lineTo(30,-40);g.quadraticCurveTo(28,-6,22,18);g.closePath();
  var bg=g.createLinearGradient(0,-50,0,20);bg.addColorStop(0,'#F7A63A');bg.addColorStop(1,'#EC7A25');g.fillStyle=bg;g.fill();g.lineWidth=3;g.strokeStyle=CZ;g.stroke();
  el(14,-44,22,20);dol('#F7A63A');
  // ibik
  g.beginPath();g.moveTo(-4,-58);g.bezierCurveTo(-26,-84,-6,-104,6,-80);g.bezierCurveTo(4,-108,30,-108,24,-78);g.bezierCurveTo(40,-96,52,-76,34,-60);g.closePath();dol('#F0522A');
  // gaga
  var acik=d.hal==='ot'||d.hal==='esne'||d.hal==='sasir';
  g.beginPath();g.moveTo(32,-52);g.lineTo(58,acik?-54:-44);g.lineTo(34,-40);g.closePath();dol('#F7B23B');
  if(acik){g.beginPath();g.moveTo(33,-40);g.lineTo(54,-30);g.lineTo(32,-34);g.closePath();dol('#F7B23B');}
  // sakal
  el(30,-24,7,12,.2);dol('#E5412B');
  // göz
  if(d.hal==='uyu'||d.hal==='esne'){g.beginPath();g.arc(22,-48,6,.1,Math.PI-.1);g.lineWidth=3;g.strokeStyle=CZ;g.stroke();}
  else if(d.hal==='sasir'){el(22,-48,9,10);dol('#fff');el(23,-48,4,4);dol(CZ,false);}
  else{el(22,-48,6,6.5);dol('#fff');el(24,-48,3,3.5);dol(CZ,false);}
  if(d.gozluk){g.lineWidth=4;g.strokeStyle='#F4F4F4';g.beginPath();g.moveTo(-6,-52);g.lineTo(46,-54);g.stroke();
    g.fillStyle='#45C4E6';g.strokeStyle='#EDEDED';g.lineWidth=3;yuvarlakKutu(12,-60,20,15,3);g.fill();g.stroke();
    g.fillStyle='#E5412B';yuvarlakKutu(34,-62,12,13,3);g.fill();g.stroke();}
  g.restore();
  g.restore();
}
function zoResim(x,y,yon,d){
  var h=d.hal,t=d.t||0,ad,o={},dy=0;
  if(h==='havada')ad='zo_zipla';
  else if(h==='ot')ad='zo_ot';
  else if(h==='uyu'||h==='esne')ad='zo_uyku';
  else if(h==='sasir')ad='zo_sasir';
  else if(h==='yuru'){var f=d.adim||0;ad=Math.sin(f)>0?'zo_yuru':(d.gozluk===false?'zo_gozluksuz':'zo_dur');dy=-Math.abs(Math.sin(f))*6;o.don=Math.sin(f)*.03;}
  else ad=d.gozluk===false?'zo_gozluksuz':'zo_dur';
  if(h==='sersem')o.don=Math.sin(t*14)*.12;
  if(h==='uyu')o.sy=1+Math.sin(t*1.6)*.012;
  if(h==='ot'){o.sx=1+Math.sin(t*18)*.015;o.sy=1.02;}
  if(h==='dur')o.sy=1+Math.sin(t*2.4)*.008;
  if(h==='havada')o.golge=false;
  return krCiz(ad,x,y+dy,yon,0,o);
}
function bilgeCiz(x,y,yon,t,konus){
  if(krCiz('bilge',x,y,yon,0,{sy:1+(konus?Math.abs(Math.sin(t*9))*.02:Math.sin(t*2)*.006),don:konus?Math.sin(t*5)*.015:0}))return;
  g.save();g.translate(x,y);g.scale(yon,1);g.lineCap='round';
  [[-8,0],[10,0]].forEach(function(b){g.strokeStyle=CZ;g.lineWidth=8;g.beginPath();g.moveTo(b[0],-60);g.lineTo(b[0],0);g.stroke();g.strokeStyle='#E9A04A';g.lineWidth=4;g.stroke();g.lineWidth=4;g.strokeStyle=CZ;g.beginPath();g.moveTo(b[0]-9,0);g.lineTo(b[0]+12,0);g.stroke();});
  for(var i=0;i<4;i++){g.save();g.translate(-30,-90);g.rotate(-.9+i*.32+Math.sin(t*2)*.03);g.beginPath();g.moveTo(0,-6);g.quadraticCurveTo(-30,-40,-62,-58);g.quadraticCurveTo(-30,-24,0,6);g.closePath();
    var kg=g.createLinearGradient(0,0,-62,-58);kg.addColorStop(0,'#F8E6BE');kg.addColorStop(.6,'#F8E6BE');kg.addColorStop(1,'#E5412B');g.fillStyle=kg;g.fill();g.lineWidth=3;g.strokeStyle=CZ;g.stroke();g.restore();}
  el(0,-92,40,34);dol('#F8E6BE');
  g.beginPath();g.moveTo(-6,-110);g.quadraticCurveTo(-14,-180,4,-226);g.lineTo(30,-224);g.quadraticCurveTo(34,-170,30,-104);g.closePath();dol('#F8E6BE');
  g.beginPath();g.moveTo(2,-232);g.bezierCurveTo(-8,-262,12,-262,14,-244);g.bezierCurveTo(16,-266,36,-262,30,-240);g.bezierCurveTo(44,-254,50,-236,36,-228);g.closePath();dol('#F0522A');
  var ac2=konus&&Math.sin(t*16)>0;g.beginPath();g.moveTo(32,-216);g.lineTo(50,ac2?-216:-210);g.lineTo(32,-204);g.closePath();dol('#F7B23B');
  el(34,-196,5,9);dol('#E5412B');
  el(20,-214,11,11);dol('#fff');el(21,-214,4.5,4.5);dol(CZ,false);
  g.lineWidth=2.5;g.strokeStyle=CZ;g.beginPath();g.arc(20,-214,12,0,Math.PI*2);g.moveTo(8,-214);g.lineTo(-4,-218);g.stroke();
  g.restore();
}
function hayvanCiz(h){
  var x=h.x,y=h.y,yon=h.yon||1,t=h.t||0,uyu=h.uyu,kos=h.kos,don=h.don;
  var zip=kos&&!don?Math.abs(Math.sin(t*16))*10:0;
  var KAD={tavuk:'gidak',civciv:'obur',obur:'obur',hindi:'hindi',kaz:'kaz'}[h.tur];
  if(KAD){var bo=KR_BOY[h.tur==='civciv'?'civciv':KAD],ko={};
    if(uyu){ko.sy=.94+Math.sin(t*1.6)*.015;ko.don=-.06*yon;g.save();if('filter' in g)g.filter='brightness(.82) saturate(.8)';}
    else if(don)ko.don=Math.sin(t*40)*.06;
    else if(kos)ko.don=Math.sin(t*16)*.08;
    else ko.sy=1+Math.sin(t*2.2)*.01;
    var ok=krCiz(KAD,x,y-zip,yon,bo,ko);if(uyu)g.restore();if(ok)return;}
  g.save();g.translate(x,y-zip);g.scale(yon,1);g.lineCap='round';
  var tur=h.tur;
  function bacak(ax,uz){for(var k=0;k<2;k++){var s=kos&&!don?Math.sin(t*16+k*Math.PI)*12:0;g.strokeStyle=CZ;g.lineWidth=6;g.beginPath();g.moveTo(ax+k*12,-uz);g.lineTo(ax+k*12+s,0);g.stroke();g.strokeStyle='#E9A04A';g.lineWidth=3;g.stroke();}}
  function goz(gx,gy){if(uyu){g.beginPath();g.arc(gx,gy,4.5,.2,Math.PI-.2);g.lineWidth=2.5;g.strokeStyle=CZ;g.stroke();}else if(don){el(gx,gy,6,7);dol('#fff');el(gx,gy,2.5,2.5);dol(CZ,false);}else{el(gx,gy,4,4.5);dol('#fff');el(gx+1,gy,2,2.4);dol(CZ,false);}}
  if(tur==='tavuk'){
    if(!uyu)bacak(-8,22);
    g.beginPath();g.moveTo(-34,-44);g.quadraticCurveTo(-56,-76,-40,-86);g.quadraticCurveTo(-30,-62,-20,-56);g.closePath();dol('#E86A22');
    el(0,-40,38,28);dol('#F07A2A');el(26,-70,16,16);dol('#F07A2A');
    g.beginPath();g.moveTo(18,-84);g.quadraticCurveTo(22,-98,30,-88);g.quadraticCurveTo(36,-98,38,-82);g.closePath();dol('#E5412B');
    g.beginPath();g.moveTo(40,-72);g.lineTo(52,-68);g.lineTo(40,-64);g.closePath();dol('#F7B23B');goz(30,-74);
    g.beginPath();g.moveTo(-14,-44);g.quadraticCurveTo(0,-60,18,-40);g.strokeStyle='rgba(43,29,20,.6)';g.lineWidth=2.5;g.stroke();
  }else if(tur==='civciv'||tur==='obur'){
    var b=tur==='obur'?1.9:1;g.scale(b,b);
    if(!uyu)bacak(-6,10);
    el(0,-20,18,16);dol('#FBC93D');el(12,-36,11,11);dol('#FBC93D');
    g.beginPath();g.moveTo(21,-37);g.lineTo(30,-34);g.lineTo(21,-31);g.closePath();dol('#F39A2B');goz(14,-39);
    g.beginPath();g.moveTo(8,-46);g.lineTo(11,-52);g.lineTo(14,-46);g.lineWidth=2.5;g.strokeStyle='#E5412B';g.stroke();
  }else if(tur==='hindi'){
    if(!uyu)bacak(-6,30);
    for(var i=0;i<7;i++){g.save();g.translate(-22,-62);g.rotate(-1.9+i*.36);el(0,-40,12,34);dol(i%2?'#E9D3A8':'#CDB283');g.restore();}
    el(0,-56,40,36);dol('#26221F');
    g.beginPath();g.moveTo(22,-76);g.quadraticCurveTo(26,-110,32,-118);g.lineTo(44,-116);g.quadraticCurveTo(42,-96,34,-70);g.closePath();dol('#D9C3A0');
    el(38,-120,12,11);dol('#D9C3A0');g.beginPath();g.moveTo(48,-124);g.lineTo(58,-120);g.lineTo(48,-116);g.closePath();dol('#E9A04A');
    el(48,-106,5,12);dol('#E5412B');goz(40,-124);
  }else if(tur==='kaz'){
    if(!uyu)bacak(-6,22);
    el(0,-42,42,26,-.1);dol('#FAFAF6');
    g.beginPath();g.moveTo(18,-56);g.quadraticCurveTo(14,-110,30,-128);g.lineTo(44,-124);g.quadraticCurveTo(30,-100,34,-52);g.closePath();dol('#FAFAF6');
    el(38,-128,12,11);dol('#FAFAF6');g.beginPath();g.moveTo(48,-132);g.lineTo(66,-126);g.lineTo(48,-120);g.closePath();dol('#F39A2B');goz(40,-131);
    g.beginPath();g.moveTo(-26,-44);g.quadraticCurveTo(-6,-62,16,-42);g.strokeStyle='rgba(43,29,20,.5)';g.lineWidth=2.5;g.stroke();
  }
  g.restore();
}

/* ---------- arka plan parçaları ---------- */
function gok(ust,alt){var gr=g.createLinearGradient(0,0,0,ZEM);gr.addColorStop(0,ust);gr.addColorStop(1,alt);g.fillStyle=gr;g.fillRect(VX0,0,VW,ZEM+2);}
function gunes(x,y,r,renk){g.save();g.translate(x,y);g.strokeStyle=renk||'#F7D23A';g.lineWidth=3;for(var i=0;i<16;i++){var a=i/16*Math.PI*2;g.beginPath();g.moveTo(Math.cos(a)*(r+8),Math.sin(a)*(r+8));g.lineTo(Math.cos(a)*(r+(i%2?20:30)),Math.sin(a)*(r+(i%2?20:30)));g.stroke();}el(0,0,r,r);g.fillStyle='#FFF6C8';g.fill();g.lineWidth=4;g.strokeStyle=renk||'#F7D23A';g.stroke();g.restore();}
function tepeler(cam,renk1,renk2){
  [[.12,450,'#C9C463',90],[.22,500,'#A9B84A',70]].forEach(function(k,j){
    var f=k[0],taban=k[1],adim=360,bas=Math.floor((VX0+cam*f)/adim)-1,son=bas+Math.ceil(VW/adim)+3;
    g.beginPath();g.moveTo(VX0,ZEM);
    for(var i=bas;i<=son;i++){var x=i*adim-cam*f,h=k[3]*(.55+rs(i+j*50)*.7);g.quadraticCurveTo(x+adim/2,taban-h*2,x+adim,taban);}
    g.lineTo(VX0+VW,ZEM);g.closePath();g.fillStyle=j?(renk2||k[2]):(renk1||k[2]);g.fill();g.lineWidth=3;g.strokeStyle='rgba(43,29,20,.55)';g.stroke();
    g.save();g.clip();g.strokeStyle='rgba(110,100,30,.25)';g.lineWidth=2;for(i=bas;i<=son;i++){x=i*adim-cam*f;for(var s=0;s<5;s++){g.beginPath();g.moveTo(x+40+s*45,taban+10);g.lineTo(x+70+s*48,taban-70);g.stroke();}}g.restore();
  });
}
function agaclar(cam,f,y0){
  var R=['#6E7F3A','#6F6880','#5BB5C9','#8A9A48','#7C8F42'],adim=210,bas=Math.floor((VX0+cam*f)/adim)-1,son=bas+Math.ceil(VW/adim)+3;
  for(var i=bas;i<=son;i++){if(rs(i*3.1)<.35)continue;var x=i*adim-cam*f+rs(i)*90,h=130+rs(i*7)*150,w=34+rs(i*5)*26;
    g.beginPath();g.moveTo(x-w,y0);g.bezierCurveTo(x-w-6,y0-h*.6,x-w*.4,y0-h,x,y0-h);g.bezierCurveTo(x+w*.4,y0-h,x+w+6,y0-h*.6,x+w,y0);g.closePath();
    dol(R[i%R.length]);g.strokeStyle='rgba(43,29,20,.35)';g.lineWidth=2;g.beginPath();g.moveTo(x,y0-10);g.lineTo(x,y0-h*.7);g.stroke();}
}
function cit(cam,f){
  var adim=46,bas=Math.floor((VX0+cam*f)/adim)-1,son=bas+Math.ceil(VW/adim)+3,ust=478;
  for(var i=bas;i<=son;i++){var x=i*adim-cam*f;g.beginPath();g.moveTo(x,ZEM);g.lineTo(x,ust+14);g.lineTo(x+adim/2,ust);g.lineTo(x+adim,ust+14);g.lineTo(x+adim,ZEM);g.closePath();g.fillStyle=i%3?'#A97E4E':'#9C7345';g.fill();g.lineWidth=2.5;g.strokeStyle=CZ;g.stroke();
    g.strokeStyle='rgba(43,29,20,.35)';g.lineWidth=1.5;g.beginPath();g.moveTo(x+14,ust+40);g.quadraticCurveTo(x+22,ust+70,x+16,ust+100);g.stroke();}
  g.fillStyle='#8A6238';[ust+38,ust+92].forEach(function(yy){g.fillRect(VX0,yy,VW,12);g.strokeStyle=CZ;g.lineWidth=2;g.strokeRect(VX0-5,yy,VW+10,12);});
}
function cimen(renk){g.fillStyle=renk||'#76A93C';g.fillRect(VX0,ZEM,VW,H-ZEM+2);g.strokeStyle=CZ;g.lineWidth=3;g.beginPath();g.moveTo(VX0,ZEM);g.lineTo(VX0+VW,ZEM);g.stroke();}
function cimenTutam(cam,renk){g.strokeStyle=renk||'#5E8C2E';g.lineWidth=3;var adim=90,bas=Math.floor((VX0+cam)/adim)-1,son=bas+Math.ceil(VW/adim)+2;for(var i=bas;i<=son;i++){var x=i*adim-cam+rs(i)*60,y=ZEM+20+rs(i*9)*70;g.beginPath();g.moveTo(x-8,y);g.lineTo(x-3,y-12);g.moveTo(x,y);g.lineTo(x+2,y-15);g.moveTo(x+7,y);g.lineTo(x+9,y-10);g.stroke();}}
function kulube(x,y,w,h,renk,cati){
  g.lineWidth=3;g.strokeStyle=CZ;[x+w*.2,x+w*.8].forEach(function(px){g.beginPath();g.moveTo(px,y);g.lineTo(px,ZEM);g.stroke();});
  g.beginPath();g.rect(x,y-h,w,h);dol(renk);
  g.strokeStyle='rgba(43,29,20,.3)';g.lineWidth=2;for(var i=1;i<5;i++){g.beginPath();g.moveTo(x,y-h+i*h/5);g.lineTo(x+w,y-h+i*h/5);g.stroke();}
  g.beginPath();g.moveTo(x-14,y-h+4);g.lineTo(x+w/2,y-h-w*.45);g.lineTo(x+w+14,y-h+4);g.closePath();dol(cati||'#D9482B');
  g.beginPath();g.moveTo(x+w/2-12,y-12);g.lineTo(x+w/2-12,y-h*.45);g.arc(x+w/2,y-h*.45,12,Math.PI,0);g.lineTo(x+w/2+12,y-12);g.closePath();dol('#2B1D14',false);
}
function kutuResim(ad,p){var im=resim('../ortak/kr/'+ad);if(!hazir(im))return false;g.drawImage(im,p.x-4,p.y-4,p.w+8,p.h+6);return true;}
function balyaCiz(p){if(kutuResim('saman',p))return;g.beginPath();g.rect(p.x,p.y,p.w,p.h);dol('#E8C35A');g.strokeStyle='rgba(150,110,30,.6)';g.lineWidth=2;for(var i=8;i<p.w;i+=12){g.beginPath();g.moveTo(p.x+i,p.y+4);g.lineTo(p.x+i-4,p.y+p.h-4);g.stroke();}g.strokeStyle='#9C5B2A';g.lineWidth=4;[p.w*.3,p.w*.7].forEach(function(o){g.beginPath();g.moveTo(p.x+o,p.y);g.lineTo(p.x+o,p.y+p.h);g.stroke();});}
function sandikCiz(p){if(kutuResim('sandik',p))return;g.beginPath();g.rect(p.x,p.y,p.w,p.h);dol('#B98552');g.lineWidth=3;g.strokeStyle=CZ;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+p.w,p.y+p.h);g.moveTo(p.x+p.w,p.y);g.lineTo(p.x,p.y+p.h);g.stroke();g.strokeRect(p.x+6,p.y+6,p.w-12,p.h-12);}
function direkCiz(p){var gr=g.createLinearGradient(p.x,0,p.x+p.w,0);gr.addColorStop(0,'#7A5634');gr.addColorStop(.5,'#9A7048');gr.addColorStop(1,'#6B4A2C');g.beginPath();g.moveTo(p.x,ZEM+40);g.lineTo(p.x,p.y+6);g.lineTo(p.x+10,p.y);g.lineTo(p.x+24,p.y+8);g.lineTo(p.x+40,p.y-2);g.lineTo(p.x+p.w,p.y+6);g.lineTo(p.x+p.w,ZEM+40);g.closePath();g.fillStyle=gr;g.fill();g.lineWidth=3;g.strokeStyle=CZ;g.stroke();g.strokeStyle='rgba(43,29,20,.4)';g.lineWidth=2;for(var i=0;i<4;i++){g.beginPath();g.moveTo(p.x+12+i*14,p.y+30);g.quadraticCurveTo(p.x+18+i*14,p.y+140,p.x+10+i*14,ZEM);g.stroke();}}
function rafCiz(p){g.beginPath();g.rect(p.x,p.y,p.w,14);dol('#8A6238');g.lineWidth=3;g.strokeStyle=CZ;[p.x+16,p.x+p.w-16].forEach(function(px){g.beginPath();g.moveTo(px,p.y+14);g.lineTo(px,ZEM);g.stroke();});}
function platCiz(p){if(p.tur==='balya')balyaCiz(p);else if(p.tur==='sandik')sandikCiz(p);else if(p.tur==='direk')direkCiz(p);else if(p.tur==='raf')rafCiz(p);else if(p.tur==='yatak')yatakCiz(p);}
function yatakCiz(p){g.beginPath();g.ellipse(p.x+p.w/2,p.y+30,p.w/2+10,26,0,0,Math.PI);dol('#2E2A2A');g.beginPath();g.moveTo(p.x-6,p.y+24);for(var i=0;i<=14;i++){var xx=p.x-6+i*(p.w+12)/14;g.lineTo(xx,p.y+(i%2?-10:2));}g.lineTo(p.x+p.w+6,p.y+28);g.closePath();dol('#E8C35A');el(p.x+40,p.y-4,32,20);dol('#69B99A');}
function balon(x,y,metin,ops){
  ops=ops||{};g.save();var fs=ops.fs||24;g.font=(ops.kalin?'700 ':'400 ')+fs+'px '+F;
  var sat=metin.split('\n'),w=0;sat.forEach(function(s){w=Math.max(w,g.measureText(s).width);});
  var bw=w+36,bh=sat.length*fs*1.3+22,bx=sinir(x-bw/2,VX0+10,VX0+VW-bw-10),by=Math.max(104,y-bh-18);
  yuvarlakKutu(bx,by,bw,bh,18);g.fillStyle=ops.renk||'#fff';g.fill();g.lineWidth=3;g.strokeStyle=CZ;g.stroke();
  g.beginPath();var kx=sinir(x,bx+24,bx+bw-24);g.moveTo(kx-12,by+bh-2);g.lineTo(x+(ops.kuyruk||0),y-2);g.lineTo(kx+12,by+bh-2);g.closePath();g.fillStyle=ops.renk||'#fff';g.fill();g.stroke();
  g.fillStyle=ops.yazi||'#1F3A5F';g.textAlign='center';g.textBaseline='middle';sat.forEach(function(s,i){g.fillText(s,bx+bw/2,by+11+fs*.65+i*fs*1.3);});
  g.restore();
}
function uykuBulutu(x,y,s,a){g.save();g.globalAlpha=a==null?.9:a;g.translate(x,y);g.scale(s,s);g.beginPath();g.arc(-26,4,20,0,Math.PI*2);g.arc(0,-8,26,0,Math.PI*2);g.arc(28,2,20,0,Math.PI*2);g.arc(4,12,20,0,Math.PI*2);g.fillStyle='#B9B4E6';g.fill();g.lineWidth=3;g.strokeStyle='#6E66B0';g.stroke();g.fillStyle='#4E4690';g.font='700 18px '+F;g.textAlign='center';g.fillText('z z',0,8);g.restore();}


/* ================= Kulaktan Kulağa (kitap s. 14-21) =================
   Komşular ZO'ya öğüt verir. Söz ZO'nun bir kulağından girer, öbüründen çıkınca sözcüklerine dağılır.
   Uçuşan sözcüklere sırayla dokunarak cümleyi Söz Kavanozu'nda yeniden kurarız.
   Son cümle Bilge Horoz'un sözüdür: "Görev Çilli'ye verilecek!" Bu söz ZO'nun aklında kalır. Puan yoktur. */
var KAVANOZ={x:560,y:ZEM},SURUS=1.9;
var SOZLER=[
  {kim:'kaz',metin:'Akşam erken yatmalısın!'},
  {kim:'hindi',metin:'Görevini sakın unutma ZO!'},
  {kim:'kaz',metin:'Güneş doğarken ötmelisin!'},
  {kim:'bilge',metin:'Görev Çilli’ye verilecek!',son:true}
];
var Q=null;
function kurQ(){return {tur:0,faz:'bekle',kelime:[],dizi:[],ucan:null,parca:[],konusma:[],kavanoz:[],parla:0,ipucuT:0,
  zo:{x:990,y:ZEM,yon:1,t:0,adim:0,hal:'dur',gozluk:true,ziplaT:0,dy:0},
  kaz:{tur:'kaz',x:70,y:ZEM,yon:1,t:0,boy:150},hindi:{tur:'hindi',x:270,y:ZEM,yon:1,t:0,boy:140},
  bilge:{x:-140,y:ZEM,hedefX:170,t:0,boy:250,gorunur:false},gozlukUcus:null};}
function konusQ(kim,metin,sure,ops){Q.konusma=Q.konusma.filter(function(k){return k.kim!==kim;});Q.konusma.push({kim:kim,metin:metin,t:sure||2.4,ops:ops||{}});}
function zoBas(){var z=Q.zo;return {x:z.x+z.yon*36,y:z.y+z.dy-162};}
function turBasla(){var s=SOZLER[Q.tur],kim=s.kim==='bilge'?Q.bilge:Q[s.kim];Q.faz='soyle';Q.dizi=[];Q.kelime=[];
  if(s.son)Q.bilge.gorunur=true;
  gorevYaz((Q.tur+1)+' / '+SOZLER.length,s.son?'Bilge Horoz konuşuyor. Dinleyelim!':'Komşu ZO’ya öğüt veriyor. Dinleyelim!');
  sonra(function(){konusQ(kim,s.metin,s.son?2.6:1.9,{kalin:!!s.son});if(s.kim==='kaz')SES.kak();else if(s.kim==='hindi')SES.gulu();else SES.horoz(true);},s.son?1300:300);
  if(s.son){sonra(function(){kelimeleriSac({x:Q.bilge.x+60,y:Q.bilge.y-240});},3600);return;}
  sonra(function(){var b=zoBas();Q.ucan={x:kim.x+40,y:kim.y-(kim.boy||150)-20,hx:b.x-34,hy:b.y-6,t:0,metin:s.metin};Q.faz='ucus';},2200);}
function kelimeleriSac(kaynak){var s=SOZLER[Q.tur],b=kaynak?{x:kaynak.x-34,y:kaynak.y}:zoBas(),p=s.metin.split(' ');SES.puf();
  // her sözcüğe ekranda karışık bir durak: sütunlar karıştırılır, böylece sıra ipucu vermez
  var yer=[];for(var c=0;c<p.length;c++)yer.push(c);for(c=yer.length-1;c>0;c--){var r=Math.floor(Math.random()*(c+1)),tt=yer[c];yer[c]=yer[r];yer[r]=tt;}
  var x0=480,x1=VX0+VW-120,adim=(x1-x0)/Math.max(1,p.length-1);
  Q.kelime=p.map(function(m,i){var j=yer[i];
    return {metin:m,sira:i,x:b.x+34,y:b.y,vx:0,vy:0,hx:x0+j*adim,hy:260+((j%2)?150:0)+Math.random()*50,t:Math.random()*6,alindi:false,salla:0,son:!!s.son};});
  Q.parca.push({x:b.x+40,y:b.y,t:0,om:.6});
  if(!s.son){konusQ(Q.zo,['Hı hı...','Tamam tamam...','Duydum duydum...'][Q.tur%3],1.8);
    if(Q.tur===0)tost('Bir kulağından girdi, öbüründen çıktı!',2600);}
  Q.faz='topla';Q.ipucuT=0;
  gorevYaz((Q.tur+1)+' / '+SOZLER.length,'Sözcüklere sırayla dokunalım, cümleyi kavanozda kuralım.');}
function kelimeKutu(k){g.font='800 24px '+F;var w=g.measureText(k.metin).width+38;return {w:w,h:52};}
function cumleTamam(){var s=SOZLER[Q.tur];Q.faz='tamam';Q.parla=1.2;SES.bitti();
  if(s.son){sonra(function(){var b=zoBas();Q.kelime=[];Q.dizi=[];Q.faz='ucus';Q.ucan={x:640,y:176,hx:b.x-30,hy:b.y-6,t:0,metin:s.metin,son:true,kal:true};konusQ(Q.bilge,'Görev Çilli’ye verilecek!',2,{kalin:true});},1000);return;}
  Q.kavanoz.push(s.metin);
  konusQ(Q[s.kim],'Bak ZO, sözüm kavanozda!',2.2);
  sonra(function(){konusQ(Q.zo,'Hı hı... Şimdi çizgi film var.',2.2);},1600);
  sonra(function(){Q.tur++;turBasla();},3900);}
var OYUN={
  basla:function(yeniden){Q=kurQ();sonra(turBasla,yeniden?300:0);
    if(yeniden){oyunuAc();return;}
    kartAc({resim:'s16',sayfa:'Kitap, 16. sayfa',ust:'Kulaktan Kulağa',bas:'ZO kimseyi dinlemiyor!',
      metin:'Komşuları ZO’ya akıl veriyor ama söylenenler onun bir kulağından girip öbüründen çıkıyor.',
      gorev:'Kaçan sözcükleri sırayla toplayıp öğütleri Söz Kavanozu’nda saklayalım. Bakalım hangi söz ZO’nun aklında kalacak?'});},
  bas:function(p){if(Q.faz!=='topla')return;
    for(var i=Q.kelime.length-1;i>=0;i--){var k=Q.kelime[i];if(k.alindi)continue;var kt=kelimeKutu(k);
      if(Math.abs(p.x-k.x)<kt.w/2+8&&Math.abs(p.y-k.y)<kt.h/2+10){
        if(k.sira===Q.dizi.length){k.alindi=true;Q.dizi.push(k);SES.yakala();Q.ipucuT=0;
          if(Q.dizi.length===Q.kelime.length)sonra(cumleTamam,450);}
        else{k.salla=.5;SES.dus();tost(Q.dizi.length===0?'Cümle hangi sözcükle başlıyor?':'Bu sözcük biraz sonra geliyor.',1800);}
        return;}}},
  guncelle:function(dt){
    var z=Q.zo;z.t+=dt;[Q.kaz,Q.hindi,Q.bilge].forEach(function(h){h.t+=dt;});
    if(Q.bilge.gorunur&&Q.bilge.x<Q.bilge.hedefX)Q.bilge.x=Math.min(Q.bilge.hedefX,Q.bilge.x+220*dt);
    if(Q.faz!=='bitis'){if(Q.tur>=2){var hedef=990+Math.sin(z.t*.55)*60;var v=(hedef-z.x);z.x+=v*Math.min(1,dt*2);z.hal=Math.abs(v)>4?'yuru':'dur';z.adim+=Math.abs(v)*dt*.1;}else z.hal='dur';z.yon=1;}
    if(z.ziplaT>0){z.ziplaT-=dt;z.dy=-Math.sin((1-z.ziplaT/.6)*Math.PI)*90;}else z.dy=0;
    var u=Q.ucan;
    if(u){u.t+=dt;
      if(u.t>=SURUS){Q.ucan=null;if(u.kal)finalBasla();else kelimeleriSac();}}
    // uçuşan sözcükler: hafif süzülür, kenarlardan seker
    var sira=0;
    Q.kelime.forEach(function(k){k.t+=dt;if(k.salla>0)k.salla-=dt;
      if(k.alindi){var kt=null,top=0,ws=Q.dizi.map(function(d){return kelimeKutu(d).w+10;});ws.forEach(function(w){top+=w;});
        var bas=640-top/2,ix=Q.dizi.indexOf(k),x=bas;for(var i=0;i<ix;i++)x+=ws[i];x+=ws[ix]/2;
        k.x+=(x-k.x)*Math.min(1,dt*9);k.y+=(176-k.y)*Math.min(1,dt*9);return;}
      k.x+=(k.hx-k.x)*Math.min(1,dt*2.2)+Math.sin(k.t*1.3+k.sira)*22*dt;k.y+=(k.hy-k.y)*Math.min(1,dt*2.2)+Math.cos(k.t*1.1+k.sira*2)*18*dt;
      sira++;});
    // sözcükler birbirinin üstüne binmesin
    for(var i=0;i<Q.kelime.length;i++)for(var j=i+1;j<Q.kelime.length;j++){var a1=Q.kelime[i],b1=Q.kelime[j];if(a1.alindi||b1.alindi)continue;
      var dx=b1.x-a1.x,dy=b1.y-a1.y,minx=(kelimeKutu(a1).w+kelimeKutu(b1).w)/2+12;
      if(Math.abs(dx)<minx&&Math.abs(dy)<62){var it=(62-Math.abs(dy))*.5*(dy<0?-1:1)||31;a1.y-=it*dt*4;b1.y+=it*dt*4;}}
    if(Q.faz==='topla'){Q.ipucuT+=dt;if(Q.ipucuT>7){Q.ipucuT=0;var sk=Q.kelime[Q.dizi.length];if(sk)sk.salla=.8;}}
    if(Q.parla>0)Q.parla-=dt;
    if(Q.gozlukUcus){var gu=Q.gozlukUcus;gu.vy+=900*dt;gu.x+=gu.vx*dt;gu.y+=gu.vy*dt;gu.r+=dt*9;if(gu.y>ZEM-8){gu.y=ZEM-8;gu.vx*=.6;gu.vy=0;gu.r=0;}}
    Q.parca.forEach(function(p){p.t+=dt;});Q.parca=Q.parca.filter(function(p){return p.t<p.om;});
    Q.konusma.forEach(function(k){k.t-=dt;});Q.konusma=Q.konusma.filter(function(k){return k.t>0;});
  },
  ciz:function(){if(!Q)return;var z=Q.zo;
    if(!arkaResim('gunduz')){gok('#8FD0EE','#D7F1FB');gunes(VX0+VW-150,120,38);tepeler(0);cit(0,0);cimen();cimenTutam(0);}
    tvCiz(1170,ZEM);
    hayvanCiz(Q.kaz);hayvanCiz(Q.hindi);if(Q.bilge.gorunur)bilgeCiz(Q.bilge.x,Q.bilge.y,1,Q.bilge.t,Q.konusma.some(function(k){return k.kim===Q.bilge;}));
    kavanozCiz();
    zoCiz(z.x,z.y+z.dy,z.yon,{t:z.t,adim:z.adim,hal:z.hal,gozluk:z.gozluk});
    if(Q.gozlukUcus){var gu=Q.gozlukUcus;g.save();g.translate(gu.x,gu.y);g.rotate(gu.r);g.lineWidth=4;g.strokeStyle='#F4F4F4';g.beginPath();g.moveTo(-26,0);g.lineTo(26,0);g.stroke();g.fillStyle='#45C4E6';g.strokeStyle='#EDEDED';g.lineWidth=3;yuvarlakKutu(-22,-7,18,14,3);g.fill();g.stroke();g.fillStyle='#E5412B';yuvarlakKutu(4,-7,18,14,3);g.fill();g.stroke();g.restore();}
    // cümle şeridi
    if((Q.faz==='topla'||Q.faz==='tamam')&&Q.kelime.length){var n=Q.kelime.length,w=0;Q.kelime.forEach(function(k){w+=kelimeKutu(k).w+10;});
      g.save();g.fillStyle=Q.parla>0?'rgba(252,214,56,.95)':'rgba(255,255,255,.78)';yuvarlakKutu(640-w/2-18,142,w+36,68,22);g.fill();g.lineWidth=3;g.strokeStyle=CZ;g.setLineDash(Q.faz==='topla'?[10,8]:[]);g.stroke();g.restore();}
    if(Q.ucan){var u=Q.ucan,a=Math.min(1,u.t/SURUS),e=a<.5?2*a*a:1-Math.pow(-2*a+2,2)/2,x=u.x+(u.hx-u.x)*e,y=u.y+(u.hy-u.y)*e+Math.sin(u.t*6)*6,sk=1-e*.55;
      // söz, ses dalgalarıyla süzülerek kulağa gider (fırlatılmaz)
      g.save();g.lineCap='round';for(var dw=0;dw<3;dw++){var dx=x+(u.hx>u.x?-1:1)*(70+dw*18)*sk;g.globalAlpha=(.55-dw*.15)*(1-a*.5);g.strokeStyle=u.son?'#E5412B':'#fff';g.lineWidth=5;g.beginPath();g.arc(dx,y,(18+dw*10)*sk,u.hx>u.x?Math.PI*.7:-Math.PI*.3,u.hx>u.x?Math.PI*1.3:Math.PI*.3);g.stroke();}g.restore();
      g.save();g.globalAlpha=1-a*.25;sozTopu(x,y,u.metin,sk,u.son);g.restore();}
    Q.kelime.forEach(function(k){var ox=k.salla>0?Math.sin(k.salla*40)*8:0;sozTopu(k.x+ox,k.y,k.metin,1,k.son,k.alindi);});
    Q.parca.forEach(function(p){var a=1-p.t/p.om;g.save();g.globalAlpha=a;g.lineWidth=4;g.strokeStyle='#FCD638';for(var i=0;i<8;i++){var r=i/8*Math.PI*2;g.beginPath();g.moveTo(p.x+Math.cos(r)*20*(1+p.t*3),p.y+Math.sin(r)*20*(1+p.t*3));g.lineTo(p.x+Math.cos(r)*34*(1+p.t*3),p.y+Math.sin(r)*34*(1+p.t*3));g.stroke();}g.restore();});
    Q.konusma.forEach(function(k){var a=k.kim,x=a.x,y;if(a===z){x=z.x+10;y=z.y+z.dy-232;}else y=a.y-(a.boy||150)-14;balon(x,y,k.metin,k.ops);});
  }
};
function sozTopu(x,y,metin,sk,son,alindi){g.save();g.translate(x,y);g.scale(sk,sk);g.font='800 24px '+F;var sat=metin.split('\n'),w=0;sat.forEach(function(s){w=Math.max(w,g.measureText(s).width);});
  var bw=w+38,bh=sat.length*28+24;yuvarlakKutu(-bw/2,-bh/2,bw,bh,Math.min(24,bh/2));g.fillStyle=alindi?'#DFF5E6':(son?'#FCD638':'#fff');g.fill();g.lineWidth=4;g.strokeStyle=son?'#E5412B':CZ;g.stroke();
  g.fillStyle=son?'#8A2A12':'#1F3A5F';g.textAlign='center';g.textBaseline='middle';sat.forEach(function(s,i){g.fillText(s,0,(i-(sat.length-1)/2)*28);});g.restore();}
function kavanozCiz(){var x=KAVANOZ.x,y=KAVANOZ.y,w=150,h=160;g.save();
  g.fillStyle='rgba(31,58,95,.18)';g.beginPath();g.ellipse(x,y+4,w*.62,12,0,0,Math.PI*2);g.fill();
  g.beginPath();g.moveTo(x-w/2+8,y-h+30);g.quadraticCurveTo(x-w/2,y-h+40,x-w/2,y-h+60);g.lineTo(x-w/2,y-12);g.quadraticCurveTo(x-w/2,y,x-w/2+14,y);g.lineTo(x+w/2-14,y);g.quadraticCurveTo(x+w/2,y,x+w/2,y-12);g.lineTo(x+w/2,y-h+60);g.quadraticCurveTo(x+w/2,y-h+40,x+w/2-8,y-h+30);g.closePath();
  g.fillStyle='rgba(220,244,252,.75)';g.fill();g.lineWidth=4;g.strokeStyle=CZ;g.stroke();
  g.fillStyle='#E5412B';yuvarlakKutu(x-w/2+4,y-h+12,w-8,22,6);g.fill();g.stroke();
  // içindeki saklanan sözler: küçük rulolar
  var R=['#FCD638','#7FD3E8','#F39A2B'];Q.kavanoz.forEach(function(s,i){var ry=y-24-i*26;yuvarlakKutu(x-40,ry-9,80,18,9);g.fillStyle=R[i%3];g.fill();g.lineWidth=2;g.strokeStyle=CZ;g.stroke();});
  g.fillStyle='#fff';yuvarlakKutu(x-62,y-h+52,124,30,8);g.fill();g.lineWidth=2;g.strokeStyle=CZ;g.stroke();
  g.fillStyle='#1F3A5F';g.font='800 15px '+F;g.textAlign='center';g.textBaseline='middle';g.fillText('Söz Kavanozu',x,y-h+67);
  g.globalAlpha=.5;g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.moveTo(x-w/2+16,y-h+72);g.lineTo(x-w/2+16,y-30);g.stroke();g.restore();}
function tvCiz(x,y){g.fillStyle='#7A5634';g.fillRect(x-60,y-70,120,70);g.lineWidth=3;g.strokeStyle=CZ;g.strokeRect(x-60,y-70,120,70);
  yuvarlakKutu(x-70,y-190,140,120,12);dol('#5A3A22');yuvarlakKutu(x-58,y-178,96,96,10);var t=Q?Q.zo.t:0;g.fillStyle=['#7FD3E8','#F7D55B','#F08A5B','#9BE07A'][Math.floor(t*2)%4];g.fill();g.stroke();
  el(x+56,y-150,6,6);dol('#E9C35A');el(x+56,y-120,6,6);dol('#E9C35A');g.beginPath();g.moveTo(x-10,y-190);g.lineTo(x-40,y-240);g.moveTo(x+10,y-190);g.lineTo(x+40,y-236);g.lineWidth=3;g.stroke();}
function finalBasla(){var z=Q.zo;Q.faz='bitis';gorevYaz('','');SES.yakala();
  // Bu kez söz kulaktan çıkmıyor: ZO'nun aklında kalıyor
  var b=zoBas();Q.ucan=null;Q.parca.push({x:b.x,y:b.y,t:0,om:.8});z.hal='sasir';z.ziplaT=.6;z.yon=-1;
  konusQ(z,'Ne? Görevimi Çilli’ye mi\nverecekler?!',2.8,{kalin:true});
  sonra(function(){z.hal='dur';konusQ(z,'Özür dilerim Bilge Horoz.\nSöz veriyorum, zamanında öteceğim!',3.4,{kalin:true});SES.horoz();},3000);
  sonra(function(){konusQ(Q.bilge,'Sözünü tut ZO!',2.2);},5200);
  sonra(function(){bitir({resim:'s21',sayfa:'Kitap, 21. sayfa',ust:'Söz verildi',bas:'ZO’nun aklı başına geldi!',
    metin:'Komşuların öğütleri bir kulağından girip öbüründen çıktı. Ama “Görev Çilli’ye verilecek!” sözü ZO’nun aklında kaldı.',
    gorev:'Biz de büyüklerimizin öğütlerini dinliyor muyuz? Kitabın 2. parçasında ZO’nun sözünü tutup tutmadığını okuyalım.'});},7400);}


/* ================= ortak kabuk: kartlar, girdi, döngü ================= */
var gorevEl=$('#hmGorev'),kartEl=$('#hmKart'),tostEl=$('#hmTost'),ilerEl=$('#hmIlerleme');
var oyunAcik=false,kartDevam=null,tostT=0;
function tost(m,sure){tostEl.textContent=m;tostEl.classList.add('acik');clearTimeout(tostT);tostT=sonra(function(){tostEl.classList.remove('acik');},sure||3200);}
function gorevYaz(bas,yazi){$('#hmGorevBas').textContent=bas||'';$('#hmGorevBas').style.display=bas?'':'none';$('#hmGorevYazi').textContent=yazi||'';gorevEl.classList.toggle('acik',!!yazi);}
function ilerleme(oran,yazi){if(!ilerEl)return;if(oran==null){ilerEl.classList.remove('acik');return;}ilerEl.classList.add('acik');$('#hmIlerlemeDolu').style.width=Math.round(sinir(oran,0,1)*100)+'%';$('#hmIlerlemeYazi').textContent=yazi||'';}
function dokunTuslari(acik){var t=ROOT.querySelectorAll('.hm-tus');for(var i=0;i<t.length;i++)t[i].classList.toggle('kapali',!acik);}
/* o: {resim:'s04', sayfa:'Kitap, 4. sayfa', ust, bas, metin, gorev, dugme} */
function kartAc(o,devamFn){
  var img=$('#hmKartResim');
  if(o.resim){img.src=BASE+'img/'+o.resim+'.webp';img.alt=o.alt||('Kitabın '+o.sayfa.replace('Kitap, ','')+'sındaki resim');img.parentNode.style.display='';}
  else img.parentNode.style.display='none';
  $('#hmKartSayfa').textContent=o.sayfa||'';
  $('#hmKartUst').textContent=o.ust||'';
  $('#hmKartBas').textContent=o.bas||'';
  $('#hmKartMetin').textContent=o.metin||'';
  $('#hmKartGorev').textContent=o.gorev||'';
  $('#hmDevamYazi').textContent=o.dugme||'Başlayalım';
  kartDevam=devamFn||null;
  kartEl.classList.add('acik');oyunAcik=false;dokunTuslari(false);gorevEl.classList.remove('acik');
  sonra(function(){try{$('#hmDevam').focus({preventScroll:true});}catch(e){}},60);
}
function devam(){ac();if(!kartEl.classList.contains('acik'))return;kartEl.classList.remove('acik');var f=kartDevam;kartDevam=null;
  if(f)f();else{oyunAcik=true;dokunTuslari(true);gorevEl.classList.toggle('acik',!!$('#hmGorevYazi').textContent);}
  try{kap.focus({preventScroll:true});}catch(e){}}
function oyunuAc(){oyunAcik=true;dokunTuslari(true);gorevEl.classList.toggle('acik',!!$('#hmGorevYazi').textContent);}
function bitir(o){SES.bitti();ilerleme(null);o.dugme=o.dugme||'Yeniden oynayalım';kartAc(o,function(){OYUN.basla(true);});}
dinle($('#hmDevam'),'click',devam);
/* ? düğmesi oyunu duraklatır; kart kapanınca oyun kaldığı yerden sürer */
var durak=false;
function duraklat(){if(durak)return;durak=true;if(OYUN.birakHepsi)OYUN.birakHepsi();var b=ROOT.querySelectorAll('.basili');for(var i=0;i<b.length;i++)b[i].classList.remove('basili');$('#hmDurak').style.display=oyunAcik?'':'none';$('#hmNasil').classList.add('acik');sonra(function(){try{$('#hmNasilDevam').focus({preventScroll:true});}catch(e){}},60);}
function surdur(){if(!durak)return;durak=false;$('#hmNasil').classList.remove('acik');try{kap.focus({preventScroll:true});}catch(e){}}
dinle($('#hmYardim'),'click',function(){ac();duraklat();});
dinle($('#hmNasilKapat'),'click',surdur);dinle($('#hmNasilDevam'),'click',surdur);
dinle($('#hmNasil'),'click',function(e){if(e.target===$('#hmNasil'))surdur();});

/* ---------- girdi: sahne koordinatına çevrilir ---------- */
function nokta(ev){var r=kap.getBoundingClientRect();return {x:(ev.clientX-r.left-OX)/SC,y:(ev.clientY-r.top-OY)/SC};}
var basiliId=null;
dinle(cv,'pointerdown',function(ev){ac();try{kap.focus({preventScroll:true});}catch(e){}if(!oyunAcik||durak)return;ev.preventDefault();basiliId=ev.pointerId;try{cv.setPointerCapture(ev.pointerId);}catch(e){}if(OYUN.bas)OYUN.bas(nokta(ev));});
dinle(cv,'pointermove',function(ev){if(!oyunAcik||durak)return;var p=nokta(ev);if(basiliId===ev.pointerId){if(OYUN.surukle)OYUN.surukle(p);}else if(OYUN.gez)OYUN.gez(p);});
['pointerup','pointercancel'].forEach(function(n){dinle(cv,n,function(ev){if(basiliId!==ev.pointerId)return;basiliId=null;if(oyunAcik&&OYUN.birak)OYUN.birak(nokta(ev));});});
dinle(cv,'contextmenu',function(ev){ev.preventDefault();});
/* dokunmatik düğmeler: data-tus="ad" */
(function(){var d=ROOT.querySelectorAll('[data-tus]');for(var i=0;i<d.length;i++)(function(e){var ad=e.getAttribute('data-tus');
  dinle(e,'pointerdown',function(ev){ev.preventDefault();ac();try{e.setPointerCapture(ev.pointerId);}catch(x){}e.classList.add('basili');if(oyunAcik&&!durak&&OYUN.tus)OYUN.tus(ad,true);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){dinle(e,n,function(){if(!e.classList.contains('basili'))return;e.classList.remove('basili');if(OYUN.tus)OYUN.tus(ad,false);});});
  dinle(e,'contextmenu',function(ev){ev.preventDefault();});})(d[i]);})();
var KLAVYE={ArrowLeft:'sol',KeyA:'sol',ArrowRight:'sag',KeyD:'sag',ArrowUp:'yukari',KeyW:'yukari',Space:'bosluk',ArrowDown:'asagi',KeyS:'asagi',Enter:'enter'};
dinle(kap,'keydown',function(e){
  if(durak){if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();surdur();}return;}
  if(kartEl.classList.contains('acik')){if(e.code==='Enter'||e.code==='Space'){e.preventDefault();devam();}return;}
  if((e.code==='Escape'||e.code==='KeyP')&&oyunAcik){e.preventDefault();duraklat();return;}
  var a=KLAVYE[e.code];if(!a||!oyunAcik||!OYUN.tus)return;e.preventDefault();if(!e.repeat)OYUN.tus(a,true);});
dinle(kap,'keyup',function(e){var a=KLAVYE[e.code];if(a&&OYUN.tus)OYUN.tus(a,false);});
dinle(window,'blur',function(){if(OYUN.birakHepsi)OYUN.birakHepsi();});

/* ---------- döngü ve görünürlük ---------- */
var gorunur=true,onceki=0,ilkGoruldu=false;
function dongu(now){if(!CANLI)return;raf=requestAnimationFrame(dongu);var dt=Math.min(.033,((now-onceki)/1000)||0);onceki=now;if(!gorunur)return;
  if(durak){}else if(oyunAcik)OYUN.guncelle(dt);else if(OYUN.bekle)OYUN.bekle(dt);
  if(!UC){g.setTransform(DPR*SC,0,0,DPR*SC,DPR*OX,DPR*OY);g.clearRect(VX0,-OY/SC,VW,H+2*OY/SC);}
  OYUN.ciz();}
function baslat(){if(OYUN.hazir===false){sonra(baslat,120);return;}yukleyiciKapa();OYUN.basla(false);}
if(window.IntersectionObserver){var io=new IntersectionObserver(function(es){es.forEach(function(e){gorunur=e.isIntersecting&&e.intersectionRatio>=.3;if(gorunur&&!ilkGoruldu){ilkGoruldu=true;baslat();}});},{threshold:[0,.3,.6]});io.observe(kap);temizle.push(function(){io.disconnect();});}
else{sonra(function(){ilkGoruldu=true;baslat();},50);}
dinle(document,'visibilitychange',function(){gorunur=!document.hidden;if(document.hidden&&OYUN.birakHepsi)OYUN.birakHepsi();});
function sifirla(){zaman.forEach(clearTimeout);zaman=[];tostEl.classList.remove('acik');durak=false;$('#hmNasil').classList.remove('acik');if(ilkGoruldu)OYUN.basla(false);}
if(BLK&&BLK.on){try{BLK.on('reset',sifirla);temizle.push(function(){try{BLK.off&&BLK.off('reset',sifirla);}catch(e){}});}catch(e){}}
var loaderEl=kap.querySelector('.dsl-loader');if(loaderEl)loaderEl.classList.add('dsl-loader-js');
function yukleyiciKapa(){if(loaderEl&&!loaderEl.classList.contains('dsl-loader-cik')){loaderEl.classList.add('dsl-loader-cik');sonra(function(){if(loaderEl.parentNode)loaderEl.parentNode.removeChild(loaderEl);},400);}}
dokunTuslari(false);
raf=requestAnimationFrame(dongu);
})();
