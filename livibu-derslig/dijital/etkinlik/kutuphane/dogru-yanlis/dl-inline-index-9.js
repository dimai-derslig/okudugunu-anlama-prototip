/* DERSLIG_LOADER_V2_BACKPORT */
  /* dsl-loader-v2.1 · satir ici onyukleme · bagimsiz ve idempotent
     Perde bu betik cozumlenir cozumlenmez, ilk boyamadan ONCE kalkar.
     Kapanis sabit bir sureye degil, icerigin kendi hazir olma isaretlerine baglidir. */
  (function (global) {
    'use strict';
    var ISIM = 'DersligLoaderV2Backport';
    var API = global[ISIM] || {};
    if (API.__v21) { return; }

    function sayi(deger, varsayilan) {
      var n = parseInt(deger, 10);
      return isFinite(n) && n >= 0 ? n : varsayilan;
    }

    /* Kurulmus kaplar. Boylece hazir()/kanit() sabit bir secici bilmek zorunda
       degildir: eski ZIP App'te .app-root, yeni DersligHtmlBlock'ta .mkw-wrap
       ya da block.root olabilir. */
    var KAPLAR = API.__kaplar || (API.__kaplar = []);
    var ARANAN = '.app-root,.mkw-wrap,[data-dsl-loader-kok]';

    function perdeBul(kap) {
      return kap.querySelector('.dsl-loader[data-dsl-loader="dsl-loader-v2"]');
    }

    /* Kap secimi: verilen dugum bir ELEMENT ise dogrudan o kullanilir - perde
       zaten onun ilk cocugudur. Yalnizca belge/parca verildiginde secici aranir. */
    API.kur = function (root) {
      var kap = null;
      if (root && root.nodeType === 1) {
        kap = perdeBul(root) ? root : (root.querySelector ? root.querySelector(ARANAN) : null);
      }
      if (!kap && root && typeof root.querySelector === 'function') kap = root.querySelector(ARANAN);
      if (!kap) kap = document.querySelector(ARANAN);
      if (!kap) return null;
      if (kap.__dlLoaderKaniti) return kap.__dlLoaderKaniti;

      var ov = perdeBul(kap);
      if (!ov) return null;
      KAPLAR.push(kap);

      /* Icerige gore ayarlanabilir sinirlar: kok oge uzerinde
         data-dsl-loader-min / data-dsl-loader-max / data-dsl-loader-sessizlik */
      var MIN = sayi(kap.getAttribute('data-dsl-loader-min'), 400);
      var MAX = sayi(kap.getAttribute('data-dsl-loader-max'), 8000);
      var SESSIZLIK = sayi(kap.getAttribute('data-dsl-loader-sessizlik'), 200);
      var YUK_SINIRI = Math.min(MAX, 6000);
      var MEDYA_SINIRI = Math.min(MAX, 5000);
      var FONT_SINIRI = 1500;
      var SAKIN_SINIRI = Math.min(MAX, 4000);
      var ICERIK_SINIRI = Math.min(MAX, 5000);

      var kanit = {
        kimlik: 'dsl-loader-v2.1', durum: 'BEKLIYOR', neden: null,
        baslangicMs: Date.now(), bitisMs: null, sureMs: null,
        adimlar: {}, min: MIN, max: MAX
      };
      kap.__dlLoaderKaniti = kanit;
      kap.setAttribute('data-dsl-loader-durum', 'bekliyor');
      kap.setAttribute('data-dsl-loader-sonuc', 'bekliyor');
      kap.setAttribute('aria-busy', 'true');

      var bitti = false;
      var sinirZamani = setTimeout(function () { kapat('guvenlik-zaman-asimi'); }, MAX);

      function adim(ad) { kanit.adimlar[ad] = Date.now() - kanit.baslangicMs; }

      function kapat(neden) {
        if (bitti) return;
        bitti = true;
        clearTimeout(sinirZamani);
        var gecen = Date.now() - kanit.baslangicMs;
        setTimeout(function () {
          kanit.durum = neden === 'hazir' || neden === 'icerik-bildirdi' ? 'PASS' : 'TIMEOUT';
          kanit.neden = neden;
          kanit.bitisMs = Date.now();
          kanit.sureMs = kanit.bitisMs - kanit.baslangicMs;
          /* Ayni karede: icerik gorunur olur, perde solmaya baslar. */
          kap.setAttribute('data-dsl-loader-durum', 'cikis');
          kap.setAttribute('data-dsl-loader-sonuc', kanit.durum.toLowerCase());
          kap.setAttribute('aria-busy', 'false');
          setTimeout(function () {
            kap.setAttribute('data-dsl-loader-durum', 'tamam');
            if (ov.parentNode) ov.parentNode.removeChild(ov);
            try {
              var olay = document.createEvent('CustomEvent');
              olay.initCustomEvent('dsl-loader-kapandi', true, false, kanit);
              kap.dispatchEvent(olay);
            } catch (e) { /* olay yayimlanamadiysa kanit yine niteliklerde. */ }
          }, 420);
        }, Math.max(0, MIN - gecen));
      }

      kanit.kapat = kapat;

      /* 1) Belge yuklendi mi */
      function belgeYuklendi(sonra) {
        if (document.readyState === 'complete') { adim('belge'); sonra(); return; }
        var tamam = false;
        function bitir() {
          if (tamam) return;
          tamam = true;
          adim('belge');
          sonra();
        }
        if (global.addEventListener) global.addEventListener('load', bitir, false);
        setTimeout(bitir, YUK_SINIRI);
      }

      /* 2) Fontlar */
      function fontlar(sonra) {
        var tamam = false;
        function bitir() {
          if (tamam) return;
          tamam = true;
          adim('font');
          sonra();
        }
        setTimeout(bitir, FONT_SINIRI);
        try {
          if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
            document.fonts.ready.then(bitir, bitir);
            return;
          }
        } catch (e) { /* yoksa sinir zamanlayicisi devralir. */ }
        bitir();
      }

      /* 3) Medya: gorsel, video, ses (loader'in kendi dugumleri haric) */
      function medyalar(etiket, sonra) {
        var hepsi = kap.querySelectorAll('img,video,audio');
        var liste = [];
        for (var i = 0; i < hepsi.length; i += 1) {
          var d = hepsi[i];
          if (ov.contains(d)) continue;
          var etiketAdi = String(d.tagName || '').toLowerCase();
          if (etiketAdi === 'img') {
            if (!d.getAttribute('src') && !d.getAttribute('srcset')) continue;
          } else if (!d.getAttribute('src') && !d.querySelector('source')) {
            continue;
          }
          liste.push(d);
        }
        kanit.adimlar[etiket + 'Sayisi'] = liste.length;
        if (!liste.length) { adim(etiket); sonra(); return; }

        var kalan = liste.length, kapandi = false;
        var genelSinir = setTimeout(function () { bitirHepsi(); }, MEDYA_SINIRI);
        function bitirHepsi() {
          if (kapandi) return;
          kapandi = true;
          clearTimeout(genelSinir);
          adim(etiket);
          sonra();
        }
        function birTane() {
          kalan -= 1;
          if (kalan <= 0) bitirHepsi();
        }
        for (var j = 0; j < liste.length; j += 1) {
          (function (d) {
            var img = String(d.tagName || '').toLowerCase() === 'img';
            /* "Sonuclandi" olcutu basari degil, DENEMENIN BITMESIDIR.
               Kirik/404 gorselde img.complete true, naturalWidth 0 olur ve
               'error' olayi biz dinlemeye baslamadan gecmis olabilir; bunu
               "hazir degil" saymak perdeyi bosuna zaman asimina kadar bekletir.
               Eski iceriklerde eksik gorsel sik gorulur. */
            var hazir = img ? !!d.complete : (d.readyState >= 2 || !!d.error);
            if (hazir) { birTane(); return; }
            var sayildi = false;
            function say() {
              if (sayildi) return;
              sayildi = true;
              birTane();
            }
            d.addEventListener(img ? 'load' : 'loadeddata', say, false);
            d.addEventListener('error', say, false);
            /* Bir dugum takilirsa digerlerini bekletmesin. */
            setTimeout(say, MEDYA_SINIRI);
          }(liste[j]));
        }
      }

      /* 3.5) Icerik gercekten basildi mi?
            Kap perde disinda hicbir icerik ogesi tasimiyorsa DOM "durulmus" degil,
            henuz BASLAMAMISTIR. Bu ayrimi yapmazsak gec render eden bloklarda
            perde bos kaba bakarken kalkar. */
      function icerikVarMi() {
        for (var i = 0; i < kap.children.length; i += 1) {
          var c = kap.children[i];
          if (c === ov) continue;
          var t = String(c.tagName || '').toLowerCase();
          if (t === 'script' || t === 'style' || t === 'link' || t === 'template') continue;
          return true;
        }
        return false;
      }

      function icerikBekle(sonra) {
        if (icerikVarMi()) { adim('icerik'); sonra(); return; }
        var tamam = false;
        function bitir() {
          if (tamam) return;
          tamam = true;
          clearTimeout(sert);
          clearInterval(yoklama);
          if (gozlemci) { try { gozlemci.disconnect(); } catch (e) {} }
          adim('icerik');
          sonra();
        }
        var sert = setTimeout(function () {
          kanit.adimlar.icerikSertSinir = true;
          bitir();
        }, ICERIK_SINIRI);
        var Gozlemci = global.MutationObserver || global.WebKitMutationObserver;
        var gozlemci = null;
        if (Gozlemci) {
          gozlemci = new Gozlemci(function () { if (icerikVarMi()) bitir(); });
          try { gozlemci.observe(kap, { childList: true }); } catch (e) {}
        }
        /* MutationObserver yoksa ya da kacirirsa yedek yoklama. */
        var yoklama = setInterval(function () { if (icerikVarMi()) bitir(); }, 60);
      }

      /* 4) DOM durulmasi: async render eden icerikler icin.
            app-root icinde SESSIZLIK ms boyunca degisiklik olmazsa icerik oturmus sayilir. */
      function domSakinlesti(sonra) {
        var tamam = false;
        function bitir() {
          if (tamam) return;
          tamam = true;
          clearTimeout(bekleme);
          clearTimeout(sertSinir);
          if (gozlemci) { try { gozlemci.disconnect(); } catch (e) {} }
          adim('sakin');
          sonra();
        }
        var Gozlemci = global.MutationObserver || global.WebKitMutationObserver;
        var gozlemci = null;
        var sertSinir = setTimeout(function () {
          kanit.adimlar.sakinSertSinir = true;
          bitir();
        }, SAKIN_SINIRI);
        var bekleme = setTimeout(bitir, SESSIZLIK);
        if (!Gozlemci) return;
        gozlemci = new Gozlemci(function (kayitlar) {
          for (var i = 0; i < kayitlar.length; i += 1) {
            var hedef = kayitlar[i].target;
            if (hedef && ov.contains(hedef)) continue; /* perdenin kendi animasyonu sayilmaz */
            clearTimeout(bekleme);
            bekleme = setTimeout(bitir, SESSIZLIK);
            return;
          }
        });
        try {
          /* Yalniz yapisal degisiklik izlenir. Stil/sinif oynatan surekli animasyonlar
             "icerik hazir degil" sayilmaz; yoksa animasyonlu icerik hicbir zaman durulmaz. */
          gozlemci.observe(kap, { childList: true, subtree: true, characterData: true });
        } catch (e) { /* gozlemlenemezse zamanlayici devralir. */ }
      }

      /* 5) Iki yerleseme karesi: son duzenin boyanmasini bekle */
      function ikiKare(sonra) {
        var raf = global.requestAnimationFrame;
        if (!raf) { setTimeout(sonra, 32); return; }
        raf(function () { raf(function () { adim('kare'); sonra(); }); });
      }

      belgeYuklendi(function () {
        icerikBekle(function () {
          fontlar(function () {
            medyalar('medya', function () {
              domSakinlesti(function () {
                /* Durulma sirasinda eklenen yeni medya icin ikinci gecis. */
                medyalar('medya2', function () {
                  ikiKare(function () { kapat('hazir'); });
                });
              });
            });
          });
        });
      });

      return kanit;
    };

    /* Icerik kendi hazir oldugunu bildirmek isterse:
       window.DersligLoaderV2Backport.hazir();
       Belirli bir kok icin: hazir(block.root) */
    API.hazir = function (root) {
      var hedefler = [];
      if (root && root.nodeType === 1 && root.__dlLoaderKaniti) hedefler.push(root);
      else if (root && root.nodeType === 1) {
        for (var i = 0; i < KAPLAR.length; i += 1) {
          if (root === KAPLAR[i] || root.contains(KAPLAR[i]) || KAPLAR[i].contains(root)) hedefler.push(KAPLAR[i]);
        }
      } else { hedefler = KAPLAR.slice(); }
      var son = null;
      for (var j = 0; j < hedefler.length; j += 1) {
        var k = hedefler[j].__dlLoaderKaniti;
        if (k && typeof k.kapat === 'function') { k.kapat('icerik-bildirdi'); son = k; }
      }
      return son;
    };

    /* Kanit: argumansiz ilk kabi, element verilirse onunkini dondurur. */
    API.kanit = function (root) {
      if (root && root.nodeType === 1) return root.__dlLoaderKaniti || null;
      return (KAPLAR[0] && KAPLAR[0].__dlLoaderKaniti) || null;
    };

    /* Butun kaplarin kaniti (birden fazla blok ayni sayfadaysa). */
    API.kanitlar = function () {
      var liste = [];
      for (var i = 0; i < KAPLAR.length; i += 1) {
        if (KAPLAR[i].__dlLoaderKaniti) liste.push(KAPLAR[i].__dlLoaderKaniti);
      }
      return liste;
    };

    API.__v21 = true;
    global[ISIM] = API;

    /* Perdeyi HEMEN ac: app.js beklenmez, harici dosya beklenmez. */
    var yer = document.currentScript && document.currentScript.parentNode;
    API.kur(yer || document);
  }(window));
