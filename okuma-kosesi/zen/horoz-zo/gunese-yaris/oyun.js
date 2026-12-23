/* Güneşe Yarış · 3D Gözlüklü Horoz ZO kitap zenginleştirmesi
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


/* ================= Güneşe Yarış · 3B koşu (kitap s. 4-5) =================
   ZO'nun görevi güneş doğarken direğe çıkıp ötmektir. Bu sabah geç kaldı!
   Üç şeritli çiftlik yolunda koşarız: balyaların üstünden zıplar, çitlerden şerit değiştirerek kaçarız.
   Mısırlar ZO'yu bir an hızlandırır, çalar saatler güneşi biraz bekletir. Puan yoktur. */
var T3=null,R3=null,sahne=null,kam=null,zoM=null,karis3=null,AKS3={},KEM={},DUR={};
var YOL=430,SERIT=1.7,GUNES_SURE=52;
var Y={};
var OYUN={hazir:false};
function threeYukle(cb){
  if(window.THREE&&window.THREE.WebGLRenderer){cb();return;}
  var var0=document.querySelector('script[data-hm-three]');
  if(var0){var0.addEventListener('load',cb);return;}
  var s=document.createElement('script');s.src=BASE+'assets/js/three.min.js';s.async=true;s.setAttribute('data-hm-three','1');s.onload=cb;s.onerror=function(){tost('Oyun yüklenemedi. Sayfayı yenileyelim.');};
  (document.head||document.documentElement).appendChild(s);
}
var modelVeri=null,threeVar=false;
function hazirMi(){if(threeVar&&modelVeri&&CANLI&&!T3){try{sahneKur();OYUN.hazir=true;}catch(e){tost('3B sahne açılamadı.');}}}
threeYukle(function(){threeVar=true;hazirMi();});
Promise.resolve(window.ZO_VERI.model).then(function(j){modelVeri=j;hazirMi();}).catch(function(){tost('ZO yüklenemedi. Sayfayı yenileyelim.');});

function mat(c,o){o=o||{};o.color=c;return new T3.MeshLambertMaterial(o);}
function doku(w,h,f){var c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');f(x,w,h);var t=new T3.CanvasTexture(c);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;return t;}
// saman dokusu: sarı zemin üstüne ince çöp çizgileri
function samanDoku(){return doku(256,256,function(x,w,h){x.fillStyle='#E3BB55';x.fillRect(0,0,w,h);for(var i=0;i<420;i++){var a=rs(i*3)*w,b=rs(i*5)*h,l=10+rs(i*7)*26;x.strokeStyle=['#C99A35','#F2D57A','#B98A2E','#F7E3A0'][i%4];x.lineWidth=1.5+rs(i)*1.5;x.beginPath();x.moveTo(a,b);x.lineTo(a+l,b+(rs(i*11)-.5)*6);x.stroke();}});}
function misirDoku(){return doku(128,256,function(x,w,h){x.fillStyle='#E9B21E';x.fillRect(0,0,w,h);for(var r=0;r<16;r++)for(var k=0;k<8;k++){x.fillStyle=(r+k)%3?'#FCD638':'#F7C730';x.beginPath();x.ellipse(k*16+8+(r%2)*4,r*16+8,7,7.5,0,0,Math.PI*2);x.fill();}});}
function sahneKur(){
  T3=window.THREE;
  R3=new T3.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  R3.outputColorSpace=T3.SRGBColorSpace;R3.setPixelRatio(DPR);
  temizle.push(function(){try{R3.dispose();R3.forceContextLoss();}catch(e){}});
  sahne=new T3.Scene();sahne.background=new T3.Color(0xFFDDB8);sahne.fog=new T3.Fog(0xFFDDB8,40,135);
  kam=new T3.PerspectiveCamera(55,16/9,.1,220);
  Y.hemi=new T3.HemisphereLight(0xffffff,0x9cc25a,2.4);sahne.add(Y.hemi);sahne.add(new T3.AmbientLight(0xffffff,.55));
  Y.isik=new T3.DirectionalLight(0xfff1d0,2.2);Y.isik.position.set(-6,10,-8);sahne.add(Y.isik);sahne.add(Y.isik.target);
  // zemin ve yol
  var cim=new T3.Mesh(new T3.PlaneGeometry(240,YOL+260),mat(0x86B84A));cim.rotation.x=-Math.PI/2;cim.position.z=-YOL/2;sahne.add(cim);
  var yol=new T3.Mesh(new T3.PlaneGeometry(SERIT*3+1.4,YOL+60),mat(0xD9B477));yol.rotation.x=-Math.PI/2;yol.position.set(0,.01,-YOL/2+10);sahne.add(yol);
  var cizgiG=new T3.PlaneGeometry(.12,YOL+60),cizgiM=mat(0xC39A5E);[-SERIT/2,SERIT/2].forEach(function(x){var c=new T3.Mesh(cizgiG,cizgiM);c.rotation.x=-Math.PI/2;c.position.set(x,.02,-YOL/2+10);sahne.add(c);});
  // çitler (örnekli)
  var n=Math.ceil((YOL+80)/2.2),dG=new T3.BoxGeometry(.18,1.1,.18),dM=mat(0xA97E4E);
  [-3.6,3.6].forEach(function(x){var im=new T3.InstancedMesh(dG,dM,n),m=new T3.Matrix4();for(var i=0;i<n;i++){m.makeTranslation(x,.55,20-i*2.2);im.setMatrixAt(i,m);}sahne.add(im);
    [.45,.85].forEach(function(y){var r=new T3.Mesh(new T3.BoxGeometry(.08,.14,YOL+80),mat(0x8A6238));r.position.set(x,y,-YOL/2-20);sahne.add(r);});});
  // ağaçlar: kitabın renkli, damla biçimli ağaçları
  var AR=[0x6E7F3A,0x8A9A48,0x5BB5C9,0x9A90B8,0xB7C455],tG=new T3.SphereGeometry(1,14,10),gG=new T3.CylinderGeometry(.14,.2,1.6,6),gM=mat(0x7A5634);
  for(var i=0;i<120;i++){var sag=i%2?1:-1,x=sag*(6+rs(i)*26),z=15-rs(i*3)*(YOL+60),h=2.4+rs(i*7)*3.4;
    var gv=new T3.Mesh(gG,gM);gv.position.set(x,.8,z);sahne.add(gv);
    var am=mat(AR[i%AR.length]),ag=new T3.Mesh(tG,am);ag.scale.set(1.1+rs(i*5)*.6,h,1.1+rs(i*5)*.6);ag.position.set(x,1.2+h,z);sahne.add(ag);
    var ag2=new T3.Mesh(tG,am);ag2.scale.set(.8,h*.55,.8);ag2.position.set(x+.7,1.4+h*.8,z+.3);sahne.add(ag2);}
  // renkli kümes evleri
  var EV=[0xC9583F,0x7E6CA8,0xE0A23A,0x4F8CC9,0xD9705A];
  for(i=0;i<16;i++){var g3=new T3.Group(),w=1.6+rs(i*11)*1.2,hh=2+rs(i*13)*2;
    var gov=new T3.Mesh(new T3.BoxGeometry(w,hh,w),mat(EV[i%EV.length]));gov.position.y=hh/2+.9;g3.add(gov);
    var cat=new T3.Mesh(new T3.ConeGeometry(w*.85,w*.9,4),mat(0x8E3B2A));cat.position.y=hh+.9+w*.45;cat.rotation.y=Math.PI/4;g3.add(cat);
    var sx=(i%2?-1:1)*(w/2+.01);var kapi=new T3.Mesh(new T3.PlaneGeometry(w*.38,hh*.5),mat(0x6B4325,{side:T3.DoubleSide}));kapi.rotation.y=sx>0?Math.PI/2:-Math.PI/2;kapi.position.set(sx,.9+hh*.25,0);g3.add(kapi);
    var pen=new T3.Mesh(new T3.CircleGeometry(w*.13,16),mat(0xFFE9A8,{side:T3.DoubleSide,emissive:0x443300}));pen.rotation.y=kapi.rotation.y;pen.position.set(sx,.9+hh*.72,0);g3.add(pen);
    var mer=new T3.Mesh(new T3.BoxGeometry(.18,.06,w*1.4),gM);mer.position.set(sx*1.2,.9,0);mer.rotation.z=(sx>0?-1:1)*.55;g3.add(mer);
    [-1,1].forEach(function(s){var a=new T3.Mesh(new T3.BoxGeometry(.12,.9,.12),gM);a.position.set(s*w*.35,.45,0);g3.add(a);});
    g3.position.set((i%2?1:-1)*(9+rs(i*17)*8),0,-10-i*(YOL/16));sahne.add(g3);}
  // güneş
  Y.gunes=new T3.Mesh(new T3.SphereGeometry(7,24,16),new T3.MeshBasicMaterial({color:0xFFE27A,fog:false}));sahne.add(Y.gunes);
  Y.hale=new T3.Mesh(new T3.SphereGeometry(10,24,16),new T3.MeshBasicMaterial({color:0xFFF3B8,transparent:true,opacity:.35,fog:false}));sahne.add(Y.hale);
  // bitiş: ZO'nun direği ve kurdele kemeri
  Y.direk=new T3.Mesh(new T3.CylinderGeometry(.45,.55,3,10),mat(0x8B6440));Y.direk.position.set(0,1.5,-YOL-4);sahne.add(Y.direk);
  var kemer=new T3.Group();[-1,1].forEach(function(s){var d=new T3.Mesh(new T3.BoxGeometry(.25,3.4,.25),mat(0xE5412B));d.position.set(s*3.1,1.7,0);kemer.add(d);});
  var bant=new T3.Mesh(new T3.BoxGeometry(6.4,.5,.12),mat(0xFCD638));bant.position.y=3.3;kemer.add(bant);kemer.position.z=-YOL;sahne.add(kemer);
  // paylaşılan engel ve toplanacak şekilleri
  Y.balyaG=new T3.BoxGeometry(1.3,.86,.9,1,1,1);Y.balyaM=new T3.MeshLambertMaterial({map:samanDoku()});Y.ipM=mat(0x9C5B2A);
  Y.citG=new T3.BoxGeometry(.2,1.05,.1);Y.citUcG=new T3.ConeGeometry(.145,.22,4);Y.citM=mat(0xF2EDE0);Y.citRayG=new T3.BoxGeometry(1.55,.14,.08);Y.kirmiziM=mat(0xE5412B);
  Y.misirG=new T3.CapsuleGeometry(.13,.36,6,12);Y.misirM=new T3.MeshLambertMaterial({map:misirDoku(),emissive:0x3a2a00});Y.yaprakM=mat(0x6FA43A);
  Y.saatG=new T3.CylinderGeometry(.42,.42,.22,20);Y.saatM=new T3.MeshLambertMaterial({color:0xE5412B,emissive:0x330000});Y.kadranM=mat(0xffffff);Y.zilM=mat(0xE8B52A);
  Y.golge=new T3.Mesh(new T3.CircleGeometry(.6,20),new T3.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.22}));Y.golge.rotation.x=-Math.PI/2;sahne.add(Y.golge);
  Y.tuyG=new T3.PlaneGeometry(.22,.08);
  // ZO modeli
  zoM=new T3.ObjectLoader().parse(modelVeri);modelVeri=null;
  zoM.traverse(function(c){if(c.isMesh)c.frustumCulled=false;if(c.isBone){KEM[c.name]=c;DUR[c.name]={q:c.quaternion.clone(),p:c.position.clone()};}});
  sahne.add(zoM);zoM.updateMatrixWorld(true);
  var bb=new T3.Box3().setFromObject(zoM),zh=bb.max.y-bb.min.y;if(zh>.05&&isFinite(zh))zoM.scale.setScalar(1.8/zh);
  karis3=new T3.AnimationMixer(zoM);(zoM.animations||[]).forEach(function(a){AKS3[a.name]=karis3.clipAction(a);});
  ['otme','sevinme','esneme'].forEach(function(n){if(AKS3[n]){AKS3[n].setLoop(T3.LoopOnce,1);AKS3[n].clampWhenFinished=true;}});
  boyutDinle=function(w,h){if(!R3)return;R3.setPixelRatio(DPR);R3.setSize(w,h,false);kam.aspect=w/h;kam.updateProjectionMatrix();};fit();
}
function aksOynat(ad,gecis){var a=AKS3[ad];if(!a)return;karis3.stopAllAction();a.reset();a.fadeIn(gecis||.2);a.play();Y.aks=ad;}
function aksDur(){karis3.stopAllAction();Y.aks=null;for(var k in DUR){KEM[k].quaternion.copy(DUR[k].q);KEM[k].position.copy(DUR[k].p);}}
var qT=null;
function kemikDon(ad,eksen,aci){var b=KEM[ad];if(!b)return;if(!qT)qT=new T3.Quaternion();qT.setFromAxisAngle(eksen,aci);b.quaternion.copy(DUR[ad].q).multiply(qT);}
var EX=null,EY=null,EZ=null;
function kosuPozu(faz,havada){if(!EX){EX=new T3.Vector3(1,0,0);EY=new T3.Vector3(0,1,0);EZ=new T3.Vector3(0,0,1);}
  var s=Math.sin(faz),c=Math.cos(faz);
  if(havada){kemikDon('bacak_L',EX,-.6);kemikDon('bacak_S',EX,-.4);kemikDon('kanat_L',EZ,-.9+Math.sin(faz*3)*.35);kemikDon('kanat_S',EZ,.9-Math.sin(faz*3)*.35);}
  else{kemikDon('bacak_L',EX,s*.75);kemikDon('bacak_S',EX,-s*.75);kemikDon('kanat_L',EZ,-.25-Math.abs(c)*.25);kemikDon('kanat_S',EZ,.25+Math.abs(c)*.25);}
  kemikDon('govde',EX,.18+(havada?.1:0));kemikDon('kuyruk',EX,Math.sin(faz*2)*.12);
  if(KEM.kok){KEM.kok.position.copy(DUR.kok.p);KEM.kok.position.y+=havada?0:Math.abs(s)*.05;}}

/* ---------- parkur ---------- */
function parkurKur(){
  (Y.nesne||[]).forEach(function(o){sahne.remove(o.m);});Y.nesne=[];
  var z=-26,i=0,sonSaat=-40;
  while(z>-YOL+18){var r=rs(i*7.3+1),serit=Math.floor(rs(i*3.1+2)*3)-1;
    if(z<sonSaat-75&&r<.25){nesneEkle('saat',serit,z);sonSaat=z;}
    else if(r<.5){nesneEkle('balya',serit,z);if(rs(i*5)<.4)nesneEkle('balya',serit===1?-1:serit+1,z);}
    else if(r<.75){nesneEkle('cit',serit,z);if(rs(i*9)<.45)nesneEkle('cit',serit===-1?1:serit-1,z);}
    else{for(var k=0;k<5;k++)nesneEkle('misir',serit,z-k*1.8);z-=8;}
    if(rs(i*13)<.5){var s2=Math.floor(rs(i*17)*3)-1;for(k=0;k<3;k++)nesneEkle('misir',s2,z-4-k*1.8);}
    z-=10.5+rs(i*11)*5;i++;}
}
function nesneEkle(tur,serit,z){var m;
  if(tur==='balya'){m=new T3.Group();var b=new T3.Mesh(Y.balyaG,Y.balyaM);b.position.y=.43;m.add(b);[-.32,.32].forEach(function(x){var ip=new T3.Mesh(new T3.BoxGeometry(.05,.88,.92),Y.ipM);ip.position.set(x,.43,0);m.add(ip);});}
  else if(tur==='cit'){m=new T3.Group();for(var p=0;p<5;p++){var px=-.6+p*.3,c=new T3.Mesh(Y.citG,Y.citM);c.position.set(px,.53,0);m.add(c);var u=new T3.Mesh(Y.citUcG,Y.kirmiziM);u.position.set(px,1.16,0);u.rotation.y=Math.PI/4;m.add(u);}
    [.35,.8].forEach(function(y){var r=new T3.Mesh(Y.citRayG,Y.citM);r.position.set(0,y,.08);m.add(r);});}
  else if(tur==='misir'){m=new T3.Group();var mm=new T3.Mesh(Y.misirG,Y.misirM);m.add(mm);[-1,1].forEach(function(s){var y=new T3.Mesh(new T3.ConeGeometry(.07,.42,5),Y.yaprakM);y.position.set(s*.09,-.06,0);y.rotation.z=s*.35;m.add(y);});m.position.y=.7;}
  else{m=new T3.Group();var g1=new T3.Mesh(Y.saatG,Y.saatM);g1.rotation.x=Math.PI/2;m.add(g1);var k=new T3.Mesh(new T3.CircleGeometry(.33,20),Y.kadranM);k.position.z=.12;m.add(k);
    var akrep=new T3.Mesh(new T3.BoxGeometry(.05,.2,.02),mat(0x1F3A5F));akrep.position.set(0,.1,.14);m.add(akrep);var yel=new T3.Mesh(new T3.BoxGeometry(.18,.05,.02),mat(0x1F3A5F));yel.position.set(.09,0,.14);m.add(yel);
    [-1,1].forEach(function(s){var z2=new T3.Mesh(new T3.SphereGeometry(.15,10,8,0,Math.PI*2,0,Math.PI/2),Y.zilM);z2.position.set(s*.26,.38,0);z2.rotation.z=-s*.4;m.add(z2);});m.position.y=1.1;}
  if(tur!=='misir'&&tur!=='saat')m.position.y=0;
  m.position.x=serit*SERIT;m.position.z=z;sahne.add(m);Y.nesne.push({tur:tur,m:m,serit:serit,z:z,aktif:true});}

/* ---------- oyun durumu ---------- */
var D3=null;
function durumKur(){D3={z:0,x:0,serit:0,y:0,vy:0,hiz:0,hedefHiz:11,faz:0,sersem:0,koru:0,turbo:0,gunesT:0,bitti:false,son:null,sonT:0,salla:0,parca:[],ilkCit:true,ilkBalya:true,ilkSaat:true,gecikti:false,basT:0};}
function seritDegis(d){if(D3.bitti||D3.sersem>.25)return;var y=sinir(D3.serit+d,-1,1);if(y!==D3.serit){D3.serit=y;SES.zipla&&ton(500+d*80,.08,'triangle',.08);}}
function zipla(){if(D3.bitti||D3.y>.01||D3.sersem>.25)return;D3.vy=10.5;SES.zipla();}
var basP=null;
OYUN.basla=function(yeniden){
  durumKur();parkurKur();aksDur();zoM.position.set(0,0,0);zoM.rotation.set(0,Math.PI,0);
  ilerleme(0,'Direğe giden yol');gorevYaz('Görev','Güneş doğmadan direğe yetişelim!');
  if(AKS3.bekleme){AKS3.bekleme.reset().play();Y.aks='bekleme';}
  if(yeniden){basla2();return;}
  kartAc({resim:'s04',sayfa:'Kitap, 4. sayfa',ust:'Güneşe Yarış',bas:'Güneş doğmak üzere!',
    metin:'Her sabah ZO direğe çıkar, “Ü ürü üüü!” diye öterek çiftliği uyandırır. Bu sabah biraz geç kaldı. Hemen koşalım!',
    gorev:'Balyaların üstünden zıplayalım, çitlerden yana kaçalım. Çalar saatler güneşi biraz bekletir.'},basla2);
};
function basla2(){oyunuAc();D3.basT=0;tost('Hazır mıyız? Koş ZO!',1600);}
OYUN.tus=function(ad,v){if(!v)return;if(ad==='sol')seritDegis(-1);else if(ad==='sag')seritDegis(1);else if(ad==='yukari'||ad==='bosluk')zipla();};
OYUN.bas=function(p){basP=p;};
OYUN.birak=function(p){if(!basP)return;var dx=p.x-basP.x,dy=p.y-basP.y;basP=null;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))seritDegis(dx>0?1:-1);else if(dy<-40||(Math.abs(dx)<20&&Math.abs(dy)<20))zipla();};
function tuyler(x,y,z,n){for(var i=0;i<n;i++){var m=new T3.Mesh(Y.tuyG,new T3.MeshBasicMaterial({color:[0xF39A2B,0x2C77C2,0xE8582D,0x1FA3B8][i%4],side:T3.DoubleSide,transparent:true}));m.position.set(x,y,z);sahne.add(m);
  D3.parca.push({m:m,vx:(Math.random()-.5)*5,vy:2+Math.random()*4,vz:(Math.random()-.5)*4,t:0,om:1.1});}}
OYUN.guncelle=function(dt){
  if(!D3||!T3)return;D3.basT+=dt;
  if(Y.aks==='bekleme'&&!D3.bitti)aksDur();
  if(D3.bitti){bitisGuncelle(dt);return;}
  // güneş zamanı
  D3.gunesT+=dt;if(!D3.gecikti&&D3.gunesT>=GUNES_SURE){D3.gecikti=true;tost('Güneş doğdu! Yine de direğe koşalım.',2600);}
  // hız
  if(D3.sersem>0)D3.sersem-=dt;if(D3.koru>0)D3.koru-=dt;if(D3.turbo>0)D3.turbo-=dt;
  var hedef=D3.sersem>0?4:(D3.turbo>0?15:D3.hedefHiz);if(D3.basT<1.2)hedef*=D3.basT/1.2;
  D3.hiz+=(hedef-D3.hiz)*Math.min(1,dt*3);D3.z-=D3.hiz*dt;
  D3.x+=(D3.serit*SERIT-D3.x)*Math.min(1,dt*12);
  D3.vy-=30*dt;D3.y+=D3.vy*dt;if(D3.y<0){if(D3.vy<-6)SES.dus();D3.y=0;D3.vy=0;}
  D3.faz+=D3.hiz*dt*1.1;
  // çarpışmalar
  Y.nesne.forEach(function(o){if(!o.aktif)return;var dz=Math.abs(o.z-D3.z),dx=Math.abs(o.m.position.x-D3.x);
    if(o.tur==='misir'){o.m.rotation.y+=dt*3;if(dz<.7&&dx<.8&&D3.y<1.4){o.aktif=false;sahne.remove(o.m);SES.al();D3.turbo=Math.max(D3.turbo,.6);}}
    else if(o.tur==='saat'){o.m.rotation.y=Math.sin(D3.basT*3)*.6;if(dz<.8&&dx<.9){o.aktif=false;sahne.remove(o.m);SES.yakala();D3.gunesT=Math.max(0,D3.gunesT-5);
      tost(D3.ilkSaat?'Çalar saat! Güneş biraz bekleyecek.':'Çalar saat!',1800);D3.ilkSaat=false;}}
    else if(dz<.55&&dx<.95&&D3.koru<=0){var gecer=(o.tur==='balya'&&D3.y>.75)||(o.tur==='cit'&&D3.y>.6);if(!gecer){D3.sersem=.8;D3.koru=1.6;D3.hiz=2;D3.salla=.35;SES.carp();tuyler(D3.x,1,D3.z,10);
      if(o.tur==='cit'&&D3.ilkCit){tost('Çite gelince zıplayalım ya da yandaki yola geçelim!',2400);D3.ilkCit=false;}
      else if(o.tur==='balya'&&D3.ilkBalya){tost('Balyaya gelince zıplayalım!',2200);D3.ilkBalya=false;}}}});
  partikul(dt);
  ilerleme(-D3.z/YOL,'Direğe giden yol');
  if(D3.z<=-YOL){bitisBasla();}
};
function partikul(dt){D3.parca.forEach(function(p){p.t+=dt;p.vy-=9*dt;p.m.position.x+=p.vx*dt;p.m.position.y=Math.max(.05,p.m.position.y+p.vy*dt);p.m.position.z+=p.vz*dt;p.m.rotation.x+=dt*6;p.m.rotation.y+=dt*4;p.m.material.opacity=Math.max(0,1-p.t/p.om);});
  D3.parca=D3.parca.filter(function(p){if(p.t>=p.om){sahne.remove(p.m);p.m.material.dispose();return false;}return true;});}
function bitisBasla(){D3.bitti=true;D3.koru=0;D3.sersem=0;dokunTuslari(false);D3.son='kos';D3.sonT=0;gorevYaz('','');ilerleme(1,'Direğe vardık!');}
function bitisGuncelle(dt){D3.sonT+=dt;partikul(dt);
  if(D3.son==='kos'){var hz=-YOL-4+.4;D3.z+=(hz-D3.z)*Math.min(1,dt*3);D3.x+=(0-D3.x)*Math.min(1,dt*4);D3.faz+=dt*8;
    if(D3.sonT>.8){D3.son='tirman';D3.sonT=0;SES.zipla();}}
  else if(D3.son==='tirman'){var k=Math.min(1,D3.sonT/.7);D3.y=3*k+Math.sin(k*Math.PI)*1.2;D3.z=-YOL-4+.4*(1-k);
    if(k>=1){D3.son='ot';D3.sonT=0;aksDur();aksOynat('otme',.15);SES.horoz(false);}}
  else if(D3.son==='ot'){if(D3.sonT>1.8&&Y.aks==='otme'){aksOynat('sevinme',.3);}
    if(D3.sonT>3.2&&!D3.kart){D3.kart=true;
      if(!D3.gecikti)bitir({resim:'s05',sayfa:'Kitap, 5. sayfa',ust:'Güneşe Yarış',bas:'ZO tam zamanında öttü!',
        metin:'Güneş doğarken ZO direğin tepesinden “Ü ürü üüü!” diye öttü. Çiftlik halkı güne zamanında başladı.',gorev:'Kitapta ZO bir sabah ötmeyi unutunca neler oldu, hatırlıyor muyuz?'});
      else bitir({resim:'s05',sayfa:'Kitap, 5. sayfa',ust:'Güneşe Yarış',bas:'Biraz geç kaldık!',
        metin:'Güneş çoktan doğmuştu ama ZO yine de direğe çıkıp öttü. Kitapta ZO geç kaldığı gün çiftlikte her şey karışmıştı.',gorev:'Bir daha deneyelim. Çalar saatleri toplamak güneşi bekletir.'});}}
}
OYUN.bekle=function(dt){if(karis3&&Y.aks)karis3.update(dt);};
OYUN.ciz=function(){if(!T3||!D3)return;var dt=1/60;
  // ZO
  zoM.position.set(D3.x,D3.y,D3.z);
  var egim=(D3.serit*SERIT-D3.x)*.25;zoM.rotation.set(0,Math.PI+egim,0);
  if(D3.son==='ot'||D3.son==='tirman'){zoM.rotation.y=D3.son==='ot'?0:Math.PI;}
  if(Y.aks){karis3.update(oyunAcik?dt:0);}
  else if(oyunAcik&&(!D3.bitti||D3.son==='kos')){kosuPozu(D3.faz,D3.y>.15);}
  zoM.visible=!(D3.koru>0&&D3.sersem<=0&&Math.sin(D3.basT*30)>0);
  Y.golge.position.set(D3.x,.03,D3.z);Y.golge.scale.setScalar(1-Math.min(.6,D3.y*.2));Y.golge.visible=D3.son!=='ot'&&D3.son!=='tirman';
  // güneş: ufukta yükselir, gök ağarır
  var k=Math.min(1,D3.gunesT/GUNES_SURE),gz=D3.z-150;
  Y.gunes.position.set(18,-6+k*34,gz);Y.hale.position.copy(Y.gunes.position);Y.hale.scale.setScalar(1+Math.sin(D3.basT*2)*.04);
  var gok=new T3.Color(0xFFDDB8).lerp(new T3.Color(0x9FD6EF),Math.min(1,k*1.4));sahne.background.copy(gok);sahne.fog.color.copy(gok);
  Y.hemi.intensity=2.2+k*.6;Y.isik.intensity=2+k*.8;
  // kamera
  var sal=D3.salla>0?(D3.salla-=dt,Math.sin(D3.basT*60)*D3.salla*.4):0;
  if(D3.son==='ot'){kam.position.lerp(new T3.Vector3(2.2,3.9,-YOL-.8),.05);kam.lookAt(0,3.9,-YOL-4);}
  else{kam.position.set(D3.x*.55+sal,3.1+D3.y*.35,D3.z+6.6);kam.lookAt(D3.x*.7,1.3+D3.y*.25,D3.z-7);}
  R3.render(sahne,kam);
};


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
