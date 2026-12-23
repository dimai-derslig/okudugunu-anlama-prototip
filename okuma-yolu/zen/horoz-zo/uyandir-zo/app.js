/* Uyandır ZO'yu! · 3D Gözlüklü Horoz ZO kitap zenginleştirmesi · 1. aşama 3. oyun
   Akış: bul (4 parça) → birleştir (sürükle) → alarm (6.00) → sabah (ZO gerinir, gözlüğünü çıkarır, öter) → final (puansız, yeniden oyna).
   Yıldız görevi: 3D gözlük (anaglif) açıkken saklı "Ü ürü" yazısı. Puansız oyun.
   window'a hiçbir şey yazılmaz (three.min.js kendi THREE globalini kurar); blok bağı kap.__UZ üzerindedir. */
(function(){
'use strict';
var SC=document.currentScript;
var BLK=(window.DersligHtmlBlockFor||function(){return null;})(SC);
var ROOT=(BLK&&BLK.root)||(SC&&SC.getRootNode?SC.getRootNode():document);
var BASE=(BLK&&BLK.zipBaseUrl)||'';
function $(s){return ROOT.querySelector(s);}
function $$(s){return Array.prototype.slice.call(ROOT.querySelectorAll(s));}
var kap=$('#uzKap'), stage=$('#uzStage'), alan=$('#uz3b');
if(!kap) return;
if(kap.__UZ){try{kap.__UZ.dispose();}catch(e){}}
var CANLI=true, temizle=[], zaman=[];
var UZ={dispose:function(){CANLI=false;zaman.forEach(clearTimeout);zaman=[];temizle.splice(0).forEach(function(f){try{f();}catch(e){}});}};
kap.__UZ=UZ;
function sonra(fn,ms){var id=setTimeout(function(){var i=zaman.indexOf(id);if(i>=0)zaman.splice(i,1);if(CANLI)fn();},ms);zaman.push(id);return id;}
function dinle(el,ad,fn,o){el.addEventListener(ad,fn,o);temizle.push(function(){el.removeEventListener(ad,fn,o);});}

/* ---------------- ölçek ---------------- */
var SCL=1, renderer=null, cam=null;
function fit(){
  try{var rn=kap.getRootNode&&kap.getRootNode();var ho=rn&&rn.host;
    var aw=ho?ho.clientWidth:window.innerWidth,ah=ho?ho.clientHeight:window.innerHeight;if(aw>60&&ah>60){var ar=aw/ah;ar=Math.max(16/9,Math.min(2,ar));var c=ar.toFixed(4);if(kap.dataset.ar!==c){kap.dataset.ar=c;kap.style.aspectRatio=c;}}}catch(e){}
  var w=kap.clientWidth||1280,h=kap.clientHeight||720;
  SCL=Math.min(w/1280,h/720)||1;
  stage.style.transform='translate(-50%,-50%) scale('+SCL+')';
  if(renderer){renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();anaBoyut();}
}
if(window.ResizeObserver){var ro=new ResizeObserver(fit);ro.observe(kap);try{var rn0=kap.getRootNode();if(rn0&&rn0.host)ro.observe(rn0.host);}catch(e){}temizle.push(function(){ro.disconnect();});}
dinle(window,'resize',fit);
fit();

/* ---------------- ses (WebAudio sentezi) ---------------- */
var AC=null, sesler=[];
function ac(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}if(AC&&AC.state==='suspended')AC.resume();return AC;}
temizle.push(function(){if(AC)try{AC.close();}catch(e){}});
function ton(f,d,tip,vol,f2,gec){var a=ac();if(!a)return;var t=a.currentTime+(gec||0);var o=a.createOscillator(),g=a.createGain();o.type=tip||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||.15,t+.015);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.05);}
function gurultu(d,vol,fr,gec){var a=ac();if(!a)return;var t=a.currentTime+(gec||0);var n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),v=b.getChannelData(0);for(var i=0;i<n;i++)v[i]=(Math.random()*2-1)*(1-i/n);var s=a.createBufferSource();s.buffer=b;var fl=a.createBiquadFilter();fl.type='bandpass';fl.frequency.value=fr||2000;fl.Q.value=.8;var g=a.createGain();g.gain.value=vol||.2;s.connect(fl);fl.connect(g);g.connect(a.destination);s.start(t);}
var SES={
  dokun:function(){ton(700,.08,'sine',.12);},
  bul:function(){ton(660,.12,'triangle',.16);ton(880,.12,'triangle',.16,0,.1);ton(1320,.25,'triangle',.16,0,.2);},
  yanlis:function(){ton(240,.28,'triangle',.18,150);},
  saman:function(){gurultu(.35,.35,2600);},
  tv:function(){ton(1200,.3,'sawtooth',.06,50);gurultu(.15,.15,5000);},
  kaydir:function(){gurultu(.4,.25,500);},
  oturdu:function(){ton(520,.09,'sine',.16);ton(780,.14,'sine',.16,0,.08);},
  zil:function(sure){var a=ac();if(!a)return;for(var i=0;i<sure*14;i++){ton(i%2?1760:2350,.08,'square',.045,0,i/14);ton(i%2?3520:4700,.06,'sine',.03,0,i/14);}},
  horoz:function(){var a=ac();if(!a)return;var t=a.currentTime;var o=a.createOscillator(),o2=a.createOscillator(),g=a.createGain(),fl=a.createBiquadFilter();o.type='sawtooth';o2.type='square';fl.type='lowpass';fl.frequency.value=2400;
    var F=[[0,480],[.18,720],[.32,660],[.5,700],[.62,980],[1.05,940],[1.35,620]];F.forEach(function(p,i){if(i===0){o.frequency.setValueAtTime(p[1],t);o2.frequency.setValueAtTime(p[1]*1.005,t);}else{o.frequency.linearRampToValueAtTime(p[1],t+p[0]);o2.frequency.linearRampToValueAtTime(p[1]*1.005,t+p[0]);}});
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.09,t+.05);g.gain.setValueAtTime(.09,t+.28);g.gain.exponentialRampToValueAtTime(.03,t+.34);g.gain.exponentialRampToValueAtTime(.1,t+.45);g.gain.setValueAtTime(.1,t+1.15);g.gain.exponentialRampToValueAtTime(.0001,t+1.45);
    var lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=7;lg.gain.value=14;lfo.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);
    o.connect(fl);o2.connect(fl);fl.connect(g);g.connect(a.destination);[o,o2,lfo].forEach(function(x){x.start(t);x.stop(t+1.5);});},
  bitti:function(){[523,659,784,1047].forEach(function(f,i){ton(f,.3,'triangle',.15,0,i*.12);});},
  yildiz:function(){[988,1319,1568,1976].forEach(function(f,i){ton(f,.22,'sine',.13,0,i*.08);});}
};

/* ---------------- UI ---------------- */
var gorevEl=$('#uzGorev'), gorevYazi=$('#uzGorevYazi'), tostEl=$('#uzTost'), balon=$('#uzBalon');
function gorev(html){gorevYazi.innerHTML=html;gorevEl.classList.remove('uz-yeni');void gorevEl.offsetWidth;gorevEl.classList.add('uz-yeni');}
var tostId=null;
function tost(m,yildiz){tostEl.textContent=m;tostEl.classList.toggle('uz-yildiz-tost',!!yildiz);tostEl.classList.add('uz-acik');if(tostId)clearTimeout(tostId);tostId=sonra(function(){tostEl.classList.remove('uz-acik');},2600);}

var IKON={
  govde:'<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="22" fill="#E5412B" stroke="#7a1c10" stroke-width="2"/><circle cx="32" cy="34" r="17" fill="#fff"/><g fill="#1F3A5F"><circle cx="32" cy="20" r="1.6"/><circle cx="46" cy="34" r="1.6"/><circle cx="32" cy="48" r="1.6"/><circle cx="18" cy="34" r="1.6"/></g><circle cx="20" cy="56" r="3.5" fill="#7a1c10"/><circle cx="44" cy="56" r="3.5" fill="#7a1c10"/></svg>',
  zil:'<svg viewBox="0 0 64 64"><path d="M8 34a12 12 0 0 1 20-14z" fill="#E8B52A" stroke="#8a6200" stroke-width="2"/><path d="M56 34a12 12 0 0 0-20-14z" fill="#E8B52A" stroke="#8a6200" stroke-width="2"/><path d="M18 18q14-12 28 0" stroke="#8a6200" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="32" cy="12" r="4" fill="#E8B52A" stroke="#8a6200" stroke-width="2"/></svg>',
  kollar:'<svg viewBox="0 0 64 64"><path d="M32 34L32 8" stroke="#E5006A" stroke-width="5" stroke-linecap="round"/><path d="M32 34L48 44" stroke="#1F3A5F" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="34" r="5" fill="#1F3A5F"/></svg>',
  pil:'<svg viewBox="0 0 64 64"><rect x="10" y="22" width="40" height="20" rx="4" fill="#2E9E5B" stroke="#145c31" stroke-width="2"/><rect x="10" y="22" width="12" height="20" rx="4" fill="#c9ced6"/><rect x="50" y="27" width="5" height="10" rx="1.5" fill="#E8B52A"/><path d="M32 27v10M27 32h10" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>'
};
var PARCA_AD={govde:'Gövde',zil:'Zil',kollar:'Akrep ve yelkovan',pil:'Pil'};

/* ---------------- yükleme ---------------- */
var loaderEl=kap.querySelector('.dsl-loader');
if(loaderEl)loaderEl.classList.add('dsl-loader-js');
function yukleyiciKapa(){if(loaderEl){loaderEl.classList.add('dsl-loader-cik');sonra(function(){if(loaderEl.parentNode)loaderEl.parentNode.removeChild(loaderEl);},400);}}
function threeYukle(cb){
  if(typeof window.THREE!=='undefined'&&window.THREE.WebGLRenderer){cb();return;}
  var var0=document.querySelector('script[data-uz-three]');
  if(var0){var0.addEventListener('load',cb);if(typeof window.THREE!=='undefined')cb();return;}
  var s=document.createElement('script');s.src=BASE+'assets/js/three.min.js';s.async=true;s.setAttribute('data-uz-three','1');s.onload=cb;s.onerror=function(){gorev('Oyun yüklenemedi. Sayfayı yenileyelim.');yukleyiciKapa();};
  (document.head||document.documentElement).appendChild(s);
}
var modelJSON=null, threeHazir=false;
function hazirMi(){if(threeHazir&&modelJSON&&CANLI)kur();}
threeYukle(function(){if(threeHazir)return;threeHazir=true;hazirMi();});
Promise.resolve(window.ZO_VERI.model).then(function(j){modelJSON=j;hazirMi();}).catch(function(){gorev('ZO yüklenemedi. Sayfayı yenileyelim.');yukleyiciKapa();});

/* ================================================================ */
var T, scene, clock3, anaMalz, anaSahne, anaKamera, rtL, rtR, stereo;
var anaglif=false;
function anaBoyut(){if(!rtL||!renderer)return;var v=new T.Vector2();renderer.getDrawingBufferSize(v);rtL.setSize(v.x,v.y);rtR.setSize(v.x,v.y);}

function kur(){
T=window.THREE;
var W=kap.clientWidth||1280,H=kap.clientHeight||720;
renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.setSize(W,H,false);
renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
alan.appendChild(renderer.domElement);
temizle.push(function(){try{renderer.dispose();renderer.forceContextLoss();}catch(e){}});
scene=new T.Scene();
scene.background=new T.Color(0x1a1410);
cam=new T.PerspectiveCamera(40,W/H,.05,60);

/* anaglif (Dubois, three r160 AnaglyphEffect ile aynı matrisler) */
stereo=new T.StereoCamera();stereo.eyeSep=.12;
rtL=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});rtR=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});
anaMalz=new T.ShaderMaterial({uniforms:{mapLeft:{value:rtL.texture},mapRight:{value:rtR.texture},
  colorMatrixLeft:{value:new T.Matrix3().fromArray([.456100,-.0400822,-.0152161,.500484,-.0378246,-.0205971,.176381,-.0157589,-.00546856])},
  colorMatrixRight:{value:new T.Matrix3().fromArray([-.0434706,.378476,-.0721527,-.0879388,.73364,-.112961,-.00155529,-.0184503,1.2264])}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader:'uniform sampler2D mapLeft;uniform sampler2D mapRight;varying vec2 vUv;uniform mat3 colorMatrixLeft;uniform mat3 colorMatrixRight;void main(){vec3 cL=pow(max(texture2D(mapLeft,vUv).rgb,0.),vec3(1./2.2));vec3 cR=pow(max(texture2D(mapRight,vUv).rgb,0.),vec3(1./2.2));vec3 c=clamp(colorMatrixLeft*cL+colorMatrixRight*cR,0.,1.);gl_FragColor=vec4(c,1.0);}',depthTest:false,depthWrite:false});
anaSahne=new T.Scene();anaKamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
anaSahne.add(new T.Mesh(new T.PlaneGeometry(2,2),anaMalz));
anaBoyut();

odaKur();
zoKur();
olaylar();
sifirla();
fit();
yukleyiciKapa();
dongu();
gorunurlukIzle();
UZ.test={scene:scene,zo:zo,O:O,cam:cam,D:function(){return D;},tikla:function(t){tikla(t);},hiz:function(v){HIZ=v;},kontrol:kontrol,kadran:function(s,d){D.alarmS=s;D.alarmD=d;kadranCiz();},tak:function(ad){parcaTak(ad);var sl=ROOT.querySelector('.uz-slot[data-parca="'+ad+'"]');sl.classList.remove('uz-surukle');sl.classList.add('uz-kullanildi');},hayaletEkran:hayaletEkran};
}
var HIZ=1;

/* ---------------- yardımcılar ---------------- */
function malz(c,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:0},o||{}));}
function m3(g,m,x,y,z){var k=new T.Mesh(g,m);k.position.set(x||0,y||0,z||0);k.castShadow=true;k.receiveShadow=true;return k;}
function kanvas(w,h,ciz){var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');ciz(g,w,h);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function rnd(a,b){return a+Math.random()*(b-a);}
var sRand=1;function srnd(){sRand=(sRand*16807)%2147483647;return (sRand-1)/2147483646;}
function lerp(a,b,k){return a+(b-a)*k;}
function yum(k){return k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;}
function geri(k){var c=1.7;return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2);}
function resimDoku(ad){var t=new T.TextureLoader().load(window.ZO_VERI.resim[ad]||BASE+'assets/img/'+ad);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}

/* tween */
var tw=[];
function tween(sure,fn,bitis,gec){var o={b:null,s:sure,fn:fn,son:bitis,g:gec||0};tw.push(o);return o;}
function twGuncelle(now){for(var i=tw.length-1;i>=0;i--){var o=tw[i];if(o.b===null)o.b=now+o.g*1000;if(now<o.b)continue;var k=Math.min(1,(now-o.b)/(o.s*1000));o.fn(k);if(k>=1){tw.splice(i,1);if(o.son)o.son();}}}

/* ---------------- oda ---------------- */
var O={}; // sahne nesneleri
var tik=[]; // tıklanabilirler: {nesne, ad}
function tiklanir(obj,ad){obj.traverse(function(c){if(c.isMesh)c.userData.tik=ad;});}

function odaKur(){
  sRand=7;
  /* duvar dokusu */
  var duvarT=kanvas(512,512,function(g,w,h){g.fillStyle='#CC5626';g.fillRect(0,0,w,h);for(var i=0;i<900;i++){g.fillStyle='rgba('+(srnd()<.5?'150,50,20':'230,120,60')+','+(.05+srnd()*.08)+')';var x=srnd()*w,y=srnd()*h;g.fillRect(x,y,2+srnd()*30,1+srnd()*3);}g.strokeStyle='rgba(90,30,10,.35)';g.lineWidth=1.4;for(i=0;i<14;i++){var x2=srnd()*w,y2=srnd()*h;g.beginPath();g.moveTo(x2,y2);g.lineTo(x2+4+srnd()*8,y2-3-srnd()*6);g.stroke();}});
  duvarT.wrapS=duvarT.wrapT=T.RepeatWrapping;duvarT.repeat.set(.4,.4);
  var duvarM=malz(0xffffff,{map:duvarT,roughness:.95});
  /* arka duvar: kemerli kapı oyuğu */
  var sh=new T.Shape();sh.moveTo(-4.6,0);sh.lineTo(-4.05,0);sh.lineTo(-4.05,1.75);sh.absarc(-3.2,1.75,.85,Math.PI,0,true);sh.lineTo(-2.35,0);sh.lineTo(4.6,0);sh.lineTo(4.6,5.2);sh.lineTo(-4.6,5.2);sh.lineTo(-4.6,0);
  var dg=new T.ExtrudeGeometry(sh,{depth:.3,bevelEnabled:false,curveSegments:40});
  var arka=m3(dg,duvarM,0,0,-3.3);arka.castShadow=false;scene.add(arka);
  /* kemer kenar çizgisi */
  var kp=new T.CurvePath();kp.add(new T.LineCurve3(new T.Vector3(-4.05,0,0),new T.Vector3(-4.05,1.75,0)));
  var ark=new T.EllipseCurve(-3.2,1.75,.85,.85,Math.PI,0,true);var ap=ark.getPoints(40).map(function(p){return new T.Vector3(p.x,p.y,0);});kp.add(new T.CatmullRomCurve3(ap));kp.add(new T.LineCurve3(new T.Vector3(-2.35,1.75,0),new T.Vector3(-2.35,0,0)));
  var kenar=new T.Mesh(new T.TubeGeometry(kp,160,.035,8,false),malz(0x2a160c));kenar.position.z=-2.99;scene.add(kenar);
  /* yan duvarlar ve tavan */
  var yanG=new T.PlaneGeometry(10,5.2);
  var sol=m3(yanG,duvarM,-4.6,2.6,1.7);sol.rotation.y=Math.PI/2;sol.castShadow=false;scene.add(sol);
  var sag=m3(yanG,duvarM,4.6,2.6,1.7);sag.rotation.y=-Math.PI/2;sag.castShadow=false;scene.add(sag);
  var tavan=new T.Mesh(new T.PlaneGeometry(9.2,10),malz(0x7a3a1c));tavan.rotation.x=Math.PI/2;tavan.position.set(0,5.2,1.7);scene.add(tavan);
  /* köşe çizgisi (kitaptaki gibi) */
  var kose=new T.Mesh(new T.BoxGeometry(.03,5.2,.03),malz(0x6b2a10));kose.position.set(4.58,2.6,-2.98);scene.add(kose);
  /* zemin */
  var zeminT=kanvas(512,512,function(g,w,h){g.fillStyle='#6A5141';g.fillRect(0,0,w,h);for(var i=0;i<8;i++){g.fillStyle='rgba(0,0,0,'+(.03+srnd()*.06)+')';g.fillRect(0,i*64,w,64);g.fillStyle='rgba(40,25,15,.55)';g.fillRect(0,i*64,w,2);}g.strokeStyle='rgba(35,22,14,.45)';g.lineWidth=1.5;for(i=0;i<40;i++){var x=srnd()*w,y=srnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+10+srnd()*40,y+srnd()*4-2);g.stroke();}});
  zeminT.wrapS=zeminT.wrapT=T.RepeatWrapping;zeminT.repeat.set(2.2,2.5);
  var zemin=new T.Mesh(new T.PlaneGeometry(9.2,10),malz(0xffffff,{map:zeminT,roughness:.9}));zemin.rotation.x=-Math.PI/2;zemin.position.set(0,0,1.7);zemin.receiveShadow=true;scene.add(zemin);
  /* süpürgelik gölgesi */
  var sp=new T.Mesh(new T.PlaneGeometry(9.2,.12),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.25}));sp.position.set(0,.06,-2.99);scene.add(sp);

  avluKur();
  yatakKur();
  tvKur();
  resimlerKur();
  haliKur();
  sandikKur();
  saatKur();
  yaziKur();
  isiklarKur();
  isaretKur();
}

/* kapının dışı: gökyüzü, güneş, tepeler */
function avluKur(){
  var gece=kanvas(512,512,function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0a1638');gr.addColorStop(1,'#2c4a82');g.fillStyle=gr;g.fillRect(0,0,w,h);for(var i=0;i<120;i++){g.fillStyle='rgba(255,255,230,'+(.4+Math.random()*.6)+')';var r=Math.random()*1.6+.4;g.beginPath();g.arc(Math.random()*w,Math.random()*h*.7,r,0,7);g.fill();}g.fillStyle='#FFF4C8';g.beginPath();g.arc(340,120,34,0,7);g.fill();g.fillStyle='#16275a';g.beginPath();g.arc(356,108,30,0,7);g.fill();});
  var gunduz=kanvas(512,512,function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#8fd2f2');gr.addColorStop(.6,'#cdebf7');gr.addColorStop(1,'#ffd7a0');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.85)';[[90,110,38],[130,100,30],[60,118,26],[380,70,30],[410,80,24]].forEach(function(b){g.beginPath();g.arc(b[0],b[1],b[2],0,7);g.fill();});});
  var gG=new T.PlaneGeometry(5,4);
  O.gokGece=new T.Mesh(gG,new T.MeshBasicMaterial({map:gece}));O.gokGece.position.set(-3.2,1.9,-6.2);scene.add(O.gokGece);
  O.gokGun=new T.Mesh(gG,new T.MeshBasicMaterial({map:gunduz,transparent:true,opacity:0}));O.gokGun.position.set(-3.2,1.9,-6.15);scene.add(O.gokGun);
  O.gunes=new T.Group();
  var gm=new T.Mesh(new T.CircleGeometry(.42,40),new T.MeshBasicMaterial({color:0xFFD54A}));O.gunes.add(gm);
  var hale=new T.Mesh(new T.CircleGeometry(.75,40),new T.MeshBasicMaterial({map:kanvas(128,128,function(g,w){var r=g.createRadialGradient(64,64,10,64,64,64);r.addColorStop(0,'rgba(255,220,120,.8)');r.addColorStop(1,'rgba(255,200,100,0)');g.fillStyle=r;g.fillRect(0,0,w,w);}),transparent:true,depthWrite:false}));hale.position.z=-.01;O.gunes.add(hale);
  O.gunes.position.set(-2.9,-1.4,-6.0);scene.add(O.gunes);
  var tepeT=kanvas(1024,512,function(g,w,h){
    function servi(x,y,ww,hh,renk){g.fillStyle=renk;g.strokeStyle='#2b2233';g.lineWidth=4;g.beginPath();g.moveTo(x-ww/2,y);g.bezierCurveTo(x-ww/2,y-hh*.7,x-ww*.25,y-hh,x,y-hh);g.bezierCurveTo(x+ww*.25,y-hh,x+ww/2,y-hh*.7,x+ww/2,y);g.closePath();g.fill();g.stroke();g.beginPath();g.moveTo(x,y);g.lineTo(x,y+16);g.stroke();}
    servi(120,330,70,240,'#7a6a9c');servi(220,330,60,180,'#5b8c3a');servi(330,330,80,300,'#69b9d6');servi(470,330,64,210,'#6a7f2e');servi(600,330,90,330,'#7a6a9c');servi(730,330,60,190,'#69b9d6');servi(860,330,74,260,'#5b8c3a');servi(950,330,50,160,'#7a6a9c');
    g.fillStyle='#7dbb3f';g.beginPath();g.moveTo(0,330);g.quadraticCurveTo(250,280,520,320);g.quadraticCurveTo(780,290,1024,325);g.lineTo(1024,512);g.lineTo(0,512);g.fill();
    g.fillStyle='#5f9c2e';g.fillRect(0,420,w,92);
    for(var i=0;i<26;i++){var x=i*40+6;g.fillStyle='#b8875a';g.strokeStyle='#4b3020';g.lineWidth=3;g.beginPath();g.moveTo(x,440);g.lineTo(x,365);g.lineTo(x+16,352);g.lineTo(x+32,365);g.lineTo(x+32,440);g.closePath();g.fill();g.stroke();}
    g.fillStyle='#a0744a';g.fillRect(0,382,w,9);g.fillRect(0,418,w,9);
  });
  O.tepe=new T.Mesh(new T.PlaneGeometry(5,2.5),new T.MeshBasicMaterial({map:tepeT,transparent:true,color:0x3a4a78}));O.tepe.position.set(-3.2,.95,-5.6);scene.add(O.tepe);
}

/* saman yatak, yastık, kumanda */
function yatakKur(){
  var Y=new T.Group();Y.position.set(-.65,0,-2.05);scene.add(Y);O.yatak=Y;
  var tepsi=m3(new T.CylinderGeometry(1,1.04,.16,56),malz(0x24232a,{roughness:.5}),0,.08,0);tepsi.scale.set(1.45,1,.68);Y.add(tepsi);
  var samanT=kanvas(256,256,function(g,w,h){g.fillStyle='#E3B65E';g.fillRect(0,0,w,h);for(var i=0;i<600;i++){g.strokeStyle=['#C99A3E','#F0D18A','#B9852E','#F6DE9C'][i%4];g.lineWidth=1+Math.random()*1.5;var x=Math.random()*w,y=Math.random()*h,a=Math.random()*3.14;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*24,y+Math.sin(a)*24);g.stroke();}});
  samanT.wrapS=samanT.wrapT=T.RepeatWrapping;samanT.repeat.set(3,2);
  var hm=m3(new T.SphereGeometry(1,48,24,0,Math.PI*2,0,Math.PI/2),malz(0xffffff,{map:samanT,roughness:1}),0,.14,0);hm.scale.set(1.36,.36,.62);Y.add(hm);O.samanTepe=hm;
  /* saman çöpleri */
  var n=900,ig=new T.BoxGeometry(.012,.012,.24);ig.translate(0,0,0);
  var im=new T.InstancedMesh(ig,malz(0xffffff,{roughness:1}),n);var d=new T.Object3D(),renk=new T.Color();var cols=[0xE9C46A,0xD9A441,0xF2D58A,0xC8902F,0xF7E2A4];
  for(var i=0;i<n;i++){var a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random());var x=Math.cos(a)*r*1.42,z=Math.sin(a)*r*.66;var hy=.14+.36*Math.sqrt(Math.max(0,1-r*r))*(r>.97?.4:1);
    d.position.set(x,hy+rnd(-.02,.04),z);d.rotation.set(rnd(-.9,.9),Math.random()*6.28,rnd(-.9,.9));if(r>.88){d.rotation.x=rnd(-1.4,-.5)*(z>0?-1:1);}d.scale.set(1,1,rnd(.6,1.4));d.updateMatrix();im.setMatrixAt(i,d.matrix);renk.setHex(cols[i%5]);im.setColorAt(i,renk);}
  im.castShadow=true;im.receiveShadow=true;Y.add(im);O.samanCop=im;
  tiklanir(hm,'saman');im.userData.tik='saman';
  /* yastık */
  var yas=new T.Group();yas.position.set(-1.0,.42,-.05);Y.add(yas);O.yastik=yas;
  var yg=m3(new T.SphereGeometry(1,40,24),malz(0x6DB5A2,{roughness:.8}));yg.scale.set(.34,.24,.3);yas.add(yg);
  var dug=m3(new T.SphereGeometry(.035,16,10),malz(0x4b8f7e),0,.235,0);yas.add(dug);
  for(var k=0;k<4;k++){var c=m3(new T.TorusGeometry(.18,.006,6,24,1.2),malz(0x4b8f7e));c.rotation.set(-Math.PI/2+.25,0,k*Math.PI/2);c.position.y=.2;yas.add(c);}
  yas.rotation.set(.15,.4,-.1);tiklanir(yas,'yastik');
  /* kumanda */
  var ku=new T.Group();ku.position.set(.55,.5,.12);ku.rotation.set(-.12,-.35,.06);Y.add(ku);O.kumanda=ku;
  var kg=m3(new T.BoxGeometry(.46,.05,.16),malz(0x2B3552,{roughness:.45}));ku.add(kg);ku.scale.setScalar(1.35);
  var bg=new T.CylinderGeometry(.016,.016,.02,12),bm=malz(0x8b95a8);
  for(var bx=0;bx<4;bx++)for(var bz=0;bz<2;bz++){var b=m3(bg,bm,-.12+bx*.06,.03,-.035+bz*.07);ku.add(b);}
  var yuv=m3(new T.CylinderGeometry(.04,.04,.02,20),bm,-.18,.03,0);ku.add(yuv);
  ku.add(m3(new T.CylinderGeometry(.018,.018,.022,12),malz(0xE5412B),.17,.03,.035));
  ku.add(m3(new T.CylinderGeometry(.018,.018,.022,12),malz(0x2E9E5B),.17,.03,-.035));
  tiklanir(ku,'kumanda');
  /* parıltı (samanda saklı gövde) */
}

/* televizyon */
function tvKur(){
  var G=new T.Group();G.position.set(3.55,0,-2.0);G.rotation.y=-.72;scene.add(G);O.tv=G;O.tvBas={x:3.55,z:-2.0};
  var ahsap=malz(0x8A4B22,{roughness:.6});
  var gov=m3(new T.BoxGeometry(1.05,.86,.7),ahsap,0,.47+.43,0);G.add(gov);
  var cerceve=m3(new T.BoxGeometry(.86,.66,.04),malz(0x2b1d15,{roughness:.5}),-.06,.92,.35);G.add(cerceve);
  O.tvCan=document.createElement('canvas');O.tvCan.width=256;O.tvCan.height=200;O.tvT=new T.CanvasTexture(O.tvCan);O.tvT.colorSpace=T.SRGBColorSpace;
  var ekr=new T.Mesh(new T.PlaneGeometry(.76,.58),new T.MeshBasicMaterial({map:O.tvT}));ekr.position.set(-.06,.92,.372);G.add(ekr);O.tvEkran=ekr;
  for(var i=0;i<3;i++)G.add(m3(new T.CylinderGeometry(.025,.025,.03,14),malz(0xd9c7a8),.43,.72+i*.12,.36).rotateX(Math.PI/2));
  G.add(m3(new T.CylinderGeometry(.02,.02,.03,14),malz(0xE5412B),.43,1.13,.36).rotateX(Math.PI/2));
  var ayakG=new T.CylinderGeometry(.03,.018,.5,10);
  [[-.42,-.25],[.42,-.25],[-.42,.25],[.42,.25]].forEach(function(p){var a=m3(ayakG,malz(0x3b2416),p[0],.24,p[1]);a.rotation.z=p[0]>0?-.08:.08;G.add(a);});
  var kub=m3(new T.SphereGeometry(.12,20,10,0,Math.PI*2,0,Math.PI/2),malz(0x6b6f78,{metalness:.4,roughness:.4}),0,1.33,0);G.add(kub);
  [[-1,.5],[1,.4]].forEach(function(s){var pts=[],x=0,y=1.4,z=0;for(var k=0;k<9;k++){pts.push(new T.Vector3(x,y,z));x+=s[0]*(.03+Math.random()*.03);y+=.1;z+=(k%2?.03:-.03);}var tb=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.008,5,false),malz(0x222222));G.add(tb);});
  tiklanir(G,'tv');
  O.tvIsik=new T.PointLight(0x9fe6ff,6,7,1.6);O.tvIsik.position.set(2.7,1.1,-1.2);scene.add(O.tvIsik);
  O.tvAcik=true;O.tvFaz=0;tvCiz(0);
}
function tvCiz(t){
  var g=O.tvCan.getContext('2d'),w=256,h=200;
  if(O.tvAcik){
    g.fillStyle='#173a5c';g.fillRect(0,0,w,h);
    var x=128+Math.sin(t*1.3)*60,y=100+Math.cos(t*1.7)*30;
    g.globalCompositeOperation='lighter';
    g.fillStyle='rgba(255,40,40,.85)';g.beginPath();g.arc(x-8,y,34,0,7);g.fill();
    g.fillStyle='rgba(30,220,255,.85)';g.beginPath();g.arc(x+8,y,34,0,7);g.fill();
    g.fillStyle='rgba(255,40,40,.7)';g.fillRect(40+Math.sin(t)*20-6,150,60,20);g.fillStyle='rgba(30,220,255,.7)';g.fillRect(40+Math.sin(t)*20+6,150,60,20);
    g.globalCompositeOperation='source-over';
    g.fillStyle='rgba(255,255,255,.07)';for(var i=0;i<h;i+=4)g.fillRect(0,i,w,1);
  }else{
    var k=Math.max(0,1-O.tvFaz);
    g.fillStyle='#14171c';g.fillRect(0,0,w,h);
    if(k>0){g.fillStyle='rgba(255,255,255,'+k+')';g.fillRect(w/2-w*k*.5,h/2-2-k*30,w*k,4+k*60);}
    var rg=g.createLinearGradient(0,0,w,h);rg.addColorStop(0,'rgba(255,255,255,.12)');rg.addColorStop(.4,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(0,0,w,h);
  }
  O.tvT.needsUpdate=true;
}

/* duvardaki resimler */
function resimlerKur(){
  function cerceve(ad,w,h,x,y,alfa){var g=new T.Group();g.position.set(x,y,-2.96);
    if(!alfa){var kutu=m3(new T.BoxGeometry(w,h,.05),malz(0x2f3a48),0,0,0);g.add(kutu);}
    var on=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:resimDoku(ad),transparent:!!alfa,roughness:.8,alphaTest:alfa?.5:0}));on.position.z=.027;on.castShadow=true;g.add(on);scene.add(g);return g;}
  cerceve('resim-civciv.webp',.55,.78,-1.95,2.15,true);
  cerceve('resim-horoz.webp',.8,.98,-.75,2.2);
  O.egik=cerceve('resim-kucuk.webp',.4,.55,.32,2.42);O.egik.rotation.z=.42;tiklanir(O.egik,'resim');
  cerceve('resim-manzara.webp',.8,.57,.62,1.62);
}

/* güneş desenli halı */
function haliKur(){
  var t=kanvas(1024,512,function(g,w,h){g.translate(w/2,h/2);
    g.fillStyle='#F2A21C';g.beginPath();g.ellipse(0,0,500,250,0,0,7);g.fill();g.strokeStyle='#5a3a10';g.lineWidth=6;g.stroke();
    g.fillStyle='#9FD6EE';g.beginPath();g.ellipse(0,0,450,212,0,0,7);g.fill();g.stroke();
    g.strokeStyle='rgba(60,110,140,.6)';g.lineWidth=3;for(var i=0;i<16;i++){var a=i/16*Math.PI*2;g.beginPath();g.moveTo(Math.cos(a)*110,Math.sin(a)*52);g.lineTo(Math.cos(a)*450,Math.sin(a)*212);g.stroke();}
    g.fillStyle='#F7C81C';g.strokeStyle='#7a5a00';g.lineWidth=4;g.beginPath();for(i=0;i<24;i++){var a2=i/24*Math.PI*2,r=i%2?100:175;g.lineTo(Math.cos(a2)*r,Math.sin(a2)*r*.47);}g.closePath();g.fill();g.stroke();
    g.fillStyle='#FCE04A';g.beginPath();g.ellipse(0,0,110,50,0,0,7);g.fill();g.stroke();});
  var hal=new T.Mesh(new T.PlaneGeometry(2.9,1.45),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.95}));hal.rotation.x=-Math.PI/2;hal.position.set(1.35,.006,.55);hal.receiveShadow=true;scene.add(hal);
}

/* saat konacak sandık */
function sandikKur(){
  var s=new T.Group();s.position.set(-2.25,0,.25);s.rotation.y=.25;scene.add(s);O.sandik=s;
  var am=malz(0xB07A45,{roughness:.8}),km=malz(0x7a4f28);
  s.add(m3(new T.BoxGeometry(.7,.5,.55),am,0,.25,0));
  [.12,.38].forEach(function(y){s.add(m3(new T.BoxGeometry(.72,.05,.57),km,0,y,0));});
  s.add(m3(new T.BoxGeometry(.74,.04,.59),km,0,.5,0));
}

/* çalar saat (parçalı) */
function saatKur(){
  var S=new T.Group();O.saat=S;scene.add(S);
  var kir=malz(0xE5412B,{roughness:.45}),koyu=malz(0x7a1c10,{roughness:.5}),altin=malz(0xE8B52A,{metalness:.55,roughness:.3});
  var gov=new T.Group();S.add(gov);O.sGovde=gov;
  gov.add(m3(new T.CylinderGeometry(.17,.17,.11,48).rotateX(Math.PI/2),kir,0,0,0));
  gov.add(m3(new T.TorusGeometry(.165,.018,10,48),kir,0,0,.056));
  var yuz=kanvas(256,256,function(g,w){g.fillStyle='#fffdf6';g.beginPath();g.arc(128,128,128,0,7);g.fill();g.fillStyle='#1F3A5F';g.textAlign='center';g.textBaseline='middle';g.font='bold 30px sans-serif';for(var i=1;i<=12;i++){var a=i/12*Math.PI*2;g.fillText(String(i),128+Math.sin(a)*96,128-Math.cos(a)*96);}for(i=0;i<60;i++){var b=i/60*Math.PI*2,r1=i%5?116:110;g.fillRect(0,0,0,0);g.save();g.translate(128,128);g.rotate(b);g.fillRect(-1.5,-122,3,122-r1);g.restore();}});
  var yz=new T.Mesh(new T.CircleGeometry(.152,48),new T.MeshStandardMaterial({map:yuz,roughness:.6}));yz.position.z=.056;gov.add(yz);
  [-1,1].forEach(function(s){var a=m3(new T.SphereGeometry(.035,14,10),koyu,s*.1,-.165,0);gov.add(a);});
  gov.add(m3(new T.BoxGeometry(.08,.05,.012),koyu,.0,0,-.058));
  /* pil yuvası (sağ yan) */
  var yv=m3(new T.BoxGeometry(.02,.05,.13),malz(0x3a0c06),.165,0,0);gov.add(yv);O.pilYuva=new T.Vector3(.18,0,0);
  /* zil */
  var zil=new T.Group();S.add(zil);O.sZil=zil;
  [-1,1].forEach(function(s){var b=m3(new T.SphereGeometry(.085,24,12,0,Math.PI*2,0,Math.PI/2),altin,s*.105,.165,0);b.rotation.z=-s*.55;zil.add(b);zil.add(m3(new T.SphereGeometry(.015,10,8),altin,s*.105-s*.045*.0,.25,0));});
  var kemer=new T.Mesh(new T.TorusGeometry(.12,.012,8,24,Math.PI),altin);kemer.position.set(0,.2,-.01);kemer.castShadow=true;zil.add(kemer);
  zil.add(m3(new T.SphereGeometry(.025,12,8),altin,0,.325,-.01));
  zil.add(m3(new T.BoxGeometry(.012,.07,.012),malz(0x555555,{metalness:.6}),0,.2,.03));
  /* kollar */
  var kol=new T.Group();kol.position.z=.064;S.add(kol);O.sKollar=kol;
  var akrep=new T.Group(),yel=new T.Group(),alarmK=new T.Group();kol.add(akrep);kol.add(yel);kol.add(alarmK);
  var ak=new T.Mesh(new T.BoxGeometry(.022,.075,.006),malz(0x1F3A5F));ak.position.y=.032;akrep.add(ak);
  var yk=new T.Mesh(new T.BoxGeometry(.014,.115,.006),malz(0xE5006A));yk.position.set(0,.052,.004);yel.add(yk);
  var al=new T.Mesh(new T.BoxGeometry(.008,.09,.004),malz(0xFCD638,{emissive:0x5a4a00}));al.position.set(0,.04,-.004);alarmK.add(al);alarmK.visible=false;
  kol.add(new T.Mesh(new T.CylinderGeometry(.014,.014,.014,14).rotateX(Math.PI/2),malz(0x1F3A5F)));
  O.akrep=akrep;O.yelkovan=yel;O.alarmKol=alarmK;
  /* pil */
  var pil=new T.Group();S.add(pil);O.sPil=pil;
  var pg=m3(new T.CylinderGeometry(.028,.028,.13,18),malz(0x2E9E5B,{roughness:.4}));pg.rotation.x=Math.PI/2;pil.add(pg);
  var pu=m3(new T.CylinderGeometry(.029,.029,.03,18),malz(0xc9ced6,{metalness:.6,roughness:.3}));pu.rotation.x=Math.PI/2;pu.position.z=-.05;pil.add(pu);
  var pt=m3(new T.CylinderGeometry(.01,.01,.015,10),malz(0xE8B52A,{metalness:.6}));pt.rotation.x=Math.PI/2;pt.position.z=.072;pil.add(pt);
  saatKur2();
}
function saatGoster(s,d){ // saat ve dakikayı 3B saate işle
  var top=(s%12)+d/60;
  O.akrep.rotation.z=-top/12*Math.PI*2;
  O.yelkovan.rotation.z=-d/60*Math.PI*2;
}
/* parçaların saklandığı yerler ve saatteki yerleri */
var YER={};
function saatKur2(){
  /* sandık üstündeki birleşik saat: dünya konumu */
  O.saatKonum=new T.Vector3(-2.25,.5+.2,.25);
  O.saatYon=.42;
  YER.zil={yer:new T.Vector3(0,0,0)};
  YER.kollar={yer:new T.Vector3(0,0,.064)};
  YER.pil={yer:new T.Vector3(.2,0,0)};
}

/* saklı yazı */
function yaziKur(){
  var t=kanvas(512,200,function(g,w,h){g.font='900 120px sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=14;g.strokeStyle='#3a1206';g.strokeText('Ü ürü!',w/2,h/2+6);g.fillStyle='#FFE14D';g.fillText('Ü ürü!',w/2,h/2+6);});
  var y=new T.Mesh(new T.PlaneGeometry(.95,.37),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
  y.position.set(-1.45,.45,-.35);y.rotation.y=.35;y.visible=false;scene.add(y);O.yazi=y;y.userData.tik='yazi';
}

function isiklarKur(){
  O.hemi=new T.HemisphereLight(0x8fa3ff,0x3a2a20,1.25);scene.add(O.hemi);
  O.ay=new T.DirectionalLight(0x9fb4ff,1.4);O.ay.position.set(-3.8,3.6,-7);O.ay.target.position.set(-1,0,0);scene.add(O.ay);scene.add(O.ay.target);
  O.ay.castShadow=true;O.ay.shadow.mapSize.set(1024,1024);var sc=O.ay.shadow.camera;sc.left=-5;sc.right=5;sc.top=5;sc.bottom=-3;sc.near=1;sc.far=20;O.ay.shadow.bias=-.0008;
  O.dolgu=new T.DirectionalLight(0xffe2c4,.9);O.dolgu.position.set(2,5,7);scene.add(O.dolgu);
  O.dolgu.castShadow=true;O.dolgu.shadow.mapSize.set(1024,1024);var s2=O.dolgu.shadow.camera;s2.left=-6;s2.right=6;s2.top=5;s2.bottom=-3;s2.near=1;s2.far=20;O.dolgu.shadow.bias=-.0008;
}

/* ipucu halkası ve parıltı */
function isaretKur(){
  var halkaT=kanvas(128,128,function(g){g.strokeStyle='#FCD638';g.lineWidth=10;g.beginPath();g.arc(64,64,50,0,7);g.stroke();g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=3;g.beginPath();g.arc(64,64,40,0,7);g.stroke();});
  O.halka=new T.Sprite(new T.SpriteMaterial({map:halkaT,depthTest:false,transparent:true}));O.halka.scale.set(.6,.6,1);O.halka.visible=false;O.halka.renderOrder=10;scene.add(O.halka);
  var pT=kanvas(64,64,function(g){var r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,240,1)');r.addColorStop(.25,'rgba(255,230,120,.8)');r.addColorStop(1,'rgba(255,220,100,0)');g.fillStyle=r;g.fillRect(0,0,64,64);g.fillStyle='#fff';g.fillRect(30,2,4,60);g.fillRect(2,30,60,4);});
  O.parilti=new T.Sprite(new T.SpriteMaterial({map:pT,transparent:true,depthWrite:false}));O.parilti.scale.set(.22,.22,1);scene.add(O.parilti);
}

/* ---------------- ZO ---------------- */
var zo, mixer, AKS={}, aktifAks=null, gozluk=null, gozlukEbeveyn=null, gozlukYer=null;
function zoKur(){
  var L=new T.ObjectLoader();
  zo=L.parse(modelJSON);
  zo.traverse(function(c){if(c.isMesh){c.castShadow=true;c.receiveShadow=true;c.userData.tik='zo';c.frustumCulled=false;}});
  zo.position.set(1.3,0,.6);zo.rotation.y=1.12;zo.scale.setScalar(1.12);
  scene.add(zo);
  mixer=new T.AnimationMixer(zo);
  (zo.animations||[]).forEach(function(a){AKS[a.name]=mixer.clipAction(a);});
  ['esneme','otme','sevinme'].forEach(function(n){if(AKS[n]){AKS[n].setLoop(T.LoopOnce,1);AKS[n].clampWhenFinished=true;}});
  mixer.addEventListener('finished',function(e){if(e.action===AKS.sevinme&&aktifAks===AKS.sevinme)oynat('bekleme',.6);});
  gozluk=zo.getObjectByName('ZO_Gozluk');
  if(gozluk){gozlukEbeveyn=gozluk.parent;gozlukYer={p:gozluk.position.clone(),q:gozluk.quaternion.clone(),s:gozluk.scale.clone()};}
}
function oynat(ad,gecis){var a=AKS[ad];if(!a)return;a.reset();a.enabled=true;a.setEffectiveWeight(1);a.play();if(aktifAks&&aktifAks!==a){aktifAks.crossFadeTo(a,gecis||.4,false);}aktifAks=a;}

/* ---------------- durum ---------------- */
var D;
function sifirla(){
  tw.length=0;
  D={asama:'bul',bulunan:{},kazi:0,tvKapali:false,tvKaydi:false,yastikKalkti:false,resimDuz:false,pilGorundu:false,zilGorundu:false,kollarGorundu:false,govdeGorundu:false,
     takilan:{},deneme:0,alarmS:7,alarmD:30,yildiz:false,bitti:false,g:gezVarsayilan(),c:gezVarsayilan(),kamHedef:null,ilkDokunus:false,bosSure:0};
  /* tv */
  O.tvAcik=true;O.tvFaz=0;O.tv.position.set(O.tvBas.x,0,O.tvBas.z);O.tvIsik.visible=true;
  /* yastık, kumanda, resim */
  O.yastik.position.set(-1.0,.42,-.05);O.yastik.rotation.set(.15,.4,-.1);
  O.kumanda.position.set(.72,.5,.14);O.kumanda.rotation.set(-.12,-.35,.06);
  O.egik.rotation.z=.42;
  /* saat parçaları saklı yerlerinde */
  Object.keys(hayaletler).forEach(function(k){var h=hayaletler[k];if(h.parent)h.parent.remove(h);});hayaletler={};
  var S=O.saat;S.position.set(0,0,0);S.rotation.set(0,0,0);S.scale.setScalar(1);S.visible=true;
  // her parça dünya sahnesine bağımsız yerleştirilir
  [O.sGovde,O.sZil,O.sKollar,O.sPil].forEach(function(p){scene.attach(p);p.visible=false;p.rotation.set(0,0,0);p.scale.setScalar(1);});
  O.sPil.position.set(3.6,.05,-2.05);O.sPil.rotation.set(0,.9,0);O.sPil.scale.setScalar(2.3);
  O.sZil.position.set(-1.62,.44,-2.1);O.sZil.rotation.set(0,.3,0);O.sZil.scale.setScalar(1.15);
  O.sKollar.position.set(.32,2.42,-2.9);O.sKollar.rotation.set(0,0,0);O.sKollar.scale.setScalar(1.4);
  O.sGovde.position.set(-.6,.2,-1.95);O.sGovde.rotation.set(-.3,.2,0);
  O.parilti.position.set(-.6,.56,-1.75);O.parilti.visible=true;
  O.alarmKol.visible=false;saatGoster(11,0);
  /* ışık: gece */
  gunIsigi(0);
  O.gunes.position.y=-1.4;
  /* ZO */
  if(gozluk&&gozlukEbeveyn){gozlukEbeveyn.add(gozluk);gozluk.position.copy(gozlukYer.p);gozluk.quaternion.copy(gozlukYer.q);gozluk.scale.copy(gozlukYer.s);gozluk.visible=true;}
  if(mixer){mixer.stopAllAction();aktifAks=null;oynat('ayakta_uyuma');}
  O.yazi.visible=false;
  /* UI */
  $$('.uz-slot').forEach(function(s){s.classList.remove('uz-dolu','uz-surukle','uz-kullanildi');s.querySelector('.uz-slot-ic').innerHTML='';});
  $('#uzCanta').classList.remove('uz-gizli');
  $('#uzIpucu').classList.remove('uz-gizli');$('#uzIpucu').style.display='';
  $('#uzAlarm').classList.remove('uz-acik');
  $('#uzGbAc').classList.remove('uz-acik');$('#uzGb').classList.remove('uz-acik');
  $('#uzFinal').classList.remove('uz-acik');
  $('#uzSkor').classList.remove('uz-acik');$('#uzSkorAc').classList.remove('uz-acik');
  $('#uzYildiz').classList.remove('uz-tamam');
  $('#uzKontrol').disabled=false;
  gorevEl.classList.remove('uz-gizli');
  balonKapa();
  anaglifAyarla(false);
  kameraAna(true);
  kadranKur();
  gorev('ZO yine televizyonun karşısında uyuyakaldı! Çalar saatin <b>4 parçası</b> odada saklı. Eşyalara dokunup bulalım.');
  sonra(function(){if(D.asama==='bul'&&D.g.zoom===1&&D.g.yaw===0)tost('Odayı sürükleyerek çevirelim, Yaklaş düğmesiyle eşyalara yakından bakalım.');},3500);
}

/* ---------------- ışık geçişi ---------------- */
function gunIsigi(k){
  var c=new T.Color();
  O.gokGun.material.opacity=k;
  O.tepe.material.color.copy(c.setHex(0x3a4a78).lerp(new T.Color(0xffffff),k));
  O.hemi.color.copy(new T.Color(0x8fa3ff).lerp(new T.Color(0xfff1dc),k));
  O.hemi.groundColor.copy(new T.Color(0x3a2a20).lerp(new T.Color(0x6a4a30),k));
  O.hemi.intensity=lerp(1.7,2.1,k);
  O.ay.color.copy(new T.Color(0x9fb4ff).lerp(new T.Color(0xffc988),k));O.ay.intensity=lerp(1.4,3.2,k);
  O.dolgu.intensity=lerp(.9,1.3,k);
  scene.background=new T.Color(0x1a1410).lerp(new T.Color(0x6a4a30),k);
}

/* ---------------- kamera ---------------- */
var KAM={ana:{p:[0.2,2.3,5.9],h:[0,1.0,-.7]}, saat:{p:[-1.5,1.3,1.95],h:[-2.02,.7,.2]}, sabah:{p:[0.9,1.9,4.6],h:[0.4,1.0,-.4]}};
var kamP=new THREE_V(), kamH=new THREE_V(), kamHedef=null;
function THREE_V(){this.x=0;this.y=0;this.z=0;}
function kameraAna(aninda){kameraGit('ana',aninda?0:1.4);}
function kameraGit(ad,sure,son){var k=KAM[ad];var p0={x:kamP.x,y:kamP.y,z:kamP.z},h0={x:kamH.x,y:kamH.y,z:kamH.z};D.kamAd=ad;
  D.g=gezVarsayilan();if(!sure)D.c=gezVarsayilan();
  if(!sure){kamP={x:k.p[0],y:k.p[1],z:k.p[2]};kamH={x:k.h[0],y:k.h[1],z:k.h[2]};if(son)son();return;}
  tween(sure,function(t){var e=yum(t);kamP={x:lerp(p0.x,k.p[0],e),y:lerp(p0.y,k.p[1],e),z:lerp(p0.z,k.p[2],e)};kamH={x:lerp(h0.x,k.h[0],e),y:lerp(h0.y,k.h[1],e),z:lerp(h0.z,k.h[2],e)};},son);}
/* odada gezinme: dönme (yaw, pitch), yakınlaşma (zoom), kaydırma (kx, ky, kz) */
function gezVarsayilan(){return {yaw:0,pitch:0,zoom:1,kx:0,ky:0,kz:0};}
function gezilir(){return !!D&&(D.asama==='bul'||D.asama==='son');}
var GEZ={yawMin:-1.15,yawMax:1.15,pitMin:.02,pitMax:1.15,zMin:.2,zMax:1.12};
function kis(v,a,b){return v<a?a:(v>b?b:v);}
function gezSinirla(g){
  g.yaw=kis(g.yaw,GEZ.yawMin,GEZ.yawMax);g.zoom=kis(g.zoom,GEZ.zMin,GEZ.zMax);
  var tx=kis(kamH.x+g.kx,-4.1,4.1),ty=kis(kamH.y+g.ky,.15,3.4),tz=kis(kamH.z+g.kz,-2.85,4.8);
  g.kx=tx-kamH.x;g.ky=ty-kamH.y;g.kz=tz-kamH.z;
}
function kameraKur(c){
  var ox=kamP.x-kamH.x,oy=kamP.y-kamH.y,oz=kamP.z-kamH.z;var r0=Math.sqrt(ox*ox+oy*oy+oz*oz)||1;
  var yaw=Math.atan2(ox,oz)+c.yaw,pit=kis(Math.asin(oy/r0)+c.pitch,GEZ.pitMin,GEZ.pitMax),r=r0*c.zoom;
  var tx=kamH.x+c.kx,ty=kamH.y+c.ky,tz=kamH.z+c.kz;
  cam.position.set(kis(tx+r*Math.cos(pit)*Math.sin(yaw),-4.35,4.35),kis(ty+r*Math.sin(pit),.3,4.9),kis(tz+r*Math.cos(pit)*Math.cos(yaw),-2.7,6.5));
  cam.lookAt(tx,ty,tz);
}
function kameraUygula(dt){
  if(!D)return;var g=D.g,c=D.c,k=1-Math.exp(-(dt||.016)*9);
  ['yaw','pitch','zoom','kx','ky','kz'].forEach(function(a){c[a]+=(g[a]-c[a])*k;});
  kameraKur(c);
}
/* ekrandaki bir noktanın odadaki karşılığı (yakınlaşma o noktaya doğru olur) */
function noktaBul(n){imlec.set(n.x,n.y);ray.setFromCamera(imlec,cam);var hs=ray.intersectObjects(scene.children,true);
  for(var i=0;i<hs.length;i++){var o=hs[i].object;if(!o.isMesh||!gorunur(o))continue;if(o.material&&o.material.transparent&&!o.userData.tik)continue;if(hs[i].distance<.05)continue;return hs[i].point;}return null;}
function yakinlas(f,n){
  if(!gezilir())return;var g=D.g;var z0=g.zoom,z1=kis(z0*f,GEZ.zMin,GEZ.zMax);if(Math.abs(z1-z0)<1e-4)return;
  if(z1<z0){kameraKur(g);cam.updateMatrixWorld();var p=noktaBul(n||{x:0,y:0});kameraKur(D.c);cam.updateMatrixWorld();if(p){var t=1-z1/z0;var tx=kamH.x+g.kx,ty=kamH.y+g.ky,tz=kamH.z+g.kz;g.kx+=(p.x-tx)*t;g.ky+=(p.y-ty)*t;g.kz+=(p.z-tz)*t;}}
  else if(z0<1){var u=kis((z1-z0)/(1-z0),0,1);g.kx*=1-u;g.ky*=1-u;g.kz*=1-u;}
  else{g.kx=g.ky=g.kz=0;}
  g.zoom=z1;gezSinirla(g);D.bosSure=0;
}
function kaydir(dxPx,dyPx){
  if(!gezilir())return;var g=D.g;kameraKur(g);cam.updateMatrixWorld();var r=cam.position.distanceTo(new T.Vector3(kamH.x+g.kx,kamH.y+g.ky,kamH.z+g.kz));
  var s=r*1.1/(renderer.domElement.clientHeight||600);
  var sag=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),yuk=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1);
  g.kx+=(-sag.x*dxPx+yuk.x*dyPx)*s;g.ky+=(-sag.y*dxPx+yuk.y*dyPx)*s;g.kz+=(-sag.z*dxPx+yuk.z*dyPx)*s;gezSinirla(g);D.bosSure=0;kameraKur(D.c);cam.updateMatrixWorld();
}
function gezSifirla(){if(D)D.g=gezVarsayilan();}

/* ---------------- anaglif ---------------- */
function anaglifAyarla(v){anaglif=v;var b=$('#uzGozluk');b.setAttribute('aria-pressed',v?'true':'false');$('#uzGozlukYazi').textContent=v?'3D gözlüğü çıkar':'3D gözlüğü tak';if(O.yazi)O.yazi.visible=v&&D&&!D.yildiz&&!D.bitti;}

/* ---------------- etkileşim ---------------- */
var ray, imlec;
function ekranNDC(e){var r=renderer.domElement.getBoundingClientRect();return {x:((e.clientX-r.left)/r.width)*2-1,y:-((e.clientY-r.top)/r.height)*2+1};}
function vur(e){var n=ekranNDC(e);imlec.set(n.x,n.y);ray.setFromCamera(imlec,cam);var hs=ray.intersectObjects(scene.children,true);for(var i=0;i<hs.length;i++){var o=hs[i].object;if(!gorunur(o))continue;if(o.userData.tik)return o.userData.tik;if(o.isMesh&&!o.material.transparent)return null;}return null;}
function gorunur(o){while(o){if(!o.visible)return false;o=o.parent;}return true;}
function olaylar(){
  ray=new T.Raycaster();imlec=new T.Vector2();
  var cv=renderer.domElement, bas=null, ptr={}, cimdik=null;
  function ptrSay(){return Object.keys(ptr).length;}
  function ortaNok(){var k=Object.keys(ptr),a=ptr[k[0]],b=ptr[k[1]];return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1};}
  dinle(cv,'pointerdown',function(e){ac();try{kap.focus({preventScroll:true});}catch(_){}
    ptr[e.pointerId]={x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId);}catch(_){}
    if(ptrSay()===2){cimdik=ortaNok();if(bas)bas.sur=true;return;}
    bas={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,sur:false,kay:e.button===2||e.button===1||e.shiftKey};});
  dinle(cv,'contextmenu',function(e){e.preventDefault();});
  dinle(cv,'pointermove',function(e){
    if(ptr[e.pointerId]){ptr[e.pointerId].x=e.clientX;ptr[e.pointerId].y=e.clientY;}
    if(cimdik&&ptrSay()>=2){var o=ortaNok();if(gezilir()){var r=cv.getBoundingClientRect();
        yakinlas(cimdik.d/o.d,{x:((o.x-r.left)/r.width)*2-1,y:-((o.y-r.top)/r.height)*2+1});kaydir(o.x-cimdik.x,o.y-cimdik.y);}
      cimdik=o;return;}
    if(bas){var dx=e.clientX-bas.lx,dy=e.clientY-bas.ly;bas.lx=e.clientX;bas.ly=e.clientY;
      if(Math.abs(e.clientX-bas.x)+Math.abs(e.clientY-bas.y)>8)bas.sur=true;
      if(bas.sur&&gezilir()){if(bas.kay)kaydir(dx,dy);else{var w=cv.clientWidth||800;D.g.yaw-=dx/w*2.4;D.g.pitch+=dy/w*1.6;D.g.pitch=kis(D.g.pitch,-.25,.9);gezSinirla(D.g);D.bosSure=0;}}}
    else{var t=vur(e);cv.style.cursor=t&&tiklanabilir(t)?'pointer':(gezilir()?'grab':'default');}
  });
  function birak(e,iptal){delete ptr[e.pointerId];if(ptrSay()<2)cimdik=null;
    if(!bas||ptrSay()>0){if(ptrSay()===0)bas=null;return;}var s=bas.sur;bas=null;if(s||iptal)return;var t=vur(e);if(t)tikla(t,e);}
  dinle(cv,'pointerup',function(e){birak(e,false);});
  dinle(cv,'pointercancel',function(e){birak(e,true);});
  dinle(cv,'wheel',function(e){if(!gezilir())return;e.preventDefault();var n=ekranNDC(e);var dy=e.deltaMode===1?e.deltaY*33:e.deltaY;yakinlas(Math.exp(kis(dy,-600,600)*.0012),n);},{passive:false});
  dinle(kap,'keydown',function(e){if(!gezilir())return;var k=e.key,h=40;
    if(k==='ArrowLeft'||k==='a'||k==='A')kaydir(h,0);else if(k==='ArrowRight'||k==='d'||k==='D')kaydir(-h,0);
    else if(k==='ArrowUp'||k==='w'||k==='W')yakinlas(1/1.12);else if(k==='ArrowDown'||k==='s'||k==='S')yakinlas(1.12);
    else if(k==='+'||k==='=')yakinlas(1/1.2);else if(k==='-')yakinlas(1.2);else return;e.preventDefault();});
  dinle($('#uzYaklas'),'click',function(){ac();SES.dokun();yakinlas(1/1.35);});
  dinle($('#uzUzaklas'),'click',function(){ac();SES.dokun();yakinlas(1.35);});
  dinle($('#uzDon'),'click',function(){ac();SES.dokun();gezSifirla();});
  dinle($('#uzGozluk'),'click',function(){ac();SES.dokun();anaglifAyarla(!anaglif);if(anaglif&&!D.yildiz&&!D.bitti)tost('3D gözlük takıldı. Odada saklı bir yazı var, bulalım!');});
  dinle($('#uzIpucu'),'click',function(){ac();ipucu();});
  dinle($('#uzYardim'),'click',function(){$('#uzNasil').classList.add('uz-acik');});
  dinle($('#uzNasilKapat'),'click',function(){$('#uzNasil').classList.remove('uz-acik');});
  dinle($('#uzNasil'),'click',function(e){if(e.target===$('#uzNasil'))$('#uzNasil').classList.remove('uz-acik');});
  dinle($('#uzKontrol'),'click',kontrol);
  dinle($('#uzGbAc'),'click',function(){$('#uzGb').classList.add('uz-acik');});
  dinle($('#uzGbKapat'),'click',function(){$('#uzGb').classList.remove('uz-acik');});
  dinle($('#uzTekrar'),'click',function(){ac();sifirla();});
  dinle($('#uzSkorKapat'),'click',function(){$('#uzSkor').classList.remove('uz-acik');$('#uzSkorAc').classList.add('uz-acik');});
  dinle($('#uzSkorAc'),'click',function(){$('#uzSkorAc').classList.remove('uz-acik');skorAc(true);});
  surukleKur();
}
function tiklanabilir(t){
  if(t==='yazi')return true;
  if(D.asama!=='bul')return t==='zo';
  return true;
}
function tikla(t,e){
  D.bosSure=0;
  if(t==='yazi'){yildizBul();return;}
  if(t==='zo'){zoDokun();return;}
  if(D.asama!=='bul')return;
  O.halka.visible=false;
  if(t==='kumanda')kumandaKullan();
  else if(t==='tv')tvDokun();
  else if(t==='yastik')yastikKaldir();
  else if(t==='resim')resimDuzelt();
  else if(t==='saman')samanEsele();
  else if(t==='p-pil')parcaAl('pil');
  else if(t==='p-zil')parcaAl('zil');
  else if(t==='p-kollar')parcaAl('kollar');
  else if(t==='p-govde')parcaAl('govde');
}
function zoDokun(){
  if(D.asama==='sabah'||D.bitti){return;}
  SES.dokun();balonGoster(['Hrrr... mışıl mışıl...','Zzz... beş dakika daha...','Horul horul...'][Math.floor(Math.random()*3)],true,2000);
}

/* bul aşaması */
function kumandaKullan(){
  if(D.tvKapali){tost('Televizyon zaten kapalı.');return;}
  SES.dokun();D.tvKapali=true;
  var K=O.kumanda;var p0=K.position.clone(),r0=K.rotation.clone();
  tween(.5,function(k){var e=yum(k);K.position.y=p0.y+e*.25;K.rotation.y=r0.y+e*.55;K.rotation.x=r0.x-e*.25;},function(){
    SES.tv();O.tvAcik=false;O.tvFaz=0;
    tween(.6,function(k){O.tvFaz=k;O.tvIsik.intensity=6*(1-k);},function(){O.tvIsik.visible=false;});
    tween(.5,function(k){var e=yum(k);K.position.y=p0.y+.25*(1-e);K.rotation.y=r0.y+.55*(1-e);K.rotation.x=r0.x-.25*(1-e);},null,.6);
    gorev('Televizyonu kapattık. Şimdi <b>televizyonun arkasına</b> bakalım.');
  });
}
function tvDokun(){
  if(!D.tvKapali){SES.yanlis();gorev('Televizyon açıkken arkasına bakamayız. Önce <b>kumandayı</b> bulup kapatalım.');return;}
  if(D.tvKaydi)return;
  D.tvKaydi=true;SES.kaydir();
  var x0=O.tv.position.x,z0=O.tv.position.z;
  tween(.9,function(k){var e=yum(k);O.tv.position.x=x0-e*1.0;O.tv.position.z=z0-e*.25;},function(){parcaGoster('pil');gorev('Televizyonun arkasında bir şey var! <b>Pile</b> dokunalım.');});
}
function yastikKaldir(){
  if(D.yastikKalkti)return;D.yastikKalkti=true;SES.dokun();
  var Y=O.yastik,p0=Y.position.clone(),r0=Y.rotation.clone();
  tween(.8,function(k){var e=geri(k);Y.position.set(p0.x-e*.42,p0.y+Math.sin(k*Math.PI)*.4+e*.12,p0.z-e*.22);Y.rotation.z=r0.z+e*1.1;Y.rotation.x=r0.x-e*.5;},function(){parcaGoster('zil');gorev('Yastığın altından bir şey çıktı! <b>Zile</b> dokunalım.');});
}
function resimDuzelt(){
  if(D.resimDuz)return;D.resimDuz=true;SES.dokun();
  tween(.6,function(k){O.egik.rotation.z=.42*(1-geri(k));},function(){
    parcaGoster('kollar');var K=O.sKollar;var y0=K.position.y;SES.kaydir();
    tween(.9,function(k){var e=k*k;K.position.y=lerp(y0,.62,e);K.position.z=lerp(-2.9,-2.25,e);K.rotation.x=-e*1.45;K.rotation.z=e*1.2;},function(){SES.oturdu();gorev('Resmin arkasından bir şey düştü! <b>Akrep ile yelkovana</b> dokunalım.');});
  });
}
function samanEsele(){
  if(D.govdeGorundu)return;
  D.kazi++;SES.saman();samanPatlat();
  var Y=O.samanTepe;tween(.25,function(k){var s=1+Math.sin(k*Math.PI)*.05;Y.scale.set(1.36*s,.36/s,.62*s);});
  if(D.kazi<3){gorev(D.kazi===1?'Samanın içinde bir şey parlıyor. <b>Eşelemeye devam edelim.</b>':'Biraz daha eşeleyelim!');return;}
  parcaGoster('govde');O.parilti.visible=false;var G=O.sGovde;var y0=G.position.y;
  tween(.8,function(k){G.position.y=lerp(y0,.68,geri(k));G.rotation.x=lerp(-.3,0,k);},function(){gorev('Samanın içinden saatin <b>gövdesi</b> çıktı! Ona dokunalım.');});
}
var cop=[];
function samanPatlat(){
  var g=new T.BoxGeometry(.012,.012,.16);var m=malz(0xE3B65E);var mer=new T.Vector3(-.6+rnd(-.2,.2),.5,-1.9);
  for(var i=0;i<16;i++){(function(){var b=new T.Mesh(g,m);b.position.copy(mer);scene.add(b);var v=new T.Vector3(rnd(-1,1),rnd(1.5,2.6),rnd(-.4,1));var r=new T.Vector3(rnd(-8,8),rnd(-8,8),rnd(-8,8));
    tween(.8,function(k){var t=k*.8;b.position.set(mer.x+v.x*t,mer.y+v.y*t-4.9*t*t,mer.z+v.z*t);b.rotation.set(r.x*t,r.y*t,r.z*t);},function(){scene.remove(b);});})();}
}
var PARCA_NES={pil:function(){return O.sPil;},zil:function(){return O.sZil;},kollar:function(){return O.sKollar;},govde:function(){return O.sGovde;}};
function parcaGoster(ad){var p=PARCA_NES[ad]();p.visible=true;if(!p.userData.vurus){var vs=new T.Mesh(new T.SphereGeometry(ad==='pil'?.09:.2,12,8),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));if(ad==='zil')vs.position.y=.2;p.add(vs);p.userData.vurus=vs;}p.userData.vurus.visible=true;D[ad+'Gorundu']=true;tiklanir(p,'p-'+ad);
  var s0=p.scale.x;tween(.4,function(k){p.scale.setScalar(s0*(.3+.7*geri(k)));},function(){if(D.asama==='bul'&&!D.bulunan[ad]){var v=new T.Vector3();p.getWorldPosition(v);O.halka.position.copy(v);O.halka.visible=true;O.halkaZ=0;}},ad==='kollar'?.9:0);}
function parcaAl(ad){
  if(D.bulunan[ad])return;D.bulunan[ad]=true;SES.bul();
  var p=PARCA_NES[ad]();p.traverse(function(c){if(c.isMesh)delete c.userData.tik;});if(p.userData.vurus)p.userData.vurus.visible=false;
  var p0=p.position.clone(),s0=p.scale.x;
  /* kameraya doğru uçup küçülür */
  var hedef=new T.Vector3(0,-.55,-2.2).applyMatrix4(cam.matrixWorld);
  tween(.7,function(k){var e=yum(k);p.position.lerpVectors(p0,hedef,e);p.position.y+=Math.sin(k*Math.PI)*.4;p.scale.setScalar(s0*(1-e*.8));p.rotation.y+=.15;},function(){p.visible=false;p.scale.setScalar(s0);slotDoldur(ad);});
  var say=Object.keys(D.bulunan).length;
  var msj={pil:'Pili bulduk! Saat pille çalışacak.',zil:'Zili bulduk! Alarm çalınca bu ziller çın çın öter.',kollar:'Akrep ile yelkovanı bulduk! Kısa kol akrep, uzun kol yelkovan.',govde:'Saatin gövdesini bulduk!'}[ad];
  tost(msj);
  if(say<4){sonra(function(){if(D.asama==='bul')gorev('Harika! <b>'+say+' / 4</b> parça bulundu. Kalan parçaları arayalım.');},700);}
  else sonra(birlestirBasla,1500);
}
function slotDoldur(ad){var s=ROOT.querySelector('.uz-slot[data-parca="'+ad+'"]');s.classList.add('uz-dolu');s.querySelector('.uz-slot-ic').innerHTML=IKON[ad];}

/* ipucu */
function siradaki(){
  if(!D.bulunan.pil){if(!D.tvKapali)return {n:O.kumanda,m:'Televizyon hâlâ açık. Önce <b>kumandayı</b> bulup kapatalım.'};if(!D.tvKaydi)return {n:O.tv,m:'Televizyonun <b>arkasına</b> bakalım. Televizyona dokunalım.'};return {n:O.sPil,m:'<b>Pil</b> televizyonun arkasında. Ona dokunalım.'};}
  if(!D.bulunan.zil){if(!D.yastikKalkti)return {n:O.yastik,m:'<b>Yastığın altına</b> baktık mı?'};return {n:O.sZil,m:'<b>Zil</b> yatağın üstünde. Ona dokunalım.'};}
  if(!D.bulunan.kollar){if(!D.resimDuz)return {n:O.egik,m:'Duvardaki resimlerden biri <b>eğik</b> duruyor. Onu düzeltelim.'};return {n:O.sKollar,m:'<b>Akrep ile yelkovan</b> yatağa düştü. Onlara dokunalım.'};}
  if(!D.bulunan.govde){if(!D.govdeGorundu)return {n:O.parilti,m:'Samanın içinde bir şey parlıyor. <b>Samana</b> dokunup eşeleyelim.'};return {n:O.sGovde,m:'Saatin <b>gövdesine</b> dokunalım.'};}
  return null;
}
function ipucu(){if(D.asama!=='bul')return;var s=siradaki();if(!s)return;SES.dokun();gorev(s.m);var p=new T.Vector3();s.n.getWorldPosition(p);if(s.n===O.tv)p.y+=.9;if(s.n===O.yastik)p.y+=.05;O.halka.position.copy(p);O.halka.visible=true;O.halkaZ=0;}

/* ---------------- birleştirme ---------------- */
var hayaletler={};
function birlestirBasla(){
  D.asama='birlestir';O.halka.visible=false;
  $('#uzIpucu').style.display='none';
  gorev('Bütün parçaları bulduk! Şimdi saati <b>sandığın üstünde</b> birleştirelim.');
  /* gövde sandığa yerleşir */
  var G=O.sGovde,S=O.saat;S.position.copy(O.saatKonum);S.rotation.set(0,O.saatYon,0);S.updateMatrixWorld();
  G.visible=true;G.scale.setScalar(1);S.add(G);G.position.set(0,0,0);G.rotation.set(0,0,0);
  ROOT.querySelector('.uz-slot[data-parca="govde"]').classList.add('uz-kullanildi');
  kameraGit('saat',1.6,function(){
    /* hayaletler */
    ['zil','kollar','pil'].forEach(function(ad){
      var src=PARCA_NES[ad]();var h=src.clone();h.traverse(function(c){if(c.isMesh){c.material=new T.MeshBasicMaterial({color:0xFCD638,transparent:true,opacity:.45,depthWrite:false});c.castShadow=false;delete c.userData.tik;}});
      h.visible=true;h.scale.setScalar(1);h.rotation.set(0,0,0);
      S.add(h);h.position.copy(YER[ad].yer);if(ad==='pil')h.position.set(.2,0,0);hayaletler[ad]=h;});
    ['zil','kollar','pil'].forEach(function(ad){ROOT.querySelector('.uz-slot[data-parca="'+ad+'"]').classList.add('uz-surukle');});
    gorev('Parçaları saatin üstündeki <b>sarı parlayan yerlere</b> sürükleyelim.');
  });
}
function hayaletEkran(ad){var v=new T.Vector3();hayaletler[ad].getWorldPosition(v);if(ad==='zil')v.y+=.2;v.project(cam);var r=kap.getBoundingClientRect();var px=(v.x+1)/2*r.width,py=(1-v.y)/2*r.height;return {x:(px-r.width/2)/SCL+640,y:(py-r.height/2)/SCL+360};}
function stageNokta(e){var r=kap.getBoundingClientRect();return {x:(e.clientX-r.left-r.width/2)/SCL+640,y:(e.clientY-r.top-r.height/2)/SCL+360};}
function surukleKur(){
  var hay=null,ad=null;
  $$('.uz-slot').forEach(function(sl){
    dinle(sl,'pointerdown',function(e){if(D.asama!=='birlestir'||!sl.classList.contains('uz-surukle'))return;ac();e.preventDefault();ad=sl.getAttribute('data-parca');
      hay=document.createElement('div');hay.className='uz-hayalet';hay.innerHTML=IKON[ad];stage.appendChild(hay);var p=stageNokta(e);hay.style.left=p.x+'px';hay.style.top=p.y+'px';SES.dokun();
      try{sl.setPointerCapture(e.pointerId);}catch(_){}});
    dinle(sl,'pointermove',function(e){if(!hay)return;var p=stageNokta(e);hay.style.left=p.x+'px';hay.style.top=p.y+'px';});
    function birak(e){if(!hay)return;var p=stageNokta(e);stage.removeChild(hay);hay=null;
      var enY=null,enD=1e9;Object.keys(hayaletler).forEach(function(k){if(D.takilan[k])return;var q=hayaletEkran(k);var d=Math.hypot(q.x-p.x,q.y-p.y);if(d<enD){enD=d;enY=k;}});
      if(enY&&enD<110){if(enY===ad){parcaTak(ad);sl.classList.remove('uz-surukle');sl.classList.add('uz-kullanildi');}else{SES.yanlis();sl.classList.add('uz-sallan');sonra(function(){sl.classList.remove('uz-sallan');},450);gorev('Bu parça oraya uymadı. <b>'+PARCA_AD[ad]+'</b> için başka bir yer deneyelim.');}}
    }
    dinle(sl,'pointerup',birak);dinle(sl,'pointercancel',function(){if(hay){stage.removeChild(hay);hay=null;}});
  });
}
function parcaTak(ad){
  D.takilan[ad]=true;SES.oturdu();
  var h=hayaletler[ad];h.visible=false;
  var p=PARCA_NES[ad]();var S=O.saat;S.add(p);p.visible=true;p.scale.setScalar(1);p.rotation.set(0,0,0);
  var hedef=h.position.clone();var bas=hedef.clone().add(new T.Vector3(0,.25,.15));
  if(ad==='pil'){p.rotation.set(0,0,0);}
  tween(.45,function(k){var e=yum(k);p.position.lerpVectors(bas,hedef,e);},function(){SES.oturdu();});
  if(ad==='kollar')saatGoster(11,0);
  var kalan=['zil','kollar','pil'].filter(function(k){return !D.takilan[k];}).length;
  if(kalan>0)gorev({zil:'Zil yerine oturdu!',kollar:'Akrep ile yelkovan yerine oturdu!',pil:'Pil yerine takıldı!'}[ad]+' Kalan <b>'+kalan+'</b> parçayı da takalım.');
  else{sonra(function(){SES.zil(.6);tost('Saat çalışıyor! Şimdi saat gece 11.00.');gorev('Saat hazır! Bilge Horoz\'un notunu okuyup <b>alarmı kuralım</b>.');sonra(alarmBasla,1200);},500);}
}

/* ---------------- alarm ---------------- */
var kadranEl=$('#uzKadran');
function kadranKur(){
  var svg='<circle cx="150" cy="150" r="140" fill="#E5412B"/><circle cx="150" cy="150" r="126" fill="#fffdf6"/>';
  for(var i=0;i<60;i++){var a=i/60*Math.PI*2,r1=i%5?116:108;svg+='<line x1="'+(150+Math.sin(a)*r1).toFixed(1)+'" y1="'+(150-Math.cos(a)*r1).toFixed(1)+'" x2="'+(150+Math.sin(a)*122).toFixed(1)+'" y2="'+(150-Math.cos(a)*122).toFixed(1)+'" stroke="#1F3A5F" stroke-width="'+(i%5?1.5:3.5)+'"/>';}
  for(i=1;i<=12;i++){var b=i/12*Math.PI*2;svg+='<text x="'+(150+Math.sin(b)*90).toFixed(1)+'" y="'+(150-Math.cos(b)*90+9).toFixed(1)+'" text-anchor="middle" font-size="27" font-weight="800" fill="#1F3A5F" font-family="sans-serif">'+i+'</text>';}
  svg+='<g class="el" data-el="akrep"><line x1="150" y1="150" x2="150" y2="62" stroke="transparent" stroke-width="40"/><line class="gor" x1="150" y1="160" x2="150" y2="82" stroke="#1F3A5F" stroke-width="11" stroke-linecap="round"/></g>';
  svg+='<g class="el" data-el="yelkovan"><line x1="150" y1="150" x2="150" y2="30" stroke="transparent" stroke-width="34"/><line class="gor" x1="150" y1="165" x2="150" y2="40" stroke="#E5006A" stroke-width="6" stroke-linecap="round"/></g>';
  svg+='<circle cx="150" cy="150" r="9" fill="#1F3A5F"/>';
  kadranEl.innerHTML=svg;
  if(!kadranEl.__kuruldu){kadranEl.__kuruldu=true;kadranOlay();}
  D.alarmS=7;D.alarmD=30;kadranCiz();
}
function kadranCiz(){
  var ak=kadranEl.querySelector('[data-el="akrep"]'),yk=kadranEl.querySelector('[data-el="yelkovan"]');
  var aA=((D.alarmS%12)+D.alarmD/60)*30,yA=D.alarmD*6;
  ak.setAttribute('transform','rotate('+aA+' 150 150)');yk.setAttribute('transform','rotate('+yA+' 150 150)');
}
function kadranOlay(){
  var tut=null;
  function aci(e){var r=kadranEl.getBoundingClientRect();var x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2);var a=Math.atan2(x,-y)*180/Math.PI;return (a+360)%360;}
  function farkAci(a,b){var d=Math.abs(a-b)%360;return d>180?360-d:d;}
  dinle(kadranEl,'pointerdown',function(e){if(D.asama!=='alarm'||D.alarmKilit)return;
    var r=kadranEl.getBoundingClientRect();var x=(e.clientX-(r.left+r.width/2))/r.width*300,y=(e.clientY-(r.top+r.height/2))/r.height*300;var uz=Math.hypot(x,y);if(uz>140)return;
    var a=aci(e),aA=((D.alarmS%12)+D.alarmD/60)*30,yA=D.alarmD*6;var dA=farkAci(a,aA),dY=farkAci(a,yA);
    if(uz>80)tut=dY<40?'yelkovan':(dA<30?'akrep':'yelkovan');else tut=dA<=dY+10?'akrep':'yelkovan';
    ac();e.preventDefault();try{kadranEl.setPointerCapture(e.pointerId);}catch(_){}});
  dinle(kadranEl,'pointermove',function(e){if(!tut)return;var a=aci(e);
    if(tut==='yelkovan'){var d=Math.round(a/30)*5%60;if(d!==D.alarmD){D.alarmD=d;ton(900,.03,'square',.04);}}
    else{var s=Math.round(a/30-D.alarmD/60);s=((s%12)+12)%12;if(s===0)s=12;if(s!==D.alarmS){D.alarmS=s;ton(600,.04,'square',.05);}}
    kadranCiz();});
  function birak(){tut=null;}
  dinle(kadranEl,'pointerup',birak);dinle(kadranEl,'pointercancel',birak);
}
function alarmBasla(){
  D.asama='alarm';D.alarmKilit=false;
  $('#uzCanta').classList.add('uz-gizli');
  $('#uzAlarm').classList.add('uz-acik');
  gorev('Kolları sürükleyerek alarmı ZO\'nun <b>ötmesi gereken</b> saate kuralım.');
}
function kontrol(){
  if(D.asama!=='alarm'||D.alarmKilit)return;ac();
  var s=D.alarmS,d=D.alarmD;
  if(s===6&&d===0){D.alarmKilit=true;SES.bitti();$('#uzGbAc').classList.remove('uz-acik');$('#uzGb').classList.remove('uz-acik');
    gorev('Harika! Alarmı <b>6.00</b>\'ya kurduk. 6.30\'dan yarım saat önce.');
    O.alarmKol.visible=true;O.alarmKol.rotation.z=-6/12*Math.PI*2;
    sonra(sabahBasla,1600);return;}
  D.deneme++;SES.yanlis();
  var ac2=$('#uzAlarm');ac2.classList.add('uz-sallan');sonra(function(){ac2.classList.remove('uz-sallan');},450);
  var acik;
  if(s===6&&d===30)acik='Saati <b>6.30</b>\'a kurdun. 6.30 güneşin doğduğu saat. ZO güneş doğmadan <b>yarım saat önce</b> ötmeli: 6.30\'dan 30 dakika geriye gidelim.';
  else if(s===7&&d===0)acik='Saati <b>7.00</b>\'ye kurdun. Yarım saat önce demek, 6.30\'dan <b>geriye</b> gitmek demek. 7.00 güneş doğduktan sonra olur.';
  else if(d===30)acik='Yelkovan 6\'yı gösterirse saat buçuk olur. Yarım saat önce dakika <b>30</b>\'dan <b>00</b>\'a iner. Yelkovan 12\'yi göstermeli.';
  else acik='Yarım saat 30 dakikadır. 6.30\'dan 30 dakika geriye gidince saat <b>6.00</b> olur. Akrep 6\'yı, yelkovan 12\'yi göstermeli.';
  $('#uzGbGovde').innerHTML=acik;
  if(D.deneme>=2){D.alarmKilit=true;gorev('Doğrusu <b>6.00</b>: akrep 6\'yı, yelkovan 12\'yi gösterir. Kolları birlikte çevirelim.');
    sonra(function(){$('#uzGbAc').classList.add('uz-acik');},1000);
    var s0=D.alarmS,d0=D.alarmD;var a0=((s0%12)+d0/60)*30,y0=d0*6;var y1=360,a1=180;if(y0>180)y1=360;else y1=0;
    tween(1.4,function(k){var e=yum(k);var ya=lerp(y0,y1,e),aa=lerp(a0,a1,e);kadranEl.querySelector('[data-el="akrep"]').setAttribute('transform','rotate('+aa+' 150 150)');kadranEl.querySelector('[data-el="yelkovan"]').setAttribute('transform','rotate('+ya+' 150 150)');},function(){D.alarmS=6;D.alarmD=0;kadranCiz();O.alarmKol.visible=true;O.alarmKol.rotation.z=-Math.PI;sonra(sabahBasla,1800);},.6);
  }else{gorev('Olmadı, bir daha deneyelim. Notu dikkatle okuyalım.');sonra(function(){$('#uzGbAc').classList.add('uz-acik');},1000);}
}

/* ---------------- sabah ---------------- */
function sabahBasla(){
  D.asama='sabah';
  $('#uzAlarm').classList.remove('uz-acik');$('#uzGbAc').classList.remove('uz-acik');$('#uzGb').classList.remove('uz-acik');
  gorev('Gece geçiyor...');
  kameraGit('ana',1.4);
  /* saat 23.00 → 06.00 */
  sonra(function(){
    tween(5,function(k){var dk=k*7*60;var s=(23+Math.floor(dk/60))%24,d=dk%60;saatGoster(s,d);gunIsigi(Math.max(0,(k-.45)/.55));O.gunes.position.y=lerp(-1.4,1.55,Math.max(0,(k-.35)/.65));},function(){
      saatGoster(6,0);gunIsigi(1);
      gorev('Saat <b>6.00</b>! Alarm çın çın çalıyor.');
      SES.zil(2.2);
      var S=O.saat,x0=S.position.x;tween(2.2,function(k){S.position.x=x0+Math.sin(k*90)*.012*(1-k*.3);S.rotation.z=Math.sin(k*70)*.06;},function(){S.position.x=x0;S.rotation.z=0;});
      sonra(function(){oynat('esneme',.5);gorev('ZO uyanıyor ve geriniyor...');kameraGit('sabah',1.6);},900);
      sonra(gozlukCikar,3500);
      sonra(function(){oynat('otme',.4);SES.horoz();var p=zoBasEkran();balonGoster('Ü ürü üüü!',false,2400,p);gorev('ZO güneş doğmadan <b>öttü</b>! Kümes zamanında uyandı.');},5200);
      sonra(function(){oynat('sevinme',.4);bitir();},7700);
    });
  },1500);
}
function gozlukCikar(){
  if(!gozluk)return;gorev('ZO <b>3D gözlüğünü</b> çıkardı.');
  scene.attach(gozluk);var p0=gozluk.position.clone(),q0=gozluk.quaternion.clone();
  var hedef=new T.Vector3(-.05,.68,-1.3);var q1=new T.Quaternion().setFromEuler(new T.Euler(-.45,.35,.1));
  tween(1.2,function(k){var e=yum(k);gozluk.position.lerpVectors(p0,hedef,e);gozluk.position.y+=Math.sin(k*Math.PI)*.5;gozluk.quaternion.slerpQuaternions(q0,q1,e);gozluk.scale.copy(gozlukYer.s).multiplyScalar(1+e*.7);});
}
function zoBasEkran(){var b=zo.getObjectByName('bas');var v=new T.Vector3();if(b)b.getWorldPosition(v);else v.set(1.3,1.2,.6);v.y+=.35;v.project(cam);var r=kap.getBoundingClientRect();return {x:((v.x+1)/2*r.width-r.width/2)/SCL+640,y:((1-v.y)/2*r.height-r.height/2)/SCL+360};}
var balonId=null;
function balonGoster(m,kucuk,sure,p){p=p||zoBasEkran();balon.textContent=m;balon.classList.toggle('uz-kucuk',!!kucuk);balon.style.left=Math.max(140,Math.min(1140,p.x))+'px';balon.style.top=Math.max(150,p.y)+'px';balon.classList.add('uz-acik');if(balonId)clearTimeout(balonId);balonId=sonra(balonKapa,sure||2000);}
function balonKapa(){balon.classList.remove('uz-acik');}

/* ---------------- bitiş ---------------- */
function bitir(){
  D.bitti=true;D.asama='son';anaglifAyarla(anaglif);
  sonra(function(){SES.bitti();gorevEl.classList.add('uz-gizli');$('#uzFinal').classList.add('uz-acik');},1200);
}
function skorAc(tekrar){
  var p=3+(D.yildiz?2:0),top=5;var el=$('#uzSkor');
  var renk=p===top?'#2FB65A':(p/top>=.5?'#0DBFC7':'#F5B700');var msj=p===top?'Doğru cevap!':(p/top>=.5?'Güzel iş, az kaldı!':(p>0?'İyi deneme!':'Henüz doğru cevap yok.'));
  el.style.setProperty('--uz-skr',renk);$('#uzSkorMesaj').textContent=msj;
  $('#uzSkorDetay').innerHTML='Oyunu bitirdin: 3<br>Yıldız görevi: '+(D.yildiz?'2':'0 (3D gözlükle saklı yazıyı bulamadık)');
  el.classList.add('uz-acik');$('#uzSkorAc').classList.remove('uz-acik');
  var halka=$('#uzHalka');halka.style.transition='none';halka.style.strokeDashoffset='282.7';void halka.getBoundingClientRect();halka.style.transition='';
  sonra(function(){halka.style.strokeDashoffset=String(282.7*(1-p/top));},60);
  var sayi=$('#uzSkorSayi');var i=0;sayi.textContent='0';
  (function art(){if(i>=p)return;i++;sayi.textContent=String(i);sonra(art,180);})();
}
function yildizBul(){
  if(D.yildiz||!anaglif)return;D.yildiz=true;SES.yildiz();O.yazi.visible=false;
  $('#uzYildiz').classList.add('uz-tamam');tost('Yıldız görevi tamam! Saklı yazıyı bulduk: Ü ürü!',true);
}

/* ---------------- döngü ---------------- */
var gorunurMu=true, rafId=0, onceki=0, sureT=0, gezAcik=null, gezPanel=$('#uzGez');
function dongu(){
  rafId=requestAnimationFrame(function kare(now){
    if(!CANLI)return;rafId=requestAnimationFrame(kare);
    if(!gorunurMu){onceki=now;return;}
    var dt=Math.min(.05,(now-(onceki||now))/1000);onceki=now;sureT+=dt;
    twGuncelle(now);
    if(mixer)mixer.update(dt);
    if(O.tvAcik){O.tvFaz+=dt;if(Math.floor(sureT*10)!==Math.floor((sureT-dt)*10)){tvCiz(sureT);O.tvIsik.intensity=5+Math.sin(sureT*13)*1.2+Math.random()*.8;}}
    else if(O.tvFaz<1.05){tvCiz(sureT);}
    if(O.parilti.visible){var s=.16+Math.abs(Math.sin(sureT*3))*.12;O.parilti.scale.set(s,s,1);O.parilti.material.rotation=sureT;}
    if(O.halka.visible){O.halkaZ+=dt;var hs=.55+Math.sin(sureT*6)*.06;O.halka.scale.set(hs,hs,1);if(O.halkaZ>5)O.halka.visible=false;}
    if(O.yazi.visible){O.yazi.material.opacity=.75+Math.sin(sureT*3)*.25;}
    /* bulunmamış parçalar hafifçe parlar */
    ['pil','zil','kollar','govde'].forEach(function(ad){var p=PARCA_NES[ad]();if(D.asama==='bul'&&p.visible&&!D.bulunan[ad]){p.rotation.y+=dt*.8;}});
    if(D.asama==='birlestir'){Object.keys(hayaletler).forEach(function(k){var h=hayaletler[k];if(h.visible)h.traverse(function(c){if(c.isMesh)c.material.opacity=.3+Math.abs(Math.sin(sureT*3))*.35;});});}
    /* boşta kalınca kendiliğinden ipucu */
    if(D.asama==='bul'){D.bosSure+=dt;if(D.bosSure>25){D.bosSure=0;ipucu();}}
    kameraUygula(dt);
    var gz=gezilir();if(gz!==gezAcik){gezAcik=gz;gezPanel.classList.toggle('uz-acik',gz);}
    if(anaglif){stereo.update(cam);renderer.setRenderTarget(rtL);renderer.clear();renderer.render(scene,stereo.cameraL);renderer.setRenderTarget(rtR);renderer.clear();renderer.render(scene,stereo.cameraR);renderer.setRenderTarget(null);renderer.render(anaSahne,anaKamera);}
    else renderer.render(scene,cam);
  });
  temizle.push(function(){cancelAnimationFrame(rafId);});
}
function gorunurlukIzle(){
  if(window.IntersectionObserver){var io=new IntersectionObserver(function(es){es.forEach(function(e){gorunurMu=e.isIntersecting&&e.intersectionRatio>=.3;});},{threshold:[0,.3,.6]});io.observe(kap);temizle.push(function(){io.disconnect();});}
  dinle(document,'visibilitychange',function(){if(document.hidden)gorunurMu=false;});
}

/* Derslig olayları */
if(BLK&&BLK.on){var sif=function(){if(renderer)sifirla();};try{BLK.on('reset',sif);temizle.push(function(){try{BLK.off&&BLK.off('reset',sif);}catch(e){}});}catch(e){}}
})();
