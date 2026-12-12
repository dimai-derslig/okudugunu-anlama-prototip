(function(){
  // Same-DOM remount reads the host's latest typed state; previousState is only its opening snapshot.
  function oncekiKaydiOku(B) {
    if (!B) return null;
    try {
      var raw=typeof B.getCurrentState==='function' ? B.getCurrentState() : B.previousState;
      if (!raw || typeof raw!=='object') return null;
      var copy=JSON.parse(JSON.stringify(raw));delete copy.__dhb;return copy;
    } catch (_) { return null; }
  }




/* ════════════════════════════════════════════════════════════
   İÇERİK - YALNIZCA BU BLOĞU DÜZENLE
   ------------------------------------------------------------
   - baslik : tarayıcı sekme başlığı.
   - yonerge: üstteki görev cümlesi (BOLD). Cümleyi nokta ile bitir.
   - ciftler: her satır bir eşleşme → sol ↔ sag.
              • Doğru eşleşme aynı satırdakidir.
              • Sıra ekranda otomatik karışır.
              • İdeal 4-6 çift; metinleri kısa tut (sığması için).
              • En az 2 çift gerekir.
   - cikarimNotu: (isteğe bağlı) geri bildirim tostunun sonuna
              eklenen çıkarım/özet cümlesi.
   - ciftler[].aciklama: (isteğe bağlı) çözüm ekranında o eşleşme
              çözülürken altta görünen kısa açıklama.
   - cozumSonu: (isteğe bağlı) çözüm ekranı kapanış cümlesi.
   - arkaPlan: soruyla ilgili PASTEL arka plan (düz beyaz kullanma).
              renk   → konuya uygun açık pastel degrade (yeterli; görsel ZORUNLU DEĞİL).
              gorsel → (isteğe bağlı) çok sade, düşük kontrastlı görsel; perde → görsel üstü beyaz örtü 0-0,5.
   Bu bloğun ALTINDAKI motora (eşleştirme, kontrol, skor, tost) DOKUNMA.
   ════════════════════════════════════════════════════════════ */
var BLOCK=(window.DersligHtmlBlockFor||function(){return null;})(document.currentScript);
var ROOT=(BLOCK&&BLOCK.root)?BLOCK.root:document;  // Her örnek kendi modelini kaydeder; host ve ortak kütüphane API'leri değişmez.
  var oncekiIslem=ROOT.__dlIlkokulIslem;
  if(oncekiIslem)oncekiIslem.kapat();
  var islem={aktif:true,temiz:[],zamanlar:new Set(),kareler:new Set(),araliklar:new Set(),kapat:function(){this.aktif=false;zamanlariTemizle();this.temiz.splice(0).forEach(function(f){f();});if(K&&K.zamanTemizle)K.zamanTemizle();}};
  ROOT.__dlIlkokulIslem=islem;
  var ogretmenModu=false,kuruluyor=true,sonucGonderildi=false;
  var K=window.DersligKabuk.kur({block:BLOCK,root:ROOT,kurulumSessiz:true,yasGrubu:'ilkokul'});
  function zamanlariTemizle(){islem.zamanlar.forEach(window.clearTimeout);islem.zamanlar.clear();islem.kareler.forEach(window.cancelAnimationFrame);islem.kareler.clear();islem.araliklar.forEach(window.clearInterval);islem.araliklar.clear();}
  function zamanla(fn,ms){var h=window.setTimeout(function(){islem.zamanlar.delete(h);if(islem.aktif&&!ogretmenModu)fn();},ms);islem.zamanlar.add(h);return h;}
  function kare(fn){var h=window.requestAnimationFrame(function(t){islem.kareler.delete(h);if(islem.aktif&&!ogretmenModu)fn(t);});islem.kareler.add(h);return h;}
  function aralikla(fn,ms){var h=window.setInterval(function(){if(islem.aktif&&!ogretmenModu)fn();},ms);islem.araliklar.add(h);return h;}
  function dinle(el,ad,fn,opt){if(!el)return;var f=function(e){if(islem.aktif)fn.call(this,e);};el.addEventListener(ad,f,opt);islem.temiz.push(function(){el.removeEventListener(ad,f,opt);});}
  function medyaYolu(v){if(!v||/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(v))return v;return BLOCK&&BLOCK.zipBaseUrl?new URL(v,BLOCK.zipBaseUrl).href:v;}
  function kayitDurumu(){var d=JSON.parse(JSON.stringify({ro:rightOrder.slice(),sel:Array.from(tentative.entries()),ev:evaluated,comp:_completed}));d.score=evaluated?matches.size:0;d.max=TOPLAM;d.completed=!!(evaluated);return d;}
  function kaydiYaz(){if(!kuruluyor&&!ogretmenModu&&islem.aktif)K.durumYaz(kayitDurumu());}
  function puanBildir(){if(!kuruluyor&&!ogretmenModu&&islem.aktif)K.bildir(kayitDurumu());}
  function bitisiBildir(basari){if(kuruluyor||ogretmenModu||!islem.aktif||sonucGonderildi)return;sonucGonderildi=true;var d=kayitDurumu();d.completed=false;K.tamamla(d,basari);}
  function olayBagla(ad,fn){if(!BLOCK||!BLOCK.on)return;var f=function(e){if(!islem.aktif)return;if(ad==='reset'){var cozum=ROOT.querySelector('[data-dl-ogretmen-cozum]');if(cozum)cozum.remove();zamanlariTemizle();ogretmenModu=false;sonucGonderildi=false;kuruluyor=true;fn(e);kuruluyor=false;K.baslangicBildir(kayitDurumu());}else if(ad==='showSolutions'){ogretmenModu=true;zamanlariTemizle();fn(e);}else fn(e);};BLOCK.on(ad,f);islem.temiz.push(function(){if(BLOCK.off)BLOCK.off(ad,f);});}
  ['pointerdown','click','keydown','input'].forEach(function(ad){dinle(ROOT,ad,function(e){if(ogretmenModu){e.preventDefault();e.stopImmediatePropagation();}},true);});


var _completed=false;
var SES=(function(){var AC=null,m=null,vol=.4;function ctx(){if(!AC){var K=window.AudioContext||window.webkitAudioContext;if(!K)return null;AC=new K();m=AC.createGain();m.gain.value=vol;m.connect(AC.destination);}if(AC.state==='suspended'&&AC.resume)AC.resume();return AC;}function tn(f,t,d,pp){var c=ctx();if(!c)return;var oo=c.createOscillator(),g=c.createGain();oo.type='sine';oo.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(pp||.3,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);oo.connect(g);g.connect(m);oo.start(t);oo.stop(t+d+.05);}function nw(){var c=ctx();return c?c.currentTime:0;}return{tik:function(){var t=nw();tn(1320,t,.05,.22);},sec:function(){var t=nw();tn(880,t,.08,.24);tn(1046,t+.05,.09,.24);},dogru:function(){var t=nw();tn(659,t,.13,.3);tn(784,t+.09,.13,.3);tn(1046,t+.18,.2,.32);},yanlis:function(){var t=nw();tn(294,t,.15,.3);tn(220,t+.11,.2,.3);}};})();
const ICERIK = {"baslik":"Robot Pinpin Bahçede: Kim, ne?","yonerge":"Hikâyedeki kişi ve nesneleri doğru açıklamalarıyla eşleştirelim.","ciftler":[{"sol":"Ayşe","sag":"Pinpin'i yapan mühendis","aciklama":"Mühendis Ayşe'nin küçük ahşap atölyesinde son vidayı sıktı ve küçük robot gözlerini açtı."},{"sol":"Gıcır","sag":"Bahçedeki meraklı salyangoz","aciklama":"\"Selam, ben Gıcır. Bu bahçenin en yavaş ama en meraklı sakiniyim,\" dedi."},{"sol":"Deniz","sag":"Çitin üstünden bakan komşu çocuk","aciklama":"Bir sabah çitin üstünden komşu çocuk Deniz göründü."},{"sol":"Nem ölçer","sag":"Toprağın nemini gösterir","aciklama":"\"Bu bir nem ölçer. Toprağa batırınca nemini gösterir.\""},{"sol":"Ceviz ağacı","sag":"Saksıyı gölgede bırakan ağaç","aciklama":"Saksı, koca ceviz ağacının gölgesindeydi!"}],"cikarimNotu":"Kişileri ve nesneleri hikâyedeki görevleriyle birlikte hatırlayalım.","cozumSonu":"Kişileri ve nesneleri hikâyedeki görevleriyle birlikte hatırladık.","arkaPlan":{"renk":"linear-gradient(160deg,#dff3e2 0%,#eef8ec 45%,#fff3d6 100%)"}};
/* ════════════════════════════════════════════════════════════ */

/* ── Sahne ölçekleme ── */
(function () {
  var sahne = ROOT.getElementById('sahne');
  function olcekle() {
    var s = Math.min(window.innerWidth / 918, window.innerHeight / 465);
    if(!BLOCK){ sahne.style.transform = 'scale(' + s + ')'; }
  }
  dinle(window, 'resize', olcekle);
  olcekle();
})();

/* İçeriği uygula */
if(!BLOCK) document.title = ICERIK.baslik;
ROOT.getElementById('yonerge').textContent = ICERIK.yonerge;
/* Soruyla ilgili pastel arka plan (düz beyaz yok) */
(function(){ var ap=ICERIK.arkaPlan||{}; var s=ROOT.getElementById('sahne'); if(!s) return; var p=(ap.perde!=null?ap.perde:0.2), k=[];
  if(ap.gorsel){ k.push('linear-gradient(rgba(255,255,255,'+p+'),rgba(255,255,255,'+p+'))'); k.push('url("'+medyaYolu(ap.gorsel)+'") center/cover no-repeat'); }
  k.push(ap.renk||'linear-gradient(160deg,#eaf7fb 0%,#eef7ee 55%,#fff5ea 100%)'); s.style.background=k.join(','); })();
const DATA = ICERIK.ciftler.map(c => ({ left: c.sol, right: c.sag }));
const TOPLAM = DATA.length;

const rightOrder = DATA.map((_, i) => i).sort(() => Math.random() - 0.5);

let selected = null;           // {side, idx} → aktif seçim (sol veya sağ olabilir)
const tentative  = new Map();  // leftIdx → rightIdx (kullanıcı tahminleri)
const tentativeR = new Map();  // rightIdx → leftIdx (ters arama)
const matches    = new Map();  // leftIdx → rightIdx (doğru, sonuç)
const wrongs     = new Map();  // leftIdx → rightIdx (yanlış, sonuç)
let   evaluated  = false;

const area       = ROOT.getElementById('matchArea');
const svgEl      = ROOT.getElementById('svgLines');
const btnKontrol = ROOT.getElementById('btnKontrol');

/* ── Build DOM ── */
ROOT.getElementById('colLeft').innerHTML='';ROOT.getElementById('colRight').innerHTML='';
DATA.forEach((pair, i) => {
  ROOT.getElementById('colLeft').appendChild(makeItem(pair.left, 'left', i));
});
rightOrder.forEach(dataIdx => {
  ROOT.getElementById('colRight').appendChild(makeItem(DATA[dataIdx].right, 'right', dataIdx));
});

function _kaydet(){ if(_dlCoz)return; if(BLOCK&&BLOCK.setState){ try{ kaydiYaz(JSON.parse(JSON.stringify({ ro: rightOrder.slice(), sel: Array.from(tentative.entries()), ev: evaluated, comp: _completed }))); }catch(e){} } }
function _geriYukle(){
  var _ps=(BLOCK&&oncekiKaydiOku(BLOCK)&&Array.isArray(oncekiKaydiOku(BLOCK).sel))?oncekiKaydiOku(BLOCK):null;
  if(!_ps) return;
  if(Array.isArray(_ps.ro)&&_ps.ro.length===rightOrder.length){ rightOrder.splice(0,rightOrder.length).length; _ps.ro.forEach(function(di){ rightOrder.push(di); }); var _cr=ROOT.getElementById('colRight'); _ps.ro.forEach(function(di){ var el=q('#colRight',di); if(el)_cr.appendChild(el); }); }
  _ps.sel.forEach(function(pr){ var li=pr[0],ri=pr[1],lEl=q('#colLeft',li),rEl=q('#colRight',ri); if(lEl&&rEl){ lEl.classList.add('tentative'); rEl.classList.add('tentative'); tentative.set(li,ri); tentativeR.set(ri,li); } });
  updateKontrolBtn(); drawLines();
  if(_ps.ev){ evaluated=true; _completed=!!_ps.comp; if(btnKontrol)btnKontrol.classList.add('solar'); var _yl=[];
    Array.from(tentative.entries()).forEach(function(pr){ var li=pr[0],ri=pr[1],lEl=q('#colLeft',li),rEl=q('#colRight',ri); if(lEl&&rEl){ lEl.classList.remove('tentative'); rEl.classList.remove('tentative'); if(li===ri){ matches.set(li,ri); lEl.classList.add('correct'); rEl.classList.add('correct'); } else { wrongs.set(li,ri); lEl.classList.add('wrong'); rEl.classList.add('wrong'); _yl.push({left:DATA[li].left,chosen:DATA[ri].right,correct:DATA[li].right}); } } });
    drawLines(); var _ds=matches.size; if(_ds!==TOPLAM){ uyariTost(_yl,_ds); gorunumGoster(); gorunumAyarla('dogru', false); } skorPopGoster(_ds,TOPLAM); if(_ds!==TOPLAM){ cozGerekli=true; cozIzleGoster(); }
  }
}

function makeItem(text, side, idx) {
  const el = document.createElement('div');
  el.className = 'item';
  el.textContent = text;
  el.dataset.side = side;
  el.dataset.idx  = idx;
  return el;
}

/* ── Geometry ── */
function getScale() { var el=ROOT.getElementById('sahne'); if(BLOCK&&el){ return (el.getBoundingClientRect().width/930)||1; } return Math.min(window.innerWidth / 918, window.innerHeight / 465); }

function edgePoint(el, side) {
  const s = getScale(), aR = area.getBoundingClientRect(), eR = el.getBoundingClientRect();
  return {
    x: (side === 'left' ? eR.right - aR.left : eR.left - aR.left) / s,
    y: (eR.top - aR.top + eR.height / 2) / s,
  };
}

function buildPath(lEl, rEl) {
  const p1 = edgePoint(lEl, 'left'), p2 = edgePoint(rEl, 'right');
  const cx = (p2.x - p1.x) * 0.45;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M ${p1.x} ${p1.y} C ${p1.x+cx} ${p1.y}, ${p2.x-cx} ${p2.y}, ${p2.x} ${p2.y}`);
  path.setAttribute('fill', 'none');
  return path;
}

function q(col, idx) { return ROOT.querySelector(`${col} .item[data-idx="${idx}"]`); }

/* ── Path builders ── */
function makePath(lEl, rEl, leftIdx) {
  const p = buildPath(lEl, rEl); p.dataset.leftIdx = leftIdx; return p;
}
function makeWrongPath(lEl, rEl, leftIdx) {
  const p = buildPath(lEl, rEl); p.classList.add('wrong-line'); p.dataset.wrongLeft = leftIdx; return p;
}
function makeTentativePath(lEl, rEl, leftIdx) {
  const p = buildPath(lEl, rEl); p.classList.add('tentative-line'); p.dataset.tentativeLeft = leftIdx; return p;
}

/* ── Draw lines (statik - resize için) ── */
function drawLines() { if(_yerAktif&&!_dlCoz){ _yerCiz(); return; } if(_dlCoz){ _dlCizgiler(); return; }
  svgEl.innerHTML = '';
  if (!evaluated) {
    tentative.forEach((rightIdx, leftIdx) => {
      const lEl = q('#colLeft', leftIdx), rEl = q('#colRight', rightIdx);
      if (lEl && rEl) svgEl.appendChild(makeTentativePath(lEl, rEl, leftIdx));
    });
  } else if (gorunum === 'dogru') {
    DATA.forEach((_, i) => {
      const lEl = q('#colLeft', i), rEl = q('#colRight', i);
      if (lEl && rEl) svgEl.appendChild(makePath(lEl, rEl, i));
    });
  } else {
    matches.forEach((rightIdx, leftIdx) => {
      const lEl = q('#colLeft', leftIdx), rEl = q('#colRight', rightIdx);
      if (lEl && rEl) svgEl.appendChild(makePath(lEl, rEl, leftIdx));
    });
    wrongs.forEach((rightIdx, leftIdx) => {
      const lEl = q('#colLeft', leftIdx), rEl = q('#colRight', rightIdx);
      if (lEl && rEl) svgEl.appendChild(makeWrongPath(lEl, rEl, leftIdx));
    });
  }
}

/* ── Doğru cevabı gör / Cevabımı gör (fosil eşleştirme 09 ile aynı: FLIP ile yeniden dizilir) ── */
let gorunum = 'ogrenci';
const gorunumSec = ROOT.getElementById('gorunumSec');
function isaretOgrenci() {
  DATA.forEach((_, i) => { [q('#colLeft', i), q('#colRight', i)].forEach(e => { if (e) { e.classList.remove('correct', 'wrong'); e.classList.add('sabit'); } }); });
  matches.forEach((r, l) => { q('#colLeft', l).classList.add('correct'); q('#colRight', r).classList.add('correct'); });
  wrongs.forEach((r, l) => { q('#colLeft', l).classList.add('wrong'); q('#colRight', r).classList.add('wrong'); });
}
function isaretDogru() {
  DATA.forEach((_, i) => { [q('#colLeft', i), q('#colRight', i)].forEach(e => { if (e) { e.classList.remove('wrong'); e.classList.add('correct', 'sabit'); } }); });
}
function sagSirala(order, anim) {
  const col = ROOT.getElementById('colRight');
  const els = order.map(i => q('#colRight', i)).filter(Boolean);
  const ilk = new Map();
  if (anim) els.forEach(e => ilk.set(e, e.getBoundingClientRect().top));
  els.forEach(e => col.appendChild(e));
  if (!anim) return;
  const s = getScale();
  els.forEach(e => {
    const dy = (ilk.get(e) - e.getBoundingClientRect().top) / s;
    if (Math.abs(dy) > 0.5 && e.animate) e.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'translateY(0)' }], { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' });
  });
}
function cizgileriCizAnimasyonlu() {
  drawLines();
  svgEl.querySelectorAll('path').forEach(p => {
    try { const len = p.getTotalLength(); p.style.strokeDasharray = len + ' ' + len; p.style.strokeDashoffset = len;
      p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 420, fill: 'forwards', easing: 'ease-out' }); } catch (e) {}
  });
}
function gorunumAyarla(g, anim) {
  gorunum = g;
  gorunumSec.querySelectorAll('.gsBtn').forEach(b => b.classList.toggle('aktif', b.getAttribute('data-g') === g));
  svgEl.innerHTML = '';
  if (g === 'dogru') isaretDogru(); else isaretOgrenci();
  sagSirala(rightOrder, anim);
  if (anim) zamanla(cizgileriCizAnimasyonlu, 580); else drawLines();
}
function gorunumGoster() { if(_dlCoz)return;
  gorunumSec.classList.add('gorunur');
  gorunumSec.querySelectorAll('.gsBtn').forEach(b => { b.onclick = function () { const g = b.getAttribute('data-g'); if (g !== gorunum) { SES.tik(); gorunumAyarla(g, true); } }; });
  gorunumSec.querySelectorAll('.gsBtn').forEach(b => b.classList.toggle('aktif', b.getAttribute('data-g') === gorunum));
}

/* ── Kontrol Et butonu ── */
function updateKontrolBtn() {
  btnKontrol.classList.toggle('hazir', tentative.size === DATA.length);
}

dinle(btnKontrol, 'click', function () {
  if (!btnKontrol.classList.contains('hazir')) return;
  evaluated = true;

  zamanla(drawLines, 40);
  // Butonu sil, skor kartı morphlansın
  btnKontrol.classList.add('solar');

  // Değerlendir
  const yanlisListe = [];
  tentative.forEach(function (rightIdx, leftIdx) {
    const lEl = q('#colLeft', leftIdx), rEl = q('#colRight', rightIdx);
    lEl.classList.remove('tentative');
    rEl.classList.remove('tentative');
    if (leftIdx === rightIdx) {
      matches.set(leftIdx, rightIdx);
      lEl.classList.add('correct');
      rEl.classList.add('correct');
      konfeti(rEl);
    } else {
      wrongs.set(leftIdx, rightIdx);
      lEl.classList.add('wrong');
      rEl.classList.add('wrong');
      yanlisListe.push({ left: DATA[leftIdx].left, chosen: DATA[rightIdx].right, correct: DATA[leftIdx].right });
    }
  });
  if(matches.size>0)SES.dogru();if(wrongs.size>0)zamanla(function(){SES.yanlis();},matches.size>0?260:0);

  drawLines();

  // ~300 ms sonra: skor kartı sağ alttan morph; tam doğru → konfeti, değilse → geri bildirim hazır (otomatik açılmaz)
  zamanla(function () {
    const dogruSay = matches.size;
    if (dogruSay === TOPLAM) { konfetiPatlama(); }
    else { uyariTost(yanlisListe, dogruSay); _ilkCozum=true; cozZamanla(); }
    skorPopGoster(dogruSay, TOPLAM);
    if(BLOCK){var _wc=!_completed;if(_wc)_completed=true;_kaydet();puanBildir(dogruSay,TOPLAM);if(_wc)bitisiBildir(dogruSay===TOPLAM);}
  }, 300);
});

/* ── Yardımcılar ── */
function itemEl(sel) { return q(sel.side === 'left' ? '#colLeft' : '#colRight', sel.idx); }

// Bir öğenin mevcut geçici eşleşmesini kaldır (iki sütun da serbest kalsın)
function freeItem(side, idx) {
  if (side === 'left' && tentative.has(idx)) {
    const r = tentative.get(idx);
    tentative.delete(idx); tentativeR.delete(r);
    q('#colLeft', idx).classList.remove('tentative');
    const rEl = q('#colRight', r); if (rEl) rEl.classList.remove('tentative');
    svgEl.querySelectorAll(`path[data-tentative-left="${idx}"]`).forEach(p => p.remove());
  } else if (side === 'right' && tentativeR.has(idx)) {
    const l = tentativeR.get(idx);
    tentative.delete(l); tentativeR.delete(idx);
    q('#colRight', idx).classList.remove('tentative');
    const lEl = q('#colLeft', l); if (lEl) lEl.classList.remove('tentative');
    svgEl.querySelectorAll(`path[data-tentative-left="${l}"]`).forEach(p => p.remove());
  }
  _kaydet();
}

// İki öğeyi eşleştir (sıra fark etmez - sol/sağ otomatik çözülür)
function ciftYap(side1, idx1, side2, idx2) {
  const leftIdx  = side1 === 'left' ? idx1 : idx2;
  const rightIdx = side1 === 'left' ? idx2 : idx1;

  freeItem('left', leftIdx);
  freeItem('right', rightIdx);

  const lEl = q('#colLeft', leftIdx), rEl = q('#colRight', rightIdx);
  lEl.classList.remove('selected'); rEl.classList.remove('selected');
  lEl.classList.add('tentative');   rEl.classList.add('tentative');
  tentative.set(leftIdx, rightIdx); tentativeR.set(rightIdx, leftIdx); SES.sec();
  selected = null;

  const newPath = makeTentativePath(lEl, rEl, leftIdx);
  svgEl.appendChild(newPath);
  const len = newPath.getTotalLength();
  newPath.style.strokeDasharray = `${len} ${len}`;
  newPath.style.strokeDashoffset = len;
  newPath.animate([{strokeDashoffset: len},{strokeDashoffset: 0}], {duration: 300, fill: 'forwards', easing: 'ease-out'});

  updateKontrolBtn();
  _kaydet();
}

/* ── Click handler (her iki sütundan da başlayabilir) ── */
dinle(area, 'click', e => {
  if (suppressClick) { suppressClick = false; return; }  // sürükleme sonrası tıklamayı yut
  const item = e.target.closest('.item');
  if (!item) return;
  if (evaluated) return;   // değerlendirme sonrası eşleştirme alanı kilitli

  const side = item.dataset.side;
  const idx  = parseInt(item.dataset.idx);

  // Aktif seçime tekrar tıklama → seçimi kaldır
  if (selected && selected.side === side && selected.idx === idx) {
    item.classList.remove('selected');
    selected = null;
    return;
  }

  // Karşı sütundan seçili bir öğe varsa → eşleştir
  if (selected && selected.side !== side) {
    ciftYap(selected.side, selected.idx, side, idx);
    return;
  }

  // Yeni seçim (boşken ya da aynı sütunda seçim değiştirme)
  if (selected) { const prev = itemEl(selected); if (prev) prev.classList.remove('selected'); }
  freeItem(side, idx);                 // bu öğe eşliyse serbest bırak, yeniden eşlensin
  item.classList.add('selected'); SES.tik();
  selected = { side, idx };
});

/* ── Sürükle-bırak ile eşleştirme (tıklamayla birlikte çalışır) ── */
let drag = null;            // {srcEl, side, idx, startX, startY, moved, line, target}
let suppressClick = false;  // sürükleme bittiğinde oluşan click olayını yut

function scenePoint(cx, cy) {
  const s = getScale(), aR = area.getBoundingClientRect();
  return { x: (cx - aR.left) / s, y: (cy - aR.top) / s };
}

function buildDragPath(srcEl, side, px, py) {
  const p1 = edgePoint(srcEl, side);
  const cx = (px - p1.x) * 0.45;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M ${p1.x} ${p1.y} C ${p1.x+cx} ${p1.y}, ${px-cx} ${py}, ${px} ${py}`);
  path.setAttribute('fill', 'none');
  path.classList.add('surukle-line');
  return path;
}

function temizleDrag(d) {
  if (d.line) d.line.remove();
  if (d.srcEl) d.srcEl.classList.remove('suruluyor');
  if (d.target) d.target.classList.remove('drop-hedef');
}

dinle(area, 'pointerdown', e => {
  if (evaluated) return;
  const item = e.target.closest('.item');
  if (!item) return;
  if (item.classList.contains('correct') || item.classList.contains('wrong')) return;
  drag = {
    srcEl: item, side: item.dataset.side, idx: parseInt(item.dataset.idx),
    startX: e.clientX, startY: e.clientY, moved: false, line: null, target: null
  };
});

dinle(document, 'pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 6) return;   // eşik: gerçek sürükleme mi?
    drag.moved = true;
    drag.srcEl.classList.add('suruluyor');
  }
  const pt = scenePoint(e.clientX, e.clientY);
  if (drag.line) drag.line.remove();
  drag.line = buildDragPath(drag.srcEl, drag.side, pt.x, pt.y);
  svgEl.appendChild(drag.line);

  // altındaki karşı sütun öğesini hedef olarak vurgula
  // shadow DOM'da elementFromPoint host'u döndürdüğü için manuel hit-test yapıyoruz
  let tItem = null;
  const _items = area.querySelectorAll('.item');
  for (let i = 0; i < _items.length; i++) {
    const it = _items[i];
    if (it.dataset.side === drag.side) continue;
    if (it.classList.contains('correct') || it.classList.contains('wrong')) continue;
    const r = it.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { tItem = it; break; }
  }
  const gecerli = !!tItem;
  if (drag.target && drag.target !== tItem) drag.target.classList.remove('drop-hedef');
  if (gecerli) { tItem.classList.add('drop-hedef'); drag.target = tItem; }
  else { drag.target = null; }
});

dinle(document, 'pointerup', () => {
  if (!drag) return;
  const d = drag; drag = null;
  temizleDrag(d);
  if (d.moved) {
    if (d.target) {
      ciftYap(d.side, d.idx, d.target.dataset.side, parseInt(d.target.dataset.idx));
    }
    suppressClick = true;   // ardından gelen click olayını yut
    zamanla(() => { suppressClick = false; }, 0);
  }
});
dinle(document, 'pointercancel', () => {
  if (drag) { temizleDrag(drag); drag = null; }
});

dinle(window, 'resize', drawLines);

/* ── Skor kartı (butondan morph) ── */
const skorPop    = ROOT.getElementById('skorPop');
const skorPopGov = ROOT.getElementById('skorPopGov');
const skorPopAc  = ROOT.getElementById('skorPopAc');

function skorPopCiz(puan, toplam) { 
  var yuzde = toplam > 0 ? Math.round(puan / toplam * 100) : 0;
  var r = 52, C = 2 * Math.PI * r;
  var cizgi, parla;
  if (puan === toplam)   { cizgi = '#2FB673'; parla = 'rgba(47,182,115,.5)'; }
  else                   { cizgi = '#FCD638'; parla = 'rgba(252,214,56,.6)'; }
  skorPop.style.setProperty('--cizgi', cizgi);
  skorPop.style.setProperty('--parla', parla);
  var mesaj = puan === toplam ? 'Harika! Tamamı doğru!' : yuzde >= 50 ? 'Güzel iş, az kaldı!' : 'İyi deneme!';
  skorPopGov.innerHTML =
    '<div class="skorHalka">' +
      '<svg width="90" height="90" viewBox="0 0 120 120">' +
        '<circle cx="60" cy="60" r="' + r + '" fill="none" stroke="var(--bar-bos)" stroke-width="11"/>' +
        '<circle class="skorHalkaDolu" cx="60" cy="60" r="' + r + '" fill="none"' +
          ' stroke="' + cizgi + '" stroke-width="11" stroke-linecap="round"' +
          ' stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"' +
          ' transform="rotate(-90 60 60)"/>' +
      '</svg>' +
      '<div class="skorHalkaIc"><b id="skorSayi">0</b><span>/ ' + toplam + ' puan</span></div>' +
    '</div>' +
    '<div class="skorMesaj" style="color:' + cizgi + '">' + mesaj + '</div>';
  var dolu = skorPop.querySelector('.skorHalkaDolu');
  var say  = ROOT.getElementById('skorSayi');
  zamanla(function () {
    dolu.style.strokeDashoffset = C * (1 - yuzde / 100);
    var t0 = null;
    function ad(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / 850);
      say.textContent = Math.round((1 - Math.pow(1 - k, 2)) * puan);
      if (k < 1) kare(ad);
    }
    kare(ad);
  }, 380);
}

function skorPopAcMorph() {
  skorPop.classList.add('beliriyor');
  kare(function () {
    kare(function () { skorPop.classList.add('acik'); });
  });
  skorPopAc.classList.remove('gorunur');
}

function skorPopGoster(puan, toplam) {
  skorPopCiz(puan, toplam);
  btnKontrol.style.display = 'none';   // Kontrol Et butonu, yerinde skor kartına dönüşür
  skorPopAcMorph();
}

function skorPopKapat() {
  skorPop.classList.remove('acik');
  zamanla(function () {
    skorPop.classList.remove('beliriyor');
    skorPopAc.classList.add('gorunur');
  }, 300);
}
dinle(ROOT.getElementById('skorPopKapat'), 'click', skorPopKapat);
dinle(skorPopAc, 'click', skorPopAcMorph);

/* ── Geri bildirim (otomatik açılmaz) ── */
const tost       = ROOT.getElementById('tost');
const tostBaslik = ROOT.getElementById('tostBaslik');
const tostGovde  = ROOT.getElementById('tostGovde');
const tostAc     = ROOT.getElementById('tostAc');
let   sonTur     = null;

function acTost()    { tost.classList.add('acik'); tostAc.classList.remove('gorunur'); tostAc.classList.add('acildi'); }
function kapatTost() { tost.classList.remove('acik'); if (sonTur) tostAc.classList.add('gorunur'); }
dinle(ROOT.getElementById('tostKapat'), 'click', kapatTost);
dinle(tostAc, 'click', acTost);

function uyariTost(yanlisListe, dogruSay) {
  sonTur = 'uyari';
  const bk = dogruSay > 0 ? `${dogruSay} doğru eşleştirme yaptın. ` : '';
  tostBaslik.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="rgba(255,255,255,.25)"/><path d="M12 7v6M12 16.5v.01" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg> Cevabını birlikte inceleyelim';
  const li = yanlisListe.map(function (y) {
    return `<li><b>${y.left}</b> için <b>“${y.chosen}”</b> seçtin; doğrusu <b>“${y.correct}”</b>.</li>`;
  }).join('');
  const not = ICERIK.cikarimNotu
    ? `<div style="margin-top:7px">💡 ${ICERIK.cikarimNotu}</div>`
    : '';
  tostGovde.innerHTML = `<div>${bk}Şu eşleşmeleri birlikte gözden geçirelim:</div><ul>${li}</ul>${not}`;
  // otomatik açma YOK - sol-alttaki "Geri bildirim" butonu belirir (bir kez yanıp söner)
  tostAc.classList.add('gorunur');
}

/* ── Konfeti ── */
const renkler = ["#2FB673","#FCD638","#0DBFC7","#E5484D","#15cdd5"];
function parcaAt(x, y) {
  const sh = ROOT.getElementById('sahne'); const r = sh.getBoundingClientRect(); const sc = getScale();
  const p = document.createElement('div');
  p.className = 'parca';
  p.style.left = ((x - r.left)/sc) + 'px'; p.style.top = ((y - r.top)/sc) + 'px';
  p.style.background = renkler[Math.floor(Math.random() * renkler.length)];
  p.style.setProperty('--dx', (Math.random() * 260 - 130) + 'px');
  p.style.setProperty('--dy', (Math.random() * 220 + 90) + 'px');
  sh.appendChild(p);
  zamanla(function () { p.remove(); }, 1150);
}
function konfeti(el) { return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 10; i++) parcaAt(r.left + r.width / 2, r.top + r.height / 2);
}
function konfetiPatlama() { return;
  const r = ROOT.getElementById('sahne').getBoundingClientRect();
  for (let i = 0; i < 80; i++) parcaAt(r.left + r.width / 2, r.top + r.height * 0.32);
}
/* ── ÇÖZÜM EKRANI: yanlış/boş her eşleşme sırayla doğru eşine bağlanır (YN60 deseni) ── */
var COZ_JETON=0, cozEkran=null, cozIzleBtn=null, cozGerekli=false, _ilkCozum=false; /* yanlışta önce çözüm, butonlar dönüşte */
var cozSahne=ROOT.getElementById('sahne');
function cozHazirla(){
  if(cozEkran) return;
  var ap=ICERIK.arkaPlan||{};
  cozEkran=document.createElement('div'); cozEkran.className='cozEkran'; cozEkran.setAttribute('role','dialog'); cozEkran.setAttribute('aria-label','Çözüm');
  if(ap.renk) cozEkran.style.background='linear-gradient(rgba(255,255,255,.6),rgba(255,255,255,.6)),'+ap.renk;
  cozEkran.innerHTML='<div class="cozBaslik">Birlikte çözelim. Her öge doğru eşiyle buluşuyor.</div>'+
    '<button class="cozDon" type="button"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>Cevaplarıma dön</button>'+
    '<div class="cozAlan"><div class="cozSutun" data-s="sol"></div><svg class="cozCizgiler"></svg><div class="cozSutun" data-s="sag"></div></div>'+
    '<div class="cozAciklama" aria-live="polite"></div>';
  cozSahne.appendChild(cozEkran);
  dinle(cozEkran.querySelector('.cozDon'), 'click',function(){ try{SES.tik();}catch(e){} cozKapat(); });
  cozIzleBtn=document.createElement('button'); cozIzleBtn.className='cozIzle'; cozIzleBtn.type='button';
  cozIzleBtn.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>Çözümü izle';
  dinle(cozIzleBtn, 'click',function(){ try{SES.tik();}catch(e){} cozAc(); });
  cozSahne.appendChild(cozIzleBtn);
}
/* "Çözümü izle" ile "Cevabımı gör / Doğru cevabı gör" alt ortada çakışmasın: sığarsa yan yana, sığmazsa üst üste */
function altDuzen(){
  if(!cozIzleBtn) return;
  gorunumSec.style.left=''; cozIzleBtn.style.left=''; cozIzleBtn.style.bottom='';
  if(!cozIzleBtn.classList.contains('gorunur') || !gorunumSec.classList.contains('gorunur')) return;
  var W=cozSahne.clientWidth, ara=10, gw=gorunumSec.offsetWidth, cw=cozIzleBtn.offsetWidth;
  var L=(tostAc.offsetWidth ? tostAc.offsetLeft+tostAc.offsetWidth : 0)+12, R;
  if(skorPop.classList.contains('beliriyor')) R=W-24-182; else if(skorPopAc.offsetWidth) R=skorPopAc.offsetLeft; else R=W-24;
  R-=12;
  if(gw+ara+cw<=R-L){ var x=L+((R-L)-(gw+ara+cw))/2; gorunumSec.style.left=(x+gw/2)+'px'; cozIzleBtn.style.left=(x+gw+ara+cw/2)+'px'; }
  else { cozIzleBtn.style.bottom=(22+gorunumSec.offsetHeight+10)+'px'; }
}
dinle(skorPopAc, 'click',altDuzen);
dinle(ROOT.getElementById('skorPopKapat'), 'click',function(){ zamanla(altDuzen,330); });
function cozKart(metin){ var k=document.createElement('div'); k.className='cozKart'; k.textContent=metin; return k; }
function cozYol(svg,lEl,rEl,tur){
  var x1=lEl.offsetLeft+lEl.offsetWidth, y1=lEl.offsetTop+lEl.offsetHeight/2, x2=rEl.offsetLeft, y2=rEl.offsetTop+rEl.offsetHeight/2, cx=(x2-x1)*0.45;
  var p=document.createElementNS('http://www.w3.org/2000/svg','path');
  p.setAttribute('d','M '+x1+' '+y1+' C '+(x1+cx)+' '+y1+', '+(x2-cx)+' '+y2+', '+x2+' '+y2);
  p.setAttribute('class',tur); svg.appendChild(p); return p;
}
function cozMetin(i){
  var c=ICERIK.ciftler[i]||{}, sag=String(c.sag!=null?c.sag:DATA[i].right);
  return '<span><b>'+(c.sol!=null?c.sol:DATA[i].left)+'</b><span class="ok">→</span>'+sag+(/[.!?]$/.test(sag)?'':'.')+(c.aciklama?' '+c.aciklama:'')+'</span>';
}
function cozSon(){
  if(ICERIK.cozumSonu) return ICERIK.cozumSonu;
  return '<span><b>Tüm ögeler doğru eşiyle buluştu.</b>'+(ICERIK.cikarimNotu?' '+ICERIK.cikarimNotu:'')+'</span>';
}
function cozAcPerde(){ if(_dlCoz)return;
  if(!evaluated) return;
  cozHazirla(); var jeton=++COZ_JETON;
  cozIzleBtn.classList.remove('gorunur'); altDuzen();
  var solS=cozEkran.querySelector('.cozSutun[data-s="sol"]'), sagS=cozEkran.querySelector('.cozSutun[data-s="sag"]'),
      svg=cozEkran.querySelector('.cozCizgiler'), ac=cozEkran.querySelector('.cozAciklama');
  solS.innerHTML=''; sagS.innerHTML=''; svg.innerHTML=''; ac.innerHTML=''; ac.classList.remove('gorunur');
  var solK={}, sagK={};
  DATA.forEach(function(d,i){ var k=cozKart(d.left); solS.appendChild(k); solK[i]=k; });
  rightOrder.forEach(function(i){ var k=cozKart(DATA[i].right); sagS.appendChild(k); sagK[i]=k; });
  cozEkran.classList.add('acik');
  var cizgi={}, bekleyen=[];
  DATA.forEach(function(_,i){
    if(matches.has(i)){ solK[i].classList.add('dogru'); sagK[i].classList.add('dogru'); cizgi[i]={p:cozYol(svg,solK[i],sagK[i],'dogru'),r:i,tur:'dogru'}; }
    else if(wrongs.has(i)){ var r=wrongs.get(i); solK[i].classList.add('yanlis'); if(sagK[r]) sagK[r].classList.add('yanlis'); if(sagK[r]) cizgi[i]={p:cozYol(svg,solK[i],sagK[r],'yanlis'),r:r,tur:'yanlis'}; bekleyen.push(i); }
    else bekleyen.push(i);
  });
  var n=0;
  function adim(){
    if(jeton!==COZ_JETON) return;
    if(n>=bekleyen.length){ ac.innerHTML='<span>'+cozSon()+'<span class="cozIpucu">Açıklamayı tekrar görmek için kartlara dokun.</span></span>'; ac.classList.add('gorunur');
      /* çözüm bitince: bir karta dokununca eşiyle vurgulanır ve açıklaması yeniden gösterilir */
      var tumK=[]; DATA.forEach(function(_,i){ tumK.push(solK[i],sagK[i]); });
      DATA.forEach(function(_,i){ [solK[i],sagK[i]].forEach(function(k){ if(!k) return;
        k.classList.add('dokun'); k.setAttribute('role','button'); k.setAttribute('tabindex','0');
        var goster=function(){ if(jeton!==COZ_JETON) return; tumK.forEach(function(o){ if(o) o.classList.remove('vurgu'); }); solK[i].classList.add('vurgu'); sagK[i].classList.add('vurgu'); try{SES.tik();}catch(e){} ac.innerHTML=cozMetin(i); ac.classList.add('gorunur'); };
        k.onclick=goster; k.onkeydown=function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); goster(); } };
      }); });
      return; }
    var li=bekleyen[n++], L=solK[li], R=sagK[li];
    L.classList.remove('yanlis'); L.classList.add('vurgu'); try{SES.tik();}catch(e){}
    /* öğrencinin kırmızı çizgisi ve doğru eşe bağlı başka kırmızı çizgi söner */
    Object.keys(cizgi).forEach(function(k){ var c=cizgi[k]; if(c.tur!=='yanlis' || (+k!==li && c.r!==li)) return;
      c.p.classList.add('son'); (function(p){ zamanla(function(){ if(p.parentNode) p.parentNode.removeChild(p); },400); })(c.p);
      var rk=sagK[c.r]; if(rk && !rk.classList.contains('dogru')) rk.classList.remove('yanlis'); delete cizgi[k]; });
    zamanla(function(){
      if(jeton!==COZ_JETON) return;
      R.classList.remove('yanlis'); R.classList.add('vurgu');
      var p=cozYol(svg,L,R,'dogru'); cizgi[li]={p:p,r:li,tur:'dogru'};
      try{ var len=p.getTotalLength(); p.style.strokeDasharray=len+' '+len; p.style.strokeDashoffset=len;
        if(p.animate) p.animate([{strokeDashoffset:len},{strokeDashoffset:0}],{duration:900,fill:'forwards',easing:'cubic-bezier(.4,0,.2,1)'}); else p.style.strokeDashoffset=0; }catch(e){}
      ac.innerHTML=cozMetin(li); ac.classList.add('gorunur');
      zamanla(function(){
        if(jeton!==COZ_JETON) return;
        L.classList.remove('vurgu'); R.classList.remove('vurgu'); L.classList.add('dogru'); R.classList.add('dogru');
        try{SES.dogru();}catch(e){}
        zamanla(adim,1150);
      },920);
    },330);
  }
  zamanla(adim,700);
}
function cozIzleGoster(){ if(typeof _yerAktif!=='undefined'&&_yerAktif)return; cozHazirla(); if(cozGerekli && evaluated){ cozIzleBtn.classList.add('gorunur'); altDuzen(); } }
function cozKapatEski(){ if(_dlCoz){ COZ_JETON++; if(cozEkran) cozEkran.classList.remove('acik'); return; }
  COZ_JETON++;
  if(cozEkran) cozEkran.classList.remove('acik');
  if(_ilkCozum && evaluated){ _ilkCozum=false; tostAc.classList.add('gorunur'); gorunumGoster(); gorunumAyarla('dogru', true); }
  if(cozIzleBtn) cozIzleGoster();
}
function cozSifirlaEski(){
  COZ_JETON++; cozGerekli=false; _ilkCozum=false;
  if(cozEkran) cozEkran.classList.remove('acik');
  if(cozIzleBtn){ cozIzleBtn.classList.remove('gorunur'); cozIzleBtn.style.left=''; cozIzleBtn.style.bottom=''; }
  gorunumSec.style.left='';
}
/* Kontrol Et sonrası tam doğru değilse: puan kartı ~1600 ms → "Puanını Gör"e kapanır → 360 ms → çözüm ekranı */
function cozZamanla(){
  cozHazirla(); cozGerekli=true; var j=COZ_JETON;
  zamanla(function(){ if(j!==COZ_JETON || !evaluated) return; skorPopKapat();
    zamanla(function(){ if(j===COZ_JETON && evaluated) cozAc(); },360); },1600);
}
dinle(window, 'dl-ekran-gizlendi',(function(_k){/*__dlYerel*/return function(e){ if(_k&&e&&e.detail&&e.detail.kok&&e.detail.kok!==_k) return; cozKapat(); };})(document.currentScript&&document.currentScript.getRootNode?document.currentScript.getRootNode():null));
/*dl-cozum-yerinde*/
/* Cozum SORU EKRANINDA (kullanici 12.10): ayri perde acilmaz. Yanlis cizgiler soner, dogru cizgiler sirayla cizilir;
   aciklama alt seritte: solda Geri bildirim (gorunur, basilabilir) | serit | sagda Puanini Gor. Kayit degismez. */
var _yerAktif=false, _yerBitti=false, _yerCozulen={}, cozSerit=null, _yerMetin=null, _yerGecis=null, _yerTekrar=null, _yerPilGen=0;
var YER_BOSLUK=12, YER_KENAR=24, YER_KART_GEN=182;
function _yerHazirla(){
  if(cozSerit) return;
  cozSerit=document.createElement('div'); cozSerit.className='cozSerit'; cozSerit.setAttribute('role','status'); cozSerit.setAttribute('aria-live','polite');
  cozSerit.innerHTML='<div class="cozSeritMetin"></div><div class="cozSeritDug"><button type="button" class="cozSeritBtn cozGecis"></button>'+
    '<button type="button" class="cozSeritBtn cozTekrar"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Tekrar izle</button></div>';
  cozSahne.appendChild(cozSerit);
  _yerMetin=cozSerit.querySelector('.cozSeritMetin'); _yerGecis=cozSerit.querySelector('.cozGecis'); _yerTekrar=cozSerit.querySelector('.cozTekrar');
  dinle(_yerGecis,'click',function(){ if(_dlCoz||!_yerBitti) return; try{SES.tik();}catch(e){} _yerVurguTemizle(); gorunumAyarla(gorunum==='dogru'?'ogrenci':'dogru', true); _yerGecisYaz(); });
  dinle(_yerTekrar,'click',function(){ if(_dlCoz) return; try{SES.tik();}catch(e){} cozAc(); });
  /* cozum bitince bir ogeye dokununca esiyle vurgulanir, aciklamasi seritte yeniden yazilir */
  dinle(area,'click',function(e){ if(!_yerBitti||_dlCoz) return; var it=e.target&&e.target.closest?e.target.closest('.item'):null; if(!it) return;
    var i=parseInt(it.dataset.idx,10); if(isNaN(i)) return; _yerVurguTemizle(); var a=q('#colLeft',i), b=q('#colRight',i); if(a) a.classList.add('vurgu'); if(b) b.classList.add('vurgu');
    try{SES.tik();}catch(_e){} _yerYaz(cozMetin(i)); });
  /* tost, puan karti ve pil degisince serit yeniden yerlesir (cakisma olmasin) */
  if(window.MutationObserver){ var mo=new MutationObserver(function(){ if(islem.aktif)_yerDuzen(); }); islem.temiz.push(function(){mo.disconnect();}); [tost,tostAc,skorPop,skorPopAc].forEach(function(el){ if(el) mo.observe(el,{attributes:true,attributeFilter:['class']}); }); }
}
function _yerYaz(h){ if(!_yerMetin) return; _yerMetin.innerHTML=h; _yerDuzen(); }
function _yerGecisYaz(){ if(!_yerGecis) return; var d=(gorunum==='dogru');
  _yerGecis.innerHTML='<span class="nokta" style="background:'+(d?'#E5484D':'#2FB673')+'"></span>'+(d?'Cevaplarım':'Doğru cevap'); }
function _yerVurguTemizle(){ area.querySelectorAll('.item.vurgu').forEach(function(e){ e.classList.remove('vurgu'); }); }
/* serit: Geri bildirim (ya da acik tost) ile Puanini Gor (ya da acik puan karti) ARASINDA */
function _yerDuzen(){
  if(!cozSerit||!cozSerit.classList.contains('gorunur')) return;
  var W=cozSahne.clientWidth, tostAcik=tost.classList.contains('acik'), L, R;
  if(tostAcik) L=tost.offsetLeft+tost.offsetWidth; else if(tostAc.offsetWidth) L=tostAc.offsetLeft+tostAc.offsetWidth; else L=YER_KENAR;
  if(skorPopAc.offsetWidth) _yerPilGen=Math.max(_yerPilGen,skorPopAc.offsetWidth);
  var sag=parseFloat(getComputedStyle(skorPop).right); if(isNaN(sag)) sag=YER_KENAR;
  if(skorPop.classList.contains('acik')) R=W-sag-YER_KART_GEN;
  else if(skorPopAc.offsetWidth) R=skorPopAc.offsetLeft;
  else if(skorPop.classList.contains('beliriyor')) R=W-sag-Math.max(_yerPilGen,skorPop.offsetWidth);
  else R=W-YER_KENAR;
  cozSerit.style.left=(L+YER_BOSLUK)+'px'; cozSerit.style.right=(W-R+YER_BOSLUK)+'px';
  cozSerit.classList.toggle('tostYaninda',tostAcik);
  _yerAlan(); clearTimeout(_yerAlanZ); _yerAlanZ=zamanla(_yerAlan,380);
}
/* emniyet: serit soru ogelerine yaklasirsa eslestirme alani bos ust payi kadar yukari kayar (cakisma olmaz) */
var _yerAlanZ=0;
function _yerAlan(){
  area.style.top='';
  if(!cozSerit||!cozSerit.classList.contains('gorunur')) return;
  var sc=(cozSahne.getBoundingClientRect().width/(cozSahne.offsetWidth||1))||1, st=cozSerit.getBoundingClientRect().top, alt=0, ust=1e9;
  area.querySelectorAll('.item').forEach(function(e){ var b=e.getBoundingClientRect(); if(b.height<1) return; alt=Math.max(alt,b.bottom); ust=Math.min(ust,b.top); });
  var tasma=(alt-st)/sc+8; if(!(tasma>0)) return;
  var h=ROOT.getElementById('yonerge'), pay=h?((ust-h.getBoundingClientRect().bottom)/sc-8):0;
  area.style.top=(-Math.max(0,Math.min(tasma,pay)))+'px';
}
/* animasyon sirasinda yeniden cizim (resize/enter): cozulenler yesil, kalan yanlislar kirmizi */
function _yerCiz(){
  svgEl.innerHTML='';
  matches.forEach(function(r,l){ var a=q('#colLeft',l), b=q('#colRight',r); if(a&&b) svgEl.appendChild(makePath(a,b,l)); });
  Object.keys(_yerCozulen).forEach(function(k){ k=+k; var a=q('#colLeft',k), b=q('#colRight',k); if(a&&b) svgEl.appendChild(makePath(a,b,k)); });
  wrongs.forEach(function(r,l){ if(_yerCozulen[l]||_yerCozulen[r]) return; var a=q('#colLeft',l), b=q('#colRight',r); if(a&&b) svgEl.appendChild(makeWrongPath(a,b,l)); });
}
function cozAc(){ if(_dlCoz) return;
  if(!evaluated) return;
  _yerHazirla(); var jeton=++COZ_JETON;
  if(cozEkran) cozEkran.classList.remove('acik');
  if(cozIzleBtn){ cozIzleBtn.classList.remove('gorunur'); cozIzleBtn.style.left=''; cozIzleBtn.style.bottom=''; }
  gorunumSec.classList.remove('gorunur'); gorunumSec.style.left='';
  if(skorPop.classList.contains('acik')) skorPopKapat();   /* puan karti cozumden once "Puanini Gor" piline kapanir */
  if(sonTur && !tost.classList.contains('acik')) tostAc.classList.add('gorunur');   /* Geri bildirim gorunur kalir */
  _yerAktif=true; _yerBitti=false; _yerCozulen={}; area.classList.remove('yerDokun');
  cozSerit.classList.remove('bitti'); cozSerit.classList.add('gorunur');
  gorunum='ogrenci'; isaretOgrenci(); _yerVurguTemizle(); drawLines();
  _yerYaz('<span><b>Birlikte çözelim.</b> Her öge doğru eşiyle buluşuyor.</span>');
  var bekleyen=[]; DATA.forEach(function(_,i){ if(!matches.has(i)) bekleyen.push(i); });
  var n=0;
  function adim(){
    if(jeton!==COZ_JETON) return;
    if(n>=bekleyen.length){ _yerBitir(); return; }
    var li=bekleyen[n++], L=q('#colLeft',li), R=q('#colRight',li);
    if(!L||!R){ adim(); return; }
    _yerVurguTemizle(); L.classList.remove('wrong'); L.classList.add('vurgu','sabit'); try{SES.tik();}catch(e){}
    /* ogrencinin kirmizi cizgisi ve dogru ese bagli diger kirmizi cizgi soner */
    svgEl.querySelectorAll('path.wrong-line').forEach(function(p){ var l=+p.dataset.wrongLeft, r=wrongs.get(l);
      if(l!==li && r!==li) return; p.classList.add('yerSon'); zamanla(function(){ if(p.parentNode) p.parentNode.removeChild(p); },400); });
    var eski=wrongs.get(li); if(eski!=null && !_yerCozulen[eski]){ var ee=q('#colRight',eski); if(ee) ee.classList.remove('wrong'); }
    zamanla(function(){
      if(jeton!==COZ_JETON) return;
      R.classList.remove('wrong'); R.classList.add('vurgu','sabit');
      _yerCozulen[li]=true;
      var p=makePath(L,R,li); svgEl.appendChild(p);
      try{ var len=p.getTotalLength(); p.style.strokeDasharray=len+' '+len; p.style.strokeDashoffset=len;
        if(p.animate) p.animate([{strokeDashoffset:len},{strokeDashoffset:0}],{duration:900,fill:'forwards',easing:'cubic-bezier(.4,0,.2,1)'}); else p.style.strokeDashoffset=0; }catch(e){}
      _yerYaz(cozMetin(li));
      zamanla(function(){
        if(jeton!==COZ_JETON) return;
        L.classList.remove('vurgu'); R.classList.remove('vurgu'); L.classList.add('correct'); R.classList.add('correct');
        try{SES.dogru();}catch(e){}
        zamanla(adim,1150);
      },920);
    },330);
  }
  zamanla(adim,700);
}
function _yerBitir(){
  _yerAktif=false; _yerBitti=true; _ilkCozum=false; cozGerekli=true;
  _yerVurguTemizle(); gorunumAyarla('dogru', false);
  if(cozSerit){ cozSerit.classList.add('gorunur','bitti'); _yerGecisYaz(); _yerYaz(cozSon()); }
  area.classList.add('yerDokun');
  if(sonTur && !tost.classList.contains('acik')) tostAc.classList.add('gorunur');
}
function _yerDurdur(){
  COZ_JETON++; _yerAktif=false; _yerBitti=false; _yerCozulen={}; area.classList.remove('yerDokun');
  if(cozSerit){ cozSerit.classList.remove('gorunur','bitti','tostYaninda'); cozSerit.style.left=''; cozSerit.style.right=''; } area.style.top='';
  _yerVurguTemizle();
}
/* leave / ekran gizlenince: oynayan cozum sona atlar (dogru hal + serit); bitmisse dokunulmaz */
function cozKapat(){ if(_yerAktif){ COZ_JETON++; _yerBitir(); return; } if(_yerBitti) return; cozKapatEski(); }
function cozSifirla(){ cozSifirlaEski(); _yerDurdur(); }
/*dl-cozum-gorunumu*/
/* Derslig showSolutions: dogru son hal, animasyonsuz; kayit degismez */
var _dlCoz=false;
var DL_COZ_CSS='.dl-cozum-gorunumu,.dl-cozum-gorunumu *,.dl-cozum-gorunumu *::before,.dl-cozum-gorunumu *::after{transition:none!important;animation:none!important}.dl-cozum-gorunumu #btnKontrol,.dl-cozum-gorunumu #tostAc,.dl-cozum-gorunumu #tost,.dl-cozum-gorunumu .cozIzle,.dl-cozum-gorunumu .cozEkran,.dl-cozum-gorunumu .gorunumSec{display:none!important}.dl-cozum-gorunumu #matchArea{pointer-events:none!important}';
function _dlStil(kok){ try{ var k=(kok&&kok.querySelector)?kok:document; if(k.querySelector('style[data-dl-cozum="IK04"]'))return; var s=document.createElement('style'); s.setAttribute('data-dl-cozum','IK04'); s.textContent=DL_COZ_CSS; (k.head||k).appendChild(s); }catch(e){} }
function _dlYerinde(o,k){ if(!o||!k||typeof o!=='object')return; Object.keys(o).forEach(function(x){ if(!(x in k)) delete o[x]; }); Object.keys(k).forEach(function(x){ o[x]=k[x]; }); }
function _dlCizgiler(){
  svgEl.innerHTML='';
  DATA.forEach(function(_,i){ var lEl=q('#colLeft',i), rEl=q('#colRight',i); if(lEl&&rEl){ var p=makePath(lEl,rEl,i); p.style.strokeDasharray=''; p.style.strokeDashoffset=''; svgEl.appendChild(p); } });
}
function dlCozumGoster(){ _yerDurdur();
  var sh=ROOT.getElementById('sahne');
  _dlCoz=true; _dlStil(ROOT); if(sh) sh.classList.add('dl-cozum-gorunumu');
  COZ_JETON++; if(cozEkran) cozEkran.classList.remove('acik'); if(cozIzleBtn) cozIzleBtn.classList.remove('gorunur');
  try{ if(drag){ temizleDrag(drag); drag=null; } }catch(e){}
  selected=null;
  area.querySelectorAll('.item').forEach(function(e){ e.classList.remove('tentative','selected','wrong','drop-hedef','suruluyor'); e.classList.add('correct','sabit'); e.getAnimations&&e.getAnimations().forEach(function(a){ try{a.cancel();}catch(_){} }); });
  sagSirala(rightOrder,false);
  _dlCizgiler();
  gorunumSec.classList.remove('gorunur');
  skorPop.classList.remove('acik','beliriyor'); if(evaluated) skorPopAc.classList.add('gorunur');
  tost.classList.remove('acik'); tostAc.classList.remove('gorunur');
  btnKontrol.style.display='none';
}
function _dlCozKapat(){ _dlCoz=false; var sh=ROOT.getElementById('sahne'); if(sh) sh.classList.remove('dl-cozum-gorunumu'); }
function sifirla(){
  _dlCozKapat();
  cozSifirla();
  evaluated=false;_completed=false;sonTur=null;gorunum='ogrenci';gorunumSec.classList.remove('gorunur');area.classList.remove('sola');
  matches.clear();wrongs.clear();tentative.clear();tentativeR.clear();
  ROOT.getElementById('colLeft').innerHTML='';ROOT.getElementById('colRight').innerHTML='';svgEl.innerHTML='';
  DATA.forEach((pair,i)=>{ ROOT.getElementById('colLeft').appendChild(makeItem(pair.left,'left',i)); });
  rightOrder.sort(()=>Math.random()-0.5);
  rightOrder.forEach(dataIdx=>{ ROOT.getElementById('colRight').appendChild(makeItem(DATA[dataIdx].right,'right',dataIdx)); });
  btnKontrol.style.display='';btnKontrol.classList.remove('solar','hazir');
  skorPop.classList.remove('acik','beliriyor');skorPopAc.classList.remove('gorunur');
  tost.classList.remove('acik');tostAc.classList.remove('gorunur','acildi');
  updateKontrolBtn();
  if(BLOCK){_kaydet();puanBildir(0,TOPLAM);}
}
if(BLOCK){
  _geriYukle();
  _kaydet();
  puanBildir(matches.size,TOPLAM);
  if(BLOCK.on){ olayBagla('reset',sifirla); olayBagla('cp:resize',drawLines); olayBagla('enter',drawLines); olayBagla('leave',function(){ cozKapat(); }); }
}


  var boyutIzleyici=new ResizeObserver(function(){if(islem.aktif)drawLines();});boyutIzleyici.observe(area);islem.temiz.push(function(){boyutIzleyici.disconnect();});olayBagla('enter',function(){kare(drawLines);});


  // Çözüm görünümü kaynak cevap anahtarını okur; öğrenci modeline ve puanına yazmaz.
  function ogretmenCozumunuGoster(){ dlCozumGoster();
    var eski=ROOT.querySelector('[data-dl-ogretmen-cozum]');if(eski)eski.remove();
    var panel=document.createElement('aside');panel.setAttribute('data-dl-ogretmen-cozum','');panel.setAttribute('aria-label','Doğru cevaplar');
    panel.style.cssText='position:absolute;right:8px;bottom:8px;max-width:78%;max-height:60%;overflow:auto;padding:14px;background:#fff;border:2px solid #2FB673;border-radius:14px;color:#1A2B3C;font:600 16px/1.5 Nunito,system-ui;z-index:9999;box-sizing:border-box';
    var baslik=document.createElement('strong');baslik.textContent='Doğru cevaplar';panel.appendChild(baslik);var liste=document.createElement('ol');
    (ICERIK.ciftler.map(function(x){return x.sol+' → '+x.sag;})).forEach(function(m){var satir=document.createElement('li');var metin=document.createElement('span');metin.innerHTML=m;satir.textContent=metin.textContent;liste.appendChild(satir);});panel.appendChild(liste);
    var kap=ROOT.querySelector('#sahne,.sahne,#mkw-root,#prd-root,#dd-wrap,.hkt-wrap')||ROOT.body||ROOT;kap.appendChild(panel);
    islem.temiz.push(function(){panel.remove();});
  }
  olayBagla('leave',function(){kaydiYaz();});olayBagla('enter',function(){});olayBagla('showSolutions',ogretmenCozumunuGoster);sonucGonderildi=!!(evaluated);kuruluyor=false;K.baslangicBildir(kayitDurumu());K.kurulumBitir();
})();
