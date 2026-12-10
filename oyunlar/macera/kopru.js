(function () {
  'use strict';
  // İlk satırda ve senkron: Derslig HTML Block örneğini al
  var block = (window.DersligHtmlBlockFor || function () { return null; })(document.currentScript);
  var ROOT = (block && block.root) ? block.root : document;
  var kap = ROOT.querySelector('.dk-kap');
  if (!kap) return;
  var cerceve = kap.querySelector('iframe');
  if (!cerceve) return;

  // ---------- Puan ----------
  // Oyun her bitişte {kaynak:"horoz-zo-macera", olay:"bitti", dogru, yanlis, ...} gönderir.
  // Derslig puanı: İLK bitirilen oyundaki doğru sayısı (en çok MAX). Sonraki oyunlar puanı değiştirmez,
  // yalnız "en iyi" kaydını günceller. İlk oyun bitince etkinlik bir kez tamamlanır (geçme: MAX'ın yarısı).
  // Derslig "Yeniden dene" sıfırdan başlatır.
  var KAYNAK = 'horoz-zo-macera', MAX = 10;

  function taze() { return { surum: 1, ilk: -1, en: 0, oyun: 0, completed: false, score: 0, max: MAX }; }
  function sayi(v, alt, ust, yedek) { v = parseInt(v, 10); return isNaN(v) ? yedek : Math.max(alt, Math.min(ust, v)); }
  function yukle(p) {
    var s = taze();
    if (!p || typeof p !== 'object' || p.surum !== 1) return s;
    s.ilk = sayi(p.ilk, -1, MAX, -1);
    s.en = Math.max(sayi(p.en, 0, MAX, 0), s.ilk);
    s.oyun = sayi(p.oyun, 0, 100000, 0);
    s.score = Math.max(0, s.ilk);
    s.completed = !!p.completed && s.ilk >= 0;
    return s;
  }

  var kayit = null;
  if (block) {
    try { kayit = block.getCurrentState ? block.getCurrentState() : null; } catch (e) { }
    if (!kayit || kayit.surum !== 1) kayit = block.previousState;
  }
  var durum = yukle(kayit);

  // Açılış: sabit maksimumu bildir; yeni kayıt yazma, tamamlanma üretme
  if (block) { try { block.setScore(durum.score, MAX); } catch (e) { } }

  function sonucAl(v) {
    var p = sayi(v.dogru, 0, MAX, 0);
    durum.oyun++;
    if (p > durum.en) durum.en = p;
    var ilkKez = durum.ilk < 0;
    if (ilkKez) { durum.ilk = p; durum.score = p; }
    var bitti = ilkKez && !durum.completed;
    if (bitti) durum.completed = true;
    if (!block) return;
    try {
      block.setState(JSON.parse(JSON.stringify(durum)));   // önce cevap kaydı
      if (ilkKez) block.setScore(durum.score, MAX);          // sonra toplam
      if (bitti) block.complete(durum.score * 2 >= MAX);     // bir kez
    } catch (e) { }
  }

  function sifirla() {
    durum = taze();
    try { block.setScore(0, MAX); } catch (e) { }
  }

  // Betik her yeniden kurulumda tekrar çalışır: önceki dinleyicileri sök, sonuç iki kez sayılmasın
  if (typeof kap.__dkSok === 'function') kap.__dkSok();
  if (block && block.on) block.on('reset', sifirla);
  function mesaj(e) {
    if (e.source !== cerceve.contentWindow) return;   // yalnız bu bloğun oyunu
    var d = e.data;
    if (!d || typeof d !== 'object' || d.kaynak !== KAYNAK) return;
    if (d.olay === 'bitti') sonucAl(d);
  }
  window.addEventListener('message', mesaj);

  // Slaytın uyguladığı ölçeği oyuna bildir (keskin çizim için)
  function olcekBildir() {
    if (!cerceve.contentWindow) return;
    var w = kap.getBoundingClientRect().width;
    if (w > 0) cerceve.contentWindow.postMessage({ dkOlcek: w / 1280 }, '*');
  }
  var sayac = setInterval(function () {
    if (!kap.isConnected) { clearInterval(sayac); return; }
    olcekBildir();
  }, 1000);
  window.addEventListener('resize', olcekBildir);
  cerceve.addEventListener('load', olcekBildir);
  kap.__dkSok = function () {
    window.removeEventListener('message', mesaj);
    window.removeEventListener('resize', olcekBildir);
    cerceve.removeEventListener('load', olcekBildir);
    if (block && block.off) { try { block.off('reset', sifirla); } catch (e) { } }
    clearInterval(sayac);
  };
})();
