/* =====================================================================
   dl-kabuk.js — Derslig ortak kabuk (TÜM içeriklerde aynı)

   NE YAPAR: Protokolün ve kurumsal tasarım spec'inin tekrar eden kısmını
   kütüphaneye alır. İçeriğin app.js'i böylece SADECE pedagojiyi yazar.

   Kapsam:
     • İki akış modu: 'tekSeferlik' (varsayılan) · 'sinirsiz' (deneme + ipucu)
     • Kontrol Et → puan kartı morph (halka + sayaç + kenar parlama)
     • Sonuç rozeti döngüsü (× → rozet → tekrar aç)
     • Geri bildirim tostu (otomatik AÇILMAZ, açılana kadar parlar)
     • Mavi bilgi divi (boşsa kaldırılır)
     • (Kutlama efekti YOK — konfeti ve kutlama sesi kullanılmaz)
     • Etkileşim sesleri (tik/sec/snap/birak/ac/kapat/ipucu) · zamanlayıcı temizliği
     • fit scale() için koordinat dönüşümü (toContent)
     • setScore/setState/complete sarmalayıcıları (complete tek seferlik)
     • HTML Block font mirası (özel font yüklenmez)

   ⚠️ Bu dosya `block` instance'ını KENDİ ALMAZ. Instance app.js'in İLK
   SATIRINDA senkron alınıp buraya parametre olarak verilir — çünkü plugin
   paylaşımlı bir global slot kullanır ve gecikmeli okuma yanlış widget'ı verir.

   ⚠️ IDEMPOTENT: runtime script'leri her attach'ta yeniden çalıştırır.
   ===================================================================== */
(function () {
  if (window.DersligKabuk) return;

  /* K49: HTML Block çocuk olayı, bütün içerik sonucu değildir.
     2026-10-05 canlı host buildXApiEvent parent bağlamını kurmuyor.
     Yalnız bu instance'ın public trigger API'sini sar; H5P globali, backend,
     host iç puan alanları ve üst sunumun Bitir davranışı değiştirilmez. */
  function puanKoprusuKur(block) {
    if (!block || !block.trigger) return null;
    if (block.__dlPuanKoprusu) return block.__dlPuanKoprusu;
    var kopru = { surum: '1.0.0', asama: 'ilerleme', engel: null };
    var original = block.trigger;
    block.trigger = function (event) {
      var statement = event && event.data && event.data.statement;
      if (statement) {
        var verb = typeof event.getVerb === 'function' ? event.getVerb() : event.verb;
        var scored = verb === 'answered' || verb === 'completed';
        // Restore puanı hostta kurulur; cevap/tamamlama yeniden yayımlanmaz.
        if (kopru.asama === 'geri-yukleme' &&
            (scored || verb === 'interacted')) {
          if (verb === 'interacted') kopru.bekleyenEtkilesim = event;
          return;
        }
        var child = !!(block.subContentId || block.parent);
        if (child) {
          var parent = block.parent, seen = [];
          while (parent && !parent.contentId && !parent.subContentId && seen.indexOf(parent) < 0) {
            seen.push(parent); parent = parent.parent;
          }
          var context = statement.context || (statement.context = {});
          var activities = context.contextActivities || (context.contextActivities = {});
          if (!activities.parent || !activities.parent.length) {
            // Slayt sarmalayıcısı bir içerik değildir; CP/IV atasına çık.
            var id = null;
            if (parent && (parent.contentId || parent.subContentId) && typeof event.getContentXAPIId === 'function') {
              try { id = event.getContentXAPIId(parent); } catch (ignore) { id = null; }
            }
            if (!id && block.contentId && window.H5PIntegration && window.H5PIntegration.contents) {
              var meta = window.H5PIntegration.contents['cid-' + block.contentId];
              if (meta) id = meta.url;
            }
            if (id) activities.parent = [{ id: id, objectType: 'Activity' }];
            else if (scored) {
              kopru.engel = 'Ust icerik kimligi bulunamadi; sonuc olayi gonderilmedi.';
              if (window.console) console.error(kopru.engel);
              return;
            }
          }
        } else if (scored && kopru.asama !== 'bitis') {
          // Tek başına HTML Block'ta da ara puan sonuç değildir.
          return;
        }
      }
      return original.apply(this, arguments);
    };
    kopru.etkilesim = function () {
      var event = kopru.bekleyenEtkilesim;
      if (!event) return;
      kopru.bekleyenEtkilesim = null;
      block.trigger(event);
    };
    kopru.calistir = function (asama, fn) {
      var onceki = kopru.asama; kopru.asama = asama;
      try { return fn(); } finally { kopru.asama = onceki; }
    };
    block.__dlPuanKoprusu = kopru;
    return kopru;
  }

  function kur(opt) {
    var block = opt.block || null;
    var puanKoprusu = puanKoprusuKur(block);
    var ROOT  = opt.root || document;
    var q = function (s) { return ROOT.querySelector(s); };

    /* MOD — iki akış desteklenir:
         'tekSeferlik' (varsayılan): Kontrol Et bir kez, sonuç kesin
         'sinirsiz'   : doğruya ulaşana kadar denenebilir; yanlışta buton
                        pasifleşir, cevap değişince aktifleşir, KIRMIZI YOK,
                        2. yanlıştan sonra kademeli ipucu belirir
       Kaynak: no8 (nesneyle cevapla) deseni. */
    var MOD = (opt.mod === 'sinirsiz') ? 'sinirsiz' : 'tekSeferlik';
    var IPUCULAR = opt.ipucular || [];        // ['1. ipucu', '2. ipucu', ...]
    var denemeSayisi = 0;
    /* Sınırsız modda yanlış denemede de puan kartı açılır (0 puanla). Kartın
       "/ N puan" yazısı için toplam gerekiyor; tekil sorularda 1. */
    var MAX = (typeof opt.max === 'number' && opt.max > 0) ? opt.max : 1;
    var kartZaman = null;                     // bekleyen puan kartı morph'u

    /* SES — etkileşim sesleri (KARARLAR K12).
       Kutlama sesi DEĞİL (o K7 ile kaldırıldı); bunlar dokunsal dönüt.
       opt.sesKapali = true ile tamamen sessiz içerik üretilebilir. */
    var SES_ACIK = !opt.sesKapali;
    var sonTik = 0;

    var el = {
      app:        q('#app-root'),
      btn:        q('#ex-kontrol'),
      skorPop:    q('#ex-skorPop'),
      skorGov:    q('#ex-skorPopGov'),
      skorKapat:  q('#ex-skorPopKapat'),
      skorAc:     q('#ex-skorPopAc'),
      tost:       q('#ex-tost'),
      tostBaslik: q('#ex-tostBaslik'),
      tostGovde:  q('#ex-tostGovde'),
      tostKapat:  q('#ex-tostKapat'),
      tostAc:     q('#ex-tostAc'),
      bilgi:      q('#ex-bilgi'),
      katman:     q('#ex-katman'),
      esleAlan:   q('#ex-esleAlan')          // eşleştirme sahnesi — K20
    };

    if (el.app && el.app.__dlCozumSahnesi && el.app.__dlCozumSahnesi.dispose) {
      el.app.__dlCozumSahnesi.dispose();
      delete el.app.__dlCozumSahnesi;
    }

    /* Loader daha sonra kurulan pedagojik motorlardan bağımsızdır. Kanıt
       `.app-root.__dlLoaderKaniti` üzerinde kalır; perde DOM'dan silinse bile
       gerçek tarayıcı kapısı hazır kapanışı ile güvenlik zaman aşımını ayırır. */
    var loaderKaniti = loaderKur();

    /* Mavi bilgi divi: metin verilmediyse tamamen kaldırılır (boş yer bırakmaz) */
    function bilgiYaz(metin) {
      if (!el.bilgi) return;
      if (metin) { el.bilgi.innerHTML = metin; el.bilgi.classList.remove('ex-gizli'); }
      else { el.bilgi.innerHTML = ''; el.bilgi.classList.add('ex-gizli'); }
    }

    /* Kademeli ipucu öğesi — HTML'de yoksa kabuk oluşturur */
    var ipucuEl = q('#ex-ipucu');
    if (!ipucuEl && MOD === 'sinirsiz' && el.app) {
      ipucuEl = document.createElement('div');
      ipucuEl.className = 'ex-ipucu';
      ipucuEl.id = 'ex-ipucu';
      ipucuEl.setAttribute('role', 'status');
      el.app.appendChild(ipucuEl);            // block.root içinde kalır
    }
    el.ipucu = ipucuEl;

    /* ---------- OLAY BAĞLAMA — mükerrer dinleyici koruması ----------
       PROTOKOL §0.2: script'ler her attach/re-render'da yeniden çalışır, ama
       DOM ayakta kalır. Düz `addEventListener` her mount'ta bir dinleyici daha
       ekler → ikinci mount'tan sonra tek tıklama iki kez işlenir.

       Ampirik olarak doğrulandı: iki kez mount edilen içerikte `complete()`
       İKİ KEZ çağrılıyordu (PROTOKOL §2 "tek seferlik" ihlali). Hata Faz 0'dan
       beri vardı; `state.completed` guard'ı işe yaramıyor çünkü her mount kendi
       `state` nesnesini kuruyor.

       Çözüm: dinleyici düğümün üzerinde adlandırılmış bir alanda saklanır ve
       yenisi bağlanmadan önce eskisi sökülür. İçerik de bunu kullanmalı —
       `K.bagla(...)` / `K.kontrolBagla(...)`. Düz addEventListener kullanan
       içerik bu korumadan yararlanamaz. */
    function bagla(node, tip, fn, anahtar) {
      if (!node || !fn) return;
      var alan = '__dl_' + (anahtar || tip);
      if (node[alan]) node.removeEventListener(tip, node[alan]);
      node[alan] = fn;
      node.addEventListener(tip, fn);
    }
    var cozumGorunumu = false;
    function kontrolBagla(fn) { bagla(el.btn, 'click', function (e) {
      if (!cozumGorunumu) fn(e);
    }, 'kontrol'); }

    /* ---------- zamanlayıcılar (slayt değişince temizlenir) ---------- */
    var zaman = [];
    function sonra(fn, ms) { var id = setTimeout(fn, ms); zaman.push(id); return id; }
    function zamanTemizle() { matKapat(false); zaman.forEach(clearTimeout); zaman = []; cozumSahnesiIptal(); }

    /* K46: yalnız pedagojik çözüm zamanları 2 kat; kart/loader/etkileşim aynı. */
    function cozumSuresi(ms) { return Math.max(0, Number(ms) || 0) * 2; }
    function cozumSonra(fn, ms, opt) {
      var nesil = cozumSahnesiOpt ? cozumSahnesiNesil : null;
      return sonra(function () {
        if (nesil !== null && nesil !== cozumSahnesiNesil) return;
        fn();
      }, opt && opt.gercekSure === true ? Math.max(0, Number(ms) || 0) : cozumSuresi(ms));
    }

    /* K46: standart kart DEĞİŞMEZ. Kısa tablo kartın üstündeki geniş alanı
       kullanır; aşağı uzayan tablo güvenli sol genişliğe döner. CSS'teki
       960px fallback ölçüm/ResizeObserver yoksa da koruma sağlar. */
    function kartGuvenliTabloKur() {
      var tablo = q('.ex-tablo[data-dl-kart-guvenli="otomatik"]');
      if (!tablo || !el.app || !el.skorPop) return;
      var eski = tablo.__dlKartGuvenli;
      if (eski) eski.dispose();
      var ro = null, raf = null, kapali = false, sonImza = '';
      var alan = tablo.parentElement;
      var serit = q('.ex-isaretAraclar');
      var oncekiMax = tablo.style.maxWidth, oncekiSeritMax = serit && serit.style.maxWidth;
      function imza() {
        return [el.app, alan, tablo].map(function (n) {
          var r = n.getBoundingClientRect();
          return [r.left, r.top, r.width, r.height].join(',');
        }).join('|');
      }
      function olc(zorla) {
        if (kapali || !tablo.isConnected) return;
        var ar = el.app.getBoundingClientRect();
        var sx = ar.width / el.app.offsetWidth, sy = ar.height / el.app.offsetHeight;
        if (!(sx > 0 && sy > 0) || !alan.clientWidth) return;
        if (!zorla && imza() === sonImza) return;
        /* Gerçek açık kartın sabit standart geometrisi, mantık testiyle korunur. */
        var kartSol = ar.right - (31 + 220) * sx;
        var kartUst = ar.bottom - (22 + 209) * sy;
        tablo.style.maxWidth = '100%';
        var tr = tablo.getBoundingClientRect();
        var ustte = tr.bottom <= kartUst - 16 * sy;
        if (!ustte) {
          tablo.style.maxWidth = Math.max(0, Math.floor((kartSol - tr.left) / sx - 16)) + 'px';
        }
        tablo.setAttribute('data-dl-kart-yerlesim', ustte ? 'ust' : 'sol');
        if (serit) serit.style.maxWidth = (tablo.getBoundingClientRect().width / sx) + 'px';
        sonImza = imza();
      }
      function planla() {
        if (kapali || raf !== null) return;
        raf = window.requestAnimationFrame(function () { raf = null; olc(false); });
      }
      function dispose() {
        kapali = true;
        if (ro) ro.disconnect();
        if (raf !== null) window.cancelAnimationFrame(raf);
        tablo.style.maxWidth = oncekiMax;
        if (serit) serit.style.maxWidth = oncekiSeritMax;
      }
      tablo.__dlKartGuvenli = { yenile: function () { olc(true); }, dispose: dispose };
      if (typeof window.ResizeObserver === 'function') {
        ro = new window.ResizeObserver(planla);
        ro.observe(el.app); ro.observe(alan); ro.observe(tablo);
        olc(true);
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(function () { if (!kapali) olc(true); });
        }
      }
    }


    /* ---------- ses ----------
       Web Audio sentezi (dosya yok). AudioContext ilk kullanıcı hareketinde
       başlar — her çağrı bir tıklama/sürükleme sonrası olduğu için autoplay
       politikası sorun çıkarmaz. */
    function ses(ad) {
      if (!SES_ACIK) return;
      try { if (window.DersligSes && window.DersligSes[ad]) window.DersligSes[ad](); } catch (e) {}
    }

    /* Etkileşim sesleri — içeriğin çağıracağı kısayollar (KARARLAR K12) */
    function sesSec()   { ses('sec'); }        // şık/öğe seçimi
    function sesSnap()  { ses('snap'); }       // hedefe oturma
    function sesBirak() { ses('birak'); }      // hedef dışına bırakma
    /* Sürgü/knob her adımda: kısa tik. Hızlı sürüklemede boğulmasın diye
       40 ms altındaki tekrarlar yutulur. */
    function sesTik() {
      var t = Date.now();
      if (t - sonTik < 40) return;
      sonTik = t;
      ses('tik');
    }

    /* ---------- fit scale() → içerik koordinatı ---------- */
    function toContent(clientX, clientY, kap) {
      var k = kap || el.app, r = k.getBoundingClientRect();
      /* SVGSVGElement tarayıcıda `offsetWidth/offsetHeight` yayınlamaz.
         Önceki kod SVG tuvalde `undefined / r.width = NaN` üretiyor;
         pointer çizgisi NaN koordinatla kaydediliyordu. Sabit tuvalin gerçek
         kullanıcı birimini SVGAnimatedLength'ten, HTML kapta offset'ten al. */
      var ow = (typeof k.offsetWidth === 'number' && k.offsetWidth) ? k.offsetWidth :
        (k.width && k.width.baseVal && isFinite(k.width.baseVal.value) ? k.width.baseVal.value :
          (k.getAttribute && isFinite(parseFloat(k.getAttribute('width'))) ? parseFloat(k.getAttribute('width')) : r.width));
      var oh = (typeof k.offsetHeight === 'number' && k.offsetHeight) ? k.offsetHeight :
        (k.height && k.height.baseVal && isFinite(k.height.baseVal.value) ? k.height.baseVal.value :
          (k.getAttribute && isFinite(parseFloat(k.getAttribute('height'))) ? parseFloat(k.getAttribute('height')) : r.height));
      var sx = r.width ? (ow / r.width) : 1;
      var sy = r.height ? (oh / r.height) : 1;
      return { x: (clientX - r.left) * sx, y: (clientY - r.top) * sy };
    }

    /* ---------- Geriye uyumlu boş yardımcı; dosya yüklemez ---------- */
    function fontYedegi() {
      /* HTML Block 1.0.75 supplies its font; no custom font requests. */
    }

    /* ---------- yükleme perdesi · dsl-loader-v2 (K45) ----------
       Normal kapanış: belge + fontlar + kök içindeki img/video/audio + iki
       yerleşim karesi hazır. 2.6 sn güvenlik sınırı öğrenciyi kilitlemez;
       ancak `TIMEOUT` kanıtı yazar ve kabul testinde PASS SAYILMAZ. */
    function loaderKur() {
      if (!el.app) return null;
      var ov = el.app.querySelector('.dsl-loader[data-dsl-loader="dsl-loader-v2"]');
      if (!ov) return null;
      if (el.app.__dlLoaderKaniti && el.app.__dlLoaderKaniti.durum !== 'BEKLIYOR') {
        return el.app.__dlLoaderKaniti;
      }

      var MIN = 350, MAX = 2600, baslangic = Date.now(), bitti = false;
      var kanit = {
        kimlik: 'dsl-loader-v2', durum: 'BEKLIYOR', neden: null,
        baslangicMs: baslangic, bitisMs: null, sureMs: null
      };
      el.app.__dlLoaderKaniti = kanit;
      el.app.setAttribute('data-dsl-loader-sonuc', 'bekliyor');
      el.app.setAttribute('aria-busy', 'true');
      ov.classList.add('dsl-loader-js');

      function kare2() {
        return new Promise(function (resolve) {
          var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
          raf(function () { raf(resolve); });
        });
      }
      function belgeHazir() {
        return new Promise(function (resolve, reject) {
          if (document.readyState === 'complete') { resolve(); return; }
          var tamam = false;
          function yuklendi() { if (tamam) return; tamam = true; resolve(); }
          window.addEventListener('load', yuklendi, { once: true });
          setTimeout(function () {
            if (tamam) return;
            tamam = true;
            reject(new Error('belge-hazir-degil'));
          }, 1500);
        });
      }
      function fontlarHazir() {
        try {
          return (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
        } catch (e) { return Promise.resolve(); }
      }
      function tekMedya(node) {
        return new Promise(function (resolve) {
          var img = String(node.tagName || '').toLowerCase() === 'img';
          var hazir = img ? (node.complete && node.naturalWidth > 0) : node.readyState >= 2;
          if (hazir) { resolve(true); return; }
          var kapandi = false;
          function bitir(ok) {
            if (kapandi) return;
            kapandi = true;
            clearTimeout(zamanAsimi);
            resolve(ok);
          }
          node.addEventListener(img ? 'load' : 'loadeddata', function () { bitir(true); }, { once: true });
          node.addEventListener('error', function () { bitir(false); }, { once: true });
          var zamanAsimi = setTimeout(function () { bitir(false); }, 1800);
        });
      }
      function medyalarHazir() {
        var dugumler = Array.prototype.slice.call(el.app.querySelectorAll('img,video,audio'));
        dugumler = dugumler.filter(function (n) {
          if (ov.contains(n)) return false;
          if (String(n.tagName || '').toLowerCase() === 'img') return !!n.getAttribute('src');
          return !!(n.getAttribute('src') || n.querySelector('source'));
        });
        return Promise.all(dugumler.map(tekMedya)).then(function (sonuclar) {
          if (sonuclar.some(function (ok) { return !ok; })) throw new Error('medya-hazir-degil');
        });
      }
      function kapat(neden) {
        if (bitti) return;
        bitti = true;
        var gecen = Date.now() - baslangic;
        setTimeout(function () {
          kanit.durum = neden === 'hazir' ? 'PASS' : 'TIMEOUT';
          kanit.neden = neden;
          kanit.bitisMs = Date.now();
          kanit.sureMs = kanit.bitisMs - baslangic;
          el.app.setAttribute('data-dsl-loader-sonuc', kanit.durum.toLowerCase());
          el.app.setAttribute('aria-busy', 'false');
          ov.classList.add('dsl-loader-cik');
          setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 420);
        }, Math.max(0, MIN - gecen));
      }

      setTimeout(function () { kapat('guvenlik-zaman-asimi'); }, MAX);
      belgeHazir()
        .then(fontlarHazir)
        .then(kare2)
        .then(medyalarHazir)
        .then(kare2)
        .then(function () { kapat('hazir'); })
        ['catch'](function () { /* Güvenlik sınırı TIMEOUT kanıtını yazacak. */ });
      return kanit;
    }

    /* =================================================================
       TOHUMLU RASTGELELİK (K22)

       PROTOKOL §0.2: script'ler her attach'ta YENİDEN ÇALIŞIR ama DOM ayakta
       kalır. Rastgele soru üreten bir içerik `Math.random()` kullanırsa
       öğrenci slayttan çıkıp döndüğünde SORU DEĞİŞİR ve verdiği cevap yeni
       soruya göre puanlanır. Disiplin 4.8'in (çift `complete()`) aynı hata
       sınıfı; jsdom bunu göremez çünkü orada mount bir kez olur.

       Çözüm: rastgelelik bir TOHUMDAN gelir; tohumu kabuk üretir, CP durumuna
       yazar ve `previousState`'ten geri okur.

         ilk açılış        → üret + duruma yaz
         yeniden mount     → AYNI tohum, aynı soru
         CP reset          → `tohumYenile()`, yeni soru

       Kabuğun kendi karıştırmaları (K16 şık, K20 sağ sütun) bu kuralın
       DIŞINDADIR: onlar bilerek her açılışta değişir çünkü CEVABI
       değiştirmezler. Rota/soru üretimi cevabın kendisini kurar.

       `mulberry32` — 32 bit, tek satır, deterministik. `Math.random()`
       tohumlanamadığı için kendi üretecimiz gerekiyor. */
    // Opening previousState is immutable; a same-instance attach must read the latest draft.
    function kayitliDurumOku() {
      var raw = block && (typeof block.getCurrentState === 'function' ? block.getCurrentState() : block.previousState);
      if (!raw) return null;
      var saved = JSON.parse(JSON.stringify(raw));
      delete saved.__dhb; // Host score envelope is never application state.
      return saved;
    }
    var TOHUM = null;
    function tohumUret() { return (Math.floor(Math.random() * 2147483646) + 1) | 0; }
    function tohumOku() {
      if (TOHUM !== null) return TOHUM;
      var ps = kayitliDurumOku();
      /* Açıkça istenen tur başlangıç sırası; kayıtlı cevap/tohum her zaman önceliklidir.
         İşaret yalnız bu blokta ve tur-eslestirme kökünde geçerlidir. */
      var pinned = el.app && el.app.getAttribute('data-dl-mantik') === 'tur-eslestirme'
        ? ROOT.querySelector('[data-dl-start-seed][data-dl-seed-scope="tur-eslestirme"]') : null;
      var baslangic = pinned ? Number(pinned.getAttribute('data-dl-start-seed')) : 0;
      TOHUM = (ps && typeof ps.__tohum === 'number' && ps.__tohum) ? (ps.__tohum | 0)
        : (Number.isInteger(baslangic) && baslangic >= 1 && baslangic <= 2147483646 ? baslangic : tohumUret());
      return TOHUM;
    }
    function tohumYenile() { TOHUM = tohumUret(); return TOHUM; }
    function tohum() {
      var a = tohumOku() >>> 0;
      return {
        tohum: TOHUM,
        /* [0,1) — Math.random()'ın yerine geçer */
        sonraki: function () {
          a = (a + 0x6D2B79F5) >>> 0;
          var t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
          t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) >>> 0;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        },
        /* Sık gereken iki yardımcı — içerik kendi sürümünü yazmasın */
        arasinda: function (n) { return Math.floor(this.sonraki() * n); },
        karistir: function (dizi) {
          for (var i = dizi.length - 1; i > 0; i--) {
            var j = Math.floor(this.sonraki() * (i + 1));
            var t2 = dizi[i]; dizi[i] = dizi[j]; dizi[j] = t2;
          }
          return dizi;
        }
      };
    }

    /* ---------- CP bildirimleri ---------- */
    /* TEK DURUM YAZMA YOLU. Tohum her yazımda duruma iliştirilir; içeriğin
       "tohumu da ekle" diye hatırlaması gerekmez.

       İçerik `block.setState()`'i DOĞRUDAN çağırmaz — çağırırsa tohumu
       düşürür ve yeniden mount'ta soru değişir. `protokol-lint` bunu yakalar.
       (Aynı sınıf hata: K19 şeridi ve K21 `akisSifirla()` de "içerik elle
       çağırsın" bırakılmıştı ve çağırmayan içerikte sessizce bozuluyordu.) */
    var ilkBildirim = true;
    var kurulumSessiz = !!opt.kurulumSessiz;
    var kurulumDurumu = null;
    function kurulumBitir() {
      if (!kurulumSessiz) return;
      kurulumSessiz = false;
      if (kurulumDurumu) baslangicBildir(kurulumDurumu);
      kurulumDurumu = null;
    }
    function durumYaz(state, sessiz) {
      state = state || {};
      if (TOHUM !== null) state.__tohum = TOHUM;
      if (AKIS) state.__akis = akisDurum();
      if (kurulumSessiz) { kurulumDurumu = state; return state; }
      // Host 1.0.72 previousState'i zaten korur. Restore/fresh yazimi degisiklik
      // olayi ve gereksiz taslak olusturmasin. Ilk kullanici eylemi tam JSON'u yazar.
      if (block && block.setState && !sessiz && !cozumGorunumu) {
        block.setState(JSON.parse(JSON.stringify(state)));
        if (puanKoprusu) puanKoprusu.etkilesim();
      }
      return state;
    }
    // #187: yalnız senkron host puan/tamamlama sınırı. Cevap/öğrenci
    // kodu hatalarını yutmaz; host hatası DB kaydının sonucunu kanıtlamaz.
    function hostBildir(islem, asama, fn) {
      try {
        if (puanKoprusu && asama) puanKoprusu.calistir(asama, fn);
        else fn();
        return true;
      } catch (hata) {
        // Mesaj/stack/cevap/kimlik yok. Tanı hatası da ekranı durdurmasın.
        try {
          if (window.console && typeof window.console.error === 'function')
            window.console.error('DERSLIG_HOST_NOTIFICATION_FAILED', islem,
              asama || (puanKoprusu ? puanKoprusu.asama : 'ilerleme'));
        } catch (taniHatasi) { /* yalnız tanı yüzeyi */ }
        return false;
      }
    }
    function bildir(state) {
      /* K25: sahne kancasından puanlama çağrılamaz — sahne görünüm işidir
         (K21 `degisti` · K22 `tasindi` · K24 `ciz` kuralının aynısı). */
      if (cozumSahnesiKancaIci)
        cozumSahnesiUyar('`bildir()` `kur`/`oynat` kancasından çağrıldı — ' +
          'sahne puanlamaya dokunAMAZ. KARARLAR K25.');
      if (!block) return;
      durumYaz(state);
      if (!kurulumSessiz) hostBildir('setScore', null, function () { block.setScore(state.score, state.max); });
    }
    function baslangicBildir(state) {
      if (kurulumSessiz) { durumYaz(state, true); return; }
      durumYaz(state, ilkBildirim);
      var onceki = ilkBildirim ? kayitliDurumOku() : null;
      if (ilkBildirim && block && block.setState && onceki) {
        // Bozuk/eski puan dogrulamayla duzeltildiyse gecerli kaydi sakla.
        // Normal restore ayni JSON'u yazar ve host degisiklik olayi uretmez.
        block.setState(JSON.parse(JSON.stringify(
          state.score !== onceki.score || state.max !== onceki.max || state.completed !== onceki.completed || state.kontrolEdildi !== onceki.kontrolEdildi ? state : onceki)));
      }
      ilkBildirim = false;
      // 1.0.72 kaydi constructor'da kurar; eski hostlar icin puani sessiz esitle.
      // Önce güncel cevap, sonra host puanı. Restore complete() çağırmaz.
      if (block) {
        var restoreScore = function () { block.setScore(state.score, state.max); };
        hostBildir('setScore', 'geri-yukleme', restoreScore);
      }
    }
    function tamamla(state, basari) {
      if (cozumSahnesiKancaIci)
        cozumSahnesiUyar('`tamamla()` `kur`/`oynat` kancasından çağrıldı — ' +
          'sahne puanlamaya dokunAMAZ. KARARLAR K25.');
      if (kurulumSessiz) { durumYaz(state, true); return; }
      if (state.completed) return;                 // tek seferlik guard
      state.completed = true;
      if (!block) return;
      durumYaz(state);
      // Çocuk son cevabı ilerleme dinleyicisine ulaşır; bağımsız blokta iki sonuç yayma.
      var finalScore = function () { block.setScore(state.score, state.max); };
      // Skor başarısı belirsizse complete gönderme; otomatik tekrar da yok.
      if (!hostBildir('setScore', block.subContentId || block.parent ? 'ilerleme' : 'geri-yukleme', finalScore)) return;
      var finalEvent = function () { block.complete(!!basari); };
      hostBildir('complete', 'bitis', finalEvent);
    }

    /* ---------- KUTLAMA EFEKTİ YOK ----------
       Geri bildirim kararı: doğru cevapta konfeti VE kutlama sesi kullanılmaz.
       Doğru cevap yalnızca yeşil işaretleme + puan kartı ile bildirilir.
       Maskot da tamamen kaldırıldı. */

    /* ---------- puan kartı ---------- */
    function skorPopCiz(dogruSay, toplam) {
      var yuzde = toplam > 0 ? Math.round(dogruSay / toplam * 100) : 0;
      var r = 42, C = 2 * Math.PI * r, cizgi, parla, mesaj;
      if (dogruSay === toplam) { cizgi = '#2FB673'; parla = 'rgba(47,182,115,.5)'; mesaj = 'Doğru cevap!'; }
      else if (yuzde >= 50)    { cizgi = '#0DBFC7'; parla = 'rgba(13,191,199,.5)'; mesaj = 'Güzel iş, az kaldı!'; }
      else                     { cizgi = '#FCD638'; parla = 'rgba(252,214,56,.6)'; mesaj = dogruSay === 0 ? 'Henüz doğru cevap yok.' : 'İyi deneme!'; }

      el.skorPop.style.setProperty('--cizgi', cizgi);
      el.skorPop.style.setProperty('--parla', parla);
      el.skorGov.innerHTML =
        '<div class="ex-skorHalka"><svg width="106" height="106" viewBox="0 0 100 100">' +
        '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="#E9EFF2" stroke-width="9"/>' +
        '<circle class="ex-skorHalkaDolu" cx="50" cy="50" r="' + r + '" fill="none" stroke="' + cizgi +
        '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + C +
        '" stroke-dashoffset="' + C + '" transform="rotate(-90 50 50)"/></svg>' +
        '<div class="ex-skorHalkaIc"><b class="ex-skorSayi">0</b><span>/ ' + toplam + ' puan</span></div></div>' +
        '<div class="ex-skorMesaj" style="color:' + cizgi + '">' + mesaj + '</div>';

      var dolu = el.skorGov.querySelector('.ex-skorHalkaDolu');
      var say  = el.skorGov.querySelector('.ex-skorSayi');
      sonra(function () {
        if (dolu) dolu.style.strokeDashoffset = String(C * (1 - yuzde / 100));
        var t0 = null;
        function ad(ts) {
          if (t0 === null) t0 = ts;
          var k = Math.min(1, (ts - t0) / 850);
          if (say) say.textContent = String(Math.round((1 - Math.pow(1 - k, 2)) * dogruSay));
          if (k < 1) requestAnimationFrame(ad);
        }
        requestAnimationFrame(ad);
      }, 380);
    }
    function skorPopAcMorph() {
      ses('ac');
      el.skorPop.classList.add('ex-beliriyor');
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { el.skorPop.classList.add('ex-acik'); });
      });
      el.skorAc.classList.remove('ex-gorunur');
    }
    function skorPopKapat() {
      ses('kapat');
      el.skorPop.classList.remove('ex-acik');
      sonra(function () {
        el.skorPop.classList.remove('ex-beliriyor');
        /* Kart kapanınca aynı köşede "Puanını Gör" rozeti kalır — HER İKİ MODDA.
           Öğrenci puanını tekrar açabilmeli. Sınırsız modda rozet, öğrenci
           cevabını değiştirdiğinde yerini Kontrol Et'e bırakır
           (bkz. denemeAktifEt) — böylece iki öğe aynı köşede çakışmaz. */
        el.skorAc.classList.add('ex-gorunur');
      }, 300);
    }

    /* ---------- geri bildirim (OTOMATİK AÇILMAZ) ---------- */
    function geriBildirimHazirla(metin) {
      el.tostBaslik.innerHTML =
        '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="10" fill="rgba(255,255,255,.25)"/>' +
        '<path d="M12 7v6M12 16.5v.01" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>' +
        'Cevabını birlikte inceleyelim';
      el.tostGovde.innerHTML = metin;   // içerik HTML verebilir (ör. <span class="ex-bol-yok">)
      el.tostAc.classList.add('ex-gorunur');       // sadece buton belirir, panel AÇILMAZ
    }
    function tostAcFn() {
      ses('ac');
      el.tost.classList.add('ex-acik');
      el.tostAc.classList.remove('ex-gorunur');
      el.tostAc.classList.add('ex-acildi');        // bir daha parlamaz
    }
    function tostKapatFn() {
      ses('kapat');
      el.tost.classList.remove('ex-acik');
      if (el.tostGovde.innerHTML) el.tostAc.classList.add('ex-gorunur');
    }

    /* ---------- dışa açılan tek giriş: sonucu göster ---------- */
    /* opt2: { basarili, geriBildirim, gecikme } */
    function sonucGosterSimdi(dogruSay, toplam, opt2) {
      sonra(function () {
        if (!opt2.basarili && opt2.geriBildirim) geriBildirimHazirla(opt2.geriBildirim);
        skorPopCiz(dogruSay, toplam);
        el.btn.classList.add('ex-gizli-tam');      // gerçek buton sahneden çıkar
        skorPopAcMorph();
      }, opt2.gecikme === undefined ? 280 : opt2.gecikme);
    }
    /* K25: çözüm sahnesi kuruluysa PUAN KARTI SAHNE BİTİNCE açılır.
       Skor beklemez — CP bildirimi buraya gelmeden zaten yapıldı; bekleyen
       yalnız görünüm. `bitti` çağrılmayan bir içerik skoru yutamasın diye
       bu sıra bilinçli (KARARLAR K25 · akıştaki yeri).

       `opt2.sahne === false` → sahne OYNAMADAN bitmiş sayılır (restore yolu:
       slayttan çık-gel'de script yeniden çalışır ve içerik kartı yeniden
       kurar; öğrenciye animasyonu ikinci kez zorla izletmek 2-3 sn'lik bir
       bekleme cezasıdır. Tekrar izleme AÇIK kalır — isterse kendi açar). */
    function sonucGoster(dogruSay, toplam, opt2) {
      opt2 = opt2 || {};
      if (cozumSahnesiOpt && MOD === 'tekSeferlik' && !cozumSahnesiOynadi) {
        if (opt2.sahne === false) {
          cozumSahnesiAtla();
        } else if (cozumSahnesiPuanSonrasi) {
          /* Açık opt-in: puan kartı şimdi, çözüm 2 saniye sonra. K17 ve
             eski tek-soru sırası değişmez. Bekleme de aynı nesle aittir;
             leave/reset/öğretmen/remount eski oynatmayı canlandıramaz. */
          if (cozumSahnesiOynuyor || cozumSahnesiEl.dataset.durum === 'bekliyor') return;
          var nesil = ++cozumSahnesiNesil;
          cozumSahnesiTekrarKapat();
          cozumSahnesiEl.dataset.durum = 'bekliyor';
          sonucGosterSimdi(dogruSay, toplam, opt2);
          sonra(function () {
            if (nesil !== cozumSahnesiNesil || cozumGorunumu || cozumAcik) return;
            cozumSahnesiOynat(null);
          }, 2000);
          return;
        } else {
          el.btn.classList.add('ex-gizli-tam');    // sahne oynarken buton sahnede durmasın
          cozumSahnesiOynat(function () { sonucGosterSimdi(dogruSay, toplam, opt2); });
          return;
        }
      }
      sonucGosterSimdi(dogruSay, toplam, opt2);
    }

    /* ---------- sıfırlama (CP "Yeniden dene") ---------- */
    function sifirla() {
      cozumGorunumu = false;
      zamanTemizle();
      kartZaman = null;
      denemeSayisi = 0;
      ipucuGizle();
      el.btn.className = 'ex-kontrol ex-gizli';
      el.btn.disabled = false;
      el.skorPop.className = 'ex-skorPop';
      el.skorPop.style.removeProperty('--cizgi');
      el.skorPop.style.removeProperty('--parla');
      el.skorGov.innerHTML = '';
      el.skorAc.className = 'ex-skorPopAc';
      el.tost.className = 'ex-tost';
      el.tostAc.className = 'ex-tostAc';
      el.tostGovde.textContent = '';
      el.tostBaslik.innerHTML = '';
      if (el.katman) el.katman.innerHTML = '';
      /* Metin girişi kutuları da sıfırlanır — içeriğin ayrıca çağırmasına gerek
         yok. Kutu yoksa BOS_SIRA boş, işlem no-op. */
      bosluklariSifirla();
      siklariSifirla();
      yuvalariSifirla();
      cogaltmaPaletiniSifirla();
      parametreyleHedeflemeyiSifirla();
      kesifGrafiginiSifirla();
      konumsalOdakSifirla();
      gorselHotspotMetniSifirla();
      incelemeMerceginiSifirla();
      isaretleriSifirla();
      eslesmeleriSifirla();
      hafizaKartlariniSifirla(true);
      zincirleriSifirla();
      geometrikCizimiSifirla();
      /* Vektör okları ve çözüm gösterimi de buradan sıfırlanır — içeriğin elle
         çağırmasına bırakılırsa "Yeniden dene" sonrası eski oklar ya da açık
         kalmış bir çözüm katmanı görünür. K21'in `akisSifirla()` dersi. */
      vektorleriSifirla();
      cozumSifirla();
      /* Çözüm sahnesi (K25) de buradan sıfırlanır — başlangıç durumu kurulur,
         tekrar-izleme etkileşimi kapanır. K21'in `sifirla()` dersi. */
      cozumSahnesiSifirla();
      /* Klavye köprüsünün kilidi de açılır (K26) — "Yeniden dene" sonrası
         yüzey fareye açılıp klavyeye kapalı kalmasın. */
      nesneKlavyeKilit(false);
      if (nesneDuyuruEl) nesneDuyuruEl.textContent = '';
      adimlariSifirla();
      /* Çok soruluk akış (K17) da buradan sıfırlanır.
         Eksikti: `sifirla()` yorumu "içeriğin ayrıca çağırmasına gerek yok"
         diyor ama akış istisnaydı ve her içeriğin elle `K.akisSifirla()`
         çağırması gerekiyordu. Unutan içerikte CP "Yeniden dene" YARIM
         sıfırlanmış bir duruma düşüyordu: şıklar temizleniyor, skor sıfırlanıyor
         ama sayaç "2/3"te kalıyor ve öğrenci 1. soruya bir daha dönemiyordu.
         Hiçbir test bunu görmüyordu. (28 Temmuz · bağımsız denetim)
         İçerik yine çağırabilir — iki kez sıfırlamak zararsız. */
      akisSifirla();
    }

    function butonGoster() {
      // Ekran dönüşünde önceki inline gizleme sınıfın önüne geçmesin.
      el.btn.style.removeProperty('display');
      el.btn.classList.remove('ex-gizli');
    }
    function butonGizle()  { el.btn.classList.add('ex-gizli'); }

    /* ---------- SINIRSIZ DENEME MODU ---------- */
    /* Yanlış deneme. Kırmızı YOK, 2. yanlıştan sonra ipucu.
       Kontrol Et'e basıldıysa öğrenci bir SONUÇ görmeyi bekler → puan kartı
       0 puanla açılır (sarı halka + "Henüz doğru cevap yok."). Butonu sessizce
       pasifleştirmek yetmez: öğrenci kontrolün işlediğini göremez.
       CP'ye complete GÖNDERİLMEZ — akış bitmedi, deneme sürüyor.
       İçerik bunu kontrolEt() içinde doğru olmadığında çağırır.
         opt3.skor / opt3.max : kısmi puanlı içerikler için (varsayılan 0 / MAX)
         opt3.gecikme         : morph gecikmesi (fiziksel tepki süresi kadar)
         opt3.kart === false  : kartı hiç açmadan yalnız pasifleştir */
    function denemeYanlis(opt3) {
      if (MOD !== 'sinirsiz') return;
      opt3 = opt3 || {};
      denemeSayisi++;
      el.btn.disabled = true;
      if (denemeSayisi >= 2 && el.ipucu) {
        var i = Math.min(denemeSayisi - 2, IPUCULAR.length - 1);
        if (IPUCULAR.length) {
          el.ipucu.textContent = IPUCULAR[i];
          el.ipucu.classList.add('ex-gorunur');
          ses('ipucu');
        }
      }
      if (opt3.kart === false) return;
      /* Bekleyen kart varsa iptal et — üst üste iki morph olmasın */
      if (kartZaman) { clearTimeout(kartZaman); kartZaman = null; }
      kartZaman = sonra(function () {
        kartZaman = null;
        sonucGoster(opt3.skor === undefined ? 0 : opt3.skor,
                    opt3.max === undefined ? MAX : opt3.max,
                    { basarili: false, gecikme: 0 });
      }, opt3.gecikme === undefined ? 280 : opt3.gecikme);
    }
    /* Öğrenci cevabını değiştirdi → yeni deneme başlıyor.
       Açık puan kartı kapatılır (eski sonucu göstermeye devam etmesin) ve
       Kontrol Et sahneye geri döner. */
    function denemeAktifEt() {
      if (MOD !== 'sinirsiz') return;
      /* Yalnız kart zamanlayıcısı iptal edilir — içeriğin kendi animasyon
         zamanlayıcıları (fiziksel tepki) korunur. */
      if (kartZaman) { clearTimeout(kartZaman); kartZaman = null; }
      /* Kart ve "Puanını Gör" rozeti kaldırılır: gösterdikleri puan artık
         geçmiş denemeye ait. Yerini Kontrol Et alır — aynı köşe. */
      el.skorPop.classList.remove('ex-acik');
      el.skorPop.classList.remove('ex-beliriyor');
      el.skorAc.classList.remove('ex-gorunur');
      el.btn.classList.remove('ex-gizli-tam');
      el.btn.disabled = false;
    }
    function denemeSayisiAl() { return denemeSayisi; }
    function ipucuGizle() { if (el.ipucu) { el.ipucu.classList.remove('ex-gorunur'); el.ipucu.textContent = ''; } }

    /* =================================================================
       HAFIZA KARTLARI DURUM MAKİNESİ — K28

       Öğrenci kapalı iki kartı sırayla açar. İkinci karttan sonra motor
       hamleyi tek kez değerlendirir; yanlış çift yeniden kapanır, doğru çift
       açık kalır. Başarı bütün çiftlerin bulunmasıdır; puan verimliliktir:
       max(0, bulunan çift - yanlış deneme).

       CP bildirimi bu motorun işi değildir. Motor yalnız state ve olay sonucu
       üretir; içerik K.durumYaz/K.bildir/K.tamamla yolunu kullanır.
       ================================================================= */
    var hafizaOpt = {}, hafizaCiftler = [], hafizaKartlar = {}, hafizaEl = {};
    var hafizaState = null, hafizaKurulu = false, hafizaBitisCagrildi = false;
    var hafizaTahta = null, hafizaDuyuruEl = null, hafizaOdak = 0;

    function hafizaKopya(v) { return JSON.parse(JSON.stringify(v)); }
    function hafizaSure(ad, varsayilan) {
      var s = hafizaOpt.sureler || {};
      return typeof s[ad] === 'number' && s[ad] >= 0 ? s[ad] : varsayilan;
    }
    function hafizaSkor() {
      return Math.max(0, (hafizaState ? hafizaState.eslesen.length : 0) -
        (hafizaState ? hafizaState.yanlis : 0));
    }
    function hafizaDurumTamamla() {
      if (!hafizaState) return null;
      hafizaState.skor = hafizaSkor();
      hafizaState.max = hafizaCiftler.length;
      return hafizaState;
    }
    function hafizaDuyur(metin) {
      if (hafizaDuyuruEl) hafizaDuyuruEl.textContent = metin || '';
      if (hafizaOpt.duyuru) hafizaOpt.duyuru(metin || '');
    }
    function hafizaDegisti(olay) {
      hafizaDurumTamamla();
      hafizaCiz();
      if (hafizaOpt.degisti) hafizaOpt.degisti(hafizaKartlariDurum(), olay || 'durum');
    }
    function hafizaKartBul(kartId) { return hafizaKartlar[kartId] || null; }
    function hafizaCiftBul(ciftId) {
      for (var i = 0; i < hafizaCiftler.length; i++) {
        if (hafizaCiftler[i].id === ciftId) return hafizaCiftler[i];
      }
      return null;
    }
    function hafizaEslestiMi(kart) {
      return !!(kart && hafizaState.eslesen.indexOf(kart.cift) > -1);
    }
    function hafizaAcikMi(kartId) {
      return hafizaState.acik.indexOf(kartId) > -1;
    }
    function hafizaKesinFaz() {
      return hafizaState && ['basarili', 'deneme_bitti', 'cozum_gosterildi']
        .indexOf(hafizaState.faz) > -1;
    }
    function hafizaEylemAcik(e) {
      if (!e || !hafizaState || hafizaState.kilit || hafizaKesinFaz()) return false;
      var kart = hafizaKartBul(e.getAttribute('data-kart'));
      return !!kart && !hafizaEslestiMi(kart) && !hafizaAcikMi(kart.id) &&
        (hafizaState.faz === 'kapali' || hafizaState.faz === 'bir_acik');
    }
    function hafizaOdaklanabilirler() {
      return (hafizaState && hafizaState.sira || []).map(function (id) { return hafizaEl[id]; })
        .filter(function (e) { return !!e && !e.disabled; });
    }
    function hafizaRovingCiz() {
      var liste = hafizaOdaklanabilirler();
      if (!liste.length) return;
      if (hafizaOdak < 0 || hafizaOdak >= liste.length) hafizaOdak = 0;
      liste.forEach(function (e, i) { e.setAttribute('tabindex', i === hafizaOdak ? '0' : '-1'); });
    }
    function hafizaCiz() {
      if (!hafizaState) return;
      Object.keys(hafizaEl).forEach(function (id) {
        var e = hafizaEl[id], kart = hafizaKartBul(id);
        if (!e || !kart) return;
        var es = hafizaEslestiMi(kart), acik = hafizaAcikMi(id) || es || hafizaKesinFaz();
        var yanlis = hafizaState.faz === 'yanlis_bekliyor' && hafizaAcikMi(id);
        var cozum = hafizaKesinFaz() && !es;
        e.classList.toggle('ex-acik', acik);
        e.classList.toggle('ex-dogru', es);
        e.classList.toggle('ex-yanlis', yanlis);
        e.classList.toggle('ex-cozumKart', cozum);
        e.disabled = hafizaState.kilit || es || hafizaKesinFaz();
        e.setAttribute('aria-pressed', acik ? 'true' : 'false');
        e.setAttribute('aria-label', acik
          ? kart.metin + (es ? ', eşleşti' : (yanlis ? ', eşleşmedi' : ', açık'))
          : 'Kapalı hafıza kartı');
        var on = e.querySelector('.ex-hafizaOn'), arka = e.querySelector('.ex-hafizaArka');
        if (on) on.setAttribute('aria-hidden', acik ? 'true' : 'false');
        if (arka) arka.setAttribute('aria-hidden', acik ? 'false' : 'true');
      });
      hafizaRovingCiz();
    }
    function hafizaKartDomKur() {
      hafizaEl = {};
      var dugmeler = ROOT.querySelectorAll('.ex-hafizaKart[data-kart]');
      Array.prototype.forEach.call(dugmeler, function (e, i) {
        var id = hafizaState.sira[i], kart = hafizaKartBul(id);
        if (!kart) { e.disabled = true; return; }
        e.setAttribute('data-kart', id);
        e.setAttribute('role', 'gridcell');
        e.setAttribute('aria-pressed', 'false');
        e.innerHTML = '';
        var ic = document.createElement('span'); ic.className = 'ex-hafizaIc';
        var on = document.createElement('span'); on.className = 'ex-hafizaOn'; on.textContent = '?';
        var arka = document.createElement('span'); arka.className = 'ex-hafizaArka'; arka.textContent = kart.metin;
        ic.appendChild(on); ic.appendChild(arka); e.appendChild(ic);
        hafizaEl[id] = e;
        bagla(e, 'click', function () { hafizaKartAc(id); }, 'hafizaTik');
        bagla(e, 'keydown', function (ev) { hafizaTus(ev, e); }, 'hafizaTus');
      });
    }
    function hafizaTus(ev, e) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault(); if (!e.disabled) e.click(); return;
      }
      var yon = { ArrowLeft: -1, ArrowRight: 1,
        ArrowUp: -(hafizaOpt.sutun || 4), ArrowDown: (hafizaOpt.sutun || 4) }[ev.key];
      if (!yon) return;
      ev.preventDefault();
      var liste = hafizaOdaklanabilirler(), idx = liste.indexOf(e);
      if (idx < 0 || !liste.length) return;
      hafizaOdak = (idx + yon + liste.length * 10) % liste.length;
      hafizaRovingCiz(); liste[hafizaOdak].focus();
    }
    function hafizaKalanMetni() {
      return hafizaState.kalan === null ? '' : ' Kalan deneme: ' + hafizaState.kalan + '.';
    }
    function hafizaBitir(tip, basari) {
      if (hafizaKesinFaz()) return hafizaKartlariDurum();
      hafizaState.faz = tip;
      hafizaState.kilit = true;
      hafizaState.bitti = true;
      hafizaState.basari = !!basari;
      hafizaState.bitis = tip;
      hafizaDegisti('bitti');
      hafizaDuyur(basari ? 'Bütün çiftler bulundu. Oyun tamamlandı.' :
        (tip === 'cozum_gosterildi' ? 'Çözümler gösterildi. Oyun tamamlandı.' :
          'Denemeler bitti. Doğru çiftler gösterildi.'));
      if (!hafizaBitisCagrildi && hafizaOpt.bitti) {
        hafizaBitisCagrildi = true;
        hafizaOpt.bitti(hafizaKartlariDurum());
      }
      return hafizaKartlariDurum();
    }
    function hafizaHamleyiDegerlendir() {
      if (!hafizaState || hafizaState.faz !== 'iki_acik' || hafizaState.acik.length !== 2) return;
      var a = hafizaKartBul(hafizaState.acik[0]), b = hafizaKartBul(hafizaState.acik[1]);
      if (!a || !b) return;
      hafizaState.deneme++;
      if (hafizaState.kalan !== null) hafizaState.kalan = Math.max(0, hafizaState.kalan - 1);
      if (a.cift === b.cift) {
        if (hafizaState.eslesen.indexOf(a.cift) < 0) hafizaState.eslesen.push(a.cift);
        hafizaState.faz = 'dogru_bekliyor';
        hafizaDegisti('dogru');
        var c = hafizaCiftBul(a.cift);
        hafizaDuyur(a.metin + ' ve ' + b.metin + ' eşleşti.' +
          (c && c.aciklama ? ' ' + c.aciklama : '') + hafizaKalanMetni());
        sonra(function () {
          if (!hafizaState || hafizaState.faz !== 'dogru_bekliyor') return;
          hafizaState.acik = [];
          if (hafizaState.eslesen.length === hafizaCiftler.length) {
            hafizaState.faz = 'kapali';
            hafizaBitir('basarili', true);                  // başarı bütçeden önce
          } else if (hafizaState.kalan === 0) {
            hafizaState.faz = 'kapali';
            hafizaBitir('deneme_bitti', false);
          } else {
            hafizaState.faz = 'kapali'; hafizaState.kilit = false;
            hafizaDegisti('tur_bitti');
          }
        }, hafizaSure('dogru', 260));
      } else {
        hafizaState.yanlis++;
        hafizaState.faz = 'yanlis_bekliyor';
        hafizaDegisti('yanlis');
        hafizaDuyur(a.metin + ' ve ' + b.metin + ' eşleşmedi.' + hafizaKalanMetni());
        if (hafizaState.kalan === 0) {
          sonra(function () {
            if (!hafizaState || hafizaState.faz !== 'yanlis_bekliyor') return;
            hafizaBitir('deneme_bitti', false);
          }, hafizaSure('yanlis', 820));
        } else {
          sonra(function () {
            if (!hafizaState || hafizaState.faz !== 'yanlis_bekliyor') return;
            hafizaState.acik = []; hafizaState.faz = 'kapali'; hafizaState.kilit = false;
            hafizaDegisti('kapandi'); hafizaDuyur('Kartlar yeniden kapandı.' + hafizaKalanMetni());
          }, hafizaSure('yanlis', 820) + hafizaSure('cevir', 160));
        }
      }
    }
    function hafizaKartAc(id) {
      var e = hafizaEl[id];
      if (!hafizaEylemAcik(e)) return false;
      hafizaState.acik.push(id);
      if (hafizaState.acik.length === 1) {
        hafizaState.faz = 'bir_acik';
        hafizaDegisti('bir_acik');
        hafizaDuyur(hafizaKartBul(id).metin + ' kartı açıldı. Eşini bulun.');
      } else {
        hafizaState.faz = 'iki_acik'; hafizaState.kilit = true;
        hafizaDegisti('iki_acik');
        sonra(hafizaHamleyiDegerlendir, hafizaSure('degerlendir', 330));
      }
      sesSec();
      return true;
    }
    function hafizaYeniDurum() {
      var deste = [];
      hafizaCiftler.forEach(function (c) {
        deste.push({ cift: c.id, yuz: 1, metin: String(c.bir) });
        deste.push({ cift: c.id, yuz: 2, metin: String(c.iki) });
      });
      tohum().karistir(deste);
      hafizaKartlar = {};
      deste.forEach(function (k, i) { k.id = 'kart-' + i; hafizaKartlar[k.id] = k; });
      return { surum: 1, sira: deste.map(function (k) { return k.id; }),
        kartlar: deste.map(function (k) { return hafizaKopya(k); }), faz: 'kapali',
        acik: [], eslesen: [], deneme: 0, yanlis: 0,
        kalan: typeof hafizaOpt.denemeSiniri === 'number' ? hafizaOpt.denemeSiniri : null,
        skor: 0, max: hafizaCiftler.length, kilit: false, bitti: false,
        basari: false, bitis: null };
    }
    function hafizaKartlariniKur(optHafiza) {
      hafizaOpt = optHafiza || {};
      hafizaCiftler = (hafizaOpt.ciftler || []).map(function (c, i) {
        return { id: String(c.id || ('cift-' + i)), bir: String(c.bir || ''),
          iki: String(c.iki || ''), aciklama: c.aciklama ? String(c.aciklama) : '' };
      });
      if (!hafizaCiftler.length) return 0;
      hafizaTahta = q('.ex-hafizaTahta');
      hafizaDuyuruEl = q('.ex-hafizaDuyuru');
      hafizaKurulu = true; hafizaBitisCagrildi = false; hafizaOdak = 0;
      hafizaState = hafizaYeniDurum();
      hafizaKartDomKur(); hafizaCiz();
      if (el.app) el.app.__dlHafizaKartlari = { ciftSayisi: hafizaCiftler.length,
        denemeSiniri: hafizaState.kalan, durum: hafizaKartlariDurum };
      return hafizaCiftler.length;
    }
    function hafizaKartlariDurum() {
      return hafizaState ? hafizaKopya(hafizaDurumTamamla()) : null;
    }
    function hafizaKartlariniYukle(state) {
      if (!hafizaKurulu || !state || !Array.isArray(state.sira) ||
          state.sira.length !== hafizaCiftler.length * 2) return false;
      if (!Array.isArray(state.kartlar) || state.kartlar.length !== state.sira.length) return false;
      var tum = {};
      state.kartlar.forEach(function (k) {
        var c = k && hafizaCiftBul(String(k.cift));
        if (!k || !c || (k.yuz !== 1 && k.yuz !== 2)) return;
        var beklenen = k.yuz === 1 ? c.bir : c.iki;
        if (String(k.metin) !== String(beklenen)) return;
        tum[String(k.id)] = { id: String(k.id), cift: c.id, yuz: k.yuz, metin: String(k.metin) };
      });
      if (Object.keys(tum).length !== state.sira.length) return false;
      if (state.sira.some(function (id) { return !tum[id]; })) return false;
      hafizaKartlar = tum;
      hafizaState = {
        surum: 1, sira: state.sira.slice(),
        kartlar: state.sira.map(function (id) { return hafizaKopya(tum[id]); }),
        faz: String(state.faz || 'kapali'),
        acik: Array.isArray(state.acik) ? state.acik.filter(function (id) { return !!tum[id]; }).slice(0, 2) : [],
        eslesen: Array.isArray(state.eslesen) ? state.eslesen.filter(function (id) { return !!hafizaCiftBul(id); }) : [],
        deneme: Math.max(0, +state.deneme || 0), yanlis: Math.max(0, +state.yanlis || 0),
        kalan: state.kalan === null ? null : Math.max(0, +state.kalan || 0),
        skor: 0, max: hafizaCiftler.length, kilit: !!state.kilit,
        bitti: !!state.bitti, basari: !!state.basari, bitis: state.bitis || null
      };
      if (hafizaState.bitti && ['basarili', 'deneme_bitti', 'cozum_gosterildi'].indexOf(hafizaState.faz) < 0)
        hafizaState.faz = hafizaState.basari ? 'basarili' : 'deneme_bitti';
      hafizaKartDomKur(); hafizaCiz();
      if (hafizaState.faz === 'iki_acik') {
        hafizaState.kilit = true; sonra(hafizaHamleyiDegerlendir, hafizaSure('degerlendir', 330));
      } else if (hafizaState.faz === 'yanlis_bekliyor') {
        hafizaState.kilit = true;
        sonra(function () {
          if (!hafizaState || hafizaState.faz !== 'yanlis_bekliyor') return;
          if (hafizaState.kalan === 0) hafizaBitir('deneme_bitti', false);
          else { hafizaState.acik = []; hafizaState.faz = 'kapali'; hafizaState.kilit = false; hafizaDegisti('kapandi'); }
        }, hafizaSure('yanlis', 820) + hafizaSure('cevir', 160));
      } else if (hafizaState.faz === 'dogru_bekliyor') {
        hafizaState.kilit = true;
        sonra(function () {
          if (!hafizaState || hafizaState.faz !== 'dogru_bekliyor') return;
          hafizaState.acik = [];
          if (hafizaState.eslesen.length === hafizaCiftler.length) hafizaBitir('basarili', true);
          else if (hafizaState.kalan === 0) hafizaBitir('deneme_bitti', false);
          else { hafizaState.faz = 'kapali'; hafizaState.kilit = false; hafizaDegisti('tur_bitti'); }
        }, hafizaSure('dogru', 260));
      }
      return true;
    }
    function hafizaKartlariniCoz() {
      if (!hafizaKurulu || !hafizaState) return null;
      if (!hafizaKesinFaz()) return hafizaBitir('cozum_gosterildi', false);
      hafizaCiz(); return hafizaKartlariDurum();
    }
    function hafizaKartlariniSifirla(yeniTohum) {
      if (!hafizaKurulu) return;
      if (yeniTohum) tohumYenile();
      hafizaBitisCagrildi = false; hafizaOdak = 0;
      hafizaState = hafizaYeniDurum();
      hafizaKartDomKur(); hafizaDegisti('sifirla'); hafizaDuyur('Hafıza kartları yeniden karıştırıldı.');
    }

    /* =================================================================
       İŞARETLEME MOTORU (.ex-isaret) — K19

       Beş skill aynı mekaniği ayrı yazmıştı: tıkla-işaretle, tek seferlik
       kontrol, dört durum, cezalı puanlama, madde madde dönüt. Değişen
       yalnız YERLEŞİM (ızgara hücresi · görsel üstü nokta · metin token'ı ·
       merdiven basamağı · balon) ve iki seçenek.

       YERLEŞİM İÇERİĞİN İŞİ. Kabuk yalnız davranışı yönetir.
       ================================================================= */
    var isaretler = [], isaretEl = {}, isaretSecim = {};
    var isaretKilit = false, isaretYigin = [], isaretOpt = {};
    var ISARET_PUAN = 'hucre';      // 'hucre' (cezalı) | 'grup' (hep-ya-hiç)

    function isaretSecilenler() {
      return Object.keys(isaretSecim).filter(function (v) { return isaretSecim[v]; });
    }
    function isaretVarMi() { return isaretSecilenler().length > 0; }

    function isaretCiz() {
      isaretler.forEach(function (o) {
        var e = isaretEl[o.v];
        if (e) e.classList.toggle('ex-secili', !!isaretSecim[o.v] && !isaretKilit);
      });
    }
    function isaretKapiGuncelle() {
      araclariGuncelle();
      if (isaretOpt.kapiKapali) return;
      /* K18 ile aynı ilke: ≥1 işaretlemede kapı açılır. */
      if (isaretVarMi()) butonGoster(); else butonGizle();
    }

    /* =================================================================
       GERİ AL / TEMİZLE — ORTAK ARAÇ ŞERİDİ

       Kabuk hem bağlar hem soluklaştırır. İçerik yalnızca HTML'e koyar;
       "yapacak iş var mı" sorusunun cevabı kabukta durduğu için (disiplin
       4.3) enable/disable de kabuğun işi. Aynı üç satır her içerikte
       tekrar etmesin.

       ŞERİT TEK, MOTOR BİRDEN ÇOK. Şerit K19'da (işaretleme) doğdu ama
       K18 (sürükle-yerleştir) ve K20 (eşleştirme) de aynı iki eylemi
       istiyor. Her motorun aynı id'ye kendi dinleyicisini bağlaması, tek
       tıkta iki motorun çağrılması demekti; kurulmamış motor no-op
       döndüğü için hata GÖRÜNMEZ olurdu — testten de geçerdi. Bu yüzden
       bağlama TEK, yönlendirme kurulu motora göre yapılıyor.

       Not: K18 için geri al şimdiye kadar OTOMATİK BAĞLANMIYORDU; K18
       "geri al yığını tüm tiplerde vardır" dediği hâlde içeriğin elle
       bağlaması gerekiyordu. Şerit genelleşince o boşluk da kapandı.
       ================================================================= */
    /* İki motor birden kuruluysa şerit YALNIZ BİRİNE gider — ötekinin geri
       al/temizle'si sessizce ölü kalır ve `disabled` durumu yanlış hesaplanır.
       Çift dinleyici tuzağını kapatırken yerine SESSİZ ÖNCELİK SIRASI koymak
       aynı hatanın başka yüzü olurdu; bu yüzden uyarılıyor.

       Desteklenmiyor demek değil: tek şeritle iki motoru yönetmek anlamlı bir
       arayüz değil. Böyle bir içerik gerekirse önce karar verilmeli (K20'nin
       "şerit tek, motor birden çok" maddesi genişletilmeli). */
    var aracUyarildi = false;
    /* `zincirler` bu satırdan SONRA `var` ile tanımlanıyor (K22 bloğu); hoisting
       yüzünden burada `undefined` olabilir. Çağrı her zaman kur() döndükten
       sonra geldiği için pratikte dizi olur, ama varlık denetimi yine yazılıyor:
       tek bir sıra değişikliğinde sessizce 0 sayardı. */
    function aracCakismaDenetle() {
      var n = (isaretler.length ? 1 : 0) + (esleCiftler.length ? 1 : 0) +
              (ogeler.length ? 1 : 0) +
              ((zincirler && zincirler.length) ? 1 : 0) +
              (vekKurulu ? 1 : 0) + (geoKurulu ? 1 : 0);
      if (n > 1 && !aracUyarildi) {
        aracUyarildi = true;
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[dl-kabuk] Aynı içerikte birden çok motor kurulu ' +
            '(işaretleme/eşleştirme/sürükle-yerleştir/zincir/vektör/geometri). Geri al ve ' +
            'temizle şeridi YALNIZ birine gider; ötekinin araçları çalışmaz. ' +
            'Ayrıntı: KARARLAR K20 · ortak araç şeridi.');
        }
      }
      return n;
    }

    function aktifArac() {
      aracCakismaDenetle();
      if (geoKurulu) return {
        geriAl: geometrikCizimGeriAl, temizle: geometrikCizimTemizle,
        yigin: function () { return geoCizim ? 1 : 0; },
        varMi: function () { return !!geoCizim; },
        acik:  function () { return !geoKilit; },
        gizli: function () { return false; },
        etiketGeriAl: 'Çizgiyi geri al', etiketTemizle: 'Çizgiyi temizle'
      };
      /* Vektör (K23): geri al = SON OKU SİL. Zincirin "bir adım geri"si gibi
         sıralı bir yığın; ortadan ok çıkarma diye bir şey yok. */
      if (vekKurulu) return {
        geriAl: vektorGeriAl, temizle: vektorTemizle,
        yigin: function () { return vekOklar.length; },
        varMi: function () { return vekOklar.length > 0; },
        acik:  function () { return !vekKilit; },
        gizli: function () { return false; },
        etiketGeriAl: 'Son oku geri al', etiketTemizle: 'Tüm okları temizle'
      };
      if (zincirler && zincirler.length) return {
        geriAl: zincirGeriAl, temizle: zincirTemizle,
        /* Zincirde "yığın boyu" = atılmış adım sayısı; başlangıç adım değil */
        yigin: function () { return Math.max(0, zincirYol.length - 1); },
        varMi: zincirAdimVarMi,
        acik:  function () { return !zincirKilit; },
        gizli: function () { return false; },
        etiketGeriAl: 'Son adımı geri al', etiketTemizle: 'Tüm adımları temizle'
      };
      if (isaretler.length) return {
        geriAl: isaretGeriAl, temizle: isaretTemizle,
        yigin: function () { return isaretYigin.length; }, varMi: isaretVarMi,
        acik:  function () { return !isaretKilit && !isaretOpt.geriAlinamaz; },
        gizli: function () { return !!isaretOpt.geriAlinamaz; },
        etiketGeriAl: 'Son işareti geri al', etiketTemizle: 'Tüm işaretleri temizle'
      };
      if (esleCiftler.length) return {
        geriAl: esleGeriAl, temizle: esleTemizle,
        yigin: function () { return esleYigin.length; }, varMi: esleBagVarMi,
        acik:  function () { return !esleKilit; },
        gizli: function () { return false; },
        etiketGeriAl: 'Son eşleştirmeyi geri al', etiketTemizle: 'Tüm eşleştirmeleri temizle'
      };
      if (ogeler.length) return {
        geriAl: yuvaGeriAl, temizle: yuvaTemizle,
        yigin: function () { return yuvaYigin.length; }, varMi: yuvaDoluMu,
        acik:  function () { return !yuvaKilit; },
        gizli: function () { return false; },
        etiketGeriAl: 'Son yerleştirmeyi geri al', etiketTemizle: 'Tüm yerleştirmeleri temizle'
      };
      return null;
    }

    function araclariGuncelle() {
      var g = q('#ex-geriAl'), t = q('#ex-temizle'), a = aktifArac();
      if (!a) { if (g) g.disabled = true; if (t) t.disabled = true; return; }
      var acik = a.acik();
      if (g) g.disabled = !(acik && a.yigin() > 0);
      if (t) t.disabled = !(acik && a.varMi());
    }

    function araclariBagla() {
      var g = q('#ex-geriAl'), t = q('#ex-temizle'), a = aktifArac();
      if (g) {
        if (!g.getAttribute('aria-label'))
          g.setAttribute('aria-label', (a && a.etiketGeriAl) || 'Son işlemi geri al');
        if (!g.getAttribute('title')) g.setAttribute('title', 'Geri al');
        /* Tek anahtar — hangi motor kurulu olursa olsun dinleyici bir tane */
        bagla(g, 'click', function () { var x = aktifArac(); if (x) x.geriAl(); }, 'aracGeriAl');
      }
      if (t) {
        if (!t.getAttribute('aria-label'))
          t.setAttribute('aria-label', (a && a.etiketTemizle) || 'Tümünü temizle');
        if (!t.getAttribute('title')) t.setAttribute('title', 'Temizle');
        bagla(t, 'click', function () { var x = aktifArac(); if (x) x.temizle(); }, 'aracTemizle');
      }
      /* Şerit gizlenebilir (geri alınamaz desen — no31 balon patlatma).
         `.ex-araclar` yeni ortak ad; `.ex-isaretAraclar` geriye dönük. */
      var kap = q('.ex-araclar') || q('.ex-isaretAraclar');
      if (kap) kap.classList.toggle('ex-gizli', !!(a && a.gizli()));
    }

    function isaretDegistir(v) {
      if (isaretKilit) return;
      var o = isaretler.filter(function (x) { return x.v === v; })[0];
      if (!o) return;
      /* GERİ ALINAMAZ seçim (no31 · balon patlatma): işaretlenen öğe geri
         alınamaz, kalıcıdır. Öğrenci her tıklamayı bir karar olarak verir.
         Varsayılan DEĞİL — açıkça istenmedikçe toggle çalışır. */
      if (isaretOpt.geriAlinamaz && isaretSecim[v]) return;
      isaretSecim[v] = !isaretSecim[v];
      isaretYigin.push(v);
      sesSec();
      isaretCiz();
      isaretKapiGuncelle();
      if (isaretOpt.degisti) isaretOpt.degisti(v, !!isaretSecim[v]);
    }

    function isaretGeriAl() {
      if (isaretKilit || isaretOpt.geriAlinamaz || !isaretYigin.length) return;
      var v = isaretYigin.pop();
      isaretSecim[v] = !isaretSecim[v];
      isaretCiz();
      isaretKapiGuncelle();
      if (isaretOpt.degisti) isaretOpt.degisti(v, !!isaretSecim[v]);
    }
    function isaretTemizle() {
      if (isaretKilit || isaretOpt.geriAlinamaz) return;
      isaretSecim = {}; isaretYigin = [];
      isaretCiz();
      isaretKapiGuncelle();
    }

    /* İçeriğin çağırdığı tek kurulum. Öğeler HTML'de durur; kabuk bağlar.
         ogeler : [{ v, dogru, grup?, aciklama? }]
         opt9   : { puanlama, geriAlinamaz, degisti, kapiKapali } */
    function isaretleriKur(ogeler2, opt9) {
      opt9 = opt9 || {};
      isaretOpt = opt9;
      ISARET_PUAN = opt9.puanlama === 'grup' ? 'grup' : 'hucre';
      isaretler = ogeler2 || [];
      isaretSecim = {}; isaretYigin = []; isaretKilit = false; isaretEl = {};

      isaretler.forEach(function (o) {
        var e = q('.ex-isaret[data-v="' + o.v + '"]');
        if (!e) return;
        isaretEl[o.v] = e;
        e.setAttribute('tabindex', '0');
        if (!e.getAttribute('role')) e.setAttribute('role', 'checkbox');
        e.setAttribute('aria-checked', 'false');
        bagla(e, 'click', function () { isaretDegistir(o.v); }, 'isaretTik');
        bagla(e, 'keydown', function (ev) {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          ev.preventDefault();
          e.click();
        }, 'isaretTus');
      });

      /* Doğru cevaplar DOM'a yazılmaz — test buradan okur (PROTOKOL §10) */
      if (el.app) el.app.__dlIsaretler = { puanlama: ISARET_PUAN, ogeler: isaretler };
      araclariBagla();
      isaretCiz();
      isaretKapiGuncelle();
      return isaretler.length;
    }

    /* Değerlendirme — DÖRT DURUM (beş kaynakta da birebir aynı):
         işaretlendi + doğru   → beyaz zemin, düz yeşil kenarlık, yeşil ✓
         işaretlendi + yanlış  → kırmızı zemin, kırmızı kenarlık, KIRMIZI ✓
         işaretlenmedi + doğru → KAÇIRILAN, yeşil KESİKLİ + yeşil ✓
         işaretlenmedi + yanlış→ boyanmaz (dokunulmamış çeldirici)

       ✕ KULLANILMAZ. Yanlış işaretlemede de ✓ kalır, yalnız kırmızıya döner:
       öğrenci "buraya işaret koymuştum" bilgisini kaybetmemeli, yoksa neyi
       yanlış yaptığını değil yalnız kırmızı bir kutu görür.

       İKİ PUANLAMA MODELİ — kaynaklar ayrışıyor, ikisi de destekleniyor:
         'hucre' (no15·no22·no30·no31): doğru +1, yanlış −1, taban 0,
                 max = doğru öğe sayısı
         'grup'  (no27 tablo): bir grubun TÜM hücreleri doğruysa +1,
                 max = grup sayısı. Kısmi doğru puan getirmez. */
    function isaretleriDegerlendir() {
      isaretKilit = true;
      araclariGuncelle();            /* kontrolden sonra geri al/temizle soluk */
      var dogruSay = 0, yanlisSay = 0, kacirilan = 0, maddeler = [];
      var gruplar = {};

      isaretler.forEach(function (o) {
        var e = isaretEl[o.v], secili = !!isaretSecim[o.v], durum;
        if (e) { e.classList.add('ex-kilit'); e.classList.remove('ex-secili'); }
        if (secili && o.dogru)        { durum = 'dogru';     dogruSay++;  e && e.classList.add('ex-dogru'); }
        else if (secili && !o.dogru)  { durum = 'yanlis';    yanlisSay++; e && e.classList.add('ex-yanlis'); }
        else if (!secili && o.dogru)  { durum = 'kacirilan'; kacirilan++; e && e.classList.add('ex-kacirilan'); }
        else                          { durum = 'bos'; }
        if (e) e.setAttribute('aria-checked', secili ? 'true' : 'false');

        if (ISARET_PUAN === 'grup') {
          var g = o.grup === undefined ? '_' : o.grup;
          if (gruplar[g] === undefined) gruplar[g] = true;
          if (durum === 'yanlis' || durum === 'kacirilan') gruplar[g] = false;
        }
        maddeler.push({ v: o.v, grup: o.grup, dogru: !!o.dogru,
                        secili: secili, durum: durum });
      });

      var skor, max;
      if (ISARET_PUAN === 'grup') {
        var adlar = Object.keys(gruplar);
        max = adlar.length;
        skor = adlar.filter(function (g) { return gruplar[g]; }).length;
      } else {
        max = isaretler.filter(function (o) { return o.dogru; }).length;
        skor = Math.max(0, dogruSay - yanlisSay);
      }
      return {
        skor: skor, max: max,
        dogruSay: dogruSay, yanlisSay: yanlisSay, kacirilan: kacirilan,
        gruplar: gruplar,
        tamPuan: max > 0 && skor === max && yanlisSay === 0 && kacirilan === 0,
        maddeler: maddeler
      };
    }

    /* CP "Çözümleri göster" → yalnız doğrular işaretli görünür */
    function isaretleriCoz() {
      cozumGorunumu = true;
      isaretKilit = true;
      araclariGuncelle();
      isaretler.forEach(function (o) {
        var e = isaretEl[o.v];
        if (!e) return;
        e.classList.remove('ex-secili', 'ex-yanlis', 'ex-kacirilan');
        if (o.dogru) e.classList.add('ex-dogru'); else e.classList.remove('ex-dogru');
        e.classList.add('ex-kilit');
      });
    }
    function isaretleriSifirla() {
      if (!isaretler.length) return;
      isaretKilit = false; isaretSecim = {}; isaretYigin = [];
      isaretler.forEach(function (o) {
        var e = isaretEl[o.v];
        if (!e) return;
        e.classList.remove('ex-secili', 'ex-dogru', 'ex-yanlis', 'ex-kacirilan', 'ex-kilit');
        e.setAttribute('aria-checked', 'false');
      });
      isaretCiz();
      isaretKapiGuncelle();
    }
    function isaretDurum() {
      return { puanlama: ISARET_PUAN, secim: isaretSecilenler(),
               yiginBoyu: isaretYigin.length };
    }

    /* =================================================================
       ZİNCİR MOTORU (.ex-zincir) — K22

       Komşuluk kısıtlı yürüyüş: öğrenci başlangıçtan hedefe adım adım
       gider, her adım O ANKİ KONUMA komşu olmak zorundadır.

       DEĞERLENDİRME VE PUANLAMA K19 `hucre` İLE BİREBİR AYNI — dört durum,
       cezalı puanlama, kaçırılan doğru kesikli yeşil, ≥1 adımda kapı, kilit.
       Ayrılan tek şey ETKİLEŞİM: seçim sırasız bir küme değil, SIRALI bir
       zincir. Neden K19'a bayrak olarak eklenmedi (beş mod istisnası olurdu):
       KARARLAR K22.

       GEOMETRİ İÇERİĞİN İŞİ. Kabuk "hangi hücre hangisine komşu" bilmez;
       içerik `komsu(v1,v2)` yüklemini ya da hazır `komsuluk` listesini verir.
       Kabuk yalnız KISITI UYGULAR — "komşu olmayana geçilemez" bir davranış.

       GÖRÜNÜM TEK KAYNAKTAN TÜRETİLİR. Sınıflar tek tek eklenip
       çıkarılmıyor; `zincirCiz()` her seferinde `zincirYol`dan yeniden
       hesaplıyor. Gerekçe: öğrenci kendi yolunun üstünden geri yürüyebilir
       (kaynak motoru da buna izin veriyor), yani bir hücre yolda BİRDEN
       ÇOK kez bulunabilir. Sınıfı artımlı yönetmek "geri al bir kez daha
       geçilen hücrenin rengini siler" hatasını kaçınılmaz kılardı.
       ================================================================= */
    var zincirler = [], zincirEl = {}, zincirOpt = {};
    var zincirYol = [];             // [v, v, …] başlangıç DÂHİL, sırayla
    var zincirPasif = {};           // v → true (seçilemez hücre)
    var zincirKomsuluk = null;      // { v: [v, …] }  (opsiyonel)
    var zincirKilit = false;
    var ZINCIR_BAS = null, ZINCIR_HEDEF = null;
    /* K19'un iki puanlama modeli burada da geçerli. Bir dönem sabit `'hucre'`
       yazılıyordu: K22 sözleşmesi ve SKILL.md `puanlama` alanını listeliyordu
       ama kabuk onu HİÇ OKUMUYORDU — sessizce yok sayılan seçenek. */
    var ZINCIR_PUAN = 'hucre';

    function zincirSon() {
      return zincirYol.length ? zincirYol[zincirYol.length - 1] : null;
    }
    function zincirGecildiMi(v) { return zincirYol.indexOf(v) >= 0; }
    /* Başlangıç hücresi öğrencinin bir adımı DEĞİL (karakter oradan başlar),
       bu yüzden kapı `> 1` sayar — K18/K19/K20'nin "≥1 eylem" ilkesi. */
    function zincirAdimVarMi() { return zincirYol.length > 1; }

    function zincirKomsuMu(a, b) {
      if (a === null || b === null) return false;
      if (zincirKomsuluk) {
        var l = zincirKomsuluk[a];
        return !!(l && l.indexOf(b) >= 0);
      }
      if (typeof zincirOpt.komsu === 'function') return !!zincirOpt.komsu(a, b);
      return false;
    }
    function zincirKomsulari(v) {
      return zincirler.filter(function (o) {
        return o.v !== v && !zincirPasif[o.v] && zincirKomsuMu(v, o.v);
      }).map(function (o) { return o.v; });
    }

    /* Görünüm + odak, tek kaynaktan (yukarıdaki blok yorumu) */
    function zincirCiz() {
      var s = zincirSon();
      var komsular = zincirKilit ? [] : zincirKomsulari(s);
      zincirler.forEach(function (o) {
        var e = zincirEl[o.v];
        if (!e) return;
        e.classList.toggle('ex-secili', zincirGecildiMi(o.v) && !zincirKilit);
        e.classList.toggle('ex-pasif', !!zincirPasif[o.v]);
        if (!zincirKilit && o.v === s) e.setAttribute('aria-current', 'location');
        else e.removeAttribute('aria-current');
        /* ROVING TABINDEX — yalnız güncel hücre ve komşuları odaklanabilir.
           Gerekçe: ok tuşlarının GEOMETRİYE ihtiyacı olmasın. Kabuk "yukarı
           hangi hücre" bilmiyor ve bilmemeli (geometri içeriğin); ama komşu
           LİSTESİNİ biliyor. Ok tuşları o listede gezinir, Enter/Space
           adımı atar. Böylece klavye erişimi içerikten dört yön
           uygulaması istemeden tamamlanıyor — istenirse geometri gerekli
           olurdu ve içerik onu atlarsa kural sessizce ölürdü. */
        var odaklanir = !zincirKilit && !zincirPasif[o.v] &&
                        (o.v === s || komsular.indexOf(o.v) >= 0);
        if (odaklanir) e.setAttribute('tabindex', '0');
        else e.setAttribute('tabindex', '-1');
      });
    }
    function zincirKapiGuncelle() {
      araclariGuncelle();
      if (zincirOpt.kapiKapali) return;
      if (zincirAdimVarMi()) butonGoster(); else butonGizle();
    }

    /* GEÇERSİZ ADIM SESSİZCE YUTULMAZ (K22). Öğrenci tıkladığında hiçbir şey
       olmazsa oyunun bozuk olduğunu düşünür — K18'in "sürüklenen öğe görünür
       hareket eder" kuralıyla aynı gerekçe: mekaniğin kendisi, süs değil. */
    function zincirGecersiz(v) {
      if (zincirOpt.gecersiz) zincirOpt.gecersiz(v);
    }

    function zincirTik(v) {
      if (zincirKilit) return;
      if (!zincirEl[v]) return;
      var s = zincirSon();
      if (zincirPasif[v] || v === s || !zincirKomsuMu(s, v)) {
        zincirGecersiz(v);
        return;
      }
      zincirYol.push(v);
      sesSnap();                     /* K12 — uçuş/adım için en yakın karşılık */
      zincirCiz();
      zincirKapiGuncelle();
      if (zincirOpt.tasindi) zincirOpt.tasindi(v, zincirYol.length - 1, true);
    }

    /* GERİ AL = BİR ADIM GERİ YÜRÜ (K22) — seçimi kaldırmak değil.
       Zincirin ortasından bir hücre çıkarılamaz; zinciri koparırdı. */
    function zincirGeriAl() {
      if (zincirKilit || zincirYol.length <= 1) return;
      zincirYol.pop();
      zincirCiz();
      zincirKapiGuncelle();
      var s = zincirSon();
      if (zincirOpt.tasindi) zincirOpt.tasindi(s, zincirYol.length - 1, true);
    }
    function zincirTemizle() {
      if (zincirKilit || zincirYol.length <= 1) return;
      zincirYol = ZINCIR_BAS === null ? [] : [ZINCIR_BAS];
      zincirCiz();
      zincirKapiGuncelle();
      if (zincirOpt.tasindi) zincirOpt.tasindi(ZINCIR_BAS, 0, true);
    }

    /* İçeriğin çağırdığı tek kurulum. Izgara HTML'de/SVG'de durur; kabuk bağlar.
         hucreler : [{ v, dogru, aciklama? }]
         opt12    : { baslangic, hedef, komsu | komsuluk, pasif, puanlama,
                      tasindi, gecersiz, kapiKapali }

       `.ex-zincir` bir HTML düğmesi VEYA bir SVG `<g>` olabilir. Altıgen
       ızgarada hücre bir `<polygon>` + `<text>` grubudur ve `<button>` SVG
       içine konamaz; ayrıca karakter de aynı SVG'de durmak zorunda (K22 ·
       koordinat dönüşümü yok). Bu yüzden kabuk düğüm tipine hiç bakmıyor:
       yalnız `data-v`, `classList` ve olay bağlama kullanılıyor — ikisinde de
       çalışan asgari yüzey. `e.click()` KULLANILMAZ: `SVGElement`'te yok,
       klavye yolu işleyiciyi doğrudan çağırır. */
    function zinciriKur(hucreler, opt12) {
      opt12 = opt12 || {};
      zincirOpt = opt12;
      zincirler = hucreler || [];
      zincirEl = {}; zincirPasif = {}; zincirKilit = false;
      zincirKomsuluk = opt12.komsuluk || null;
      ZINCIR_PUAN = opt12.puanlama === 'grup' ? 'grup' : 'hucre';
      ZINCIR_BAS = opt12.baslangic === undefined ? null : opt12.baslangic;
      ZINCIR_HEDEF = opt12.hedef === undefined ? null : opt12.hedef;
      (opt12.pasif || []).forEach(function (v) { zincirPasif[v] = true; });

      var uyar = (typeof console !== 'undefined' && console.warn)
        ? function (m) { console.warn('[dl-kabuk] K22: ' + m); } : function () {};

      if (!zincirKomsuluk && typeof opt12.komsu !== 'function' && zincirler.length) {
        uyar('komşuluk verilmedi (`komsu` yüklemi ya da `komsuluk` listesi). ' +
             'Hiçbir adım kabul edilmez.');
      }
      /* SESSİZ RET K22'nin AÇIK YASAĞI. `gecersiz` opsiyonel bırakılmıştı ve
         eksikliği hiçbir yerde görünmüyordu: öğrenci geçersiz bir hücreye
         tıkladığında hiçbir şey olmuyor ve oyunun bozuk olduğunu düşünüyor.
         Uyarı, K20'nin çift motor uyarısıyla aynı gerekçe — desteklenmiyor
         demek değil, teşhissiz kalmasın. */
      if (typeof opt12.gecersiz !== 'function' && zincirler.length) {
        uyar('`gecersiz` kancası verilmedi — geçersiz adım SESSİZCE reddedilir. ' +
             'K22: sessiz ret yasak, görünür tepki zorunlu.');
      }
      /* Başlangıç ve hedef puanlamaya DÂHİL (Mehmet'in kararı). Bunu içerik
         `dogru:true` ile bildirmek zorunda; bildirmezse maksimum sessizce
         küçülür ve bütün kısmi skorlar kayar. Kararı KABUK savunuyor. */
      if (zincirler.length) {
        ['baslangic', 'hedef'].forEach(function (alan) {
          var v = opt12[alan];
          if (v === undefined || v === null) return;
          var o = zincirler.filter(function (x) { return x.v === v; })[0];
          if (o && !o.dogru) {
            uyar(alan + ' hücresi (' + v + ') `dogru:false` — K22: başlangıç ve ' +
                 'hedef puanlamaya DÂHİLDİR, maksimum sessizce küçülür.');
          }
        });
      }
      /* Komşuluk SİMETRİK olmalı: `a`, `b`'nin komşusuysa `b` de `a`'nın
         komşusudur. Asimetrik tablo öğrencinin geri yürümesini engeller ve
         teşhis edilmesi çok zor bir hataya döner — SKILL.md bunu şart
         koşuyordu ama hiçbir bekçi bakmıyordu. */
      if (zincirKomsuluk) {
        var asim = [];
        Object.keys(zincirKomsuluk).forEach(function (a) {
          (zincirKomsuluk[a] || []).forEach(function (b) {
            var geri = zincirKomsuluk[b];
            if (!geri || geri.indexOf(a) < 0) asim.push(a + '→' + b);
          });
        });
        if (asim.length) {
          uyar('komşuluk ASİMETRİK (' + asim.slice(0, 3).join(', ') +
               (asim.length > 3 ? ', …' : '') + ') — geri yürüme kırılır.');
        }
      }

      zincirler.forEach(function (o) {
        var e = q('.ex-zincir[data-v="' + o.v + '"]');
        if (!e) return;
        zincirEl[o.v] = e;
        if (!e.getAttribute('role')) e.setAttribute('role', 'button');
        if (zincirPasif[o.v]) e.setAttribute('aria-disabled', 'true');
        bagla(e, 'click', function () { zincirTik(o.v); }, 'zincirTik');
        bagla(e, 'keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            zincirTik(o.v);
            return;
          }
          if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowDown' &&
              ev.key !== 'ArrowLeft'  && ev.key !== 'ArrowUp') return;
          ev.preventDefault();
          /* Ok tuşları güncel hücrenin KOMŞU LİSTESİNDE gezinir (geometri
             kabukta yok — yukarıdaki roving tabindex notu). */
          var komsular = zincirKomsulari(zincirSon());
          if (!komsular.length) return;
          var i = komsular.indexOf(o.v);
          var ileri = (ev.key === 'ArrowRight' || ev.key === 'ArrowDown');
          var j = i < 0 ? (ileri ? 0 : komsular.length - 1)
                        : (i + (ileri ? 1 : -1) + komsular.length) % komsular.length;
          var hedefEl = zincirEl[komsular[j]];
          if (hedefEl && hedefEl.focus) hedefEl.focus();
        }, 'zincirTus');
      });

      zincirYol = ZINCIR_BAS === null ? [] : [ZINCIR_BAS];

      /* Doğru rota DOM'a yazılmaz — test buradan okur (PROTOKOL §10).

         `rota` SIRALI verilir (başlangıçtan hedefe komşu-komşu). Sırasız
         `hucreler` listesi yetmiyordu: test kendi açgözlü yürüyücüsünü
         yazmak zorunda kalıyor ve altıgen rotalarda **kiriş** (ardışık
         olmayan iki rota hücresinin komşu olması) çok yaygın olduğu için
         yürüyüş çıkmaz sokağa girebiliyordu. Bağımsız denetim ölçtü:
         rotaların %58'i kirişli, koşumların **%14'ü** bu yüzden düşüyordu.
         Yani "327/327" tekrarlanabilir bir taban değildi.

         `komsuluk` da yayınlanıyor — komşuluğun SİMETRİK olduğu ancak
         kayıttan doğrulanabilir (K22 bunu şart koşuyor ama hiçbir bekçi
         bakmıyordu). */
      if (el.app) el.app.__dlZincir = {
        puanlama: ZINCIR_PUAN, baslangic: ZINCIR_BAS, hedef: ZINCIR_HEDEF,
        pasif: Object.keys(zincirPasif), hucreler: zincirler,
        rota: (opt12.rota || []).slice(),
        komsuluk: zincirKomsuluk ? zincirKomsuluk : null
      };
      araclariBagla();
      zincirCiz();
      zincirKapiGuncelle();
      /* Karakteri başlangıca yerleştir — içerik ayrıca yapmasın (animasyonsuz) */
      if (zincirOpt.tasindi && ZINCIR_BAS !== null) zincirOpt.tasindi(ZINCIR_BAS, 0, false);
      return zincirler.length;
    }

    /* Değerlendirme — K19 `hucre` ile BİREBİR AYNI; ikinci bir puanlama
       gerçeği üretilmez. Tek fark, "seçili"nin kaynağı: burada zincirde
       bulunmak.

       MAKSİMUM BAŞLANGIÇ VE HEDEFİ DE İÇERİR (K22 · Mehmet'in kararı,
       kaynak sadakati). Başlangıç açılışta geçilmiş sayıldığı için her
       oyunda 1 puan peşin verilir; bilerek kabul edildi, gerekçe ve sonucu
       KARARLAR K22'de yazılı. Ceza modeli bozulmuyor çünkü peşin puan her
       öğrencide aynı. */
    function zincirleriDegerlendir() {
      zincirKilit = true;
      araclariGuncelle();
      var dogruSay = 0, yanlisSay = 0, kacirilan = 0, maddeler = [];
      var gruplar = {};

      zincirler.forEach(function (o) {
        var e = zincirEl[o.v], gecildi = zincirGecildiMi(o.v), durum;
        if (e) {
          e.classList.add('ex-kilit');
          e.classList.remove('ex-secili');
          e.removeAttribute('aria-current');
          e.setAttribute('tabindex', '-1');
        }
        if (gecildi && o.dogru)       { durum = 'dogru';     dogruSay++;  e && e.classList.add('ex-dogru'); }
        else if (gecildi && !o.dogru) { durum = 'yanlis';    yanlisSay++; e && e.classList.add('ex-yanlis'); }
        else if (!gecildi && o.dogru) { durum = 'kacirilan'; kacirilan++; e && e.classList.add('ex-kacirilan'); }
        else                          { durum = 'bos'; }
        if (ZINCIR_PUAN === 'grup') {
          var g = o.grup === undefined ? '_' : o.grup;
          if (gruplar[g] === undefined) gruplar[g] = true;
          if (durum === 'yanlis' || durum === 'kacirilan') gruplar[g] = false;
        }
        maddeler.push({ v: o.v, grup: o.grup, dogru: !!o.dogru, secili: gecildi,
                        durum: durum, aciklama: o.aciklama });
      });

      var max, skor;
      if (ZINCIR_PUAN === 'grup') {
        var adlar = Object.keys(gruplar);
        max = adlar.length;
        skor = adlar.filter(function (g2) { return gruplar[g2]; }).length;
      } else {
        max = zincirler.filter(function (o) { return o.dogru; }).length;
        skor = Math.max(0, dogruSay - yanlisSay);
      }
      return {
        skor: skor, max: max, puanlama: ZINCIR_PUAN, gruplar: gruplar,
        dogruSay: dogruSay, yanlisSay: yanlisSay, kacirilan: kacirilan,
        adimSayisi: Math.max(0, zincirYol.length - 1),
        hedefeUlasti: ZINCIR_HEDEF !== null && zincirGecildiMi(ZINCIR_HEDEF),
        /* `skor === max` BURAYA YAZILMAZ: `yanlisSay===0 && kacirilan===0`
           verildiğinde `hucre` modelinde zorunlu olarak doğru — hiçbir zaman
           başarısız olamayan bir alt koşul (disiplin 4.9'un aradığı şey). */
        tamPuan: max > 0 && yanlisSay === 0 && kacirilan === 0,
        maddeler: maddeler
      };
    }

    /* CP "Çözümleri göster" → yalnız doğru rota işaretli görünür (K13 ilkesi:
       gösterilen şey öğrencinin performansı değil, doğru cevabın kendisi) */
    function zincirleriCoz() {
      /* KİLİT BURADA TEK KORUMA. Kurulmazsa öğrenci "Çözümleri göster" ile
         doğru rotayı görüp üstünden yürüyerek TAM PUAN alır. Bağımsız denetim
         bu satırı sildi ve 327 testin hepsi geçti — Z9 yalnız çağrıdan hemen
         sonraki sınıfları ölçüyordu, sonrasında yürünebiliyor mu diye hiç
         sormuyordu. */
      zincirKilit = true;
      araclariGuncelle();
      zincirler.forEach(function (o) {
        var e = zincirEl[o.v];
        if (!e) return;
        e.classList.remove('ex-secili', 'ex-yanlis', 'ex-kacirilan');
        if (o.dogru) e.classList.add('ex-dogru'); else e.classList.remove('ex-dogru');
        e.classList.add('ex-kilit');
        e.removeAttribute('aria-current');
        e.setAttribute('tabindex', '-1');
      });
    }
    function zincirleriSifirla() {
      if (!zincirler.length) return;
      /* CP "Yeniden dene" → YENİ TOHUM, yeni rota (K22). Rotayı üreten
         geometri içeriğin olduğu için ızgarayı da içerik yeniden kurar;
         kabuk tohumu yeniler ve kancayı çağırır.

         Kanca verilmezse rota AYNI kalır — bu bir bozulma değil, yalnız
         yeniden rastgeleleştirmenin kaybı. "Kanca yok → tohumu yenile ve
         eski ızgarayı bırak" yolu seçilmedi: tohum ile ekrandaki ızgara
         ayrışırdı ve öğrencinin cevabı görünmeyen bir rotaya göre
         puanlanırdı — düzeltmeye çalıştığımız hatanın kendisi. */
      if (typeof zincirOpt.yenidenKur === 'function') {
        tohumYenile();
        zincirKilit = false;
        zincirOpt.yenidenKur(tohum());
        return;                      /* yeniden kurulum çizimi devraldı */
      }
      zincirKilit = false;
      zincirYol = ZINCIR_BAS === null ? [] : [ZINCIR_BAS];
      zincirler.forEach(function (o) {
        var e = zincirEl[o.v];
        if (!e) return;
        e.classList.remove('ex-secili', 'ex-dogru', 'ex-yanlis', 'ex-kacirilan', 'ex-kilit');
      });
      zincirCiz();
      zincirKapiGuncelle();
      /* Karakter de başlangıca dönmeli — içeriğin elle çağırmasına bırakılırsa
         "Yeniden dene" sonrası karakter eski hücrede kalır. K21'in
         `sifirla()` dersinin aynısı (akış istisnası). */
      if (zincirOpt.tasindi) zincirOpt.tasindi(ZINCIR_BAS, 0, false);
    }
    /* OTURUM RESTORE — öğrencinin yürüyüşünü geri yükler.

       Tohum geri okunuyordu ama YOL okunmuyordu: `kontrolEdildi:true` ile
       dönen öğrenci temiz, kilitsiz, işaretsiz bir ızgara görüyor; yürüyünce
       Kontrol Et beliriyor ve bastığında hiçbir şey olmuyor çünkü içeriğin
       `kontrolEt`i erken dönüyor — sessiz bir ÖLÜ EKRAN. (Bağımsız denetim ·
       açık madde 15'in zincir tarafı.)

       Yol DOĞRULANARAK yükleniyor: her adım öncekine komşu ve pasif olmayan
       bir hücre olmak zorunda. Bozuk/bayat bir durum nesnesi motoru geçersiz
       bir konuma düşürmesin. */
    function zinciriYukle(yol) {
      if (!zincirler.length || !yol || !yol.length) return 0;
      if (yol[0] !== ZINCIR_BAS) return 0;          /* başka bir ızgaranın yolu */
      var kabul = [yol[0]], son = yol[0];
      for (var i = 1; i < yol.length; i++) {
        var v = yol[i];
        if (!zincirEl[v] || zincirPasif[v] || v === son || !zincirKomsuMu(son, v)) break;
        kabul.push(v); son = v;
      }
      zincirYol = kabul;
      zincirCiz();
      zincirKapiGuncelle();
      if (zincirOpt.tasindi) zincirOpt.tasindi(son, kabul.length - 1, false);
      return kabul.length - 1;
    }

    function zincirDurum() {
      return { puanlama: ZINCIR_PUAN, yol: zincirYol.slice(),
               guncel: zincirSon(), adimSayisi: Math.max(0, zincirYol.length - 1),
               kilit: zincirKilit };
    }

    /* =================================================================
       VEKTÖR ÇİZİM MOTORU (.ex-tuval) — K23

       Öğrenci kareli zeminde SÜRÜKLEYEREK ok çizer; ok kare birimlerine
       snap olur, tek eksene kilitlenir, ucundaki kutuya harfi yazılır.

       DEĞERLENDİRME VE PUANLAMA K15/K19 `hucre` İLE BİREBİR AYNI. Ayrılan
       tek şey etkileşim — ve burada ayrım öncekilerden derin: K18/K20/K22'de
       nesneler önceden sahnededir, BURADA CEVAP NESNESİ YOK, öğrenci onu
       üretiyor. Neden K18'e mod olarak eklenmedi (beş mod istisnası olurdu):
       KARARLAR K23.

       ÜÇ ÖLÇÜT BİR KONJONKSİYON. yön + uzunluk + harf üçü birden doğruysa
       +1, değilse −1. Ok başına TEK ikili sonuç; yeni bir puanlama modeli
       DEĞİL. Kısmi puan yok — fizikte de yok.

       ── ÖLÇÜ BAĞI YOK: iki yapısal güvence ────────────────────────────
       1) Tuval `viewBox` TAŞIMAZ ve ölçüsü kanvas pikselinde sabittir →
          SVG kullanıcı birimi = CSS pikseli = `toContent()` çıktısı.
          `createSVGPoint` + `getScreenCTM().inverse()` (kaynak motorun yolu)
          jsdom'da null döner ve kaynak {0,0}'a düşüyordu: test edilse HER
          tıklama sol üst köşeye giderdi. Fit scale() altında matris de değişir.
       2) Yön ve uzunluk YALNIZ SÜRÜKLEME FARKINDAN türetilir, mutlak
          koordinattan değil. `toContent` jsdom'da r.width=0 → ölçek 1 →
          fark = clientX farkı. Yani MOTORUN KENDİSİ jsdom'da ölçülebilir:
          yön türetimi, snap, uzunluk, mükerrer reddi, kapı, puanlama.
          Ölçülemeyen tek şey okun EKRANDA göründüğü yer.

       ÇAPA KİLİTLİ. Başlangıç noktası cevabın parçası değil; `capa(yon)`
       içerikten gelir. Kaynakta serbestti ve kutu içinde DOKUZ geçerli snap
       noktası vardı: öğrenci oku köşeden çizip tam puan alabiliyordu, oysa
       verilen oklar kenar ortasından çıkıyordu. Gerekçe: KARARLAR K23.
       ================================================================= */
    var vekOpt = {}, vekOklar = [], vekKilit = false, vekKurulu = false;
    var VEK_ADIM = 40, VEK_BIRIM = 1, VEK_BEKLENEN = [];
    var vekTuval = null, vekCizimKat = null, vekDonutKat = null, vekCozumKat = null;
    var vekAktif = null;              // süren çizim: { yon, birim, g }
    var VEK_YONLER = ['up', 'down', 'left', 'right'];
    /* Çizim alanının sınırları (içerikten). Verilmezse yalnız mutlak üst sınır
       uygulanır ve kabuk UYARIR — sessizce sınırsız kalmasın. */
    var VEK_SINIR = null, VEK_UST_SINIR = 12;
    var VEK_YON_AD = { up: 'yukarı', down: 'aşağı', left: 'sola', right: 'sağa' };
    /* OK BAŞI AYRI BİR `<polygon>` — `<marker>` KULLANILMAZ.

       Marker'a `marker-end:url(#dlok-sari)` ile CSS'ten başvurmak bu ortamda
       İKİ BAĞIMSIZ SEBEPLE çalışmıyor:
         1. `onizleme-uret.js` CSS içindeki her `url()`'yi dosya yoluna
            çeviriyor → `url('../../assets/lib/#dlok-sari')`; fragment yok olur.
         2. Gerçek ortamda CSS'teki `url(#id)` BELGE URL'sine göre çözülür ve
            Shadow DOM'a GİRMEZ (PROTOKOL §0.4 · §5). Yani marker bulunamaz.
       Marker'ı attribute olarak yazmak (1)'i çözer, (2)'yi çözmez.

       Bu yüzden ok başı geometrisi düğüme gömülüyor: dört yön var, döndürme
       matematiği bile gerekmiyor ve renk `fill` ile sınıftan geliyor —
       referans kalmadığı için kırılacak bir bağ da kalmıyor. K20'nin
       "`viewBox` koymayarak ölçü bağını kes" hamlesinin aynısı.

       Ok başı ÇİZGİ KALINLIĞIYLA ORANTILI kalıyor (marker'ın
       `markerUnits="strokeWidth"` özelliğinin karşılığı): ölçüler `VEK_SW`'den
       türetiliyor, elle yazılmıyor. */
    var VEK_SW = 5;                        /* çizgi kalınlığı */
    var VEK_BAS_UZUN = VEK_SW * 3.6;       /* ok başı boyu  = 18 */
    var VEK_BAS_YARIM = VEK_SW * 1.5;      /* yarım genişlik = 7.5 */

    function vekYeni(tag, attrs) {
      var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
      return e;
    }
    /* Ok başı üçgeni — uç noktada, yöne göre. */
    function vekBasNoktalari(yon, u) {
      var L = VEK_BAS_UZUN, y = VEK_BAS_YARIM, p;
      if (yon === 'up')         p = [[u.x, u.y], [u.x - y, u.y + L], [u.x + y, u.y + L]];
      else if (yon === 'down')  p = [[u.x, u.y], [u.x - y, u.y - L], [u.x + y, u.y - L]];
      else if (yon === 'left')  p = [[u.x, u.y], [u.x + L, u.y - y], [u.x + L, u.y + y]];
      else                      p = [[u.x, u.y], [u.x - L, u.y - y], [u.x - L, u.y + y]];
      return p.map(function (n) { return n[0] + ',' + n[1]; }).join(' ');
    }
    /* Çizgi ucu başın içine kadar gitmez — yuvarlak uç baştan taşmasın. */
    function vekCizgiUcu(yon, u) {
      var k = VEK_BAS_UZUN * 0.55;
      if (yon === 'up')    return { x: u.x,     y: u.y + k };
      if (yon === 'down')  return { x: u.x,     y: u.y - k };
      if (yon === 'left')  return { x: u.x + k, y: u.y };
      return                      { x: u.x - k, y: u.y };
    }
    /* Çapa: içeriğin geometrisi. Verilmezse tuvalin ortası — uyarılıyor. */
    function vekCapa(yon) {
      if (typeof vekOpt.capa === 'function') {
        var p = vekOpt.capa(yon);
        if (p && isFinite(p.x) && isFinite(p.y)) return { x: p.x, y: p.y };
      }
      return { x: 0, y: 0 };
    }
    function vekUc(yon, birim) {
      var a = vekCapa(yon), L = birim * VEK_ADIM;
      if (yon === 'up')    return { x: a.x,     y: a.y - L };
      if (yon === 'down')  return { x: a.x,     y: a.y + L };
      if (yon === 'left')  return { x: a.x - L, y: a.y };
      return                      { x: a.x + L, y: a.y };
    }
    /* EKSEN KİLİDİ — baskın bileşen kazanır. Eşitlikte yatay (kaynakla aynı:
       `Math.abs(dx) >= Math.abs(dy)`); keyfi ama deterministik olmak zorunda,
       yoksa tam köşegen sürüklemede ok yönü koşumdan koşuma değişir. */
    function vekYonBul(dx, dy) {
      if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
      return dy >= 0 ? 'down' : 'up';
    }
    /* SNAP + IZGARA SINIRINA KIRPMA.

       Kırpma kaynakta VARDI (`snapNokta` ızgara sınırına kırpıyordu) ve
       KAYNAK-DAVRANIS §1'de açıkça kabuğa atanmıştı — kabukta yoktu. Sınırsız
       bırakılınca 9 birimlik ok ucu y=−242'ye, 30 birimlik ok harf kutusunu
       y=−1424'e atıyordu: `.app-root{overflow:hidden}` yüzünden öğrenci
       çizdiği okun harfini YAZAMIYOR ve o ok −1 yazıyor.
       (28 Temmuz · bağımsız denetim.) */
    function vekEnFazlaBirim(yon) {
      if (!VEK_SINIR || !VEK_ADIM) return VEK_UST_SINIR;
      var a = vekCapa(yon), pay;
      if (yon === 'up')        pay = a.y - VEK_SINIR.y1;
      else if (yon === 'down') pay = VEK_SINIR.y2 - a.y;
      else if (yon === 'left') pay = a.x - VEK_SINIR.x1;
      else                     pay = VEK_SINIR.x2 - a.x;
      return Math.max(1, Math.min(VEK_UST_SINIR, Math.floor(pay / VEK_ADIM)));
    }
    function vekBirimKirp(yon, birim) {
      return Math.min(birim, vekEnFazlaBirim(yon));
    }
    function vekBirimBul(dx, dy, yon) {
      var d = (yon === 'up' || yon === 'down') ? Math.abs(dy) : Math.abs(dx);
      return vekBirimKirp(yon, Math.round(d / VEK_ADIM));
    }
    function vekBeklenenBul(yon) {
      for (var i = 0; i < VEK_BEKLENEN.length; i++)
        if (VEK_BEKLENEN[i].yon === yon) return VEK_BEKLENEN[i];
      return null;
    }
    function vekVarMi(yon) {
      return vekOklar.some(function (o) { return o.yon === yon; });
    }
    function vekOkVarMi() { return vekOklar.length > 0; }

    function vekGecersiz(sebep, yon) {
      if (typeof vekOpt.gecersiz === 'function') vekOpt.gecersiz(sebep, yon || null);
    }

    function vekOkDugum(yon, birim, sinif) {
      var a = vekCapa(yon), u = vekUc(yon, birim), c = vekCizgiUcu(yon, u);
      var g = vekYeni('g', { 'class': 'ex-vektor' + (sinif ? ' ' + sinif : ''),
                             'data-yon': yon, 'data-birim': String(birim) });
      /* `stroke-width` ATTRIBUTE olarak yazılıyor — CSS'te de yazılsa iki
         kaynak olurdu ve ok başı ölçüsü (VEK_SW'den türetiliyor) çizgiyle
         ayrışabilirdi: CSS 11'e çekilince baş 5'e göre kalıyor ve baş çizgiden
         ayırt edilemez hâle geliyordu. (bağımsız denetim O-6.) */
      g.appendChild(vekYeni('line', { x1: a.x, y1: a.y, x2: c.x, y2: c.y,
                                      'stroke-width': VEK_SW }));
      g.appendChild(vekYeni('polygon', { 'class': 'ex-okBasi',
                                         points: vekBasNoktalari(yon, u) }));
      return g;
    }

    /* Harf kutusu K13'ün kendisi — `.ex-bos` sınıfı, aynı durumlar, aynı FLIP.
       İkinci bir kutu gerçeği üretilmiyor (disiplin 4.3). Kayıt `bosluklariKur`a
       verilmiyor: puanlama ok bazında konjonksiyon, kutu bazında değil. */
    function vekHarfKutusu(yon, birim) {
      var u = vekUc(yon, birim);
      var k = (typeof vekOpt.harfKonum === 'function')
        ? vekOpt.harfKonum(yon, u) : null;
      var x = k && isFinite(k.x) ? k.x : u.x + 10;
      var y = k && isFinite(k.y) ? k.y : u.y - 18;
      /* Dokunma hedefi ≥44×44 (PROTOKOL §7.2). 40 yazılıydı — K21 mod düğmesi
         ve K19 hücresi için ölçülen kural K23 kutusunda ölçülmüyordu
         (bağımsız denetim O-3). */
      var fo = vekYeni('foreignObject', { x: x, y: y, width: 46, height: 46,
                                          'class': 'ex-vektorHarfKap' });
      var inp = document.createElementNS('http://www.w3.org/1999/xhtml', 'input');
      inp.setAttribute('class', 'ex-bos ex-vektorHarf');
      inp.setAttribute('type', 'text');
      /* Harf kutusu HARF ister — sayı klavyesi açılırsa N/G/Fs yazılamaz.
         K13'ün çıkarım kuralı burada uygulanmıyor çünkü cevap kaydı yok. */
      inp.setAttribute('inputmode', 'text');
      inp.setAttribute('placeholder', '?');
      inp.setAttribute('data-id', 'v-' + yon);
      inp.setAttribute('id', 'ex-bos-v-' + yon);
      /* maxlength kayıttan: kaynak 1'e sabitlemişti ama skill'in kendi örneği
         `Fs` (iki harf) istiyor — K13, uzunluk kayıt bazında. */
      inp.setAttribute('maxlength', String(vekOpt.harfUzunluk || 2));
      inp.setAttribute('aria-label',
        (VEK_YON_AD[yon] || yon) + ' yönündeki okun harfi');
      bagla(inp, 'input', function () {
        if (vekKilit) return;
        this.value = this.value.toLocaleUpperCase('tr').replace(/[^A-ZÇĞİÖŞÜ]/g, '');
        this.classList.toggle('ex-dolu', this.value.trim() !== '');
        vekDegisti('harf', yon);
      }, 'vekHarf');
      fo.appendChild(inp);
      return { fo: fo, input: inp };
    }

    function vekOkEkle(yon, birim, animasyonsuz) {
      var g = vekOkDugum(yon, birim);
      var h = vekHarfKutusu(yon, birim);
      g.appendChild(h.fo);
      vekCizimKat.appendChild(g);
      vekOklar.push({ yon: yon, birim: birim, g: g, input: h.input });
      if (!animasyonsuz) sesSnap();
      vekKapiGuncelle();
      /* Odak bir sonraki karede — 30 ms zamanlayıcı cihaza göre ıskalar
         (PROTOKOL §7.8, no4 dersi). */
      if (!animasyonsuz && window.requestAnimationFrame) {
        window.requestAnimationFrame(function () { try { h.input.focus(); } catch (e) {} });
      }
      vekDegisti('ciz', yon);
      if (typeof vekOpt.cizildi === 'function') vekOpt.cizildi({ yon: yon, birim: birim });
      return true;
    }

    function vekKapiGuncelle() {
      araclariGuncelle();
      if (vekOpt.kapiKapali) return;
      /* K18/K19/K20/K22 ile aynı ilke: ≥1 çizimde kapı açılır. Bütün okların
         çizilmesi şart değil — öğrenci eksik bırakmayı seçebilmeli. */
      if (vekOkVarMi()) butonGoster(); else butonGizle();
    }

    /* ---- fare/dokunma ile çizim ---- */
    /* HARF KUTUSU VE ÇİZİM AYNI TUVALDE — pointerdown'ı ayırmak ZORUNLU.
       Harf kutuları `foreignObject > input` olarak tuvalin İÇİNDE duruyor;
       hedef denetlenmezse kutuya dokunmak yeni bir çizim başlatıyor,
       `preventDefault()` odağı öldürüyor ve `pointerup` "ok en az bir kare
       olmalı" diye YANLIŞ HATA veriyor. Yani öğrenci harfini yazmak için
       dokunduğunda sahne ona "yanlış yaptın" diyor.

       K18'in "baloncuk tuzağı" ile aynı sınıf: yerleşmiş öğe yuvanın çocuğu
       olduğu için ona tıklamak yuvaya baloncuklanıyordu. Orada `composedPath()`
       ile çözülmüştü; PROTOKOL §3 gereği shadow'da `e.target` host'a retarget
       olabildiği için burada da `composedPath()[0]` kullanılıyor.
       (28 Temmuz · bağımsız denetim · 554 iddia yeşilken tarayıcıda bozuktu.) */
    function vekCizimHedefiMi(ev) {
      var t = (ev.composedPath && ev.composedPath()[0]) || ev.target;
      if (!t) return true;
      var ad = (t.tagName || '').toLowerCase();
      if (ad === 'input' || ad === 'textarea' || ad === 'button') return false;
      if (t.closest && t.closest('.ex-vektorHarfKap')) return false;
      return true;
    }
    function vekOnDown(ev) {
      if (vekKilit || !vekTuval) return;
      /* Hedef denetimi DOLU KAPISINDAN ÖNCE: sonra olsa kutuya dokunmak
         "beklenen ok sayısına ulaştınız" mesajı üretirdi — yine yanlış hata. */
      if (!vekCizimHedefiMi(ev)) return;
      if (vekOklar.length >= VEK_BEKLENEN.length) { vekGecersiz('dolu', null); return; }
      if (ev.preventDefault) ev.preventDefault();
      var p = toContent(ev.clientX, ev.clientY, el.app);
      vekAktif = { bas: p, yon: null, birim: 0, g: null };
      try { if (vekTuval.setPointerCapture) vekTuval.setPointerCapture(ev.pointerId); } catch (e) {}
    }
    function vekOnMove(ev) {
      if (!vekAktif || vekKilit) return;
      var p = toContent(ev.clientX, ev.clientY, el.app);
      var dx = p.x - vekAktif.bas.x, dy = p.y - vekAktif.bas.y;
      var yon = vekYonBul(dx, dy), birim = vekBirimBul(dx, dy, yon);
      if (vekAktif.g && (vekAktif.yon !== yon || vekAktif.birim !== birim)) {
        vekAktif.g.parentNode && vekAktif.g.parentNode.removeChild(vekAktif.g);
        vekAktif.g = null;
      }
      vekAktif.yon = yon; vekAktif.birim = birim;
      /* Önizleme ÇAPADAN çizilir — öğrenci okun nereye oturacağını görsün.
         Çapa kilitli olduğu için sürüklediği yer değil, çapa doğru bilgi. */
      if (birim >= 1 && !vekAktif.g) {
        vekAktif.g = vekOkDugum(yon, birim, 'ex-onizleme');
        vekCizimKat.appendChild(vekAktif.g);
      }
    }
    /* `pointercancel` ÇİZİMDE İPTALDİR — K18'de "cancel de bırakmadır" doğru
       çünkü orada öğe zaten var ve bir yere konmalı. Çizimde nesne henüz YOK:
       iOS'ta sistem jesti pointer'ı devraldığında yarım sürükleme bir OK olarak
       kaydediliyor ve öğrenciye −1 yazıyordu — hayalet cevap.
       (28 Temmuz · bağımsız denetim O-1.) */
    function vekOnCancel() {
      if (!vekAktif) return;
      var a = vekAktif; vekAktif = null;
      if (a.g && a.g.parentNode) a.g.parentNode.removeChild(a.g);
    }
    function vekOnUp() {
      if (!vekAktif) return;
      var a = vekAktif; vekAktif = null;
      if (a.g && a.g.parentNode) a.g.parentNode.removeChild(a.g);
      if (vekKilit) return;
      /* Bir birimden kısa çizim ok üretmez (K18'in "yalnız dokunmak sürükleme
         değildir" kuralı). Ama SESSİZ değil — ret görünür tepki verir. */
      if (!a.yon || a.birim < 1) { vekGecersiz('kisa', a.yon); return; }
      /* AYNI YÖNDE İKİNCİ OK REDDEDİLİR. Kaynakta bu kısıt yoktu ve aynı doğru
         oku iki kez çizen öğrenci TAM PUAN alıyordu (`saglananYon` yazılıyor,
         hiç okunmuyordu). Ret çizim anında verilir, kilit sonrasına bırakılmaz:
         mükerrer ok bir cevap değil, bir kaza. Gerekçe: KARARLAR K23. */
      if (vekVarMi(a.yon)) { vekGecersiz('mukerrer', a.yon); return; }
      vekOkEkle(a.yon, a.birim);
    }

    /* ---- klavye ile çizim — ok tuşları GEOMETRİYE bağlanmaz ----
       Kabuk yalnız "hangi yön, kaç birim" biliyor. K22'nin kararıyla aynı
       gerekçe: yön tabanlı gezinme içerikten dört yön uygulaması istemek
       demekti ve içerik atlarsa kural SESSİZCE ölür.
       Yan kazanç: fare yolu tarayıcıda görülür, klavye yolu AYNI motora
       girdiği için jsdom'da tam sınanır. Kaynakta klavye HİÇ YOKTU. */
    var vekKlavye = { yon: null, birim: 0, g: null };
    function vekKlavyeOnizle() {
      if (vekKlavye.g && vekKlavye.g.parentNode) vekKlavye.g.parentNode.removeChild(vekKlavye.g);
      vekKlavye.g = null;
      if (vekKlavye.yon && vekKlavye.birim >= 1) {
        vekKlavye.g = vekOkDugum(vekKlavye.yon, vekKlavye.birim, 'ex-onizleme');
        vekCizimKat.appendChild(vekKlavye.g);
      }
    }
    function vekKlavyeIptal() {
      vekKlavye.yon = null; vekKlavye.birim = 0;
      vekKlavyeOnizle();
    }
    function vekOnKey(ev) {
      if (vekKilit) return;
      var t = ev.key, ters = { up: 'down', down: 'up', left: 'right', right: 'left' };
      var yon = t === 'ArrowUp' ? 'up' : t === 'ArrowDown' ? 'down'
              : t === 'ArrowLeft' ? 'left' : t === 'ArrowRight' ? 'right' : null;
      if (yon) {
        ev.preventDefault();
        if (!vekKlavye.yon) { vekKlavye.yon = yon; vekKlavye.birim = 1; }
        else if (vekKlavye.yon === yon) {
          /* Klavye yolu da SINIRA tabi — fare yolu kırpılıp klavye
             kırpılmasa iki yol ayrışırdı (V9'un dersi). */
          vekKlavye.birim = vekBirimKirp(yon, vekKlavye.birim + 1);
        }
        else if (ters[vekKlavye.yon] === yon) {
          vekKlavye.birim--;
          if (vekKlavye.birim < 1) vekKlavye.yon = null;
        } else { vekKlavye.yon = yon; vekKlavye.birim = 1; }
        vekKlavyeOnizle();
        sesTik();
        return;
      }
      if (t === 'Escape') { ev.preventDefault(); vekKlavyeIptal(); return; }
      if (t === 'Enter' || t === ' ' || t === 'Spacebar') {
        ev.preventDefault();
        var y = vekKlavye.yon, b = vekKlavye.birim;
        /* REDDEDİLEN ÇİZİM ÖNİZLEMESİ EKRANDA KALMAZ. Fare yolunda önizleme
           `pointerup`ta sonuç ne olursa olsun sökülüyor; klavye yolunda ret
           dalları erken dönüp önizlemeyi bırakıyordu → öğrenci reddedilmiş bir
           oku hâlâ "duruyor" sanıyordu. İki yol tek motora giriyorsa
           davranışları da aynı olmak zorunda. (mantık testi V9 yakaladı.) */
        vekKlavyeIptal();
        if (!y || b < 1) { vekGecersiz('kisa', null); return; }
        if (vekOklar.length >= VEK_BEKLENEN.length) { vekGecersiz('dolu', null); return; }
        if (vekVarMi(y)) { vekGecersiz('mukerrer', y); return; }
        vekOkEkle(y, b);
      }
    }

    /* opt13: { adim, birim, beklenenler, capa, harfKonum, harfUzunluk,
                cizildi, gecersiz, kapiKapali } */
    function vektorleriKur(opt13) {
      vekOpt = opt13 || {};
      vekTuval = q('.ex-tuval');
      if (!vekTuval) return 0;
      vekKurulu = true;
      VEK_ADIM = +vekOpt.adim || 0;
      VEK_BIRIM = +vekOpt.birim || 1;
      /* Sınır: doğrudan `sinir` ya da ızgara tanımından (`kaynak`+`sutun`/`satir`).
         K23 sözleşmesi bu alanları listeliyordu ama kabuk HİÇ OKUMUYORDU —
         "sözleşmede var, kodda yok" sınıfı (bağımsız denetim O-8). */
      VEK_SINIR = null;
      if (vekOpt.sinir && isFinite(vekOpt.sinir.x1)) VEK_SINIR = vekOpt.sinir;
      else if (vekOpt.kaynak && VEK_ADIM && vekOpt.sutun && vekOpt.satir) {
        VEK_SINIR = { x1: vekOpt.kaynak.x, y1: vekOpt.kaynak.y,
                      x2: vekOpt.kaynak.x + vekOpt.sutun * VEK_ADIM,
                      y2: vekOpt.kaynak.y + vekOpt.satir * VEK_ADIM };
      }
      VEK_BEKLENEN = (vekOpt.beklenenler || []).map(function (b) {
        return { yon: b.yon, harf: String(b.harf === undefined ? '' : b.harf),
                 birim: +b.birim || VEK_BIRIM, aciklama: b.aciklama };
      });
      vekOklar = []; vekKilit = false;
      vekKlavye = { yon: null, birim: 0, g: null };

      /* ---- KABUK KARARI SAVUNUR — sessiz sapma yok ----
         K19 şeridi, K21 `akisSifirla()` ve K22'nin dört uyarısı aynı tuzağa
         üç kez düşmüştü: bir kararı "içerik doğru kurar" varsayımına bırakmak.
         Uyarı desteklememek demek değil — teşhissiz kalmasın. */
      var uyar13 = (typeof console !== 'undefined' && console.warn)
        ? function (m) { console.warn('[dl-kabuk] vektör: ' + m); } : function () {};
      if (!VEK_ADIM) uyar13('`adim` verilmedi — snap ve uzunluk denetimi ' +
        'anlamsızlaşır, her ok yanlış sayılır. KARARLAR K23.');
      if (typeof vekOpt.capa !== 'function') uyar13('`capa` verilmedi — ok nereden ' +
        'çıkacağı belirsiz, çapa kilidi sessizce ölür. KARARLAR K23 · çapa kilitli.');
      if (typeof vekOpt.gecersiz !== 'function') uyar13('`gecersiz` kancası ' +
        'verilmedi — mükerrer ve kısa ok SESSİZCE reddedilir. Bu, K23\'ün açık yasağı.');
      if (!VEK_BEKLENEN.length) uyar13('`beklenenler` boş — maksimum 0, ' +
        'puanlama tanımsız.');
      if (!VEK_SINIR) uyar13('çizim sınırı verilmedi (`sinir` ya da ' +
        '`kaynak`+`sutun`+`satir`) — ok ızgara dışına taşabilir ve harf kutusu ' +
        'ekrandan çıkabilir. KARARLAR K23 · ızgara sınırına kırpma.');
      var gorulen = {};
      VEK_BEKLENEN.forEach(function (b) {
        if (VEK_YONLER.indexOf(b.yon) < 0)
          uyar13('tanımsız yön "' + b.yon + '" — up/down/left/right dışında bir ' +
            'yön hiç çizilemez, o kayıt ölü kalır.');
        if (gorulen[b.yon]) uyar13('`beklenenler`de "' + b.yon + '" İKİ KEZ — ' +
          'aynı yönde ikinci ok reddedildiği için ikinci kayıt hiç eşleşemez ' +
          've maksimum sessizce şişer. KARARLAR K23 · mükerrer reddi.');
        gorulen[b.yon] = true;
      });
      /* Tuvalde `viewBox` varsa koordinat SESSİZCE kayar — bu maddenin yapısal
         güvencesi düşer. `protokol-lint` kodu tarar, bu uyarı çalışma anını
         yakalar (içerik HTML'i lint'ten kaçarsa). */
      if (vekTuval.getAttribute('viewBox'))
        uyar13('tuvalde `viewBox` VAR — SVG kullanıcı birimi CSS pikselinden ' +
          'ayrışır ve çizim koordinatı kayar. K23: tuval `viewBox` taşımaz.');

      /* Öğrenci ve dönüt katmanlarını KABUK kurar — içerik yazmaz. K8 ikonu,
         K20 çizgi katmanı ve K21 stepper'ıyla aynı gerekçe: içeriğin yanlış
         yazabileceği bir şey kalmasın. */
      vekDonutKat = vekTuval.querySelector('.ex-donut');
      if (!vekDonutKat) { vekDonutKat = vekYeni('g', { 'class': 'ex-donut' }); vekTuval.appendChild(vekDonutKat); }
      vekCizimKat = vekTuval.querySelector('.ex-cizim');
      if (!vekCizimKat) { vekCizimKat = vekYeni('g', { 'class': 'ex-cizim' }); vekTuval.appendChild(vekCizimKat); }
      vekCizimKat.innerHTML = ''; vekDonutKat.innerHTML = '';

      vekTuval.setAttribute('tabindex', '0');
      if (!vekTuval.getAttribute('role')) vekTuval.setAttribute('role', 'application');
      bagla(vekTuval, 'pointerdown', vekOnDown, 'vekDown');
      bagla(vekTuval, 'pointermove', vekOnMove, 'vekMove');
      bagla(vekTuval, 'pointerup', vekOnUp, 'vekUp');
      bagla(vekTuval, 'pointercancel', vekOnCancel, 'vekCancel');
      /* K18'in üçüncü katmanı: capture herhangi bir sebeple düşerse de kapat.
         Kaynakta yoktu — gerçek tarayıcıda `pointerup` düğüme hiç ulaşmayabilir
         ve yarım çizim ekranda kalır. */
      bagla(vekTuval, 'lostpointercapture', vekOnUp, 'vekLost');
      bagla(vekTuval, 'keydown', vekOnKey, 'vekKey');

      /* Beklenen oklar DOM'a YAZILMAZ — test kabuk üzerinden okur
         (PROTOKOL §10 ile aynı ilke). `adim`/`birim` de yayınlanıyor: uzunluk
         denetiminin neye göre yapıldığı ancak kayıttan doğrulanabilir. */
      if (el.app) el.app.__dlVektorler = {
        adim: VEK_ADIM, birim: VEK_BIRIM,
        beklenenler: VEK_BEKLENEN.map(function (b) {
          return { yon: b.yon, harf: b.harf, birim: b.birim };
        })
      };
      araclariBagla();
      vekKapiGuncelle();
      return VEK_BEKLENEN.length;
    }

    /* Değerlendirme — K15/K19 `hucre` ile BİREBİR AYNI; ikinci bir puanlama
       gerçeği üretilmez. Tek fark "doğru"nun tanımı: yön + uzunluk + harf
       KONJONKSİYONU. */
    function vektorleriDegerlendir() {
      vekKilit = true;
      araclariGuncelle();
      vekKlavyeIptal();
      var dogruSay = 0, yanlisSay = 0, kacirilan = 0, maddeler = [], sayilan = {};

      vekOklar.forEach(function (ok) {
        var bek = vekBeklenenBul(ok.yon);
        var hedefHarf = bek ? bek.harf.toLocaleUpperCase('tr') : null;
        var girilen = (ok.input.value || '').trim().toLocaleUpperCase('tr');
        var yonDogru = !!bek;
        var boyDogru = !!bek && ok.birim === bek.birim;
        var harfDogru = !!hedefHarf && girilen === hedefHarf;
        /* K13: kilit `readOnly` ile — `disabled` form öğesinde tıklama olayını
           öldürür ve FLIP'in tıkla-çevir'i ölü kalır (disiplin 4.7b). */
        ok.input.readOnly = true;
        ok.input.classList.remove('ex-dolu');
        ok.g.classList.add('ex-kilit');
        var durum;
        /* Mükerrer ok çizim anında reddediliyor; bu ikinci savunma hattı.
           Bir yolla oluşursa İKİNCİSİ SAYILMAZ — yoksa aynı cevabı iki kez
           veren öğrenci iki puan alır (kaynağın açığı). */
        if (yonDogru && boyDogru && harfDogru && !sayilan[ok.yon]) {
          durum = 'dogru'; dogruSay++; sayilan[ok.yon] = true;
          ok.g.classList.add('ex-dogru');
          ok.input.classList.add('ex-dogru');
        } else {
          durum = 'yanlis'; yanlisSay++;
          ok.g.classList.add('ex-yanlis');
          ok.input.classList.add('ex-yanlis');
          /* Harf yanlış/boşsa K13 FLIP'i: kutu dönüp doğru harfi YERİNDE
             gösterir, çerçevesi kırmızı kalır, tıklanınca öğrencinin kendi
             cevabına döner. Yön yanlışsa doğru harf yok — FLIP çalışmaz. */
          if (hedefHarf && !harfDogru) flipDuzelt(ok.input, hedefHarf, girilen, true);
        }
        maddeler.push({ yon: ok.yon, birim: ok.birim, harf: girilen,
                        beklenenHarf: hedefHarf, beklenenBirim: bek ? bek.birim : null,
                        yonDogru: yonDogru, boyDogru: boyDogru, harfDogru: harfDogru,
                        durum: durum, aciklama: bek ? bek.aciklama : undefined });
      });

      /* KAÇIRILAN DOĞRU GÖSTERİLİR — kesikli yeşil, K13/K16/K18/K19/K22 ile
         aynı dil. K20'nin istisnası buraya geçmez: ok YEREL (çapası kilitli,
         kutudan çıkar) ve beklenen sayısı 1-3, üst üste binme oluşmaz.
         Kaynak bunu hiç göstermiyordu (Mehmet'in kararı, 28 Temmuz). */
      VEK_BEKLENEN.forEach(function (b) {
        if (vekVarMi(b.yon)) return;
        kacirilan++;
        var g = vekOkDugum(b.yon, b.birim, 'ex-kacirilan');
        var u = vekUc(b.yon, b.birim);
        var k = (typeof vekOpt.harfKonum === 'function') ? vekOpt.harfKonum(b.yon, u) : null;
        var fo = vekYeni('foreignObject', {
          x: (k && isFinite(k.x)) ? k.x : u.x + 10,
          y: (k && isFinite(k.y)) ? k.y : u.y - 18,
          width: 46, height: 46, 'class': 'ex-vektorHarfKap'
        });
        var d = document.createElementNS('http://www.w3.org/1999/xhtml', 'input');
        d.setAttribute('class', 'ex-bos ex-vektorHarf ex-kacirilan');
        d.setAttribute('readonly', '');
        d.setAttribute('tabindex', '-1');
        d.setAttribute('aria-label', (VEK_YON_AD[b.yon] || b.yon) +
          ' yönünde kaçırılan ok: ' + b.harf);
        d.value = b.harf;
        fo.appendChild(d);
        g.appendChild(fo);
        vekDonutKat.appendChild(g);
        maddeler.push({ yon: b.yon, birim: null, harf: null,
                        beklenenHarf: b.harf, beklenenBirim: b.birim,
                        yonDogru: false, boyDogru: false, harfDogru: false,
                        durum: 'kacirilan', aciklama: b.aciklama });
      });

      /* Maksimum = BEKLENEN OK SAYISI. Çizilmemiş ok puan düşürmez (K15:
         "bilmemek yanlış tahminden ucuzdur"), kaçırılan doğru yalnız
         gösterilir — cezası yok. */
      var max = VEK_BEKLENEN.length;
      return {
        skor: Math.max(0, dogruSay - yanlisSay), max: max,
        dogruSay: dogruSay, yanlisSay: yanlisSay, kacirilan: kacirilan,
        cizilenSayisi: vekOklar.length,
        /* `skor === max` BURAYA YAZILMAZ: `yanlisSay===0 && kacirilan===0`
           verildiğinde zorunlu olarak doğru — hiçbir zaman başarısız olamayan
           bir alt koşul (disiplin 4.9'un aradığı şey, K22'de de böyle). */
        tamPuan: max > 0 && yanlisSay === 0 && kacirilan === 0,
        maddeler: maddeler
      };
    }

    /* Geri bildirim listesi — K15 biçimi. Doğru oklar listeye girmez. */
    function vektorGeriBildirimListesi(sonuc) {
      var satir = [];
      (sonuc.maddeler || []).forEach(function (m) {
        if (m.durum === 'dogru') return;
        var ad = bosEsc(VEK_YON_AD[m.yon] || m.yon);
        var s;
        if (m.durum === 'kacirilan') {
          s = ad + ' yönünde ok çizilmedi. Doğrusu: ' + bosEsc(m.beklenenHarf) +
              ', ' + bosEsc(m.beklenenBirim) + ' birim';
        } else if (!m.yonDogru) {
          s = ad + ' yönünde beklenen bir ok yok';
        } else {
          var p = [];
          if (!m.boyDogru) p.push('uzunluk ' + bosEsc(m.birim) + ' birim. Doğrusu: ' +
            bosEsc(m.beklenenBirim) + ' birim');
          if (!m.harfDogru) p.push('harf ' + (m.harf ? '"' + bosEsc(m.harf) + '"' : '(boş)') +
            '. Doğrusu: "' + bosEsc(m.beklenenHarf) + '"');
          s = ad + ' yönündeki ok: ' + p.join(' · ');
        }
        if (m.aciklama) s += '<br>' + m.aciklama;
        satir.push('<li>' + s + '</li>');
      });
      return satir.length ? '<ul class="ex-donutListe">' + satir.join('') + '</ul>' : '';
    }

    /* VERİLEN OKLARI DA KABUK ÇİZER — aynı geometri, aynı marker.

       Kaynakta verilen oklar `okGeom()` ile kutu kenarından çıkıyordu, öğrenci
       okları ise bastığı yerden: ÖĞRENCİ OKUYLA VERİLEN OK AYNI SÖZLEŞMEYE
       TABİ DEĞİLDİ. Çapa kilidi bunu davranış tarafında kapatıyor; verilen
       okları da aynı `capa`/`adim` üzerinden çizmek yapı tarafında kapatıyor.
       İçerik ok geometrisini yeniden yazmaz (disiplin 4.3). */
    function vektorVerilenleriKur(liste) {
      if (!vekTuval) return 0;
      var kat = vekTuval.querySelector('.ex-verilen');
      if (!kat) { kat = vekYeni('g', { 'class': 'ex-verilen' }); vekTuval.insertBefore(kat, vekCizimKat || null); }
      (liste || []).forEach(function (v) {
        var birim = +v.birim || VEK_BIRIM;
        var g = vekOkDugum(v.yon, birim, 'ex-verilenOk' + (v.renk ? ' ex-ok-' + v.renk : ''));
        g.setAttribute('aria-hidden', 'true');
        kat.appendChild(g);
        if (v.harf) {
          var u = vekUc(v.yon, birim);
          var k = (typeof vekOpt.harfKonum === 'function') ? vekOpt.harfKonum(v.yon, u) : null;
          var t = vekYeni('text', {
            x: (k && isFinite(k.x)) ? k.x + 8 : u.x + 18,
            y: (k && isFinite(k.y)) ? k.y + 26 : u.y - 8,
            'class': 'ex-verilenEtiket'
          });
          t.textContent = v.harf;
          kat.appendChild(t);
        }
      });
      return (liste || []).length;
    }

    /* ---- ÇÖZÜM KATMANI — ÜÇÜNCÜ katman, GERİ DÖNÜLEBİLİR ----
       Doğru cevap öğrencinin katmanına YAZILMAZ ve onu SİLMEZ: kendi ayrı
       katmanına çizilir, öğrenci katmanı yalnız CSS ile gizlenir (K24 ·
       `ex-cozumAcik`). Aksi hâlde "kendi cevabıma dön" geri getirecek bir şey
       bulamaz — kaynağın `gCiz.style.display='none'` yaklaşımı da bu yüzden
       silmiyordu, gizliyordu. */
    function vekCozumKatman() {
      if (!vekTuval) return null;
      if (!vekCozumKat || !vekCozumKat.parentNode) {
        vekCozumKat = vekTuval.querySelector('.ex-cozum');
        if (!vekCozumKat) {
          vekCozumKat = vekYeni('g', { 'class': 'ex-cozum' });
          vekTuval.appendChild(vekCozumKat);
        }
      }
      return vekCozumKat;
    }
    function vekCozumCiz() {
      var kat = vekCozumKatman();
      if (!kat) return;
      kat.innerHTML = '';
      VEK_BEKLENEN.forEach(function (b) {
        var g = vekOkDugum(b.yon, b.birim, 'ex-dogru ex-kilit');
        var u = vekUc(b.yon, b.birim);
        var k = (typeof vekOpt.harfKonum === 'function') ? vekOpt.harfKonum(b.yon, u) : null;
        var fo = vekYeni('foreignObject', {
          x: (k && isFinite(k.x)) ? k.x : u.x + 10,
          y: (k && isFinite(k.y)) ? k.y : u.y - 18,
          width: 46, height: 46, 'class': 'ex-vektorHarfKap'
        });
        var d = document.createElementNS('http://www.w3.org/1999/xhtml', 'input');
        d.setAttribute('class', 'ex-bos ex-vektorHarf ex-dogru');
        d.setAttribute('readonly', '');
        d.setAttribute('tabindex', '-1');
        d.setAttribute('aria-label', (VEK_YON_AD[b.yon] || b.yon) + ' yönündeki ok: ' + b.harf);
        d.value = b.harf;
        fo.appendChild(d);
        g.appendChild(fo);
        kat.appendChild(g);
      });
    }
    function vekCozumSil() { if (vekCozumKat) vekCozumKat.innerHTML = ''; }

    /* CP "Çözümleri göster" → doğru cevabın kendisi gösterilir (K13 ilkesi:
       gösterilen şey öğrencinin performansı değil, doğru cevabın kendisi).
       K24'ün `cozumGoster()`i ile AYNI YOL — iki gerçek üretilmiyor. */
    function vektorleriCoz() {
      /* Kilit BURADA tek koruma — kurulmazsa öğrenci çözümü görüp üstüne
         çizerek tam puan alır (K22'de bağımsız denetimin bulduğu açık). */
      vekKilit = true;
      araclariGuncelle();
      vekKlavyeIptal();
      if (el.app) el.app.classList.add('ex-cozumAcik');
      vekCozumCiz();
    }

    function vektorleriSifirla() {
      if (!vekKurulu || !vekTuval) return;
      vekKilit = false;
      vekOklar = [];
      vekKlavye = { yon: null, birim: 0, g: null };
      if (vekCizimKat) vekCizimKat.innerHTML = '';
      if (vekDonutKat) vekDonutKat.innerHTML = '';
      vekCozumSil();
      vekKapiGuncelle();
    }

    /* OTURUM RESTORE — çizilen okları geri yükler ve her birini DOĞRULAR.
       Kaynakta `state = {score,max,completed}` yazıyordu, oklar HİÇ
       yazılmıyordu: `completed:true` ile dönen öğrenci temiz ızgara ve gizli
       buton görür — no4'te bulunan ÖLÜ EKRANIN birebir aynısı. Açık madde 15'in
       vektör tarafı bu fonksiyonla kapanıyor. */
    function vektorleriYukle(oklar) {
      if (!vekKurulu || !oklar || !oklar.length) return 0;
      vekOklar = [];
      if (vekCizimKat) vekCizimKat.innerHTML = '';
      var n = 0;
      oklar.forEach(function (o) {
        if (!o || VEK_YONLER.indexOf(o.yon) < 0) return;      /* tanımsız yön */
        var b = Math.round(+o.birim);
        if (!isFinite(b) || b < 1) return;                    /* bozuk uzunluk */
        if (vekVarMi(o.yon)) return;                          /* mükerrer */
        if (vekOklar.length >= VEK_BEKLENEN.length) return;   /* üst sınır */
        vekOkEkle(o.yon, b, true);
        var son = vekOklar[vekOklar.length - 1];
        if (son && o.harf) {
          son.input.value = String(o.harf).toLocaleUpperCase('tr');
          son.input.classList.add('ex-dolu');
        }
        n++;
      });
      vekKapiGuncelle();
      return n;
    }

    /* HER DEĞİŞİKLİK İÇERİĞE BİLDİRİLİR — yoksa durum bayat kalır.
       Kaynakta yalnız `cizildi` vardı: geri al, temizle ve harf yazma durumu
       YAZMIYORDU, dolayısıyla silinen ok yeniden mount'ta GERİ GELİYORDU ve
       yazılan harf kayboluyordu. K18'in `yuvaOpt.degisti` emsali.
       (28 Temmuz · bağımsız denetim.) */
    function vekDegisti(sebep, yon) {
      if (typeof vekOpt.degisti === 'function') vekOpt.degisti(sebep, yon || null);
    }
    function vektorGeriAl() {
      if (vekKilit || !vekOklar.length) return;
      var ok = vekOklar.pop();
      if (ok.g && ok.g.parentNode) ok.g.parentNode.removeChild(ok.g);
      vekKapiGuncelle();
      vekDegisti('geriAl', ok.yon);
    }
    function vektorTemizle() {
      if (vekKilit || !vekOklar.length) return;
      vekOklar = [];
      if (vekCizimKat) vekCizimKat.innerHTML = '';
      vekKlavyeIptal();
      vekKapiGuncelle();
      vekDegisti('temizle', null);
    }
    function vektorDurum() {
      return {
        adim: VEK_ADIM, birim: VEK_BIRIM, kilit: vekKilit,
        oklar: vekOklar.map(function (o) {
          return { yon: o.yon, birim: o.birim,
                   harf: (o.input.value || '').trim().toLocaleUpperCase('tr') };
        })
      };
    }

    /* =================================================================
       GEOMETRİK ÇİZİM — K27

       K23 vektör motorundan AYRIDIR. K23 eksen kilidi + yön/uzunluk/harf
       ölçer; K27 serbest yönlü bir doğru parçasında diklik + ayağın sonlu
       hedef parça üzerinde olmasını ölçer. Ortak kalanlar pointer capture,
       toContent, ızgara snap'i, araç şeridi, kilit, renkler ve çözüm yaşam
       döngüsüdür. K23'e bayrak eklenmez; iki davranış birbirini değiştirmez.

       Çizginin başlangıcı sistem tarafından P noktasına ankrajlıdır. Öğrenci
       yalnız ucu seçer. Beklenen geometri DOM'a yazılmaz; `.app-root`
       üzerindeki `__dlGeometrikCizim` JS özelliğinde yayınlanır.
       ================================================================= */
    var geoOpt = {}, geoKurulu = false, geoKilit = false, geoCizim = null;
    var GEO_ADIM = 40, GEO_BASLANGIC = null, GEO_HEDEF = null, GEO_SINIR = null;
    var geoTuval = null, geoCizimKat = null, geoDonutKat = null, geoCozumKat = null;
    var geoAktif = null, geoKlavyeUc = null;

    function geoYeni(tag, attrs) {
      var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
      return e;
    }
    function geoKopya(p) { return { x: +p.x, y: +p.y }; }
    function geoSonluNokta(p) { return p && isFinite(p.x) && isFinite(p.y); }
    function geoFark(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
    function geoNokta(a, b) { return a.x * b.x + a.y * b.y; }
    function geoCarpi(a, b) { return a.x * b.y - a.y * b.x; }
    function geoBoy2(a) { return geoNokta(a, a); }
    function geoEsit(a, b) { return a && b && a.x === b.x && a.y === b.y; }

    function geoSnap(p) {
      var o = (geoOpt.kaynak && geoSonluNokta(geoOpt.kaynak)) ? geoOpt.kaynak : { x: 0, y: 0 };
      var q2 = {
        x: o.x + Math.round((p.x - o.x) / GEO_ADIM) * GEO_ADIM,
        y: o.y + Math.round((p.y - o.y) / GEO_ADIM) * GEO_ADIM
      };
      if (GEO_SINIR) {
        q2.x = Math.max(GEO_SINIR.x1, Math.min(GEO_SINIR.x2, q2.x));
        q2.y = Math.max(GEO_SINIR.y1, Math.min(GEO_SINIR.y2, q2.y));
      }
      return q2;
    }

    function geoCizgiDugum(uc, sinif) {
      var g = geoYeni('g', { 'class': 'ex-geometriCizgi' + (sinif ? ' ' + sinif : ''),
                              'data-uc-x': String(uc.x), 'data-uc-y': String(uc.y) });
      g.appendChild(geoYeni('line', {
        x1: GEO_BASLANGIC.x, y1: GEO_BASLANGIC.y, x2: uc.x, y2: uc.y
      }));
      g.appendChild(geoYeni('circle', { 'class': 'ex-geometriAyak', cx: uc.x, cy: uc.y, r: 6 }));
      return g;
    }

    function geoDikAciIsareti(kat, f, sinif) {
      if (!kat || !GEO_HEDEF) return null;
      var d = geoFark(GEO_HEDEF.b, GEO_HEDEF.a), L = Math.sqrt(geoBoy2(d));
      if (!L) return null;
      var u = { x: d.x / L, y: d.y / L };
      var n = { x: -u.y, y: u.x };
      if (geoNokta(geoFark(GEO_BASLANGIC, f), n) < 0) n = { x: -n.x, y: -n.y };
      var g = 15;
      var p1 = { x: f.x + u.x * g, y: f.y + u.y * g };
      var p2 = { x: p1.x + n.x * g, y: p1.y + n.y * g };
      var p3 = { x: f.x + n.x * g, y: f.y + n.y * g };
      var e = geoYeni('polyline', {
        'class': 'ex-geometriDikAci' + (sinif ? ' ' + sinif : ''),
        points: p1.x + ',' + p1.y + ' ' + p2.x + ',' + p2.y + ' ' + p3.x + ',' + p3.y
      });
      kat.appendChild(e);
      return e;
    }

    function geoAyak() {
      if (!GEO_HEDEF || !GEO_BASLANGIC) return null;
      var d = geoFark(GEO_HEDEF.b, GEO_HEDEF.a);
      var payda = geoBoy2(d);
      if (!payda) return null;
      var t = geoNokta(geoFark(GEO_BASLANGIC, GEO_HEDEF.a), d) / payda;
      return { t: t, nokta: {
        x: GEO_HEDEF.a.x + d.x * t,
        y: GEO_HEDEF.a.y + d.y * t
      } };
    }

    function geoSonuc(uc) {
      if (!uc || !GEO_HEDEF || !GEO_BASLANGIC) {
        return { skor: 0, max: 1, dogru: false, dikMi: false,
                 hedefDogruUzerinde: false, parcaUzerinde: false,
                 sebep: 'cizim_yok' };
      }
      var d = geoFark(GEO_HEDEF.b, GEO_HEDEF.a);
      var c = geoFark(uc, GEO_BASLANGIC);
      var w = geoFark(uc, GEO_HEDEF.a);
      var payda = geoBoy2(d);
      var proj = geoNokta(w, d);
      /* Izgara koordinatları tam sayıdır. Rasyonel sahne doğru kurulursa
         erişilebilir cevapta nokta çarpımı TAM 0 olur; keyfi açı toleransı
         eklenmez (K27 onayı). */
      var dikMi = payda > 0 && geoNokta(d, c) === 0;
      var hedefDogruUzerinde = payda > 0 && geoCarpi(d, w) === 0;
      var parcaUzerinde = hedefDogruUzerinde && proj >= 0 && proj <= payda;
      var dogru = dikMi && parcaUzerinde;
      var sebep = dogru ? 'dogru' : !dikMi ? 'dik_degil' : 'hedefe_degmedi';
      return {
        skor: dogru ? 1 : 0, max: 1, dogru: dogru, dikMi: dikMi,
        hedefDogruUzerinde: hedefDogruUzerinde,
        parcaUzerinde: parcaUzerinde,
        sebep: sebep, projeksiyon: proj, hedefUzunluk2: payda,
        baslangic: geoKopya(GEO_BASLANGIC), uc: geoKopya(uc)
      };
    }

    function geoGecersiz(sebep) {
      if (typeof geoOpt.gecersiz === 'function') geoOpt.gecersiz(sebep);
    }
    function geoDegisti(sebep) {
      if (typeof geoOpt.degisti === 'function') geoOpt.degisti(sebep);
    }
    function geoKapiGuncelle() {
      araclariGuncelle();
      if (geoOpt.kapiKapali) return;
      if (geoCizim) butonGoster(); else butonGizle();
    }

    function geoOnizlemeCiz(uc) {
      if (!geoCizimKat) return;
      var eski = geoCizimKat.querySelector('.ex-onizleme');
      if (eski && eski.parentNode) eski.parentNode.removeChild(eski);
      if (uc && !geoCizim) geoCizimKat.appendChild(geoCizgiDugum(uc, 'ex-onizleme'));
    }

    function geoCizimEkle(uc, sessiz) {
      if (geoKilit) return false;
      if (geoCizim) { geoGecersiz('dolu'); return false; }
      if (!uc || geoBoy2(geoFark(uc, GEO_BASLANGIC)) < GEO_ADIM * GEO_ADIM) {
        geoGecersiz('kisa'); return false;
      }
      geoOnizlemeCiz(null);
      var g = geoCizgiDugum(uc, '');
      geoCizimKat.appendChild(g);
      geoCizim = { baslangic: geoKopya(GEO_BASLANGIC), uc: geoKopya(uc), g: g };
      if (!sessiz) sesSnap();
      geoKapiGuncelle();
      geoDegisti('ciz');
      if (typeof geoOpt.cizildi === 'function') geoOpt.cizildi({
        baslangic: geoKopya(GEO_BASLANGIC), uc: geoKopya(uc)
      });
      return true;
    }

    function geoOnDown(ev) {
      if (geoKilit || geoCizim) { if (geoCizim) geoGecersiz('dolu'); return; }
      ev.preventDefault();
      if (geoTuval.setPointerCapture && ev.pointerId !== undefined) {
        try { geoTuval.setPointerCapture(ev.pointerId); } catch (e) {}
      }
      geoKlavyeUc = null;
      geoAktif = geoSnap(toContent(ev.clientX, ev.clientY, geoTuval));
      geoOnizlemeCiz(geoAktif);
    }
    function geoOnMove(ev) {
      if (!geoAktif || geoKilit) return;
      geoAktif = geoSnap(toContent(ev.clientX, ev.clientY, geoTuval));
      geoOnizlemeCiz(geoAktif);
    }
    function geoOnUp() {
      if (!geoAktif || geoKilit) return;
      var uc = geoAktif;
      geoAktif = null;
      geoCizimEkle(uc, false);
    }
    function geoOnCancel() {
      geoAktif = null;
      geoOnizlemeCiz(null);
    }

    function geoKlavyeCiz() { geoOnizlemeCiz(geoKlavyeUc); }
    function geoOnKey(ev) {
      if (geoKilit || geoCizim) return;
      var t = ev.key;
      if (t === 'Escape') {
        ev.preventDefault(); geoKlavyeUc = null; geoOnizlemeCiz(null); return;
      }
      if (t === 'Enter' || t === ' ' || t === 'Spacebar') {
        ev.preventDefault();
        var uc = geoKlavyeUc;
        geoKlavyeUc = null;
        geoCizimEkle(uc, false);
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(t) < 0) return;
      ev.preventDefault();
      if (!geoKlavyeUc) geoKlavyeUc = geoSnap(GEO_BASLANGIC);
      var p = geoKopya(geoKlavyeUc);
      if (t === 'ArrowUp') p.y -= GEO_ADIM;
      if (t === 'ArrowDown') p.y += GEO_ADIM;
      if (t === 'ArrowLeft') p.x -= GEO_ADIM;
      if (t === 'ArrowRight') p.x += GEO_ADIM;
      geoKlavyeUc = geoSnap(p);
      geoKlavyeCiz();
      sesTik();
    }

    /* opt: { adim, kaynak, baslangic, hedefParca:{a,b}, sinir,
              cizildi, gecersiz, degisti, kapiKapali } */
    function geometrikCizimiKur(optGeo) {
      geoOpt = optGeo || {};
      geoTuval = q('.ex-geometriTuval');
      if (!geoTuval) return 0;
      geoKurulu = true; geoKilit = false; geoCizim = null;
      geoAktif = null; geoKlavyeUc = null;
      GEO_ADIM = +geoOpt.adim || 0;
      GEO_BASLANGIC = geoSonluNokta(geoOpt.baslangic) ? geoKopya(geoOpt.baslangic) : null;
      GEO_HEDEF = geoOpt.hedefParca && geoSonluNokta(geoOpt.hedefParca.a) &&
        geoSonluNokta(geoOpt.hedefParca.b) ? {
          a: geoKopya(geoOpt.hedefParca.a), b: geoKopya(geoOpt.hedefParca.b)
        } : null;
      GEO_SINIR = geoOpt.sinir && isFinite(geoOpt.sinir.x1) ? {
        x1: +geoOpt.sinir.x1, y1: +geoOpt.sinir.y1,
        x2: +geoOpt.sinir.x2, y2: +geoOpt.sinir.y2
      } : null;

      var uyar = (typeof console !== 'undefined' && console.warn)
        ? function (m) { console.warn('[dl-kabuk] geometri: ' + m); } : function () {};
      if (!GEO_ADIM) uyar('`adim` verilmedi — ızgara snap tanımsız. KARARLAR K27.');
      if (!GEO_BASLANGIC) uyar('`baslangic` verilmedi — P ankrajı kurulamaz. KARARLAR K27.');
      if (!GEO_HEDEF || geoEsit(GEO_HEDEF.a, GEO_HEDEF.b))
        uyar('`hedefParca` eksik ya da iki ucu aynı — geometrik yüklem tanımsız.');
      if (!GEO_SINIR) uyar('`sinir` verilmedi — uç çizim alanı dışına taşabilir.');
      if (typeof geoOpt.gecersiz !== 'function')
        uyar('`gecersiz` kancası verilmedi — kısa/dolu çizim sessizce reddedilir.');
      var ayak0 = geoAyak();
      var ayakIzgarada = ayak0 && GEO_ADIM > 0 && geoEsit(geoSnap(ayak0.nokta), ayak0.nokta);
      var dikmeUzun2 = ayak0 ? geoBoy2(geoFark(ayak0.nokta, GEO_BASLANGIC)) : 0;
      var cozulur = ayak0 && ayak0.t >= 0 && ayak0.t <= 1 && ayakIzgarada &&
        dikmeUzun2 >= GEO_ADIM * GEO_ADIM;
      if (!cozulur) {
        geoKurulu = false;
        uyar('sahne çözülemez: P noktasının gerçek dik ayağı sonlu hedef parça üzerinde, ızgarada ve en az bir adım uzakta olmalıdır. Ayağın uzantıda kaldığı sahne K27 v1.1.0 kapsamında değildir.');
        return 0;
      }
      if (geoTuval.getAttribute('viewBox'))
        uyar('tuvalde `viewBox` VAR — SVG kullanıcı birimi CSS pikselinden ayrışır.');

      geoDonutKat = geoTuval.querySelector('.ex-geometriDonut');
      if (!geoDonutKat) {
        geoDonutKat = geoYeni('g', { 'class': 'ex-geometriDonut' });
        geoTuval.appendChild(geoDonutKat);
      }
      geoCizimKat = geoTuval.querySelector('.ex-geometriCizim');
      if (!geoCizimKat) {
        geoCizimKat = geoYeni('g', { 'class': 'ex-geometriCizim' });
        geoTuval.appendChild(geoCizimKat);
      }
      geoCizimKat.innerHTML = ''; geoDonutKat.innerHTML = '';
      geoTuval.classList.remove('ex-kilit');
      geoTuval.setAttribute('tabindex', '0');
      if (!geoTuval.getAttribute('role')) geoTuval.setAttribute('role', 'application');
      bagla(geoTuval, 'pointerdown', geoOnDown, 'geoDown');
      bagla(geoTuval, 'pointermove', geoOnMove, 'geoMove');
      bagla(geoTuval, 'pointerup', geoOnUp, 'geoUp');
      bagla(geoTuval, 'pointercancel', geoOnCancel, 'geoCancel');
      bagla(geoTuval, 'lostpointercapture', geoOnUp, 'geoLost');
      bagla(geoTuval, 'keydown', geoOnKey, 'geoKey');

      if (el.app) el.app.__dlGeometrikCizim = {
        adim: GEO_ADIM,
        baslangic: GEO_BASLANGIC ? geoKopya(GEO_BASLANGIC) : null,
        hedefParca: GEO_HEDEF ? { a: geoKopya(GEO_HEDEF.a), b: geoKopya(GEO_HEDEF.b) } : null
      };
      araclariBagla();
      geoKapiGuncelle();
      return GEO_BASLANGIC && GEO_HEDEF ? 1 : 0;
    }

    function geometrikCizimiDegerlendir() {
      var sonuc = geoSonuc(geoCizim && geoCizim.uc);
      if (!geoCizim) return sonuc;
      geoKilit = true;
      geoOnCancel();
      geoTuval.classList.add('ex-kilit');
      geoCizim.g.classList.add('ex-kilit');
      geoCizim.g.classList.add(sonuc.dogru ? 'ex-dogru' : 'ex-yanlis');
      if (sonuc.dogru) geoDikAciIsareti(geoDonutKat, geoCizim.uc, 'ex-dogru');
      araclariGuncelle();
      return sonuc;
    }

    function geoCozumKatman() {
      if (!geoTuval) return null;
      if (!geoCozumKat || !geoCozumKat.parentNode) {
        geoCozumKat = geoTuval.querySelector('.ex-geometriCozum');
        if (!geoCozumKat) {
          geoCozumKat = geoYeni('g', { 'class': 'ex-geometriCozum' });
          geoTuval.appendChild(geoCozumKat);
        }
      }
      return geoCozumKat;
    }
    function geoCozumCiz() {
      var kat = geoCozumKatman(), a = geoAyak();
      if (!kat) return;
      kat.innerHTML = '';
      if (!a || a.t < 0 || a.t > 1) return;
      kat.appendChild(geoCizgiDugum(a.nokta, 'ex-dogru ex-kilit'));
      geoDikAciIsareti(kat, a.nokta, 'ex-dogru');
    }
    function geoCozumSil() { if (geoCozumKat) geoCozumKat.innerHTML = ''; }
    function geometrikCizimiCoz() {
      geoKilit = true;
      geoOnCancel();
      geoTuval.classList.add('ex-kilit');
      araclariGuncelle();
      if (el.app) el.app.classList.add('ex-cozumAcik');
      geoCozumCiz();
    }
    function geometrikCizimiSifirla() {
      if (!geoKurulu || !geoTuval) return;
      geoKilit = false; geoCizim = null; geoAktif = null; geoKlavyeUc = null;
      geoTuval.classList.remove('ex-kilit');
      if (geoCizimKat) geoCizimKat.innerHTML = '';
      if (geoDonutKat) geoDonutKat.innerHTML = '';
      geoCozumSil();
      geoKapiGuncelle();
    }
    function geometrikCizimiYukle(cizim) {
      if (!geoKurulu || !cizim || !geoSonluNokta(cizim.uc)) return 0;
      geometrikCizimiSifirla();
      var uc = geoSnap(cizim.uc);
      return geoCizimEkle(uc, true) ? 1 : 0;
    }
    function geometrikCizimGeriAl() {
      if (geoKilit || !geoCizim) return;
      var g = geoCizim.g;
      if (g && g.parentNode) g.parentNode.removeChild(g);
      geoCizim = null;
      geoKapiGuncelle();
      geoDegisti('geriAl');
    }
    function geometrikCizimTemizle() {
      if (geoKilit || !geoCizim) return;
      geoCizim = null; geoAktif = null; geoKlavyeUc = null;
      if (geoCizimKat) geoCizimKat.innerHTML = '';
      geoKapiGuncelle();
      geoDegisti('temizle');
    }
    function geometrikCizimDurum() {
      return {
        adim: GEO_ADIM, kilit: geoKilit,
        cizim: geoCizim ? {
          baslangic: geoKopya(geoCizim.baslangic), uc: geoKopya(geoCizim.uc)
        } : null
      };
    }

    /* =================================================================
       ÇÖZÜM GÖSTERİMİ — TEK MEKANİZMA, İKİ TETİK — K24

       Kontrol sonrası doğru cevabın sahnede canlandırılması ve öğrencinin
       kendi cevabına dönmesi.

       İKİ TETİK: geri bildirim tostundaki buton ve CP "Çözümleri göster".
       İkisi AYNI fonksiyona gider. Ayrı yollar yazılırsa biri düzeltilir,
       öteki bayat kalır — 36 protokol sürümü hatasının küçük ölçekli hâli.
       Kaynak (no20) bunu zaten `block.on('showSolutions', oynatCozum)` ile
       bağlamıştı; K24 mekanizmayı kabuğa TERFİ ETTİRİYOR, icat etmiyor.

       PUANLAMAYA DOKUNMAZ. `bildir()`/`tamamla()` `ciz` kancasından
       çağrılamaz (K21'in `degisti` ve K22'nin `tasindi` kuralı). Kilit
       korunur, skor değişmez. Çözümü görmek bir performans değil: puan
       değişirse "önce bak sonra cevapla" yolu açılır.
       ================================================================= */
    var cozumOpt = {}, cozumKurulu = false, cozumAcik = false, cozumKat = null;

    /* Vektör deseninde varsayılan çizici kabuğun kendisi: kabuk ok
       geometrisini (çapa, adım, beklenenler) zaten biliyor. Böylece içerik
       `ciz` yazmak zorunda değil ve "kanca yok" uyarısı yalnız gerçekten
       çizemediğimiz durumda çıkar. */
    function cozumVarsayilanCiz() {
      if (geoKurulu) return geoCozumCiz;
      if (vekKurulu) return vekCozumCiz;
      return null;
    }
    function cozumVarsayilanSil() {
      if (geoKurulu) return geoCozumSil;
      if (vekKurulu) return vekCozumSil;
      return null;
    }

    /* opt14: { ciz, sil, gecikme } */
    function cozumKur(opt14) {
      cozumOpt = opt14 || {};
      cozumKurulu = true;
      cozumAcik = false;
      if (typeof cozumOpt.ciz !== 'function' && !cozumVarsayilanCiz()) {
        if (typeof console !== 'undefined' && console.warn)
          console.warn('[dl-kabuk] çözüm gösterimi: `ciz` kancası verilmedi ve ' +
            'varsayılan çizici yok — buton hiçbir şey göstermez. KARARLAR K24.');
      }
      /* BUTON YOK (K24 · 28 Temmuz'da geri alındı). Tek tetik CP'nin
         "Çözümleri göster"i ve onu KABUK bağlıyor — içerik unutamaz, iki ayrı
         yol açılmaz. `cozumGoster` idempotent olduğu için içerik ayrıca
         bağlarsa da zarar vermez. */
      if (block && block.on) {
        block.on('showSolutions', function () { cozumGoster(); });
      }
      return true;
    }

    /* Aktif motorun kilidini kurar — çözümü AÇIĞA ÇIKARMADAN. CP
       "Çözümleri göster" kontrolden ÖNCE gelirse cevap önce dondurulmalı;
       yoksa öğrenci doğruyu görüp üstüne cevap yazar. */
    function motorKilitle() {
      if (hafizaKurulu && hafizaState) { hafizaState.kilit = true; hafizaCiz(); }
      if (geoKurulu) geoKilit = true;
      if (vekKurulu) vekKilit = true;
      if (zincirler && zincirler.length) zincirKilit = true;
      if (isaretler.length) isaretKilit = true;
      if (esleCiftler.length) esleKilit = true;
      if (ogeler.length) yuvaKilit = true;
      araclariGuncelle();
    }

    function cozumGoster() {
      if (!cozumKurulu || cozumAcik) return false;     /* idempotent */
      /* YALNIZ KONTROL SONRASI. Kontrol edilmemiş bir sahnede doğruyu görmek
         soruyu ortadan kaldırır. CP "Çözümleri göster" kontrolden önce
         gelirse cevap ÖNCE dondurulur — sonra çözüm açılır. */
      motorKilitle();
      cozumAcik = true;
      if (cozumSahnesiPuanSonrasi) zamanTemizle();
      /* Öğrenci katmanı VE DÖNÜT katmanı gizlenir, verilenler kalır. Dönüt de
         gizlenmezse kaçırılan doğru bir kesikli bir düz İKİ KEZ görünür ve
         öğrenci iki farklı şey sanır (K23 ⇄ K24 etkileşimi). Gizleme CSS ile:
         silmek "kendi cevabıma dön"ü imkânsız kılardı. */
      if (el.app) el.app.classList.add('ex-cozumAcik');
      var ciz = (typeof cozumOpt.ciz === 'function') ? cozumOpt.ciz : cozumVarsayilanCiz();
      cozumKat = q('.ex-cozum') || el.katman || null;
      if (ciz) ciz(cozumKat);
      ses('ac');
      return true;
    }

    /* ÇÖZÜM GÖSTERİMİ TEK YÖNLÜDÜR — geri dönüş yolu YOK.

       Buton kaldırıldığında (K24) geri dönüş tetiği de gitti ve `cozumGizle`
       yalnız testlerden çağrılan ÖLÜ BİR API YÜZEYİ olarak kaldı: içerikte,
       kabukta, hiçbir UI öğesinde çağrısı yoktu. PROTOKOL §2'de
       `hideSolutions` diye bir olay da yok — CP'de "Çözümleri göster" terminal
       bir eylemdir.

       Kararın yarısını tetiksiz bırakmak yerine yarısı kaldırıldı: çözüm
       açıldıktan sonra tek çıkış CP "Yeniden dene" (`reset` → `cozumSifirla`).
       Öğrenci katmanının SİLİNMEMESİ kuralı duruyor — `reset` gelmezse sahne
       tutarlı kalır ve gelecekte bir tetik eklenirse geri dönüş kayıpsız olur.
       (28 Temmuz · bağımsız denetim K-9 · üç seçenekten "mekanizmayı da
       kaldır" seçildi.) */
    function cozumSifirla() {
      if (!cozumKurulu) return;
      cozumAcik = false;
      var sil = (typeof cozumOpt.sil === 'function') ? cozumOpt.sil : cozumVarsayilanSil();
      if (sil) sil(cozumKat);
      else if (cozumKat && cozumKat !== el.katman) cozumKat.innerHTML = '';
      if (el.app) el.app.classList.remove('ex-cozumAcik');
    }
    function cozumDurum() { return { kurulu: cozumKurulu, acik: cozumAcik }; }

    /* =================================================================
       ÇÖZÜM SAHNESİ — K25

       Kontrol Et'ten SONRA, puan kartı açılmadan ÖNCE çözümü canlandıran
       animasyon (No9 · cozumu-anime-eden-soru). K24'ten AYRI: K24 CP
       "Çözümleri göster"e bağlı terminal bir gösterim; K25 kontrol akışının
       doğal parçası, her öğrenci görür — doğru/yanlış fark etmeksizin.

       KURULUM VE ANİMASYON İÇERİĞİN, ZAMANLAMA KABUĞUN: kabuk sahnenin neye
       benzediğini bilmez; kartı sahne bitene kadar bekletir, oynarken ikinci
       tetiği yutar, tekrar izlemeyi ve reset'i yönetir.

       `oynat(alan, bitti)` — bitti() ZORUNLU: puan kartı ona bağlı.
       Durum sözleşmesi: data-durum hazir → oynuyor → bitti (test bunu okur;
       jsdom animasyonu göremez, durumu görür).
       ================================================================= */
    var cozumSahnesiOpt = null, cozumSahnesiEl = null, cozumSahnesiPuanSonrasi = false;
    var cozumSahnesiOynadi = false, cozumSahnesiOynuyor = false;
    var cozumSahnesiKancaIci = false, cozumSahnesiNesil = 0;
    var cozumBaslik = null, cozumAlt = null, cozumAnlatEl = null, cozumTekrarBtn = null, cozumDonBtn = null;

    function cozumSahnesiUyar(m) {
      if (typeof console !== 'undefined' && console.warn)
        console.warn('[dl-kabuk] K25 çözüm sahnesi: ' + m);
    }
    function cozumAnlat(metin) {
      if (cozumAnlatEl) cozumAnlatEl.textContent = typeof metin === 'string' ? metin : '';
    }
    function cozumSahnesiAltKur() {
      cozumBaslik = q('#ex-cozumBaslik');
      if (!cozumBaslik) {
        cozumBaslik = document.createElement('div'); cozumBaslik.id = 'ex-cozumBaslik';
        cozumBaslik.className = 'ex-cozumBaslik';
      }
      cozumSahnesiEl.parentNode.insertBefore(cozumBaslik, cozumSahnesiEl);
      cozumBaslik.hidden = true;
      cozumBaslik.innerHTML = '';
      var baslik = document.createElement('h2');
      baslik.className = 'ex-cozumBaslikMetni'; baslik.textContent = 'Çözüm';
      cozumBaslik.appendChild(baslik);
      cozumAlt = q('#ex-cozumAlt');
      if (!cozumAlt) {
        cozumAlt = document.createElement('div'); cozumAlt.id = 'ex-cozumAlt';
        cozumAlt.className = 'ex-cozumAlt';
      }
      /* Normal akışta sahnenin hemen sonrası; alt köşe katmanına bağlanmaz. */
      cozumSahnesiEl.parentNode.insertBefore(cozumAlt, cozumSahnesiEl.nextSibling);
      cozumAlt.innerHTML = '';
      cozumAnlatEl = document.createElement('p'); cozumAnlatEl.id = 'ex-cozumAnlat';
      cozumAnlatEl.className = 'ex-cozumAnlat'; cozumAnlatEl.setAttribute('aria-live', 'polite');
      cozumAlt.appendChild(cozumAnlatEl);
      function dugme(id, metin) {
        var b = document.createElement('button'); b.type = 'button'; b.id = id;
        b.className = 'ex-cozumDugme'; b.textContent = metin; b.hidden = true;
        cozumBaslik.appendChild(b); return b;
      }
      cozumTekrarBtn = dugme('ex-cozumTekrar', 'Tekrar izle');
      cozumDonBtn = dugme('ex-cozumDon', 'Soruya dön');
      bagla(cozumTekrarBtn, 'click', cozumSahnesiTekrar, 'k25Tekrar');
      bagla(cozumTekrarBtn, 'keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cozumSahnesiTekrar(); }
      }, 'k25TekrarTus');
      bagla(cozumDonBtn, 'click', function () {
        if (!cozumSahnesiOynadi || cozumSahnesiOynuyor) return;
        cozumSahnesiNesil++; cozumSahnesiTekrarKapat();
        if (typeof cozumSahnesiOpt.geriDon === 'function') cozumSahnesiOpt.geriDon(cozumSahnesiEl);
        cozumSahnesiEl.dataset.durum = 'soru';
      }, 'k25Don');
      cozumAnlat(cozumSahnesiOpt.anlatim || '');
    }
    function cozumSahnesiKurCagir() {
      if (!cozumSahnesiEl) return;
      if (typeof cozumSahnesiOpt.kur === 'function') {
        cozumSahnesiKancaIci = true;
        try { cozumSahnesiOpt.kur(cozumSahnesiEl); }
        finally { cozumSahnesiKancaIci = false; }
      }
      cozumSahnesiEl.dataset.durum = 'hazir';
      cozumAnlat(cozumSahnesiOpt.anlatim || '');
    }
    function cozumSahnesiTekrarAc() {
      if (!cozumSahnesiEl) return;
      cozumSahnesiEl.classList.remove('ex-tekrar');
      cozumSahnesiEl.removeAttribute('role'); cozumSahnesiEl.removeAttribute('tabindex');
      cozumSahnesiEl.removeAttribute('aria-label');
      cozumTekrarBtn.hidden = cozumSahnesiOpt.cozumTekrar === 'parca';
      cozumDonBtn.hidden = typeof cozumSahnesiOpt.geriDon !== 'function';
      cozumBaslik.hidden = cozumTekrarBtn.hidden && cozumDonBtn.hidden;
      if (cozumSahnesiOpt.cozumTekrar === 'parca') {
        Array.prototype.forEach.call(cozumSahnesiEl.querySelectorAll(cozumSahnesiOpt.parcaSecici), function (p) {
          p.setAttribute('role', 'button'); p.setAttribute('tabindex', '0'); p.setAttribute('aria-disabled', 'false');
          if (p.tagName === 'BUTTON') p.disabled = false;
          function oynat() {
            if (!cozumSahnesiOynadi || cozumSahnesiOynuyor) return;
            cozumSahnesiOynat(null, p);
          }
          bagla(p, 'click', oynat, 'k25Parca');
          bagla(p, 'keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oynat(); }
          }, 'k25ParcaTus');
        });
      }
    }
    function cozumSahnesiTekrarKapat() {
      if (!cozumSahnesiEl) return;
      cozumSahnesiEl.classList.remove('ex-tekrar');
      cozumSahnesiEl.removeAttribute('role'); cozumSahnesiEl.removeAttribute('tabindex');
      cozumSahnesiEl.removeAttribute('aria-label');
      if (cozumTekrarBtn) cozumTekrarBtn.hidden = true;
      if (cozumDonBtn) cozumDonBtn.hidden = true;
      if (cozumBaslik) cozumBaslik.hidden = true;
      if (cozumSahnesiOpt && cozumSahnesiOpt.cozumTekrar === 'parca') {
        Array.prototype.forEach.call(cozumSahnesiEl.querySelectorAll(cozumSahnesiOpt.parcaSecici), function (p) {
          p.removeAttribute('role'); p.setAttribute('tabindex', '-1'); p.setAttribute('aria-disabled', 'true');
          if (p.tagName === 'BUTTON') p.disabled = true;
        });
      }
    }
    function cozumSahnesiOynat(sonraki, parca) {
      if (!cozumSahnesiOpt || !cozumSahnesiEl) { if (sonraki) sonraki(); return; }
      if (cozumSahnesiOynuyor) return;
      var nesil = ++cozumSahnesiNesil;
      cozumSahnesiOynuyor = true; cozumSahnesiTekrarKapat();
      cozumSahnesiEl.dataset.durum = 'oynuyor';
      var cagrildi = false;
      var bitir = function () {
        if (cagrildi || nesil !== cozumSahnesiNesil) return;
        cagrildi = true; cozumSahnesiOynuyor = false; cozumSahnesiOynadi = true;
        cozumSahnesiEl.dataset.durum = 'bitti'; cozumSahnesiTekrarAc();
        if (sonraki) sonraki();
      };
      var fn = parca ? cozumSahnesiOpt.parcaOynat : cozumSahnesiOpt.oynat;
      if (typeof fn === 'function') {
        cozumSahnesiKancaIci = true;
        try { fn(parca || cozumSahnesiEl, bitir); }
        finally { cozumSahnesiKancaIci = false; }
      } else bitir();
    }
    function cozumSahnesiTekrar() {
      if (!cozumSahnesiOpt || cozumSahnesiOpt.cozumTekrar !== 'tumu' || !cozumSahnesiOynadi || cozumSahnesiOynuyor || !cozumTekrarBtn || cozumTekrarBtn.hidden) return;
      cozumSahnesiKurCagir(); cozumSahnesiOynat(null);
    }
    /* Tümü ve parça tekrar yolları birbirini dışlar. Eski sahne-tıklama yoktur. */
    function cozumSahnesiKur(opt15) {
      zamanTemizle();
      opt15 = opt15 || {};
      var tercih = opt15.cozumTekrar === undefined ? 'tumu' : opt15.cozumTekrar;
      var sira = opt15.sonucSirasi === undefined ? 'sonra' : opt15.sonucSirasi;
      if (['once', 'sonra'].indexOf(sira) < 0 || ['tumu', 'parca'].indexOf(tercih) < 0 ||
          (tercih === 'tumu' && (opt15.parcaSecici || opt15.parcaOynat)) ||
          (tercih === 'parca' && (typeof opt15.parcaSecici !== 'string' || !opt15.parcaSecici || typeof opt15.parcaOynat !== 'function'))) {
        cozumSahnesiUyar('Geçerli sonucSirasi ve tek cozumTekrar yolu seçilmelidir.'); return false;
      }
      var alan = q('#ex-cozumAnim');
      if (!alan) { cozumSahnesiUyar('`#ex-cozumAnim` yok.'); return false; }
      try { if (tercih === 'parca') alan.querySelectorAll(opt15.parcaSecici); }
      catch (e) { cozumSahnesiUyar('Geçersiz parça seçicisi.'); return false; }
      cozumSahnesiNesil++; cozumSahnesiEl = alan;
      cozumSahnesiOpt = Object.assign({}, opt15, { cozumTekrar: tercih, sonucSirasi: sira });
      cozumSahnesiPuanSonrasi = sira === 'once';
      if (MOD === 'sinirsiz') cozumSahnesiUyar('yalnız mod:"tekSeferlik" ile desteklenir.');
      cozumSahnesiOynadi = false; cozumSahnesiOynuyor = false;
      cozumSahnesiAltKur(); cozumSahnesiKurCagir(); cozumSahnesiTekrarKapat();
      /* Önceki mount'un sahne dinleyicileri de sökülür: artık yalnız düğme. */
      bagla(alan, 'click', function () {}, 'k25Tik');
      bagla(alan, 'keydown', function () {}, 'k25Tus');
      if (el.app) el.app.__dlCozumSahnesi = { kurulu: true, sozlesme: 2, tekrar: tercih, parcaSecici: tercih === 'parca' ? opt15.parcaSecici : null, dispose: zamanTemizle };
      return true;
    }
    function cozumSahnesiAtla() {
      if (!cozumSahnesiOpt) return;
      cozumSahnesiNesil++; cozumSahnesiOynadi = true; cozumSahnesiOynuyor = false;
      cozumSahnesiEl.dataset.durum = 'bitti'; cozumSahnesiTekrarAc();
    }
    function cozumSahnesiIptal() {
      if (!cozumSahnesiOpt) return;
      cozumSahnesiNesil++; cozumSahnesiOynuyor = false;
      cozumSahnesiTekrarKapat();
      if (cozumSahnesiEl) cozumSahnesiEl.dataset.durum = 'iptal';
    }
    function cozumSahnesiSifirla() {
      if (!cozumSahnesiOpt) return;
      zamanTemizle();
      cozumSahnesiNesil++; cozumSahnesiOynadi = false; cozumSahnesiOynuyor = false;
      cozumSahnesiKurCagir(); cozumSahnesiTekrarKapat();
    }
    function cozumSahnesiDurum() {
      return { kurulu: !!cozumSahnesiOpt, oynadi: cozumSahnesiOynadi,
               oynuyor: cozumSahnesiOynuyor, tekrar: cozumSahnesiOpt ? cozumSahnesiOpt.cozumTekrar : null,
               durum: cozumSahnesiEl ? cozumSahnesiEl.dataset.durum : null };
    }

    /* =================================================================
       NESNE KLAVYE KÖPRÜSÜ — K26

       Yalnız sürüklemeyle çalışan keşif yüzeyi klavye kullanıcısına
       KAPALIDIR; keşfe bağlı bir kapı varsa öğrenci soruları hiç açamaz.
       İçerik nesneleri KAYDEDER, kabuk odak/rol/etiket/tetik semantiğini
       tek yerden verir (K22 roving-tabindex dersi: geometri içeriğin,
       semantik kabuğun).

       Köprü sürüklemenin YERİNE geçmez, YANINA gelir. Hedef seçimi
       yapmaz — ikinci boyut (hangi sıvı?) ayrı odaklanabilir kontroldür.
       ================================================================= */
    var nesneKayitlari = [];
    var nesneKilitli = false;
    var nesneDuyuruEl = null;

    /* `eylem` string dönerse duyurulur — "anında görsel dönüt" ilkesinin
       ekran okuyucu karşılığı: görsel dönütü görmeyene sözlü dönüt. */
    function nesneDuyur(metin) {
      if (!nesneDuyuruEl || typeof metin !== 'string' || !metin) return;
      nesneDuyuruEl.textContent = metin;
    }

    function nesneTetikle(kayit, tip) {
      if (nesneKilitli) return;
      var fn = tip === 'geri' ? kayit.geri : kayit.eylem;
      if (typeof fn !== 'function') return;
      nesneDuyur(fn(kayit.el));
    }

    /* liste: [{ el, etiket, eylem(el), geri(el) }]
       opt16: { duyuru: seçici } — aria-live alanı (yoksa kabuk kurar) */
    function nesneKlavye(liste, opt16) {
      opt16 = opt16 || {};
      nesneKayitlari = (liste || []).filter(function (k) { return k && k.el; });
      nesneKilitli = false;

      nesneDuyuruEl = opt16.duyuru ? q(opt16.duyuru) : q('#ex-duyuru');
      if (!nesneDuyuruEl && el.app) {
        /* Görünmez aria-live alanı — içerik koymadıysa kabuk kurar.
           display:none OKUNMAZ; ekran dışına taşınır. */
        nesneDuyuruEl = q('#ex-duyuru');
        if (!nesneDuyuruEl) {
          nesneDuyuruEl = document.createElement('div');
          nesneDuyuruEl.id = 'ex-duyuru';
          nesneDuyuruEl.className = 'ex-duyuru';
          el.app.appendChild(nesneDuyuruEl);
        }
      }
      if (nesneDuyuruEl) {
        nesneDuyuruEl.setAttribute('role', 'status');
        nesneDuyuruEl.setAttribute('aria-live', 'polite');
      }

      nesneKayitlari.forEach(function (kayit, i) {
        var e = kayit.el;
        e.setAttribute('tabindex', '0');
        if (!e.getAttribute('role')) e.setAttribute('role', 'button');
        if (kayit.etiket) e.setAttribute('aria-label', kayit.etiket);
        bagla(e, 'keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault(); nesneTetikle(kayit, 'eylem');
          } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
            if (typeof kayit.geri === 'function') { ev.preventDefault(); nesneTetikle(kayit, 'geri'); }
          }
        }, 'nesneTus' + i);
      });

      /* Test bunu buradan okur (PROTOKOL §10 ile aynı ilke) */
      if (el.app) el.app.__dlNesneKlavye = { sayi: nesneKayitlari.length };
      return nesneKayitlari.length;
    }

    /* Kontrol sonrası yüzey donar — klavye yolu da donmalı, yoksa kilit
       yalnız işaretleme aygıtında geçerli olur (K13 `disabled` dersinin
       ters yönü: mekanizmanın KENDİSİ kilitlenmeli). */
    function nesneKlavyeKilit(kilitli) { nesneKilitli = !!kilitli; }
    function nesneKlavyeDurum() {
      return { sayi: nesneKayitlari.length, kilitli: nesneKilitli };
    }

    /* =================================================================
       SÜRÜKLE-YERLEŞTİR MOTORU (.ex-oge / .ex-yuva) — K18

       Ortak mekanik: öğeyi hedefe yerleştir. Külliyatta altı skill bunu ayrı
       ayrı yazmıştı; değişen tek şey YUVA TİPİ ve yerleşim.

       YERLEŞİM İÇERİĞİN İŞİ (köprü, harita, zarf sırası hepsi farklı görünür).
       DAVRANIŞ KABUĞUN İŞİ: sürükleme, tıkla-ata, takas, geri al, değerlendirme.

       Üç yuva tipi:
         'birebir' — her yuva bir öğe alır, doğruluk yuva↔öğe eşleşmesi
         'sirali'  — yuvalar bir dizi, doğruluk POZİSYON; öğeler takaslanır
         'kume'    — tek yuva çok öğe alır, doğruluk ÜYELİK (çeldirici olabilir)
       ================================================================= */
    var YUVA_TIP = 'birebir';
    var ogeler = [], yuvalar = [];
    var ogeEl = {}, yuvaEl = {};
    var yerlesim = {};        // ogeV → yuvaV  (kume'de yuvaV hep aynı)
    var yuvaKilit = false;
    var yuvaSecili = null;    // tıkla-ata: seçili öğe
    var yuvaYigin = [];       // geri al yığını
    var yuvaOpt = {};

    function ogeninYuvasi(v) { return yerlesim[v] || null; }
    function yuvadakiOgeler(yv) {
      return Object.keys(yerlesim).filter(function (o) { return yerlesim[o] === yv; });
    }
    function yuvaDoluMu() { return Object.keys(yerlesim).length > 0; }

    /* Öğeyi yuvaya koy. birebir/sirali'da yuva tek öğe alır — doluysa TAKAS.
       kume'de kapasite sınırsız. */
    function ogeYerlestir(ov, yv, yiginaYaz) {
      if (yuvaKilit) return;
      var eski = yerlesim[ov] || null;
      var takasEdilen = null;

      if (YUVA_TIP !== 'kume') {
        var mevcut = yuvadakiOgeler(yv);
        if (mevcut.length && mevcut[0] !== ov) {
          takasEdilen = mevcut[0];
          /* Takas: yuvadaki öğe, gelenin eski yerine gider (boşsa havuza) */
          if (eski) yerlesim[takasEdilen] = eski; else delete yerlesim[takasEdilen];
        }
      }
      yerlesim[ov] = yv;
      /* Boş yuva parıltısı bir BAŞLANGIÇ ipucudur. Öğrenci ilk yerleştirmeyi
         yapınca ne yapacağını öğrenmiştir; parıltı sürerse dikkat çalmaya
         devam eder. İlk yerleştirmede tüm yuvalarda susar. */
      if (el.app) el.app.classList.add('ex-suruk-basladi');
      if (yiginaYaz !== false) {
        yuvaYigin.push({ oge: ov, oncekiYuva: eski, takas: takasEdilen,
                         takasOnceki: takasEdilen ? yv : null });
      }
      yuvaCiz();
      sesSnap();
      yuvaKapiGuncelle();
      if (yuvaOpt.degisti) yuvaOpt.degisti(ov, yv);
    }

    function ogeCikar(ov) {
      if (yuvaKilit || !yerlesim[ov]) return;
      yuvaYigin.push({ oge: ov, oncekiYuva: yerlesim[ov], takas: null });
      delete yerlesim[ov];
      yuvaCiz();
      sesBirak();
      yuvaKapiGuncelle();
      if (yuvaOpt.degisti) yuvaOpt.degisti(ov, null);
    }

    /* Geri al — no26'nın adım adım geri alma yığını, tüm tiplere açıldı */
    function yuvaGeriAl() {
      if (yuvaKilit || !yuvaYigin.length) return;
      var a = yuvaYigin.pop();
      if (a.oncekiYuva) yerlesim[a.oge] = a.oncekiYuva; else delete yerlesim[a.oge];
      if (a.takas) {
        if (a.takasOnceki) yerlesim[a.takas] = a.takasOnceki; else delete yerlesim[a.takas];
      }
      yuvaCiz();
      yuvaKapiGuncelle();
      if (yuvaOpt.degisti) yuvaOpt.degisti(a.oge, yerlesim[a.oge] || null);
    }
    function yuvaTemizle() {
      if (yuvaKilit) return;
      yerlesim = {}; yuvaYigin = []; yuvaSecili = null;
      yuvaCiz(); yuvaKapiGuncelle();
    }

    function yuvaKapiGuncelle() {
      if (yuvaOpt.kapiKapali) return;
      /* Kontrol Et kapısı: **EN AZ BİR** yerleştirme yeterlidir — tüm tiplerde.
         Kaynak sözleşme (no3 spec §15): "≥1 eşleştirme → sağ altta Kontrol et".

         İlk uygulamada birebir/sirali için "tüm yuvalar dolsun" denmişti; yanlıştı.
         Öğrenci eksik bırakmayı seçebilmeli — boş bırakılan yuva zaten cevapsız
         sayılıyor ve puan düşürmüyor (K15). Butonu saklamak, öğrenciyi
         cevaplamadığı soruya mahkûm eder. */
      if (yuvaDoluMu()) butonGoster(); else butonGizle();
    }

    /* Uzun bir kart havuzdan hedefe taşındığında havuzun satır yüksekliği
       küçülürse `space-between` kalan seçenekleri aşağı yeniden hizalar.
       Kaynakta ölçülen en yüksek kartı rezerv olarak koru; diğer seçeneklerin
       Y koordinatı sürükleme öncesi/sonrası değişmesin. */
    function havuzYuksekliginiKoru() {
      if (!yuvaOpt.havuz) return;
      var yukseklikler = ogeler.map(function (o) {
        var e = ogeEl[o.v];
        if (!e) return 0;
        /* Inline rezerv kurulduktan sonra `offsetHeight`i tekrar kullanmak
           stretch kaynaklı geri besleme üretir; yalnız kaynak ölçüsünü koru. */
        return e.__dlSecenekMinYukseklik || Math.max(e.offsetHeight, e.scrollHeight);
      });
      var enYuksek = yukseklikler.length ? Math.max.apply(Math, yukseklikler) : 0;
      if (enYuksek) {
        yuvaOpt.__dlSecenekRezervYukseklik = enYuksek;
        yuvaOpt.havuz.style.minHeight = enYuksek + 'px';
      }
    }

    /* Yerleşen gerçek kart hedefe taşınır; havuzda aynı ölçülü görünmez bir
       yer tutucu kalır. Böylece kardeş seçeneklerin hem X hem Y koordinatı
       değişmez. Yer tutucu `.ex-oge` değildir; puanlama ve tarayıcı kapıları
       onu seçenek sanmaz. */
    function yertutucuKur(e) {
      if (!yuvaOpt.havuz || e.parentNode !== yuvaOpt.havuz || e.__dlYertutucu) return;
      var y = document.createElement('span');
      y.className = 'ex-oge-yertutucu';
      y.setAttribute('aria-hidden', 'true');
      y.style.cssText = 'display:block;visibility:hidden;pointer-events:none;' +
        'flex:0 0 ' + e.offsetWidth + 'px;width:' + e.offsetWidth + 'px;' +
        'height:' + e.offsetHeight + 'px;box-sizing:border-box;';
      e.parentNode.insertBefore(y, e);
      e.__dlYertutucu = y;
    }

    function havuzaGeriKoy(e) {
      var y = e.__dlYertutucu;
      if (y && y.parentNode === yuvaOpt.havuz) {
        yuvaOpt.havuz.insertBefore(e, y);
        y.parentNode.removeChild(y);
      } else {
        yuvaOpt.havuz.appendChild(e);
      }
      e.__dlYertutucu = null;
    }

    function yuvaCiz() {
      ogeler.forEach(function (o) {
        var e = ogeEl[o.v], yv = yerlesim[o.v];
        if (!e) return;
        /* K44: kaynak kart havuzdayken kazandığı gerçek genişlik/hedef yüksekliği
           kaybolmasın. Yerleşince `width:100%` hedefe uyar; hedef de bu asgari
           ölçüyü devralır. Böylece uzun metin 150px yuvada yeniden kırpılmaz. */
        if (!yv || !e.__dlSecenekMinGenislik) {
          e.__dlSecenekMinGenislik = Math.max(e.offsetWidth, e.scrollWidth);
          e.__dlSecenekMinYukseklik = Math.max(e.offsetHeight, e.scrollHeight);
        }
        e.classList.toggle('ex-yerlesti', !!yv);
        e.classList.toggle('ex-secili', yuvaSecili === o.v);
        if (yv && yuvaEl[yv] && e.parentNode !== yuvaEl[yv]) {
          yertutucuKur(e);
          yuvaEl[yv].appendChild(e);
        }
        if (!yv && yuvaOpt.havuz && e.parentNode !== yuvaOpt.havuz) havuzaGeriKoy(e);
      });
      havuzYuksekliginiKoru();
      yuvalar.forEach(function (y) {
        var e = yuvaEl[y.v];
        if (!e) return;
        var dolu = yuvadakiOgeler(y.v);
        e.classList.toggle('ex-dolu', dolu.length > 0);
        if (dolu.length) {
          var minGenislik = Math.max.apply(Math, dolu.map(function (ov) {
            return ogeEl[ov] && ogeEl[ov].__dlSecenekMinGenislik || 0;
          }));
          var minYukseklik = Math.max.apply(Math, dolu.map(function (ov) {
            return ogeEl[ov] && ogeEl[ov].__dlSecenekMinYukseklik || 0;
          }));
          if (minGenislik) e.style.minWidth = minGenislik + 'px';
          minYukseklik = Math.max(minYukseklik, yuvaOpt.__dlSecenekRezervYukseklik || 0);
          if (minYukseklik) e.style.minHeight = minYukseklik + 'px';
        } else {
          e.style.removeProperty('min-width');
          if (yuvaOpt.__dlSecenekRezervYukseklik) {
            e.style.minHeight = yuvaOpt.__dlSecenekRezervYukseklik + 'px';
          } else {
            e.style.removeProperty('min-height');
          }
        }
      });
    }

    /* --- Sürükleme: setPointerCapture, window'a BAĞLANMAZ (PROTOKOL §6c) ---

       HAYALET ZORUNLU. Öğe imlecin/parmağın altında GÖRÜNÜR şekilde hareket
       etmeli; yoksa öğrenci bir şey tuttuğunu anlamaz ve sürükleme "bozuk"
       hissedilir. İlk uygulamada bu atlanmıştı: yalnız hedef izleniyor,
       bırakınca yerleşiyordu — ekranda hiçbir şey kımıldamıyordu.

       Neden orijinali taşımak yerine hayalet:
         · orijinal akıştan çıkarsa yerleşim zıplar, kalan öğeler kayar
         · hayalet `.app-root` içinde absolute durur (PROTOKOL §6a: fixed YASAK)
         · `pointer-events:none` şart — yoksa elementFromPoint hedefi değil
           hayaleti bulur ve hiçbir yuva algılanmaz

       Koordinat: K.toContent() ile içerik uzayına çevrilir. Ham clientX/Y
       kullanılırsa fit scale() altında hayalet imlecin yanına düşer (§6b). */
    function hayaletKur(t, ev) {
      if (!el.app) return null;
      /* Metin, ilk kurulumdan sonra değişmiş/uzamış olabilir. Sürükleme
         başladığı andaki gerçek kaynak ölçüsü hedef yuvanın asgari ölçüsüdür. */
      t.__dlSecenekMinGenislik = Math.max(t.offsetWidth, t.scrollWidth);
      t.__dlSecenekMinYukseklik = Math.max(t.offsetHeight, t.scrollHeight);
      havuzYuksekliginiKoru();
      var r = t.getBoundingClientRect();
      var bas = toContent(ev.clientX, ev.clientY, el.app);
      var sol = toContent(r.left, r.top, el.app);
      var h = document.createElement('div');
      /* YALNIZ kendi sınıfı — `ex-oge` KOPYALANMAZ. Kopyalanırsa hayalet
         `.ex-oge` sorgularına takılır; ekranda kalırsa gerçek öğenin ikizi
         gibi görünür ve sayımlar bozulur. */
      h.className = 'ex-hayalet';
      h.innerHTML = t.innerHTML;
      h.style.width  = (r.width  * (el.app.offsetWidth  / (el.app.getBoundingClientRect().width  || 1))) + 'px';
      /* K44: uzun seçenek metni 18px'i küçültmeden sarılır. Sabit `height`
         taşma üretiyordu; yalnız kaynak kartın asgari yüksekliği korunur ve
         hayalet kendi içeriği kadar büyüyebilir. */
      h.style.minHeight = (r.height * (el.app.offsetHeight / (el.app.getBoundingClientRect().height || 1))) + 'px';
      h.__dx = bas.x - sol.x;      // parmağın öğe içindeki yeri — hayalet zıplamasın
      h.__dy = bas.y - sol.y;
      el.app.appendChild(h);       // block.root içinde kalır (PROTOKOL §3)
      hayaletTasi(h, ev);
      return h;
    }
    function hayaletTasi(h, ev) {
      if (!h) return;
      var p = toContent(ev.clientX, ev.clientY, el.app);
      h.style.left = (p.x - h.__dx) + 'px';
      h.style.top  = (p.y - h.__dy) + 'px';
    }

    /* Ekranda kalmış hayaletleri süpür. Bir hayaletin kalmasının TEK sebebi
       `birak`'ın hiç çalışmamasıdır (pointerup kaybolur, capture düşer,
       tarayıcı sürüklemeyi keser…). Her yeni sürüklemeden önce ve her
       sıfırlamada süpürülür — kullanıcı asla iki hayalet görmemeli. */
    function hayaletleriSup() {
      if (!el.app) return;
      var eskiler = el.app.querySelectorAll('.ex-hayalet');
      Array.prototype.forEach.call(eskiler, function (h) {
        if (h.parentNode) h.parentNode.removeChild(h);
      });
      Array.prototype.forEach.call(ROOT.querySelectorAll('.ex-oge.ex-tut'),
        function (o) { o.classList.remove('ex-tut'); });
    }

    function surukleBagla(e) {
      bagla(e, 'pointerdown', function (ev) {
        if (yuvaKilit) return;
        var t = ev.currentTarget;
        hayaletleriSup();               // önceki turdan kalan varsa temizle
        try { t.setPointerCapture(ev.pointerId); } catch (x) {}
        ev.preventDefault();

        var hayalet = hayaletKur(t, ev);
        t.classList.add('ex-tut');        // kaynak yerinde kesikli iz bırakır
        var hedef = null;
        var bitti = false;                // reentrancy guard — aşağıya bak
        var tasindi = false;              // gerçekten sürüklendi mi (tık değil)

        function hareket(m) {
          if (bitti) return;
          tasindi = true;
          hayaletTasi(hayalet, m);
          /* elementFromPoint ShadowRoot üzerinden — PROTOKOL §3.
             Hayalet pointer-events:none olduğu için altındaki yuvayı bulur. */
          var alt = ROOT.elementFromPoint ? ROOT.elementFromPoint(m.clientX, m.clientY) : null;
          var y = alt && alt.closest ? alt.closest('.ex-yuva') : null;
          if (y !== hedef) {
            if (hedef) hedef.classList.remove('ex-uzeride');
            hedef = y;
            if (hedef) hedef.classList.add('ex-uzeride');
          }
        }

        /* SIRA KRİTİK — önce SÖK, sonra yerleştir.
           `ogeYerlestir` öğeyi DOM'da taşır; taşınan düğüm pointer capture'ını
           kaybeder ve tarayıcı `pointercancel` fırlatır. Dinleyiciler hâlâ
           bağlıysa `birak` kendini yeniden çağırır → döngü, hayalet ekranda
           kalır, sürükleme DONAR. (Gerçek tarayıcıda yaşandı; jsdom capture
           semantiğini taklit etmediği için testler göremedi.)
           `bitti` bayrağı ikinci girişi ayrıca kapatır. */
        function birak() {
          if (bitti) return;
          bitti = true;

          t.removeEventListener('pointermove', hareket);
          t.removeEventListener('pointerup', birak);
          t.removeEventListener('pointercancel', birak);
          t.removeEventListener('lostpointercapture', birak);
          ROOT.removeEventListener('pointerup', birak);
          ROOT.removeEventListener('pointercancel', birak);
          try { t.releasePointerCapture(ev.pointerId); } catch (x) {}

          if (hayalet && hayalet.parentNode) hayalet.parentNode.removeChild(hayalet);
          hayalet = null;
          hayaletleriSup();             // güvenlik ağı: hiçbir hayalet kalmasın
          t.classList.remove('ex-tut');
          if (hedef) hedef.classList.remove('ex-uzeride');

          /* Sürüklenmediyse (yalnız dokunuldu) bu bir TIKLAMADIR — yerleştirme
             yapma, tıkla-ata mantığına bırak. Yoksa her dokunuş öğeyi havuza
             geri atardı. */
          if (!tasindi) return;
          /* Sürükleme oldu → sonraki `click` olayı yutulur, yoksa öğe
             sürükleme biter bitmez "seçili" duruma düşer. */
          t.__dlSurukleBitti = Date.now();

          if (hedef) {
            ogeYerlestir(t.dataset.v, hedef.dataset.v);
          } else {
            /* Hedefe bırakılmadıysa yerine döner (no6/no12 kuralı) */
            if (yerlesim[t.dataset.v]) ogeCikar(t.dataset.v); else sesBirak();
          }
        }
        /* ÜÇ KATMANLI AĞ — hayaletin ekranda kalmasına izin verilmez:
             1. öğenin kendi pointerup/pointercancel'ı (normal yol)
             2. `lostpointercapture` — capture HERHANGİ bir sebeple düşerse
                (düğüm taşındı, tarayıcı sürüklemeyi kesti…) yine kapanır
             3. ROOT üzerinde yedek pointerup/pointercancel — olay öğeye hiç
                ulaşmazsa buradan yakalanır
           `window`'a BAĞLANMAZ (PROTOKOL §6c); ROOT shadow kökü. */
        t.addEventListener('pointermove', hareket);
        t.addEventListener('pointerup', birak);
        t.addEventListener('pointercancel', birak);
        t.addEventListener('lostpointercapture', birak);
        ROOT.addEventListener('pointerup', birak);
        ROOT.addEventListener('pointercancel', birak);
      }, 'suruk');
    }

    /* --- Tıkla-ata: öğeyi seç → yuvayı seç. Dokunmatikte sürüklemekten kolay,
       ayrıca klavyeyle de çalışır (erişilebilirlik). --- */
    function tiklaAtaBagla() {
      ogeler.forEach(function (o) {
        var e = ogeEl[o.v];
        bagla(e, 'click', function () {
          if (yuvaKilit) return;
          /* Sürükleme biter bitmez tarayıcı bir `click` daha yollar. Yutulmazsa
             öğe bırakıldığı anda "seçili" duruma düşer ve bir sonraki yuva
             tıklaması onu istemeden taşır. */
          if (e.__dlSurukleBitti && Date.now() - e.__dlSurukleBitti < 400) return;
          yuvaSecili = (yuvaSecili === o.v) ? null : o.v;
          sesSec();
          yuvaCiz();
        }, 'ogeTik');
        bagla(e, 'keydown', function (ev) {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          ev.preventDefault();
          e.click();
        }, 'ogeTus');
      });
      yuvalar.forEach(function (y) {
        var e = yuvaEl[y.v];
        bagla(e, 'click', function (ev) {
          if (yuvaKilit || !yuvaSecili) return;
          /* Yerleşmiş öğe yuvanın ÇOCUĞUDUR — ona tıklamak yuvaya da baloncuklanır.
             Guard olmazsa öğe seçilir seçilmez aynı yuvaya geri konur ve seçim
             temizlenir; öğe hiç taşınamaz. (Elle sürüşte yakalandı; jsdom'da da
             tarayıcıda da aynı davranış.) */
          var yol = (ev.composedPath && ev.composedPath()) || [ev.target];
          for (var i = 0; i < yol.length; i++) {
            if (yol[i] === e) break;                       // yuvaya ulaştık, temiz
            if (yol[i] && yol[i].classList &&
                yol[i].classList.contains('ex-oge')) return; // tıklama öğeden geldi
          }
          ogeYerlestir(yuvaSecili, y.v);
          yuvaSecili = null;
          yuvaCiz();
        }, 'yuvaTik');
        bagla(e, 'keydown', function (ev) {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          ev.preventDefault();
          e.click();
        }, 'yuvaTus');
      });
    }

    /* İçeriğin çağırdığı tek kurulum. Yerleşim HTML'de durur; kabuk davranışı bağlar.
         opt8: { tip, havuz, tiklaAta, degisti, kapiKapali } */
    function yuvalariKur(veri, opt8) {
      opt8 = opt8 || {};
      yuvaOpt = opt8;
      yuvaOpt.__dlSecenekRezervYukseklik = 0;
      if (yuvaOpt.havuz) yuvaOpt.havuz.style.removeProperty('min-height');
      Array.prototype.forEach.call(ROOT.querySelectorAll('.ex-oge-yertutucu'), function (y) {
        if (y.parentNode) y.parentNode.removeChild(y);
      });
      YUVA_TIP = opt8.tip || 'birebir';
      if (el.app) el.app.setAttribute('data-dl-yuva-tipi', YUVA_TIP);
      ogeler = veri.ogeler || [];
      yuvalar = veri.yuvalar || [];
      yerlesim = {}; yuvaYigin = []; yuvaSecili = null; yuvaKilit = false;
      ogeEl = {}; yuvaEl = {};

      ogeler.forEach(function (o) {
        var e = q('.ex-oge[data-v="' + o.v + '"]');
        if (!e) return;
        ogeEl[o.v] = e;
        e.setAttribute('tabindex', '0');
        if (!e.getAttribute('role')) e.setAttribute('role', 'button');
        surukleBagla(e);
      });
      yuvalar.forEach(function (y) {
        var e = q('.ex-yuva[data-v="' + y.v + '"]');
        if (!e) return;
        yuvaEl[y.v] = e;
        e.setAttribute('tabindex', '0');
        if (!e.getAttribute('role')) e.setAttribute('role', 'button');
      });
      if (opt8.tiklaAta !== false) tiklaAtaBagla();

      /* Doğru cevaplar DOM'a yazılmaz — test buradan okur (PROTOKOL §10) */
      if (el.app) el.app.__dlYuvalar = { tip: YUVA_TIP, ogeler: ogeler, yuvalar: yuvalar };
      yuvaCiz();
      yuvaKapiGuncelle();
      return yuvalar.length;
    }

    /* Değerlendirme — K5 renkleri + K15 cezalı puanlama + kaçırılan doğru.
       'sirali'  : doğruluk pozisyon bazlı, kart tümüyle boyanır
       'kume'    : üyelik; yerleştirilmemiş doğru öğe KAÇIRILAN sayılır
       'birebir' : yuva↔öğe eşleşmesi */
    function yuvalariDegerlendir() {
      yuvaKilit = true;
      var dogruSay = 0, yanlisSay = 0, kacirilan = 0, maddeler = [];

      ogeler.forEach(function (o) {
        var e = ogeEl[o.v], yv = yerlesim[o.v], durum;
        if (e) e.classList.add('ex-kilit');
        if (YUVA_TIP === 'kume') {
          var uye = !!yv;
          if (uye && o.dogru)       { durum = 'dogru';     dogruSay++;  e && e.classList.add('ex-dogru'); }
          else if (uye && !o.dogru) { durum = 'yanlis';    yanlisSay++; e && e.classList.add('ex-yanlis'); }
          else if (!uye && o.dogru) { durum = 'kacirilan'; kacirilan++; e && e.classList.add('ex-kacirilan'); }
          else                      { durum = 'bos'; }
        } else {
          var hedef = null;
          yuvalar.forEach(function (y) { if (y.dogru === o.v) hedef = y.v; });
          if (!yv)                  { durum = 'bos';    if (hedef !== null && e) e.classList.add('ex-bosKaldi'); }
          else if (yv === hedef)    { durum = 'dogru';  dogruSay++;  e && e.classList.add('ex-dogru'); }
          else                      { durum = 'yanlis'; yanlisSay++; e && e.classList.add('ex-yanlis'); }
        }
        maddeler.push({ v: o.v, metin: o.metin === undefined ? o.v : o.metin,
                        yuva: yv || null, durum: durum });
      });

      var max = (YUVA_TIP === 'kume')
        ? ogeler.filter(function (o) { return o.dogru; }).length
        : yuvalar.length;
      return {
        skor: Math.max(0, dogruSay - yanlisSay), max: max,
        dogruSay: dogruSay, yanlisSay: yanlisSay, kacirilan: kacirilan,
        tamPuan: max > 0 && dogruSay === max && yanlisSay === 0,
        maddeler: maddeler
      };
    }

    function yuvalariCoz() {
      cozumGorunumu = true;
      yuvaKilit = true;
      if (YUVA_TIP === 'kume') {
        ogeler.forEach(function (o) {
          var e = ogeEl[o.v];
          if (!e) return;
          e.classList.remove('ex-yanlis', 'ex-kacirilan', 'ex-bosKaldi');
          if (o.dogru) { yerlesim[o.v] = yuvalar[0] && yuvalar[0].v; e.classList.add('ex-dogru'); }
          else delete yerlesim[o.v];
        });
      } else {
        yerlesim = {};
        yuvalar.forEach(function (y) { if (y.dogru) yerlesim[y.dogru] = y.v; });
        ogeler.forEach(function (o) {
          var e = ogeEl[o.v];
          if (!e) return;
          e.classList.remove('ex-yanlis', 'ex-kacirilan', 'ex-bosKaldi');
          if (yerlesim[o.v]) e.classList.add('ex-dogru');
        });
      }
      yuvaCiz();
    }

    function yuvalariSifirla() {
      if (!ogeler.length) return;
      hayaletleriSup();
      /* "Yeniden dene" → öğrenci baştan başlıyor, başlangıç ipucu geri gelir */
      if (el.app) el.app.classList.remove('ex-suruk-basladi');
      yuvaKilit = false; yerlesim = {}; yuvaYigin = []; yuvaSecili = null;
      ogeler.forEach(function (o) {
        var e = ogeEl[o.v];
        if (!e) return;
        e.classList.remove('ex-dogru', 'ex-yanlis', 'ex-kacirilan', 'ex-bosKaldi',
                           'ex-kilit', 'ex-yerlesti', 'ex-secili', 'ex-tut');
      });
      yuvaCiz();
      yuvaKapiGuncelle();
    }
    function yuvaDurum() {
      return { tip: YUVA_TIP, yerlesim: JSON.parse(JSON.stringify(yerlesim)),
               yiginBoyu: yuvaYigin.length };
    }

    /* =================================================================
       ÇOĞALTILABİLİR NESNE PALETİ — K29 / PD-002

       Bu motor PEDAGOJİYİ bilmez. Yalnız tükenmeyen kaynak türlerinden hedef
       alanlara ekleme, alanlar arasında taşıma, çıkarma, 0..maxAdet sınırı ve
       adet state'ini yönetir. Doğruluk, puan, deneme, final kapısı, çözüm ve
       complete ilgili içerik skill'inin sorumluluğudur.

       API bilinçli olarak DOM'dan bağımsızdır. İçeriğin görseli/yerleşimi
       değişebilir; aynı atomik state motoru pointer ve klavye yolundan çağrılır.
       ================================================================= */
    var cogaltmaEtkin = null;

    function cogaltmaPaletiKur(veri, opt9) {
      veri = veri || {};
      opt9 = opt9 || {};
      var turler = Array.isArray(veri.turler) ? veri.turler : [];
      var alanlar = Array.isArray(veri.alanlar) ? veri.alanlar : [];
      var turMap = Object.create(null), alanMap = Object.create(null);
      var kullanilanEl = [];
      var yasakKimlik = { '__proto__': true, 'prototype': true, 'constructor': true };

      if (opt9.degisti !== undefined && typeof opt9.degisti !== 'function')
        throw new TypeError('cogaltmaPaletiKur: degisti function olmalı');
      if (opt9.duyuru !== undefined && typeof opt9.duyuru !== 'function')
        throw new TypeError('cogaltmaPaletiKur: duyuru function olmalı');

      function kimlik(kayit, tur) {
        var v = kayit && kayit.v;
        if (typeof v !== 'string' || !v.trim())
          throw new TypeError('cogaltmaPaletiKur: ' + tur + ' kimliği boş olamaz');
        v = v.trim();
        if (yasakKimlik[v])
          throw new TypeError('cogaltmaPaletiKur: güvenli olmayan kimlik ' + v);
        return v;
      }
      function eleman(kayit, tur) {
        var e = kayit && kayit.el;
        var kokte = !!e && (typeof ROOT.contains !== 'function' || ROOT.contains(e) ||
          (e.getRootNode && e.getRootNode() === ROOT));
        if (!e || typeof e.appendChild !== 'function' || !kokte)
          throw new TypeError('cogaltmaPaletiKur: ' + tur + ' el ROOT içinde olmalı');
        if (kullanilanEl.indexOf(e) > -1)
          throw new TypeError('cogaltmaPaletiKur: aynı el iki rolde kullanılamaz');
        kullanilanEl.push(e);
        return e;
      }
      turler.forEach(function (t) {
        var v = kimlik(t, 'tür');
        if (turMap[v]) throw new TypeError('cogaltmaPaletiKur: yinelenen tür ' + v);
        if (t.maxAdet !== undefined && (!Number.isInteger(t.maxAdet) || t.maxAdet < 1))
          throw new TypeError('cogaltmaPaletiKur: ' + v + ' tür maxAdet pozitif tam sayı olmalı');
        t.v = v; t.el = eleman(t, 'tür'); turMap[v] = t;
      });
      alanlar.forEach(function (a) {
        var v = kimlik(a, 'alan');
        if (alanMap[v]) throw new TypeError('cogaltmaPaletiKur: yinelenen alan ' + v);
        var m = a.maxAdet === undefined ? veri.maxAdet : a.maxAdet;
        if (!Number.isInteger(m) || m < 1)
          throw new TypeError('cogaltmaPaletiKur: ' + v + ' maxAdet pozitif tam sayı olmalı');
        a.v = v; a.el = eleman(a, 'alan');
        alanMap[v] = { maxAdet: m, kayit: a };
      });
      if (!turler.length || !alanlar.length)
        throw new TypeError('cogaltmaPaletiKur: en az bir tür ve bir alan gerekir');

      var parmak = JSON.stringify({
        turler: turler.map(function (t) {
          return [t.v, t.maxAdet === undefined ? null : t.maxAdet];
        }),
        alanlar: alanlar.map(function (a) { return [a.v, alanMap[a.v].maxAdet]; })
      });
      var onceki = el.app && el.app.__dlCogaltmaPaleti;
      var oncekiAdetler = null;
      if (onceki && onceki.parmak === parmak && onceki.controller)
        oncekiAdetler = onceki.controller.durum().adetler;
      if (onceki && typeof onceki.devreDisi === 'function') onceki.devreDisi();

      var kilitli = false;
      var bildirimde = false;
      var aktif = true;
      var seciliTur = turler[0].v;
      var hayalet = null;
      var sahipNo = el.app ? ((el.app.__dlCogaltmaSayac || 0) + 1) : 1;
      if (el.app) el.app.__dlCogaltmaSayac = sahipNo;
      var sahip = 'cog-' + sahipNo;
      var adetler = sifirAdetler();

      function sifirAdetler() {
        var sonuc = Object.create(null);
        alanlar.forEach(function (a) {
          sonuc[a.v] = Object.create(null);
          turler.forEach(function (t) { sonuc[a.v][t.v] = 0; });
        });
        return sonuc;
      }
      function kopya() { return JSON.parse(JSON.stringify(adetler)); }
      function durum() { return { surum: 1, adetler: kopya() }; }
      function gecerliMi() {
        return aktif && (!el.app || (el.app.__dlCogaltmaPaleti &&
          el.app.__dlCogaltmaPaleti.sahip === sahip));
      }
      function sayi(n) { return n === undefined ? 1 : n; }
      function turToplami(turV, kaynak) {
        kaynak = kaynak || adetler;
        return alanlar.reduce(function (toplam, a) {
          return toplam + kaynak[a.v][turV];
        }, 0);
      }
      function turSiniriAsilirMi(turV, eklenecek, kaynak) {
        var m = turMap[turV] && turMap[turV].maxAdet;
        return m !== undefined && turToplami(turV, kaynak) + eklenecek > m;
      }
      function islemOlurMu(alanV, turV, n) {
        return gecerliMi() && !kilitli && !bildirimde && !!alanMap[alanV] &&
          !!turMap[turV] && Number.isInteger(n) && n > 0;
      }
      function uretilenleriTemizle() {
        kullanilanEl.forEach(function (kap) {
          Array.prototype.forEach.call(kap.querySelectorAll('[data-dl-cogaltma-sahip="' + sahip + '"]'),
            function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        });
      }
      function hayaletTemizle() {
        if (hayalet && hayalet.parentNode) hayalet.parentNode.removeChild(hayalet);
        hayalet = null;
        alanlar.forEach(function (a) { a.el.classList.remove('ex-cogaltmaUstunde'); });
      }
      function etiket(turV) {
        var t = turMap[turV];
        return String((t && t.etiket) || turV);
      }
      function hedefEtiketi(alanV, turV) {
        var a = alanMap[alanV].kayit;
        var temel = a.el.__dlCogaltmaEtiket || a.el.getAttribute('aria-label') || a.etiket || alanV;
        return temel + ': ' + adetler[alanV][turV] + ' ' + etiket(turV) +
          '. Enter ekler; Delete çıkarır.';
      }
      function hedefBul(clientX, clientY) {
        var alt = ROOT.elementFromPoint ? ROOT.elementFromPoint(clientX, clientY) : null;
        for (var i = 0; i < alanlar.length; i++) {
          if (alt && (alt === alanlar[i].el || alanlar[i].el.contains(alt))) return alanlar[i].v;
        }
        return null;
      }
      function surukleBagla(node, turV, kaynakAlanV) {
        bagla(node, 'pointerdown', function (ev) {
          if (!gecerliMi() || kilitli) return;
          ev.preventDefault();
          try { node.setPointerCapture(ev.pointerId); } catch (e) {}
          hayaletTemizle();
          hayalet = node.cloneNode(true);
          hayalet.removeAttribute('id');
          hayalet.classList.add('ex-cogaltmaHayalet');
          hayalet.setAttribute('aria-hidden', 'true');
          if (el.app) el.app.appendChild(hayalet);
          var bitti = false, hedef = null;
          function tasiHayalet(e2) {
            if (!hayalet || !el.app) return;
            var p = toContent(e2.clientX, e2.clientY, el.app);
            hayalet.style.left = p.x + 'px'; hayalet.style.top = p.y + 'px';
            var yeni = hedefBul(e2.clientX, e2.clientY);
            if (yeni !== hedef) {
              alanlar.forEach(function (a) {
                a.el.classList.toggle('ex-cogaltmaUstunde', a.v === yeni);
              });
              hedef = yeni;
            }
          }
          function bitir(e2) {
            if (bitti) return;
            bitti = true;
            node.removeEventListener('pointermove', tasiHayalet);
            node.removeEventListener('pointerup', bitir);
            node.removeEventListener('pointercancel', iptal);
            node.removeEventListener('lostpointercapture', iptal);
            ROOT.removeEventListener('pointerup', bitir);
            ROOT.removeEventListener('pointercancel', iptal);
            try { node.releasePointerCapture(ev.pointerId); } catch (e3) {}
            hedef = hedef || (e2 && hedefBul(e2.clientX, e2.clientY));
            hayaletTemizle();
            if (kaynakAlanV === null && hedef) ekle(hedef, turV);
            else if (kaynakAlanV !== null && hedef && hedef !== kaynakAlanV)
              tasi(kaynakAlanV, hedef, turV);
            else if (kaynakAlanV !== null && !hedef) cikar(kaynakAlanV, turV);
          }
          function iptal() {
            if (bitti) return;
            bitti = true;
            hayaletTemizle();
            node.removeEventListener('pointermove', tasiHayalet);
            node.removeEventListener('pointerup', bitir);
            node.removeEventListener('pointercancel', iptal);
            node.removeEventListener('lostpointercapture', iptal);
            ROOT.removeEventListener('pointerup', bitir);
            ROOT.removeEventListener('pointercancel', iptal);
          }
          node.addEventListener('pointermove', tasiHayalet);
          node.addEventListener('pointerup', bitir);
          node.addEventListener('pointercancel', iptal);
          node.addEventListener('lostpointercapture', iptal);
          ROOT.addEventListener('pointerup', bitir);
          ROOT.addEventListener('pointercancel', iptal);
          tasiHayalet(ev);
        }, 'cogSuruk');
      }
      function dugme(turV, kaynakAlanV, sira) {
        var d = document.createElement('button');
        d.type = 'button';
        d.className = kaynakAlanV === null ? 'ex-cogaltmaKaynak' : 'ex-cogaltmaParca';
        d.setAttribute('data-dl-cogaltma-sahip', sahip);
        d.setAttribute('data-tur', turV);
        if (kaynakAlanV !== null) d.setAttribute('data-alan', kaynakAlanV);
        d.setAttribute('aria-label', etiket(turV) + (kaynakAlanV === null ? ' kaynağı' : ' ' + (sira + 1)));
        d.textContent = etiket(turV);
        if (kaynakAlanV === null) {
          bagla(d, 'click', function () { if (!kilitli) { seciliTur = turV; render(); } }, 'cogSec');
        }
        surukleBagla(d, turV, kaynakAlanV);
        return d;
      }
      function render() {
        if (!gecerliMi()) return;
        uretilenleriTemizle();
        turler.forEach(function (t) {
          var d = dugme(t.v, null, 0);
          d.classList.toggle('ex-secili', seciliTur === t.v);
          d.disabled = kilitli;
          t.el.appendChild(d);
        });
        alanlar.forEach(function (a) {
          if (!a.el.__dlCogaltmaEtiket)
            a.el.__dlCogaltmaEtiket = a.el.getAttribute('aria-label') || a.etiket || a.v;
          /* Alanın içinde gerçek <button> parçaları üretildiği için kabı da
             button yapmak iç içe etkileşimli öğe oluşturur. Klavye ekle/çıkar
             yolu tabindex + keydown ile korunur; semantik kap `group`tur. */
          a.el.setAttribute('role', 'group');
          a.el.setAttribute('tabindex', kilitli ? '-1' : '0');
          a.el.setAttribute('aria-disabled', kilitli ? 'true' : 'false');
          a.el.setAttribute('aria-label', hedefEtiketi(a.v, seciliTur));
          turler.forEach(function (t) {
            for (var i = 0; i < adetler[a.v][t.v]; i++) a.el.appendChild(dugme(t.v, a.v, i));
          });
          bagla(a.el, 'keydown', function (ev) {
            if (kilitli) return;
            if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'ArrowUp' || ev.key === 'ArrowRight') {
              ev.preventDefault(); ekle(a.v, seciliTur);
            } else if (ev.key === 'Delete' || ev.key === 'Backspace' || ev.key === 'ArrowDown' || ev.key === 'ArrowLeft') {
              ev.preventDefault(); cikar(a.v, seciliTur);
            }
          }, 'cogTus');
        });
      }
      function haber(olay) {
        var d = durum();
        render();
        bildirimde = true;
        try {
          if (typeof opt9.degisti === 'function') opt9.degisti(d, olay);
          if (typeof opt9.duyuru === 'function') {
            var av = olay.hedef || olay.alan || olay.kaynak;
            var metin = av && alanMap[av] ? hedefEtiketi(av, olay.tur) : '';
            opt9.duyuru(metin, olay, d);
          }
        } finally { bildirimde = false; }
      }
      function ekle(alanV, turV, n) {
        n = sayi(n);
        if (!islemOlurMu(alanV, turV, n)) return false;
        if (adetler[alanV][turV] + n > alanMap[alanV].maxAdet) return false;
        if (turSiniriAsilirMi(turV, n)) return false;
        adetler[alanV][turV] += n;
        haber({ tip: 'ekle', alan: alanV, tur: turV, adet: n });
        return true;
      }
      function cikar(alanV, turV, n) {
        n = sayi(n);
        if (!islemOlurMu(alanV, turV, n)) return false;
        if (adetler[alanV][turV] - n < 0) return false;
        adetler[alanV][turV] -= n;
        haber({ tip: 'cikar', alan: alanV, tur: turV, adet: n });
        return true;
      }
      function tasi(kaynakAlanV, hedefAlanV, turV, n) {
        n = sayi(n);
        if (kaynakAlanV === hedefAlanV) return false;
        if (!islemOlurMu(kaynakAlanV, turV, n) || !alanMap[hedefAlanV]) return false;
        if (adetler[kaynakAlanV][turV] < n ||
            adetler[hedefAlanV][turV] + n > alanMap[hedefAlanV].maxAdet) return false;
        adetler[kaynakAlanV][turV] -= n;
        adetler[hedefAlanV][turV] += n;
        haber({ tip: 'tasi', kaynak: kaynakAlanV, hedef: hedefAlanV,
                tur: turV, adet: n });
        return true;
      }
      function snapshotOku(snapshot) {
        var ham = snapshot && snapshot.adetler ? snapshot.adetler : snapshot;
        if (!ham || typeof ham !== 'object' || Array.isArray(ham)) return null;
        var sonuc = sifirAdetler();
        var turKalan = Object.create(null);
        turler.forEach(function (t) {
          turKalan[t.v] = t.maxAdet === undefined ? Infinity : t.maxAdet;
        });
        for (var ai = 0; ai < alanlar.length; ai++) {
          var av = alanlar[ai].v;
          var satir = Object.prototype.hasOwnProperty.call(ham, av) ? ham[av] : {};
          if (!satir || typeof satir !== 'object' || Array.isArray(satir)) satir = {};
          for (var ti = 0; ti < turler.length; ti++) {
            var tv = turler[ti].v;
            var n = Object.prototype.hasOwnProperty.call(satir, tv) ? satir[tv] : 0;
            sonuc[av][tv] = Number.isFinite(n) && Number.isInteger(n) && n >= 0
              ? Math.min(n, alanMap[av].maxAdet, turKalan[tv]) : 0;
            turKalan[tv] -= sonuc[av][tv];
          }
        }
        return sonuc;
      }
      function yukle(snapshot) {
        if (!gecerliMi() || kilitli || bildirimde) return false;
        var temiz = snapshotOku(snapshot);
        if (!temiz) return false;
        adetler = temiz;
        render();
        return true;
      }
      function sifirlaPalet() {
        if (!gecerliMi() || bildirimde) return false;
        hayaletTemizle();
        adetler = sifirAdetler();
        kilitli = false;
        render();
        return true;
      }
      function kilitle(deger) {
        if (!gecerliMi() || bildirimde) return false;
        kilitli = deger === undefined ? true : !!deger;
        if (kilitli) hayaletTemizle();
        render();
        return kilitli;
      }
      function devreDisi() {
        aktif = false;
        hayaletTemizle();
        uretilenleriTemizle();
      }

      cogaltmaEtkin = {
        ekle: ekle, tasi: tasi, cikar: cikar,
        durum: durum, yukle: yukle, sifirla: sifirlaPalet, kilitle: kilitle
      };
      var sahipKaydi = { sahip: sahip, parmak: parmak, controller: cogaltmaEtkin,
                         devreDisi: devreDisi };
      if (el.app) el.app.__dlCogaltmaPaleti = sahipKaydi;
      if (oncekiAdetler) adetler = snapshotOku(oncekiAdetler) || sifirAdetler();
      render();
      return cogaltmaEtkin;
    }

    function cogaltmaPaletiniSifirla() {
      if (cogaltmaEtkin) cogaltmaEtkin.sifirla();
    }

    /* =================================================================
       TEKRARSIZ DETERMINISTIK KUYRUK — PD-001

       Ortak motor yalnız kimlik sırasını üretir ve tüketir. Aktif istem,
       doğru/yanlış, puan, final kapısı ve complete pedagojik skill'dedir.
       ================================================================= */
    var tekrarsizKuyrukEtkin = null;

    function tekrarsizKuyrukKur(veri, optKuyruk) {
      veri = veri || {};
      optKuyruk = optKuyruk || {};
      var kimlikler = Array.isArray(veri.kimlikler) ? veri.kimlikler.slice() : [];
      var gorulen = Object.create(null);
      var yasak = { '__proto__': true, 'prototype': true, 'constructor': true };
      var aktif = true, bildirimde = false;

      if (optKuyruk.degisti !== undefined && typeof optKuyruk.degisti !== 'function')
        throw new TypeError('tekrarsizKuyrukKur: degisti function olmalı');
      if (!kimlikler.length)
        throw new TypeError('tekrarsizKuyrukKur: en az bir kimlik gerekir');
      kimlikler = kimlikler.map(function (v) {
        if (typeof v !== 'string' || !v.trim())
          throw new TypeError('tekrarsizKuyrukKur: kimlik boş olmayan string olmalı');
        v = v.trim();
        if (yasak[v] || gorulen[v])
          throw new TypeError('tekrarsizKuyrukKur: yinelenen/güvensiz kimlik ' + v);
        gorulen[v] = true;
        return v;
      });

      function tohumNorm(v) {
        if (v === undefined || v === null) return tohumOku() >>> 0;
        if (typeof v === 'number' && Number.isFinite(v) && Number.isInteger(v)) return v >>> 0;
        if (typeof v === 'string' && v.trim()) {
          var h = 2166136261;
          for (var i = 0; i < v.length; i++) {
            h ^= v.charCodeAt(i);
            h = Math.imul(h, 16777619);
          }
          return h >>> 0;
        }
        throw new TypeError('tekrarsizKuyrukKur: tohum tam sayı veya dolu string olmalı');
      }
      function karistir(dizi, seed) {
        var a = seed >>> 0;
        function sonraki() {
          a = (a + 0x6D2B79F5) >>> 0;
          var t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0;
          t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) >>> 0;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        }
        for (var i = dizi.length - 1; i > 0; i--) {
          var j = Math.floor(sonraki() * (i + 1));
          var gecici = dizi[i]; dizi[i] = dizi[j]; dizi[j] = gecici;
        }
        return dizi;
      }

      var seed = tohumNorm(veri.tohum);
      var sira = karistir(kimlikler.slice(), seed);
      var parmak = JSON.stringify(kimlikler);
      var onceki = el.app && el.app.__dlTekrarsizKuyruk;
      var oncekiDurum = null;
      if (onceki && onceki.parmak === parmak && onceki.controller)
        oncekiDurum = onceki.controller.durum();
      if (onceki && typeof onceki.devreDisi === 'function') onceki.devreDisi();

      var sahipNo = el.app ? ((el.app.__dlKuyrukSayac || 0) + 1) : 1;
      if (el.app) el.app.__dlKuyrukSayac = sahipNo;
      var sahip = 'kuyruk-' + sahipNo;
      function gecerliMi() {
        return aktif && (!el.app || (el.app.__dlTekrarsizKuyruk &&
          el.app.__dlTekrarsizKuyruk.sahip === sahip));
      }
      function durum() { return { surum: 1, tohum: seed, sira: sira.slice() }; }
      function bildir(id) {
        if (typeof optKuyruk.degisti !== 'function') return;
        bildirimde = true;
        try { optKuyruk.degisti(durum(), { tip: 'siradaki', kimlik: id }); }
        finally { bildirimde = false; }
      }
      function siradaki() {
        if (!gecerliMi() || bildirimde || !sira.length) return null;
        var id = sira.shift();
        bildir(id);
        return id;
      }
      function snapshotOku(snapshot) {
        if (!snapshot || snapshot.surum !== 1 || !Array.isArray(snapshot.sira)) return null;
        var yeniGorulen = Object.create(null), yeniSira = [];
        for (var i = 0; i < snapshot.sira.length; i++) {
          var id = snapshot.sira[i];
          if (typeof id !== 'string' || !gorulen[id] || yeniGorulen[id]) return null;
          yeniGorulen[id] = true; yeniSira.push(id);
        }
        return { tohum: tohumNorm(snapshot.tohum), sira: yeniSira };
      }
      function yukle(snapshot) {
        if (!gecerliMi() || bildirimde) return false;
        var temiz = snapshotOku(snapshot);
        if (!temiz) return false;
        seed = temiz.tohum; sira = temiz.sira;
        return true;
      }
      function sifirlaKuyruk(yeniTohum) {
        if (!gecerliMi() || bildirimde) return false;
        seed = tohumNorm(yeniTohum === undefined ? tohumYenile() : yeniTohum);
        sira = karistir(kimlikler.slice(), seed);
        return true;
      }
      function devreDisi() { aktif = false; }

      tekrarsizKuyrukEtkin = {
        siradaki: siradaki, durum: durum, yukle: yukle, sifirla: sifirlaKuyruk
      };
      var kayit = { sahip: sahip, parmak: parmak, controller: tekrarsizKuyrukEtkin,
                    devreDisi: devreDisi };
      if (el.app) el.app.__dlTekrarsizKuyruk = kayit;
      if (oncekiDurum) yukle(oncekiDurum);
      return tekrarsizKuyrukEtkin;
    }

    function tekrarsizKuyruguSifirla() {
      if (tekrarsizKuyrukEtkin) tekrarsizKuyrukEtkin.sifirla();
    }

    /* =================================================================
       PARAMETREYLE HEDEFLEME MEKANİĞİ — PD-006

       Platform sayısal değer, önizleme ve asenkron deneme yaşam döngüsünü
       yönetir. Hedef/toleransın pedagojik anlamı, puan ve complete skill'de.
       ================================================================= */
    var parametreyleHedefleEtkin = null;

    function parametreyleHedefleKur(veri, optParametre) {
      veri = veri || {}; optParametre = optParametre || {};
      var p = veri.parametre || {};
      var min = +p.min, max = +p.max, adim = +p.adim;
      var baslangic = p.baslangic === undefined ? min : +p.baslangic;
      var aktif = true, manuelKilit = false, aktifDeneme = null, nesil = 0;
      var deger, sonuc;

      if (!Number.isFinite(min) || !Number.isFinite(max) || min > max ||
          !Number.isFinite(adim) || adim <= 0 || !Number.isFinite(baslangic) ||
          baslangic < min || baslangic > max)
        throw new TypeError('parametreyleHedefleKur: min/max/adim/baslangic geçersiz');
      if (Math.floor((max - min) / adim + 1e-9) + 1 > 100000)
        throw new RangeError('parametreyleHedefleKur: en fazla 100000 grid değeri desteklenir');
      if (typeof veri.hesapla !== 'function' || typeof veri.oynat !== 'function')
        throw new TypeError('parametreyleHedefleKur: hesapla ve oynat function olmalı');
      ['onizle', 'denemeBitti', 'duyuru'].forEach(function (ad) {
        if (optParametre[ad] !== undefined && typeof optParametre[ad] !== 'function')
          throw new TypeError('parametreyleHedefleKur: ' + ad + ' function olmalı');
      });

      function hareketsiz() {
        try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
        catch (e) { return false; }
      }
      function hesap(v) {
        var r = veri.hesapla(v);
        if (!Number.isFinite(r))
          throw new TypeError('parametreyleHedefleKur: hesapla sonlu sayı döndürmeli');
        return r;
      }
      function griddeMi(v) {
        if (!Number.isFinite(v) || v < min || v > max) return false;
        var n = Math.round((v - min) / adim);
        return Math.abs((min + n * adim) - v) <= Math.max(1e-9, adim * 1e-7);
      }
      function kopyaDurum() {
        return { surum: 1, deger: deger, sonuc: sonuc,
          kilitli: manuelKilit || aktifDeneme !== null,
          calisiyor: aktifDeneme !== null, hareketAzalt: hareketsiz() };
      }
      function sahipMi() {
        return aktif && (!el.app || (el.app.__dlParametreyleHedefle &&
          el.app.__dlParametreyleHedefle.controller === parametreyleHedefleEtkin));
      }
      function onizleBildir() {
        var payload = { deger: deger, sonuc: sonuc, hareketAzalt: hareketsiz() };
        if (typeof optParametre.onizle === 'function') optParametre.onizle(payload, kopyaDurum());
      }
      function degerAyarla(v) {
        v = +v;
        if (!sahipMi() || manuelKilit || aktifDeneme !== null || !griddeMi(v)) return false;
        var yeniSonuc = hesap(v);
        deger = v; sonuc = yeniSonuc; onizleBildir();
        return true;
      }
      function denemeBaslat() {
        if (!sahipMi() || manuelKilit || aktifDeneme !== null) return false;
        var id = ++nesil;
        var payload = { deger: deger, sonuc: sonuc, hareketAzalt: hareketsiz() };
        aktifDeneme = id;
        var bittiIstendi = false;
        function bitti() {
          if (bittiIstendi) return;
          bittiIstendi = true;
          /* Oynat reduced-motion yolunda senkron bitti() çağırsa bile
             tüketici önce `simulasyon` state'ini kurabilsin. */
          sonra(function () {
            if (!sahipMi() || aktifDeneme !== id || id !== nesil) return;
            aktifDeneme = null;
            if (typeof optParametre.denemeBitti === 'function')
              optParametre.denemeBitti(payload, kopyaDurum());
          }, 0);
        }
        try { veri.oynat(payload, bitti); }
        catch (hata) { aktifDeneme = null; nesil++; throw hata; }
        return payload;
      }
      function cozumDegerleriniBul(hedef, tolerans) {
        hedef = +hedef; tolerans = +tolerans;
        if (!Number.isFinite(hedef) || !Number.isFinite(tolerans) || tolerans < 0)
          throw new TypeError('parametreyleHedefleKur: hedef/tolerans geçersiz');
        var bulunan = [];
        var adet = Math.floor((max - min) / adim + 1e-9) + 1;
        for (var i = 0; i < adet; i++) {
          var v = min + i * adim;
          var r = hesap(v);
          if (Math.abs(r - hedef) <= tolerans) bulunan.push(v);
        }
        return bulunan;
      }
      function kilitle(v) {
        if (!sahipMi()) return false;
        manuelKilit = v === undefined ? true : !!v;
        return manuelKilit || aktifDeneme !== null;
      }
      function iptal() {
        if (!sahipMi()) return false;
        var vardi = aktifDeneme !== null;
        nesil++; aktifDeneme = null;
        return vardi;
      }
      function sifirlaParametre() {
        if (!sahipMi()) return false;
        nesil++; aktifDeneme = null; manuelKilit = false;
        deger = baslangic; sonuc = hesap(deger); onizleBildir();
        return true;
      }
      function devreDisi() { aktif = false; nesil++; aktifDeneme = null; }

      var onceki = el.app && el.app.__dlParametreyleHedefle;
      if (onceki && typeof onceki.devreDisi === 'function') onceki.devreDisi();
      deger = baslangic; sonuc = hesap(deger);
      parametreyleHedefleEtkin = {
        degerAyarla: degerAyarla, denemeBaslat: denemeBaslat,
        cozumDegerleriniBul: cozumDegerleriniBul, durum: kopyaDurum,
        kilitle: kilitle, iptal: iptal, sifirla: sifirlaParametre
      };
      if (el.app) el.app.__dlParametreyleHedefle = {
        controller: parametreyleHedefleEtkin, devreDisi: devreDisi
      };
      onizleBildir();
      return parametreyleHedefleEtkin;
    }

    function parametreyleHedeflemeyiSifirla() {
      if (parametreyleHedefleEtkin) parametreyleHedefleEtkin.sifirla();
    }

    /* =================================================================
       SEÇİLEBİLİR KEŞİF GRAFİĞİ — PD-004
       ================================================================= */
    var kesifGrafikEtkin = null;

    function kesifGrafiginiKur(veri, optGrafik) {
      veri = veri || {}; optGrafik = optGrafik || {};
      var yerlesim = veri.yerlesim, kok = veri.kok;
      var dugumler = Array.isArray(veri.dugumler) ? veri.dugumler.slice() : [];
      var map = Object.create(null), kullanilanEl = [], aktif = true;
      var bildirimde = false, kilitli = false, acilanlar = [];
      var yasak = { '__proto__': true, 'prototype': true, 'constructor': true };

      if (yerlesim !== 'merdiven' && yerlesim !== 'agac')
        throw new TypeError('kesifGrafiginiKur: yerlesim merdiven veya agac olmalı');
      ['degisti', 'kapiDegisti', 'duyuru'].forEach(function (ad) {
        if (optGrafik[ad] !== undefined && typeof optGrafik[ad] !== 'function')
          throw new TypeError('kesifGrafiginiKur: ' + ad + ' function olmalı');
      });
      if (!dugumler.length) throw new TypeError('kesifGrafiginiKur: düğüm gerekir');
      dugumler.forEach(function (d) {
        var v = d && d.v;
        if (typeof v !== 'string' || !v.trim() || yasak[v = v.trim()] || map[v])
          throw new TypeError('kesifGrafiginiKur: geçersiz/yinelenen düğüm kimliği');
        var e = d.el;
        var kokte = !!e && (typeof ROOT.contains !== 'function' || ROOT.contains(e) ||
          (e.getRootNode && e.getRootNode() === ROOT));
        if (!kokte || kullanilanEl.indexOf(e) >= 0)
          throw new TypeError('kesifGrafiginiKur: düğüm el ROOT içinde ve benzersiz olmalı');
        d.v = v; map[v] = d; kullanilanEl.push(e);
      });
      if (!map[kok] || map[kok].ebeveyn !== null)
        throw new TypeError('kesifGrafiginiKur: tek kök ebeveyn:null olmalı');
      dugumler.forEach(function (d) {
        if (d.v !== kok && (typeof d.ebeveyn !== 'string' || !map[d.ebeveyn]))
          throw new TypeError('kesifGrafiginiKur: kök dışı düğüm bilinen ebeveyn ister');
        var gor = Object.create(null), cur = d;
        while (cur) {
          if (gor[cur.v]) throw new TypeError('kesifGrafiginiKur: döngü olamaz');
          gor[cur.v] = true;
          if (cur.v === kok) return;
          cur = map[cur.ebeveyn];
        }
        throw new TypeError('kesifGrafiginiKur: kopuk düğüm olamaz');
      });

      function cocuklar(v) {
        return dugumler.filter(function (d) { return d.ebeveyn === v; }).map(function (d) { return d.v; });
      }
      function acikMi(v, liste) { return (liste || acilanlar).indexOf(v) >= 0; }
      function aktifleriHesapla(liste) {
        liste = liste || acilanlar;
        if (!liste.length) return [kok];
        return dugumler.filter(function (d) {
          return !acikMi(d.v, liste) && d.v !== kok && acikMi(d.ebeveyn, liste);
        }).map(function (d) { return d.v; });
      }
      function durum() {
        return { surum: 1, acilanlar: acilanlar.slice(), aktifler: aktifleriHesapla(),
          kapi: acilanlar.length === dugumler.length, kilitli: kilitli };
      }
      function sahipMi() {
        return aktif && (!el.app || (el.app.__dlKesifGrafigi &&
          el.app.__dlKesifGrafigi.controller === kesifGrafikEtkin));
      }
      function render() {
        if (!sahipMi()) return;
        var aktifler = aktifleriHesapla();
        dugumler.forEach(function (d) {
          var acik = acikMi(d.v), etkin = !kilitli && aktifler.indexOf(d.v) >= 0;
          d.el.classList.toggle('ex-acik', acik);
          d.el.classList.toggle('ex-aktif', etkin);
          d.el.setAttribute('aria-disabled', etkin ? 'false' : 'true');
          d.el.setAttribute('tabindex', etkin ? '0' : '-1');
          if ('disabled' in d.el) d.el.disabled = !etkin;
        });
      }
      function haber(eskiKapi, olay) {
        var d = durum();
        bildirimde = true;
        try {
          if (typeof optGrafik.degisti === 'function') optGrafik.degisti(d, olay);
          if (eskiKapi !== d.kapi && typeof optGrafik.kapiDegisti === 'function')
            optGrafik.kapiDegisti(d.kapi, d);
          if (olay && olay.tip === 'ac' && typeof optGrafik.duyuru === 'function') {
            var kayit = map[olay.id];
            optGrafik.duyuru(String(kayit.etiket || kayit.el.textContent || olay.id).trim() + ' açıldı.', olay.id);
          }
        } finally { bildirimde = false; }
      }
      function ac(v) {
        if (!sahipMi() || kilitli || bildirimde || aktifleriHesapla().indexOf(v) < 0) return false;
        var eskiKapi = durum().kapi;
        acilanlar.push(v); render(); haber(eskiKapi, { tip: 'ac', id: v });
        return true;
      }
      function snapshotOku(snapshot) {
        if (!snapshot || !Array.isArray(snapshot.acilanlar)) return null;
        var gor = Object.create(null), liste = [];
        for (var i = 0; i < snapshot.acilanlar.length; i++) {
          var v = snapshot.acilanlar[i];
          if (typeof v !== 'string' || !map[v] || gor[v]) return null;
          if (v !== kok && !gor[map[v].ebeveyn]) {
            /* Ebeveyn listede daha sonra olamaz; state açılma sırasıdır. */
            if (liste.indexOf(map[v].ebeveyn) < 0) return null;
          }
          gor[v] = true; liste.push(v);
        }
        return liste;
      }
      function yukle(snapshot) {
        if (!sahipMi() || bildirimde) return false;
        var temiz = snapshotOku(snapshot);
        if (!temiz) return false;
        acilanlar = temiz; render(); return true;
      }
      function coz() {
        if (!sahipMi() || bildirimde) return false;
        var eskiKapi = durum().kapi;
        acilanlar = dugumler.map(function (d) { return d.v; });
        render(); haber(eskiKapi, { tip: 'coz' }); return true;
      }
      function sifirlaGrafik(sessiz) {
        if (!sahipMi() || bildirimde) return false;
        var eskiKapi = durum().kapi;
        acilanlar = []; kilitli = false; render();
        if (!sessiz) haber(eskiKapi, { tip: 'sifirla' });
        return true;
      }
      function kilitle(v) {
        if (!sahipMi() || bildirimde) return false;
        kilitli = v === undefined ? true : !!v; render(); return kilitli;
      }
      function devreDisi() { aktif = false; }

      var parmak = JSON.stringify([yerlesim, kok, dugumler.map(function (d) { return [d.v, d.ebeveyn]; })]);
      var onceki = el.app && el.app.__dlKesifGrafigi;
      var oncekiDurum = onceki && onceki.parmak === parmak && onceki.controller
        ? onceki.controller.durum() : null;
      if (onceki && typeof onceki.devreDisi === 'function') onceki.devreDisi();
      kesifGrafikEtkin = { ac: ac, durum: durum, yukle: yukle, coz: coz,
        sifirla: function () { return sifirlaGrafik(false); }, kilitle: kilitle,
        __sessizSifirla: function () { return sifirlaGrafik(true); } };
      if (el.app) el.app.__dlKesifGrafigi = { parmak: parmak,
        controller: kesifGrafikEtkin, devreDisi: devreDisi };
      dugumler.forEach(function (d) {
        bagla(d.el, 'click', function () { ac(d.v); }, 'kesifTik');
        bagla(d.el, 'keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ac(d.v); }
        }, 'kesifTus');
      });
      if (oncekiDurum) yukle({ acilanlar: oncekiDurum.acilanlar });
      render();
      return kesifGrafikEtkin;
    }

    function kesifGrafiginiSifirla() {
      if (kesifGrafikEtkin) {
        /* Global kabuk reseti callback üretmez; tüketici kendi pedagojik
           state'ini tek kez kurar. */
        kesifGrafikEtkin.__sessizSifirla();
      }
    }

    /* =================================================================
       KONUMSAL ODAK — PD-003
       ================================================================= */
    var konumsalOdakEtkin = null;

    function konumsalOdakKur(veri, optOdak) {
      veri = veri || {}; optOdak = optOdak || {};
      var alan = veri.alan, noktalar = Array.isArray(veri.noktalar) ? veri.noktalar.slice() : [];
      var map = Object.create(null), proxyMap = Object.create(null), sekilMap = Object.create(null);
      var aktif = true, kilitli = false, odakId = null, bildirimde = false;
      var sahip = 'odak-' + (el.app ? ((el.app.__dlOdakSayac || 0) + 1) : 1);
      if (el.app) el.app.__dlOdakSayac = (el.app.__dlOdakSayac || 0) + 1;
      var guvenli = /^[A-Za-z0-9_-]+$/;
      var kokte = !!alan && (typeof ROOT.contains === 'function' ? ROOT.contains(alan) :
        !!(alan.getRootNode && alan.getRootNode() === ROOT));
      if (!kokte || typeof alan.querySelectorAll !== 'function')
        throw new TypeError('konumsalOdakKur: alan ROOT içinde olmalı');
      if (!noktalar.length) throw new TypeError('konumsalOdakKur: nokta gerekir');
      ['etkinlestir','duyuru'].forEach(function (ad) {
        if (optOdak[ad] !== undefined && typeof optOdak[ad] !== 'function')
          throw new TypeError('konumsalOdakKur: ' + ad + ' function olmalı');
      });
      noktalar.forEach(function (n) {
        if (!n || typeof n.id !== 'string' || !guvenli.test(n.id) || map[n.id] ||
            !Number.isFinite(n.x) || !Number.isFinite(n.y) || n.x < 0 || n.x > 1 || n.y < 0 || n.y > 1 ||
            typeof n.ariaLabel !== 'string' || !n.ariaLabel.trim())
          throw new TypeError('konumsalOdakKur: geçersiz nokta');
        map[n.id] = n;
      });
      noktalar.forEach(function (n) {
        var komsu = n.komsular || {};
        Object.keys(komsu).forEach(function (yon) {
          if (['left','right','up','down'].indexOf(yon) < 0 || !map[komsu[yon]])
            throw new TypeError('konumsalOdakKur: geçersiz komşu');
        });
        var sekiller = Array.prototype.slice.call(alan.querySelectorAll('[data-konumsal-id="' + n.id + '"]'));
        if (!sekiller.length) throw new TypeError('konumsalOdakKur: nokta şekli eksik ' + n.id);
        sekilMap[n.id] = sekiller;
      });
      odakId = noktalar[0].id;

      function sahipMi() {
        return aktif && (!el.app || (el.app.__dlKonumsalOdak && el.app.__dlKonumsalOdak.sahip === sahip));
      }
      function durum() { return { surum: 1, odakId: odakId, kilitli: kilitli }; }
      function render() {
        noktalar.forEach(function (n) {
          var p = proxyMap[n.id]; if (!p) return;
          p.tabIndex = !kilitli && n.id === odakId ? 0 : -1;
          p.disabled = kilitli; p.setAttribute('aria-disabled', kilitli ? 'true' : 'false');
          sekilMap[n.id].forEach(function (s) { s.setAttribute('aria-disabled', kilitli ? 'true' : 'false'); });
        });
      }
      function odakla(id, fiziksel) {
        if (!sahipMi() || kilitli || !map[id]) return false;
        odakId = id; render();
        if (fiziksel !== false && proxyMap[id] && proxyMap[id].focus) proxyMap[id].focus();
        return true;
      }
      function etkinlestir(id) {
        if (!sahipMi() || kilitli || bildirimde || !map[id]) return false;
        odakId = id; render(); bildirimde = true;
        try {
          if (typeof optOdak.duyuru === 'function') optOdak.duyuru(map[id].ariaLabel, id);
          if (typeof optOdak.etkinlestir === 'function') optOdak.etkinlestir(id);
        } finally { bildirimde = false; }
        return true;
      }
      function kilitle(v) {
        if (!sahipMi()) return false;
        kilitli = v === undefined ? true : !!v; render(); return kilitli;
      }
      function sifirlaOdak() {
        if (!sahipMi()) return false;
        var odakKok = alan.getRootNode && alan.getRootNode();
        var fiziksel = (odakKok && odakKok.activeElement) || ROOT.activeElement;
        var odakMotorunda = Object.keys(proxyMap).some(function (id) { return proxyMap[id] === fiziksel; });
        kilitli = false; odakId = noktalar[0].id; render();
        if (odakMotorunda && proxyMap[odakId] && proxyMap[odakId].focus)
          proxyMap[odakId].focus({ preventScroll: true });
        return true;
      }
      function dispose() {
        if (!aktif) return false; aktif=false;
        Object.keys(sekilMap).forEach(function (id) {
          sekilMap[id].forEach(function (s) {
            var fn = s.__dl_odakSekil;
            if (fn) { s.removeEventListener('click', fn); delete s.__dl_odakSekil; }
            s.removeAttribute('aria-disabled');
          });
        });
        Object.keys(proxyMap).forEach(function (id) { var p=proxyMap[id]; if(p.parentNode)p.parentNode.removeChild(p); });
        if (el.app && el.app.__dlKonumsalOdak && el.app.__dlKonumsalOdak.sahip === sahip)
          delete el.app.__dlKonumsalOdak;
        return true;
      }

      var onceki=el.app&&el.app.__dlKonumsalOdak;
      if(onceki&&typeof onceki.dispose==='function')onceki.dispose();
      alan.style.position = alan.style.position || 'relative';
      noktalar.forEach(function (n) {
        var p=document.createElement('button'); p.type='button'; p.className='ex-konumsalOdak';
        p.setAttribute('data-dl-konumsal-sahip',sahip); p.setAttribute('data-konumsal-proxy',n.id);
        p.setAttribute('aria-label',n.ariaLabel); p.style.position='absolute'; p.style.left=(n.x*100)+'%'; p.style.top=(n.y*100)+'%';
        p.style.width='44px'; p.style.height='44px'; p.style.transform='translate(-50%,-50%)';
        p.style.border='0'; p.style.background='transparent'; p.style.color='transparent';
        alan.appendChild(p); proxyMap[n.id]=p;
        bagla(p,'click',function(){etkinlestir(n.id);},'odakTik');
        bagla(p,'keydown',function(ev){
          var yon={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[ev.key];
          var guncel = map[odakId];
          if(yon){ev.preventDefault();var hedef=(guncel.komsular||{})[yon];if(hedef)odakla(hedef,true);}
          else if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();etkinlestir(odakId);}
        },'odakTus');
        sekilMap[n.id].forEach(function(s){bagla(s,'click',function(){odakla(n.id,true);etkinlestir(n.id);},'odakSekil');});
      });
      konumsalOdakEtkin={durum:durum,odakla:odakla,kilitle:kilitle,sifirla:sifirlaOdak,dispose:dispose};
      if(el.app)el.app.__dlKonumsalOdak={sahip:sahip,controller:konumsalOdakEtkin,dispose:dispose};
      render(); return konumsalOdakEtkin;
    }

    function konumsalOdakSifirla(){if(konumsalOdakEtkin)konumsalOdakEtkin.sifirla();}

    /* =================================================================
       GÖRSEL HOTSPOT + METİN KUTUSU — PD-003

       Ortak motor yalnız yerleşim/açılma yaşam döngüsünü yönetir. Doğru
       cevap, değerlendirme, puan ve tamamlanma K13/K14/K15 ile skill'indir.
       ================================================================= */
    var gorselHotspotMetinEtkin = null;

    function gorselHotspotMetinKur(veri, optHotspot) {
      veri = veri || {}; optHotspot = optHotspot || {};
      var alan = veri.alan, gorsel = veri.gorsel || {};
      var hotspotlar = Array.isArray(veri.hotspotlar) ? veri.hotspotlar.slice() : [];
      var map = Object.create(null), aktif = true, kilitli = false, aciklar = [];
      var opakKimlik = /^h0[1-6]$/;
      var bildirimde = false, dugumler = Object.create(null);
      var yasak = { '__proto__': true, 'prototype': true, 'constructor': true };
      var kokte = !!alan && (typeof ROOT.contains === 'function' ? ROOT.contains(alan) :
        !!(alan.getRootNode && alan.getRootNode() === ROOT));
      if (!kokte || typeof alan.appendChild !== 'function')
        throw new TypeError('gorselHotspotMetinKur: alan ROOT içinde olmalı');
      if (hotspotlar.length < 3 || hotspotlar.length > 6)
        throw new TypeError('gorselHotspotMetinKur: 3–6 hotspot gerekir');
      if (typeof gorsel.src !== 'string' || !/^assets\/img\/[A-Za-z0-9._\/-]+$/.test(gorsel.src) ||
          /(^|\/)\.\.?($|\/)/.test(gorsel.src) || typeof gorsel.alt !== 'string' || !gorsel.alt.trim())
        throw new TypeError('gorselHotspotMetinKur: yalnız açıklamalı yerel assets/img görseli');
      ['acildi','degisti','duyuru'].forEach(function (ad) {
        if (optHotspot[ad] !== undefined && typeof optHotspot[ad] !== 'function')
          throw new TypeError('gorselHotspotMetinKur: ' + ad + ' function olmalı');
      });
      hotspotlar.forEach(function (h) {
        var id = h && h.id;
        if (typeof id !== 'string' || !(id = id.trim()) || !opakKimlik.test(id) || yasak[id] || map[id] ||
            !Number.isFinite(h.x) || h.x < 0 || h.x > 1 || !Number.isFinite(h.y) || h.y < 0 || h.y > 1 ||
            !Number.isFinite(h.kutuX) || h.kutuX < 0 || h.kutuX > 1 ||
            !Number.isFinite(h.kutuY) || h.kutuY < 0 || h.kutuY > 1 ||
            (h.yon !== 'sol' && h.yon !== 'sag') || Math.abs(h.y - h.kutuY) > 0.001 ||
            (h.yon === 'sol' && h.kutuX >= h.x) || (h.yon === 'sag' && h.kutuX <= h.x) ||
            typeof h.ariaEtiket !== 'string' || !h.ariaEtiket.trim())
          throw new TypeError('gorselHotspotMetinKur: geçersiz hotspot');
        h.id = id; map[id] = h;
      });
      for (var ci = 0; ci < hotspotlar.length; ci++) {
        for (var cj = ci + 1; cj < hotspotlar.length; cj++) {
          var ha = hotspotlar[ci], hb = hotspotlar[cj];
          if (Math.abs(ha.kutuX - hb.kutuX) < 0.20 && Math.abs(ha.kutuY - hb.kutuY) < 0.13)
            throw new TypeError('gorselHotspotMetinKur: çakışan kutu yerleşimi');
          if (Math.abs(ha.x - hb.x) < 0.04 && Math.abs(ha.y - hb.y) < 0.06)
            throw new TypeError('gorselHotspotMetinKur: çakışan hotspot yerleşimi');
        }
      }

      var parmak = JSON.stringify([gorsel.src, hotspotlar.map(function (h) {
        return [h.id,h.x,h.y,h.kutuX,h.kutuY,h.yon];
      })]);
      var onceki = el.app && el.app.__dlGorselHotspotMetin;
      var oncekiDurum = onceki && onceki.parmak === parmak && onceki.controller
        ? onceki.controller.durum() : null;
      if (onceki && typeof onceki.dispose === 'function') onceki.dispose();

      var katman = document.createElement('div'); katman.className = 'ex-gorselHotspotMotor';
      katman.style.position = 'absolute'; katman.style.inset = '0';
      var img = document.createElement('img'); img.className = 'ex-gorselHotspotGorsel';
      /* Dinamik oluşturulan src, icerik-uret'in statik HTML rewrite adımından
         geçmez. Gerçek H5P Shadow DOM'da belge URL'sine değil paket köküne
         bağlanması gerekir. */
      img.src = block && block.zipBaseUrl ? block.zipBaseUrl + gorsel.src : gorsel.src;
      img.alt = gorsel.alt; katman.appendChild(img);
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class','ex-gorselHotspotCizgiler'); svg.setAttribute('aria-hidden','true');
      svg.style.position='absolute'; svg.style.inset='0'; svg.style.width='100%'; svg.style.height='100%';
      katman.appendChild(svg);
      hotspotlar.forEach(function (h) {
        var cizgi = document.createElementNS('http://www.w3.org/2000/svg','line');
        cizgi.setAttribute('stroke','#18AEB5'); cizgi.setAttribute('stroke-width','3');
        cizgi.setAttribute('vector-effect','non-scaling-stroke'); cizgi.style.display='none'; svg.appendChild(cizgi);
        var buton = document.createElement('button'); buton.type='button'; buton.className='ex-gorselHotspot';
        buton.setAttribute('aria-label',h.ariaEtiket); buton.style.position='absolute';
        buton.style.width='44px'; buton.style.height='44px'; buton.style.transform='translate(-50%,-50%)';
        var kutu = document.createElement('label'); kutu.className='ex-gorselHotspotKutu'; kutu.style.position='absolute';
        kutu.style.transform='translate(-50%,-50%)'; kutu.style.display='none';
        var sr = document.createElement('span'); sr.className='ex-sr'; sr.textContent=h.ariaEtiket;
        var input = document.createElement('input'); input.type='text'; input.className='ex-bos';
        input.setAttribute('data-id',h.id); input.setAttribute('aria-label',h.ariaEtiket);
        kutu.appendChild(sr); kutu.appendChild(input); katman.appendChild(buton); katman.appendChild(kutu);
        dugumler[h.id]={buton:buton,kutu:kutu,input:input,cizgi:cizgi};
      });
      alan.style.position = alan.style.position || 'relative'; alan.appendChild(katman);

      function sahipMi() {
        return aktif && (!el.app || (el.app.__dlGorselHotspotMetin &&
          el.app.__dlGorselHotspotMetin.controller === gorselHotspotMetinEtkin));
      }
      function durum() { return { surum:1, aciklar:aciklar.slice(), kilitli:kilitli }; }
      function render() {
        hotspotlar.forEach(function (h) {
          var d=dugumler[h.id], acik=aciklar.indexOf(h.id)>=0;
          d.buton.disabled=kilitli; d.buton.setAttribute('aria-expanded',acik?'true':'false');
          d.buton.setAttribute('aria-disabled',kilitli?'true':'false');
          d.kutu.style.display=acik?'block':'none'; d.cizgi.style.display=acik?'block':'none';
        });
        yenidenCiz();
      }
      function gorselKutu() {
        var ar=alan.getBoundingClientRect(), ir=img.getBoundingClientRect();
        if (ir.width > 0 && ir.height > 0) {
          var x=ir.left-ar.left, y=ir.top-ar.top, w=ir.width, h=ir.height;
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            var olcek=Math.min(w/img.naturalWidth,h/img.naturalHeight), nw=img.naturalWidth*olcek, nh=img.naturalHeight*olcek;
            x+=(w-nw)/2; y+=(h-nh)/2; w=nw; h=nh;
          }
          return {x:x,y:y,w:w,h:h,aw:ar.width,ah:ar.height};
        }
        return {x:0,y:0,w:ar.width||alan.clientWidth||1,h:ar.height||alan.clientHeight||1,
          aw:ar.width||alan.clientWidth||1,ah:ar.height||alan.clientHeight||1};
      }
      function yenidenCiz() {
        if (!aktif) return false;
        var r=gorselKutu();
        hotspotlar.forEach(function(h){
          var d=dugumler[h.id], hx=r.x+h.x*r.w, hy=r.y+h.y*r.h;
          var kx=h.kutuX*r.aw, ky=h.kutuY*r.ah;
          d.buton.style.left=hx+'px'; d.buton.style.top=hy+'px';
          d.kutu.style.left=kx+'px'; d.kutu.style.top=ky+'px';
          d.cizgi.setAttribute('x1',String(hx)); d.cizgi.setAttribute('y1',String(hy));
          d.cizgi.setAttribute('x2',String(kx)); d.cizgi.setAttribute('y2',String(hy));
        });
        return true;
      }
      function acIc(id,kullanici) {
        if (!sahipMi() || kilitli || bildirimde || !map[id]) return false;
        var yeni=aciklar.indexOf(id)<0;
        if(yeni)aciklar.push(id); render();
        if(kullanici){
          if(dugumler[id].input.focus)dugumler[id].input.focus({preventScroll:true});
          bildirimde=true;
          try{
            if(typeof optHotspot.acildi==='function')optHotspot.acildi(id);
            if(yeni&&typeof optHotspot.degisti==='function')optHotspot.degisti(durum(),{tip:'ac',id:id});
            if(typeof optHotspot.duyuru==='function')optHotspot.duyuru(map[id].ariaEtiket+' kutusu açıldı.',id);
          }finally{bildirimde=false;}
        }
        return true;
      }
      function tumunuAc(){if(!sahipMi()||bildirimde)return false;aciklar=hotspotlar.map(function(h){return h.id;});render();return true;}
      function yukle(ids){
        if(!sahipMi()||bildirimde||!Array.isArray(ids))return false;
        var gor=Object.create(null), temiz=[];
        for(var i=0;i<ids.length;i++){if(typeof ids[i]!=='string'||!map[ids[i]]||gor[ids[i]])return false;gor[ids[i]]=true;temiz.push(ids[i]);}
        aciklar=temiz;render();return true;
      }
      function kilitle(v){if(!sahipMi())return false;kilitli=v===undefined?true:!!v;render();return kilitli;}
      function sifirlaHotspot(){if(!sahipMi())return false;aciklar=[];kilitli=false;render();return true;}
      function dispose(){
        if(!aktif)return false;aktif=false;
        if(katman.parentNode)katman.parentNode.removeChild(katman);
        if(el.app&&el.app.__dlGorselHotspotMetin&&el.app.__dlGorselHotspotMetin.controller===gorselHotspotMetinEtkin)
          delete el.app.__dlGorselHotspotMetin;
        gorselHotspotMetinEtkin=null;
        return true;
      }

      hotspotlar.forEach(function(h){bagla(dugumler[h.id].buton,'click',function(){acIc(h.id,true);},'gorselHotspotTik');});
      gorselHotspotMetinEtkin={ac:function(id){return acIc(id,false);},tumunuAc:tumunuAc,durum:durum,
        yukle:yukle,yenidenCiz:yenidenCiz,kilitle:kilitle,sifirla:sifirlaHotspot,dispose:dispose};
      if(el.app)el.app.__dlGorselHotspotMetin={parmak:parmak,controller:gorselHotspotMetinEtkin,dispose:dispose};
      if(oncekiDurum)yukle(oncekiDurum.aciklar);
      img.addEventListener('load',yenidenCiz,{once:true}); render(); return gorselHotspotMetinEtkin;
    }

    function gorselHotspotMetniSifirla(){if(gorselHotspotMetinEtkin)gorselHotspotMetinEtkin.sifirla();}

    /* =================================================================
       İNCELEME MERCEĞİ — PD-005

       Mercek gizli katmanı yerel bir dairesel pencerede açar; pointer ile
       klavye aynı merkez kimliğini üretir. Seçim/doğruluk/puan K19'dadır.
       ================================================================= */
    var incelemeMercegiEtkin = null;

    function incelemeMercegiKur(veri, optMercek) {
      veri=veri||{};optMercek=optMercek||{};
      var alan=veri.alan,gizli=veri.gizliKatman,bas=veri.baslangic||{},adim=+veri.adim;
      var kokAlan=!!alan&&(typeof ROOT.contains==='function'?ROOT.contains(alan):!!(alan.getRootNode&&alan.getRootNode()===ROOT));
      var kokGizli=!!gizli&&(typeof alan.contains==='function'?alan.contains(gizli):!!(gizli.getRootNode&&gizli.getRootNode()===ROOT));
      if(!kokAlan||!kokGizli)throw new TypeError('incelemeMercegiKur: alan/gizliKatman ROOT içinde olmalı');
      if(!Number.isFinite(bas.x)||bas.x<0||bas.x>1||!Number.isFinite(bas.y)||bas.y<0||bas.y>1||
          !Number.isFinite(adim)||adim<1||adim>128)
        throw new TypeError('incelemeMercegiKur: geçersiz başlangıç/adım');
      ['degisti','merkezde','duyuru'].forEach(function(ad){
        if(optMercek[ad]!==undefined&&typeof optMercek[ad]!=='function')
          throw new TypeError('incelemeMercegiKur: '+ad+' function olmalı');
      });
      var hedefler=Array.prototype.slice.call(alan.querySelectorAll('[data-inceleme-id]'));
      var map=Object.create(null),guvenli=/^[A-Za-z0-9_-]+$/;
      if(!hedefler.length)throw new TypeError('incelemeMercegiKur: inceleme hedefi gerekir');
      hedefler.forEach(function(h){var id=h.getAttribute('data-inceleme-id');if(!id||!guvenli.test(id)||map[id])throw new TypeError('incelemeMercegiKur: geçersiz/yinelenen hedef');map[id]=h;});

      var onceki=el.app&&el.app.__dlIncelemeMercegi;
      if(onceki&&typeof onceki.dispose==='function')onceki.dispose();
      var aktif=true,kilitli=false,surukleniyor=false,pointerId=null,bildirimde=false;
      var boyut={w:0,h:0},x=0,y=0,merkezId=null,yaricap=58;
      var mercek=document.createElement('div');mercek.className='ex-incelemeMercegi';mercek.setAttribute('aria-hidden','true');
      mercek.style.position='absolute';mercek.style.width=(yaricap*2)+'px';mercek.style.height=(yaricap*2)+'px';
      mercek.style.border='4px solid rgba(255,255,255,.92)';mercek.style.borderRadius='50%';
      mercek.style.boxShadow='0 0 0 3px rgba(13,191,199,.75),0 8px 28px rgba(0,0,0,.28)';
      mercek.style.pointerEvents='none';mercek.style.zIndex='8';
      var live=document.createElement('div');live.className='ex-duyuru ex-incelemeMercegiDuyuru';
      live.setAttribute('role','status');live.setAttribute('aria-live','polite');live.setAttribute('aria-atomic','true');
      alan.style.position=alan.style.position||'relative';alan.appendChild(mercek);alan.appendChild(live);
      hedefler.forEach(function(h){h.setAttribute('tabindex','-1');h.setAttribute('aria-hidden','true');h.style.pointerEvents='none';});

      function sahipMi(){return aktif&&(!el.app||(el.app.__dlIncelemeMercegi&&el.app.__dlIncelemeMercegi.controller===incelemeMercegiEtkin));}
      function olcu(){var r=alan.getBoundingClientRect();boyut.w=r.width||alan.clientWidth||parseFloat(alan.style.width)||1;boyut.h=r.height||alan.clientHeight||parseFloat(alan.style.height)||1;return r;}
      function hedefMerkezi(h,r){
        var hr=h.getBoundingClientRect();
        if(hr.width||hr.height)return{x:hr.left-r.left+hr.width/2,y:hr.top-r.top+hr.height/2,rx:Math.max(22,hr.width/2),ry:Math.max(22,hr.height/2)};
        var sx=parseFloat(h.style.left),sy=parseFloat(h.style.top),sw=parseFloat(h.style.width)||48,sh=parseFloat(h.style.height)||48;
        return{x:Number.isFinite(sx)?sx:0,y:Number.isFinite(sy)?sy:0,rx:Math.max(22,sw/2),ry:Math.max(22,sh/2)};
      }
      function merkezBul(){
        var r=alan.getBoundingClientRect(),en=null,enUzak=Infinity;
        hedefler.forEach(function(h){var c=hedefMerkezi(h,r),dx=x-c.x,dy=y-c.y,uzak=Math.sqrt(dx*dx+dy*dy);if(Math.abs(dx)<=c.rx&&Math.abs(dy)<=c.ry&&uzak<enUzak){en=h.getAttribute('data-inceleme-id');enUzak=uzak;}});
        merkezId=en;return en;
      }
      function render(){
        olcu();x=Math.max(0,Math.min(boyut.w,x));y=Math.max(0,Math.min(boyut.h,y));merkezBul();
        mercek.style.left=x+'px';mercek.style.top=y+'px';mercek.style.transform='translate(-50%,-50%)';
        gizli.style.clipPath='circle('+yaricap+'px at '+x+'px '+y+'px)';
        gizli.style.webkitClipPath='circle('+yaricap+'px at '+x+'px '+y+'px)';
      }
      function durum(){return{surum:1,x:x,y:y,merkezId:merkezId,kilitli:kilitli};}
      function haber(){if(typeof optMercek.degisti==='function'&&!bildirimde){bildirimde=true;try{optMercek.degisti(durum());}finally{bildirimde=false;}}}
      function tasi(nx,ny,duyur){if(!sahipMi()||kilitli)return false;x=nx;y=ny;render();if(duyur!==false)haber();return true;}
      function etkinlestir(){
        if(!sahipMi()||kilitli||bildirimde||!merkezId)return false;
        var id=merkezId,mesaj;bildirimde=true;
        try{
          if(typeof optMercek.merkezde==='function'&&optMercek.merkezde(id)===false)return false;
          if(typeof optMercek.duyuru==='function')mesaj=optMercek.duyuru(id);
          if(typeof mesaj==='string')live.textContent=mesaj;
        }finally{bildirimde=false;}
        return true;
      }
      function olayKonum(ev){var r=olcu();var cx=Number.isFinite(ev.clientX)?ev.clientX-r.left:ev.offsetX;var cy=Number.isFinite(ev.clientY)?ev.clientY-r.top:ev.offsetY;return{x:Number.isFinite(cx)?cx:x,y:Number.isFinite(cy)?cy:y};}
      function pointerDown(ev){if(!sahipMi()||kilitli)return;var p=olayKonum(ev);surukleniyor=true;pointerId=ev.pointerId;if(ev.preventDefault)ev.preventDefault();if(alan.focus)alan.focus({preventScroll:true});tasi(p.x,p.y,true);if(alan.setPointerCapture&&pointerId!==undefined)try{alan.setPointerCapture(pointerId);}catch(_e){}}
      function pointerMove(ev){if(!sahipMi()||kilitli)return;if(ev.pointerType!=='mouse'&&!surukleniyor)return;var p=olayKonum(ev);tasi(p.x,p.y,true);}
      function pointerUp(ev){if(!sahipMi()||kilitli||!surukleniyor||(pointerId!==null&&ev.pointerId!==undefined&&ev.pointerId!==pointerId))return;var p=olayKonum(ev);tasi(p.x,p.y,true);surukleniyor=false;pointerId=null;etkinlestir();}
      function pointerIptal(){surukleniyor=false;pointerId=null;}
      function keyDown(ev){
        if(!sahipMi()||kilitli)return;var dx=0,dy=0;
        if(ev.key==='ArrowLeft')dx=-adim;else if(ev.key==='ArrowRight')dx=adim;else if(ev.key==='ArrowUp')dy=-adim;else if(ev.key==='ArrowDown')dy=adim;
        else if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();etkinlestir();return;}else return;
        ev.preventDefault();tasi(x+dx,y+dy,true);
      }
      function kilitle(v){if(!sahipMi())return false;kilitli=v===undefined?true:!!v;surukleniyor=false;pointerId=null;alan.setAttribute('aria-disabled',kilitli?'true':'false');return kilitli;}
      function merkezeAl(pos){if(!sahipMi())return false;olcu();var px=pos&&Number.isFinite(pos.x)?pos.x:bas.x;var py=pos&&Number.isFinite(pos.y)?pos.y:bas.y;return tasi(px<=1?px*boyut.w:px,py<=1?py*boyut.h:py,false);}
      function sifirlaMercek(){if(!sahipMi())return false;kilitli=false;surukleniyor=false;pointerId=null;live.textContent='';alan.setAttribute('aria-disabled','false');return merkezeAl();}
      function dispose(){
        if(!aktif)return false;aktif=false;
        ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','keydown'].forEach(function(t){var k='__dl_mercek'+t;if(alan[k]){alan.removeEventListener(t,alan[k]);delete alan[k];}});
        if(mercek.parentNode)mercek.parentNode.removeChild(mercek);if(live.parentNode)live.parentNode.removeChild(live);
        gizli.style.clipPath='circle(0 at 50% 50%)';gizli.style.webkitClipPath='circle(0 at 50% 50%)';
        if(el.app&&el.app.__dlIncelemeMercegi&&el.app.__dlIncelemeMercegi.controller===incelemeMercegiEtkin)
          delete el.app.__dlIncelemeMercegi;
        incelemeMercegiEtkin=null;
        return true;
      }

      bagla(alan,'pointerdown',pointerDown,'mercekpointerdown');bagla(alan,'pointermove',pointerMove,'mercekpointermove');
      bagla(alan,'pointerup',pointerUp,'mercekpointerup');bagla(alan,'pointercancel',pointerIptal,'mercekpointercancel');
      bagla(alan,'lostpointercapture',pointerIptal,'merceklostpointercapture');bagla(alan,'keydown',keyDown,'mercekkeydown');
      incelemeMercegiEtkin={durum:durum,kilitle:kilitle,merkezeAl:merkezeAl,sifirla:sifirlaMercek,dispose:dispose};
      if(el.app)el.app.__dlIncelemeMercegi={controller:incelemeMercegiEtkin,dispose:dispose};
      olcu();x=bas.x*boyut.w;y=bas.y*boyut.h;render();return incelemeMercegiEtkin;
    }

    function incelemeMerceginiSifirla(){if(incelemeMercegiEtkin)incelemeMercegiEtkin.sifirla();}

    /* =================================================================
       EŞLEŞTİRME MOTORU (.ex-esle) — K20

       İki sütun; öğrenci birinden bir öğe, karşısından eşini seçer ve
       aralarına bir çizgi çekilir.

       DOĞRULUK MODELİ K18 'birebir' İLE AYNI (bir sol ↔ bir sağ). Değişen
       tek şey görselleştirme: öğe taşınmaz, yerinde kalır, bağ bir çizgiyle
       gösterilir.

       Neden K18'e mod olarak eklenmedi: K18'de bir taraf HEDEF (yuva),
       diğeri TAŞINAN (öğe) — asimetrik. Eşleştirmede iki taraf SİMETRİK:
       öğrenci hangi sütundan başlarsa başlasın aynı şeyi yapar. Bunu K18'e
       "ters yön de olur" istisnası diye eklemek disiplin 4.4'ün yasakladığı
       şeydir. Motor ayrı, ama DEĞERLENDİRME VE PUANLAMA K18/K15 ile birebir
       aynı kodun aynı kurallarını izler — iki ayrı gerçek üretilmez.

       YERLEŞİM İÇERİĞİN İŞİ (kaç çift, hangi metin, sütun genişliği).
       DAVRANIŞ KABUĞUN: simetrik seçim, çizgi, değerlendirme, geri al.
       ================================================================= */
    var SVG_NS = 'http://www.w3.org/2000/svg';
    var esleCiftler = [];       // [{ sol, sag, solMetin, sagMetin }] — doğru eşleşme
    var esleBag = {};           // solV → sagV  (öğrencinin kurduğu)
    var esleBagR = {};          // sagV → solV  (ters arama)
    var esleEl = { sol: {}, sag: {} };
    var esleSecili = null;      // { yan, v } | null
    var esleYigin = [];         // geri al yığını
    var esleKilit = false;
    var esleOpt = {};
    var esleSvg = null;
    var esleBoyutIzleyici = null;

    function esleBagVarMi() { return Object.keys(esleBag).length > 0; }
    function esleDogruMu(sv, gv) {
      for (var i = 0; i < esleCiftler.length; i++)
        if (esleCiftler[i].sol === sv) return esleCiftler[i].sag === gv;
      return false;
    }
    function esleCift(sv) {
      for (var i = 0; i < esleCiftler.length; i++)
        if (esleCiftler[i].sol === sv) return esleCiftler[i];
      return null;
    }
    function esleOge(yan, v) { return esleEl[yan] && esleEl[yan][v]; }

    /* --- ÇİZGİ KATMANI ---------------------------------------------------
       SVG'yi KABUK kurar, içerik yazmaz — Kontrol Et ikonuyla aynı gerekçe
       (K8): içeriğin yanlış yazabileceği bir şey kalmasın.

       viewBox BİLEREK KONMAZ. width/height %100 olan bir SVG'de kullanıcı
       birimi = kabın CSS pikselidir; offsetLeft/offsetTop doğrudan
       kullanılabilir. viewBox konsa ölçüsünü offsetWidth'ten hesaplamak
       gerekirdi: o değer fit scale() altında ölçüme bağlı, jsdom'da ise 0 —
       "0 0 0 0" viewBox bütün çizgileri GÖRÜNMEZ yapar ve test bunu göremez.
       Bu tam olarak K18'de iki kez yaşanan hata sınıfıdır (görünmeyen
       sürükleme, görünmeyen işaret).

       Kuralı YAPIYA gömmek, ölçmeye çalışmaktan üstündür — K19 · S10'daki
       "puan kartı ızgarayı örtemez" güvencesiyle aynı yöntem. Test viewBox'ın
       YOKLUĞUNU doğrular; bu, jsdom'da da anlamlı bir iddiadır. */
    function esleSvgKur() {
      if (!el.esleAlan) return null;
      var s = el.esleAlan.querySelector('.ex-esleKatman');
      if (!s) {
        s = document.createElementNS(SVG_NS, 'svg');
        s.setAttribute('class', 'ex-esleKatman');
        s.setAttribute('aria-hidden', 'true');
        s.setAttribute('focusable', 'false');
        /* İlk çocuk: çizgiler öğelerin ALTINDA kalır (öğe metni okunur olsun) */
        el.esleAlan.insertBefore(s, el.esleAlan.firstChild);
      }
      return s;
    }

    /* Öğenin eşleştirme alanı içindeki konumu. offsetLeft/offsetTop KULLANILIR,
       getBoundingClientRect DEĞİL: rect fit scale() altında ölçeklenmiş piksel
       döndürür ve kaynak motor bunu getScale() ile bölerek düzeltmeye
       çalışıyordu — iki ayrı şeyin de bozulabildiği iki adım. offset* layout
       uzayındadır, transform'dan etkilenmez, düzeltme gerekmez.

       offsetParent zinciri yukarı yürünür: sütun `position:relative` yapılsa
       bile toplam doğru kalır (içerik yazarının stiline bağımlı olmasın). */
    function esleOfset(e) {
      var x = 0, y = 0, n = e;
      while (n && n !== el.esleAlan) {
        x += n.offsetLeft || 0; y += n.offsetTop || 0;
        n = n.offsetParent;
      }
      return { x: x, y: y };
    }
    /* Sol sütun öğesi SAĞ kenarından, sağ sütun öğesi SOL kenarından bağlanır */
    function esleNokta(e, yan) {
      var o = esleOfset(e);
      var g = e.offsetWidth || 0, h = e.offsetHeight || 0;
      return { x: yan === 'sol' ? o.x + g : o.x, y: o.y + h / 2 };
    }

    function esleCizgiEkle(sv, gv, durum) {
      if (!esleSvg) return null;
      var se = esleOge('sol', sv), ge = esleOge('sag', gv);
      if (!se || !ge) return null;
      var p1 = esleNokta(se, 'sol'), p2 = esleNokta(ge, 'sag');
      var cx = (p2.x - p1.x) * 0.45;
      var yol = document.createElementNS(SVG_NS, 'path');
      yol.setAttribute('d', 'M ' + p1.x + ' ' + p1.y +
        ' C ' + (p1.x + cx) + ' ' + p1.y + ', ' + (p2.x - cx) + ' ' + p2.y +
        ', ' + p2.x + ' ' + p2.y);
      yol.setAttribute('fill', 'none');
      yol.setAttribute('class', 'ex-esleCizgi ex-esleCizgi-' + durum);
      yol.setAttribute('data-sol', sv);
      yol.setAttribute('data-sag', gv);
      yol.setAttribute('data-durum', durum);
      esleSvg.appendChild(yol);
      return yol;
    }

    /* Çizginin uçtan uca büyümesi. Web Animations API ve getTotalLength
       jsdom'da yok/atar — guard'lı. Animasyon kurulmazsa çizgi anında tam
       görünür; yani SÜS düşerse mekanik ayakta kalır (tersi olsa çizgi hiç
       görünmezdi). */
    function esleCizgiBuyut(yol) {
      if (!yol || typeof yol.animate !== 'function' ||
          typeof yol.getTotalLength !== 'function') return;
      var uz;
      try { uz = yol.getTotalLength(); } catch (e) { return; }
      if (!uz || !isFinite(uz)) return;
      yol.style.strokeDasharray = uz + ' ' + uz;
      try {
        yol.animate([{ strokeDashoffset: uz }, { strokeDashoffset: 0 }],
                    { duration: 280, fill: 'forwards', easing: 'ease-out' });
      } catch (e) { yol.style.strokeDasharray = ''; }
    }

    function esleCiz(yeniSol) {
      if (!esleSvg) return;
      /* Eski çizgiler süpürülür — mükerrer birikmesin (K18'in "kalmış
         hayaletler süpürülür" kuralıyla aynı gerekçe) */
      while (esleSvg.firstChild) esleSvg.removeChild(esleSvg.firstChild);

      Object.keys(esleBag).forEach(function (sv) {
        var gv = esleBag[sv];
        var durum = !esleKilit ? 'gecici' : (esleDogruMu(sv, gv) ? 'dogru' : 'yanlis');
        var yol = esleCizgiEkle(sv, gv, durum);
        if (yol && sv === yeniSol) esleCizgiBuyut(yol);
      });

      /* KAÇIRILAN DOĞRU ÇİZGİSİ YOK — bilerek, K20'de gerekçeli.

         Bir ara denendi ve KALDIRILDI (28 Temmuz, Mehmet tarayıcıda):
         bulunmayan her çift için bir kesikli yeşil çizgi çiziliyordu. 5 çiftte
         bu, öğrencinin kendi çizgileriyle birlikte 10 eğrinin alanı çapraz
         kesmesi demek — okunamaz. Bilgi taşımayan bir dönüt dönüt değildir.

         Diğer üç desenden ayrılmasının gerekçesi: orada kaçırılan doğru YEREL
         bir işarettir (hücrenin/kutunun/öğenin kendi içinde) ve komşusuna
         karışmaz. Eşleştirmede doğruyu göstermek İKİ ÖĞE ARASINDAKİ İLİŞKİYİ
         göstermektir; bu ancak alanı kesen bir çizgiyle olur.

         Doğru cevap geri bildirim panelinde madde madde verilir (K15). */
      esleOgeCiz();
    }

    function esleOgeCiz() {
      ['sol', 'sag'].forEach(function (yan) {
        Object.keys(esleEl[yan]).forEach(function (v) {
          var e = esleEl[yan][v];
          if (!e) return;
          var esli = yan === 'sol' ? !!esleBag[v] : !!esleBagR[v];
          e.classList.toggle('ex-secili',
            !esleKilit && !!esleSecili && esleSecili.yan === yan && esleSecili.v === v);
          e.classList.toggle('ex-esli', !esleKilit && esli);
          e.setAttribute('aria-pressed', esli ? 'true' : 'false');
        });
      });
    }

    /* Bir öğenin mevcut bağını çöz. İki sütun da serbest kalır. */
    function esleCoz(yan, v) {
      var sv = yan === 'sol' ? v : esleBagR[v];
      if (sv === undefined || esleBag[sv] === undefined) return null;
      var gv = esleBag[sv];
      delete esleBag[sv]; delete esleBagR[gv];
      return { sol: sv, sag: gv };
    }

    /* Bağ kur. Her iki ucun eski bağı çözülür ve TEK geri-al adımı olarak
       yazılır — öğrenci bir tıklamayla üç şey değiştirdiyse geri alma da
       o üçünü birden geri almalı. */
    function esleBagKur(sv, gv) {
      if (esleKilit) return;
      var cozulen = [];
      var a = esleCoz('sol', sv); if (a) cozulen.push(a);
      var b = esleCoz('sag', gv); if (b) cozulen.push(b);
      esleBag[sv] = gv; esleBagR[gv] = sv;
      esleYigin.push({ tip: 'kur', sol: sv, sag: gv, cozulen: cozulen });
      esleSecili = null;
      sesSnap();
      esleCiz(sv);
      esleKapiGuncelle();
      if (esleOpt.degisti) esleOpt.degisti(sv, gv);
    }

    function esleGeriAl() {
      if (esleKilit || !esleYigin.length) return;
      var a = esleYigin.pop();
      if (a.tip === 'kur') {
        delete esleBagR[esleBag[a.sol]]; delete esleBag[a.sol];
      } else if (a.tip === 'coz') {
        /* çözülen bağ geri gelir */
        esleBag[a.sol] = a.sag; esleBagR[a.sag] = a.sol;
      }
      (a.cozulen || []).forEach(function (c) { esleBag[c.sol] = c.sag; esleBagR[c.sag] = c.sol; });
      esleSecili = null;
      esleCiz();
      esleKapiGuncelle();
      if (esleOpt.degisti) esleOpt.degisti(a.sol, esleBag[a.sol] || null);
    }

    function esleTemizle() {
      if (esleKilit) return;
      esleBag = {}; esleBagR = {}; esleYigin = []; esleSecili = null;
      esleCiz();
      esleKapiGuncelle();
    }

    function esleKapiGuncelle() {
      araclariGuncelle();
      if (esleOpt.kapiKapali) return;
      /* Kontrol Et kapısı: ≥1 EŞLEŞTİRME yeterlidir — K18/K19 ile aynı ilke.
         Kaynak motor "tüm çiftler kurulunca" diyordu; yanlıştı. Öğrenci emin
         olmadığını boş bırakmayı seçebilmeli, boş bağ zaten cevapsız sayılıyor
         ve puan düşürmüyor (K15). Butonu saklamak öğrenciyi cevaplamadığı
         soruya mahkûm eder — K18'de 28 Temmuz'da düzeltilen aynı hata. */
      if (esleBagVarMi()) butonGoster(); else butonGizle();
    }

    /* Tıklama — SİMETRİK. İlk seçim iki sütundan da yapılabilir. */
    function esleTik(yan, v) {
      if (esleKilit) return;
      /* Seçiliye tekrar tıklama → seçimi kaldır */
      if (esleSecili && esleSecili.yan === yan && esleSecili.v === v) {
        esleSecili = null; esleOgeCiz(); return;
      }
      /* Karşı sütundan seçili bir öğe varsa → eşleştir */
      if (esleSecili && esleSecili.yan !== yan) {
        var sv = esleSecili.yan === 'sol' ? esleSecili.v : v;
        var gv = esleSecili.yan === 'sol' ? v : esleSecili.v;
        esleBagKur(sv, gv);
        return;
      }
      /* Yeni seçim. Bu öğe zaten eşliyse bağı çözülür ki yeniden eşlenebilsin;
         çözme de geri-al yığınına yazılır (kaynakta yazılmıyordu → geri al
         eşleştirmeyi geri getiremiyordu). */
      var k = esleCoz(yan, v);
      if (k) {
        esleYigin.push({ tip: 'coz', sol: k.sol, sag: k.sag, cozulen: [] });
        sesBirak();
      }
      esleSecili = { yan: yan, v: v };
      sesSec();
      esleCiz();
      esleKapiGuncelle();
    }

    /* Sağ sütunun sırası HER AÇILIŞTA KARIŞIR — K16'nın şık karıştırma
       gerekçesiyle aynı: sıra sabit kalırsa "3. satır 1. satıra gider" biçiminde
       KONUM EZBERİ üretir ve CP "Yeniden dene"den sonra soru sorulmamış olur.

       Karıştırma bir YERLEŞİM kararı değil bir DAVRANIŞ kararıdır (hangi öğe
       nerede duracak değil, sıranın ezberlenebilir olup olmayacağı), bu yüzden
       kabuğa ait. İçerik HTML'i okunabilir sırada yazar; kabuk karıştırır.

       `karistir:false` ile kapatılabilir (sıranın kendisi cevabın parçasıysa). */
    function esleKaristir() {
      if (esleOpt.karistir === false) return;
      var adlar = Object.keys(esleEl.sag);
      if (adlar.length < 2) return;
      var ilk = esleEl.sag[adlar[0]];
      if (!ilk || !ilk.parentNode) return;
      var kap = ilk.parentNode;
      var dizi = Array.prototype.filter.call(kap.children, function (c) {
        return c.classList && c.classList.contains('ex-esle');
      });
      if (dizi.length < 2) return;
      /* Fisher-Yates — K16 ile aynı algoritma */
      for (var i = dizi.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = dizi[i]; dizi[i] = dizi[j]; dizi[j] = t;
      }
      /* appendChild kabın kendi içinde sıra değiştirir; light-DOM'a düğüm
         eklenmiyor (PROTOKOL §3) — kap `.app-root` içindedir. */
      dizi.forEach(function (e) { kap.appendChild(e); });
    }

    /* İçeriğin çağırdığı tek kurulum.
         veri.ciftler : [{ sol, sag, solMetin?, sagMetin? }] — doğru eşleşme
         opt10        : { degisti, kapiKapali, karistir } */
    function eslesmeleriKur(veri, opt10) {
      opt10 = opt10 || {};
      esleOpt = opt10;
      esleCiftler = (veri && veri.ciftler) || [];
      esleBag = {}; esleBagR = {}; esleYigin = [];
      esleSecili = null; esleKilit = false;
      esleEl = { sol: {}, sag: {} };
      esleSvg = esleSvgKur();
      if (esleBoyutIzleyici) esleBoyutIzleyici.disconnect();
      if (window.ResizeObserver && el.esleAlan) {
        esleBoyutIzleyici = new ResizeObserver(function () {
          if (el.esleAlan.offsetWidth > 0 && el.esleAlan.offsetHeight > 0) esleYenidenCiz();
        });
        esleBoyutIzleyici.observe(el.esleAlan);
      }


      ['sol', 'sag'].forEach(function (yan) {
        var dizi = ROOT.querySelectorAll('.ex-esle[data-yan="' + yan + '"]');
        Array.prototype.forEach.call(dizi, function (e) {
          var v = e.getAttribute('data-v');
          if (!v) return;
          esleEl[yan][v] = e;
          e.setAttribute('tabindex', '0');
          if (!e.getAttribute('role')) e.setAttribute('role', 'button');
          e.setAttribute('aria-pressed', 'false');
          bagla(e, 'click', function () { esleTik(yan, v); }, 'esleTik');
          bagla(e, 'keydown', function (ev) {
            if (ev.key !== 'Enter' && ev.key !== ' ') return;
            ev.preventDefault();
            e.click();
          }, 'esleTus');
        });
      });

      esleKaristir();

      /* Doğru cevaplar DOM'a yazılmaz — test buradan okur (PROTOKOL §10) */
      if (el.app) el.app.__dlEslesmeler = { ciftler: esleCiftler };
      araclariBagla();
      esleCiz();
      esleKapiGuncelle();
      return esleCiftler.length;
    }

    /* Değerlendirme — K5 renkleri + K15 cezalı puanlama + kaçırılan doğru.
       K18 'birebir' ile AYNI kurallar; ayrı bir puanlama gerçeği üretilmez.

       Eşlenmemiş sol öğe `ex-bosKaldi` (öğrenci boş bıraktı, cezasız).

       HİÇ ULAŞILMAYAN SAĞ ÖĞE NÖTR KALIR — işaretlenmez. Sahne öğrencinin
       NE YAPTIĞINI gösterir, doğru cevabı göstermez: dokunulmamış bir sağ
       öğeyi boyamak "doğrusu buydu" ipucu vermek olurdu. Doğru cevabın
       adresi geri bildirim panelidir (K15 · K20). */
    function eslesmeleriDegerlendir() {
      esleKilit = true;
      esleSecili = null;
      araclariGuncelle();
      var dogruSay = 0, yanlisSay = 0, eslenmemis = 0, maddeler = [];

      esleCiftler.forEach(function (c) {
        var secilen = esleBag[c.sol] || null, durum;
        var se = esleOge('sol', c.sol);
        if (se) { se.classList.add('ex-kilit'); se.classList.remove('ex-secili', 'ex-esli'); }
        if (!secilen)               { durum = 'bos';    eslenmemis++; se && se.classList.add('ex-bosKaldi'); }
        else if (secilen === c.sag) { durum = 'dogru';  dogruSay++;   se && se.classList.add('ex-dogru'); }
        else                        { durum = 'yanlis'; yanlisSay++;  se && se.classList.add('ex-yanlis'); }
        if (secilen) {
          var ge = esleOge('sag', secilen);
          if (ge) {
            ge.classList.add('ex-kilit');
            ge.classList.remove('ex-secili', 'ex-esli');
            ge.classList.add(secilen === c.sag ? 'ex-dogru' : 'ex-yanlis');
          }
        }
        maddeler.push({
          sol: c.sol, solMetin: c.solMetin === undefined ? c.sol : c.solMetin,
          secilen: secilen,
          secilenMetin: secilen === null ? null : esleSagMetin(secilen),
          dogruSag: c.sag, dogruMetin: c.sagMetin === undefined ? c.sag : c.sagMetin,
          durum: durum
        });
      });

      /* Dokunulmamış sağ öğeler yalnız KİLİTLENİR, boyanmaz — doğru cevap
         ifşa edilmez (bkz. yukarıdaki not). */
      Object.keys(esleEl.sag).forEach(function (gv) {
        var ge = esleEl.sag[gv];
        if (!ge) return;
        ge.classList.add('ex-kilit');
        ge.classList.remove('ex-secili', 'ex-esli');
      });

      esleCiz();
      return {
        skor: Math.max(0, dogruSay - yanlisSay), max: esleCiftler.length,
        /* `kacirilan` alanı BİLEREK YOK: eşleştirmede kaçırılan doğru diye bir
           görsel durum yok (K20) ve türetilmiş bir sayıyı API'de tutmak ölü
           kavramın geri gelmesinin en kolay yolu. İçerik gerekiyorsa
           `yanlisSay + eslenmemis` diye kendi hesaplar. */
        dogruSay: dogruSay, yanlisSay: yanlisSay, eslenmemis: eslenmemis,
        tamPuan: esleCiftler.length > 0 && dogruSay === esleCiftler.length,
        maddeler: maddeler
      };
    }

    function esleSagMetin(gv) {
      for (var i = 0; i < esleCiftler.length; i++)
        if (esleCiftler[i].sag === gv)
          return esleCiftler[i].sagMetin === undefined ? gv : esleCiftler[i].sagMetin;
      return gv;
    }

    /* CP "Çözümleri göster" → yalnız doğru bağlar, hepsi yeşil.
       K13'ün "tüm kutuları doldurur" kuralının eşleştirme karşılığı:
       gösterilen şey öğrencinin performansı değil, doğru cevabın kendisi. */
    function eslesmeleriCoz() {
      cozumGorunumu = true;
      esleKilit = true;
      esleSecili = null;
      araclariGuncelle();
      esleBag = {}; esleBagR = {};
      esleCiftler.forEach(function (c) { esleBag[c.sol] = c.sag; esleBagR[c.sag] = c.sol; });
      ['sol', 'sag'].forEach(function (yan) {
        Object.keys(esleEl[yan]).forEach(function (v) {
          var e = esleEl[yan][v];
          if (!e) return;
          e.classList.remove('ex-secili', 'ex-esli', 'ex-yanlis', 'ex-bosKaldi');
          e.classList.add('ex-kilit', 'ex-dogru');
        });
      });
      esleCiz();
    }

    function eslesmeleriSifirla() {
      if (!esleCiftler.length) return;
      esleKilit = false;
      esleBag = {}; esleBagR = {}; esleYigin = []; esleSecili = null;
      ['sol', 'sag'].forEach(function (yan) {
        Object.keys(esleEl[yan]).forEach(function (v) {
          var e = esleEl[yan][v];
          if (!e) return;
          e.classList.remove('ex-secili', 'ex-esli', 'ex-dogru', 'ex-yanlis',
                             'ex-bosKaldi', 'ex-kilit');
          e.setAttribute('aria-pressed', 'false');
        });
      });
      /* "Yeniden dene" → sıra yeniden karışır, yoksa ikinci deneme konum
         ezberiyle çözülür ve soru sorulmamış olur (K16 ile aynı gerekçe) */
      esleKaristir();
      esleCiz();
      esleKapiGuncelle();
    }

    /* Kap boyutu değişti → çizgiler yeniden ölçülüp çizilir.
       İçerik bunu `cp:resize` ve `fullscreen` olaylarında çağırır; `window`
       resize'a BAĞLANMAZ (PROTOKOL §2 · §6c).

       Not: fit `scale()` çizgileri öğelerle BİRLİKTE ölçeklediği için ölçek
       değişimi tek başına yeniden çizim gerektirmez — gereken tek durum
       yerleşimin değişmesi (metin sarması, sütun genişliği). Yine de ucuz bir
       işlem olduğu için ikisinde de çağrılıyor. */
    function esleYenidenCiz() {
      if (!esleCiftler.length) return;
      esleCiz();
    }

    function esleDurum() {
      return { bag: JSON.parse(JSON.stringify(esleBag)),
               secili: esleSecili ? { yan: esleSecili.yan, v: esleSecili.v } : null,
               yiginBoyu: esleYigin.length, kilit: esleKilit };
    }

    /* =================================================================
       ANLATIM MOTORU (.ex-adim) — K21

       Öğrencinin ÇÖZMEDİĞİ, İZLEDİĞİ desen. Bir çözüm adım adım açılır;
       her adımı öğrenci kendi tetikler. Külliyatta tek "öğret" deseni bu
       (no10); diğerlerinin hepsi "sına".

       NE KABUĞA AİT: adım akışı — ilerle, döngü, doğrudan adıma atlama,
       ilerleme göstergesi, ipucu metni, mod değiştirme, klavye erişimi.
       NE İÇERİĞE AİT: adımların KENDİSİ (HTML), puntosu, vurgu rengi,
       sığdırma (fit) — yani görünüm.

       Neden kabuk (tek paket istese bile): mekanizma hata yapmaya açık —
       off-by-one, göstergenin adımla senkronu, döngü sınırı, mod değişince
       sıfırlama. Bunu her içerikte yeniden yazmak K16'nın kaldırdığı
       `cizSiklar / secimYap / isaretle` üçlüsünün aynısı olur. Paket sayısı
       gerekçe değil; K17 de "dört paket istiyor" diye değil "aynı motor iki
       yerde yaşamasın" diye kabuğa alınmıştı.

       ADIMLAR PUANLANMAZ. Öğrenci izliyor, sınanmıyor: adım atlamak ceza,
       hepsini görmek puan getirmez. `complete()` yalnız sağdaki sorulardan
       gelir (K17).
       ================================================================= */
    var ADIM_MODLAR = [];          // [{ ad, etiket, adimlar:[html,...] }]
    var adimModIdx = 0, adimIdx = 0, adimOpt = {};

    function adimDizisi() {
      var m = ADIM_MODLAR[adimModIdx];
      return (m && m.adimlar) || [];
    }
    function adimSonMu() { return adimIdx >= adimDizisi().length - 1; }

    /* Gösterge noktaları ve mod düğmeleri KABUK tarafından kurulur — içerik
       yazmaz. K8 ikonu ve K20 çizgi katmanıyla aynı gerekçe: içeriğin yanlış
       yazabileceği bir şey kalmasın (nokta sayısı adım sayısıyla senkron
       olmak zorunda; elle yazılırsa ilk içerik değişikliğinde kayar). */
    function adimGostergeKur() {
      var g = q('#ex-adimGosterge');
      if (!g) return;
      g.textContent = '';
      var n = adimDizisi().length;
      for (var i = 0; i < n; i++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ex-adimNokta';
        b.setAttribute('data-i', String(i));
        b.setAttribute('aria-label', (i + 1) + '. adım');
        g.appendChild(b);
      }
      /* Tek dinleyici, kapta — n nokta için n dinleyici bağlamak yerine
         delegasyon. Nokta sayısı içerikle değişiyor; delegasyon yeniden
         kurulum gerektirmez. */
      bagla(g, 'click', function (ev) {
        var yol = (ev.composedPath && ev.composedPath()) || [ev.target];
        for (var k = 0; k < yol.length; k++) {
          var n2 = yol[k];
          if (n2 && n2.classList && n2.classList.contains('ex-adimNokta')) {
            adimGit(parseInt(n2.getAttribute('data-i'), 10));
            return;
          }
        }
      }, 'adimGosterge');
    }

    /* Mod seçici — TEK mod verilirse hiç gösterilmez.
       Gerekçe: her "adım adım göster" içeriği iki anlatım yolu yazmak zorunda
       kalmasın. İki mod özel bir durum değil, N=2. */
    function adimModKur() {
      var k = q('#ex-anlatimModu');
      if (!k) return;
      k.textContent = '';
      if (ADIM_MODLAR.length < 2) { k.classList.add('ex-gizli'); return; }
      k.classList.remove('ex-gizli');
      /* `role="group"` + `aria-pressed` — `tablist`/`tab` DEĞİL.
         Gerekçe: `role="tab"`ta yardımcı teknoloji OK TUŞUYLA sekme değişimi
         bekler, ama bu desende ok tuşları ADIMI ilerletiyor (K21). İki
         semantik çatışıyordu; ayrıca `aria-controls` / `tabpanel` yoktu, yani
         yarım bir ARIA deseniydi. Basma düğmesi grubu burada doğru model:
         iki düğme aynı içeriğin derinliğini seçiyor, ayrı paneller değil.
         (28 Temmuz · bağımsız denetim) */
      k.setAttribute('role', 'group');
      if (!k.getAttribute('aria-label'))
        k.setAttribute('aria-label', 'Anlatım derinliği');
      ADIM_MODLAR.forEach(function (m, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ex-anlatimModBtn' + (i === adimModIdx ? ' ex-akt' : '');
        b.setAttribute('data-mod', m.ad);
        b.setAttribute('aria-pressed', i === adimModIdx ? 'true' : 'false');
        b.textContent = m.etiket === undefined ? m.ad : m.etiket;
        k.appendChild(b);
      });
      bagla(k, 'click', function (ev) {
        var yol = (ev.composedPath && ev.composedPath()) || [ev.target];
        for (var j = 0; j < yol.length; j++) {
          var n3 = yol[j];
          if (n3 && n3.classList && n3.classList.contains('ex-anlatimModBtn')) {
            adimModSec(n3.getAttribute('data-mod'));
            return;
          }
        }
      }, 'adimMod');
    }

    function adimGoster() {
      var d = adimDizisi();
      var ifade = q('#ex-adim');
      if (ifade) ifade.innerHTML = d[adimIdx] === undefined ? '' : d[adimIdx];
      var g = q('#ex-adimGosterge');
      if (g) {
        Array.prototype.forEach.call(g.children, function (n4, i) {
          n4.classList.toggle('ex-akt', i <= adimIdx);
          n4.setAttribute('aria-current', i === adimIdx ? 'step' : 'false');
        });
      }
      var ip = q('#ex-adimIpucu');
      if (ip) ip.textContent = adimSonMu() ? METIN.adimBastan : METIN.adimSonraki;
      /* İçerik sığdırma/animasyon gibi GÖRÜNÜM işlerini burada yapar */
      if (adimOpt.degisti) adimOpt.degisti(adimIdx, adimDizisi().length);
    }

    /* Son adımdan sonra BAŞA döner — kaynak davranışı korunuyor.
       Gerekçe: öğrenci akışı ikinci kez izleyebilmeli ve bunun için sayfayı
       yenilemek zorunda kalmamalı. Puanlanmadığı için döngü bir istismar
       yolu da açmıyor. */
    function adimIlerle() {
      if (!adimDizisi().length) return;
      adimIdx = adimSonMu() ? 0 : adimIdx + 1;
      sesSec();
      adimGoster();
    }
    function adimGeri() {
      if (!adimDizisi().length) return;
      adimIdx = adimIdx <= 0 ? adimDizisi().length - 1 : adimIdx - 1;
      sesSec();
      adimGoster();
    }
    function adimGit(i) {
      var d = adimDizisi();
      /* `i < 0 || i >= d.length` guard'ı NaN'ı GEÇİRİR (ikisi de false).
         `adimGit` dışa açık bir API; bir kez NaN girdiğinde `adimIdx` NaN
         olur ve sahneye tıklamak bile kurtarmaz — sahne kalıcı olarak boş
         kalır. Sayı olup olmadığı önce denetlenir.
         (28 Temmuz · bağımsız denetim) */
      if (typeof i !== 'number' || !isFinite(i)) return;
      i = Math.floor(i);
      if (!d.length || i < 0 || i >= d.length) return;
      /* Aynı adıma tıklamak görsel bir değişiklik üretmiyor; ses de çalmaz
         (K12: ses eylemin KARŞILIK BULDUĞUNU duyurur, boş tıklamayı değil). */
      if (i === adimIdx) return;
      adimIdx = i;
      sesSec();
      adimGoster();
    }
    /* Mod değişince BAŞTAN başlar: iki anlatım yolunun adımları birbirine
       karşılık gelmiyor (özet 3 adım, ayrıntılı 5 adım olabilir), aynı
       indekste kalmak anlamsız bir yere düşürür. */
    function adimModSec(ad) {
      var i = -1;
      ADIM_MODLAR.forEach(function (m, k2) { if (m.ad === ad) i = k2; });
      if (i < 0 || i === adimModIdx) return;
      adimModIdx = i;
      adimIdx = 0;
      adimModKur();
      adimGostergeKur();
      adimGoster();
      if (adimOpt.modDegisti) adimOpt.modDegisti(ad);
    }

    /* İçeriğin çağırdığı tek kurulum.
         modlar : [{ ad, etiket, adimlar:[html,...] }]  — tek mod da olabilir
         opt11  : { degisti, modDegisti } */
    function adimlariKur(modlar, opt11) {
      adimOpt = opt11 || {};
      ADIM_MODLAR = (modlar || []).filter(function (m) {
        return m && m.adimlar && m.adimlar.length;
      });
      adimModIdx = 0; adimIdx = 0;
      if (!ADIM_MODLAR.length) return 0;

      /* Adım metni EKRAN OKUYUCUYA DUYURULUR.
         Sahnenin `aria-label`'ı erişilebilir adı devraldığı için adımın
         kendisi — yani pedagojik yükün tamamı — okunmuyordu; kullanıcı
         "Sonraki adımı görmek için dokun" duyup `2³ · 2⁵`'i hiç duymuyordu.
         `role="status"` + `aria-live="polite"` ile her adım değişimi
         duyurulur. (28 Temmuz · bağımsız denetim) */
      var ifadeEl = q('#ex-adim');
      if (ifadeEl) {
        if (!ifadeEl.getAttribute('role')) ifadeEl.setAttribute('role', 'status');
        ifadeEl.setAttribute('aria-live', 'polite');
      }

      var sahne = q('#ex-adimSahne');
      if (sahne) {
        sahne.setAttribute('tabindex', '0');
        if (!sahne.getAttribute('role')) sahne.setAttribute('role', 'button');
        /* Klavye yolu ARAYÜZDE duyurulur — K21 onu zorunlu kılıyor ama
           kullanıcı varlığını hiçbir yerden öğrenemiyordu. */
        if (!sahne.getAttribute('aria-label'))
          sahne.setAttribute('aria-label',
            'Sonraki adım. Dokunabilir ya da sağ ok tuşuna basabilirsiniz.');
        bagla(sahne, 'click', adimIlerle, 'adimTik');
        /* Klavye ZORUNLU — sahneye dokunmak keşfedilebilir ama erişilebilir
           değil. PROTOKOL §10'un şıksız desenlerdeki ok tuşu kuralıyla aynı
           ilke: etkileşim yalnız işaretleme aygıtına bağlı olamaz. */
        bagla(sahne, 'keydown', function (ev) {
          if (ev.key === 'ArrowRight' || ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault(); adimIlerle();
          } else if (ev.key === 'ArrowLeft') {
            ev.preventDefault(); adimGeri();
          }
        }, 'adimTus');
      }

      /* Test bunu buradan okur (PROTOKOL §10 ile aynı ilke) */
      if (el.app) el.app.__dlAdimlar = { modlar: ADIM_MODLAR };
      adimModKur();
      adimGostergeKur();
      adimGoster();
      return ADIM_MODLAR.length;
    }

    /* CP "Yeniden dene" → ilk mod, ilk adım */
    function adimlariSifirla() {
      if (!ADIM_MODLAR.length) return;
      adimModIdx = 0; adimIdx = 0;
      adimModKur();
      adimGostergeKur();
      adimGoster();
    }
    function adimDurum() {
      return { mod: (ADIM_MODLAR[adimModIdx] || {}).ad || null,
               modSayisi: ADIM_MODLAR.length,
               adim: adimIdx, adimSayisi: adimDizisi().length };
    }

    /* =================================================================
       ŞIK MOTORU (.ex-op) — K5 · K16
       Şık seçimi, karıştırma, işaretleme ve cezalı puanlama kabuğa aittir.
       Külliyatta bu mantık her içerikte yeniden yazılıyordu (cizSiklar /
       secimYap / isaretle üçlüsü) — metin girişinde olduğu gibi platforma
       alındı. İçerik yalnız soruyu, şıkları ve gerekçeleri verir.
       ================================================================= */
    var SIKLAR = null;        // [{ v, metin, dogru }]
    var sikEl = {};           // v → buton
    var SIK_COKLU = false;    // çoklu seçim mi (checkbox) yoksa tek mi (radio)
    var sikSecim = {};        // v → true
    var sikKilit = false;

    /* K41 · Kompakt seçeneklerde dengeli satır hesabı.
       CSS `auto-fit` kullanılmaz: 720px alana dört kolon sığdırıp altı öğeyi
       4+2 bırakıyordu. Önce kullanılabilir genişliğe sığan azami kolon bulunur;
       sonra en az satır sayısı korunarak satırlar arasındaki öğe farkı en
       fazla 1 olacak kolon sayısı seçilir. */
    var SIK_KOMPAKT_MIN = 150, SIK_KOMPAKT_GAP = 18, SIK_KOMPAKT_AZAMI = 4;
    function sikKompaktPlani(adet, genislik) {
      if (!adet) return { kolon: 1, satir: 0, dagilim: [] };
      genislik = Number(genislik) || 720;
      var sigan = Math.floor((genislik + SIK_KOMPAKT_GAP) /
        (SIK_KOMPAKT_MIN + SIK_KOMPAKT_GAP));
      var azami = Math.max(1, Math.min(SIK_KOMPAKT_AZAMI, sigan || 1));
      var satir = Math.ceil(adet / azami);
      var taban = Math.floor(adet / satir), fazla = adet % satir, dagilim = [];
      for (var i = 0; i < satir; i++) dagilim.push(taban + (i < fazla ? 1 : 0));
      return { kolon: Math.max.apply(Math, dagilim), satir: satir, dagilim: dagilim };
    }
    function sikKompaktUygula(kap, adet, genislik) {
      var plan = sikKompaktPlani(adet, genislik);
      kap.style.setProperty('--dl-secenek-kompakt-kolon', String(plan.kolon));
      kap.setAttribute('data-dl-kompakt-dagilim', plan.dagilim.join('+'));
      var satir = 1, sutun = 1, sinir = plan.dagilim[0] || 0;
      Array.prototype.forEach.call(kap.children, function (op, indeks) {
        while (indeks >= sinir && satir < plan.satir) {
          satir++; sutun = 1; sinir += plan.dagilim[satir - 1];
        }
        op.style.gridRow = String(satir);
        op.style.gridColumn = String(sutun++);
      });
    }
    function sikKompaktYerlesimi(kap, adet) {
      if (!kap || !kap.classList.contains('ex-secenek-kompakt')) return;
      sikKompaktUygula(kap, adet, kap.clientWidth || 720);
      if (typeof window.ResizeObserver === 'function') {
        if (kap.__dlKompaktRO) kap.__dlKompaktRO.disconnect();
        kap.__dlKompaktRO = new window.ResizeObserver(function (girdiler) {
          var genislik = girdiler[0] && girdiler[0].contentRect.width;
          if (genislik) sikKompaktUygula(kap, adet, genislik);
        });
        kap.__dlKompaktRO.observe(kap);
      }
    }

    function sikSecilenler() {
      return Object.keys(sikSecim).filter(function (v) { return sikSecim[v]; });
    }
    function sikSeciliVar() { return sikSecilenler().length > 0; }

    /* İşaret kutusu: çoklu seçimde KARE (tik), tek seçimde DAİRE (nokta).
       Öğrenci "birden çok işaretleyebilir miyim?" sorusunu şeklinden anlamalı;
       yalnız metinle söylemek yetmiyor. */
    function sikIsaret(coklu) {
      var d = document.createElement('span');
      d.className = 'ex-opIsaret' + (coklu ? ' ex-kare' : '');
      d.setAttribute('aria-hidden', 'true');
      return d;
    }

    /* Fisher-Yates. Şık sırası HER AÇILIŞTA karışır — konum ezberi kurulmasın
       ve "hep ikinci şık doğru" kalıbı oluşmasın. */
    function sikKaristir(dizi) {
      var a = dizi.slice(), i, j, t;
      for (i = a.length - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }

    /* İçeriğin çağırdığı tek kurulum.
         siklar : [{ v:'36', metin:'36', dogru:true }, …]
         opt6   : { coklu, karistir, degisti, kap }
       `kap` verilmezse #ex-secenek kullanılır. */
    function siklariKur(siklar, opt6) {
      opt6 = opt6 || {};
      var kap = opt6.kap || q('#ex-secenek');
      if (!kap) return 0;
      SIK_COKLU = !!opt6.coklu;
      sikSecim = {}; sikEl = {}; sikKilit = false;

      SIKLAR = (opt6.karistir === false) ? siklar.slice() : sikKaristir(siklar);
      kap.innerHTML = '';
      kap.setAttribute('role', SIK_COKLU ? 'group' : 'radiogroup');

      SIKLAR.forEach(function (s) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ex-op ex-op-isaretli';   // işaretli şık: sola dayalı hizalama
        b.dataset.v = s.v;
        b.setAttribute('role', SIK_COKLU ? 'checkbox' : 'radio');
        b.setAttribute('aria-checked', 'false');
        b.appendChild(sikIsaret(SIK_COKLU));
        var m = document.createElement('span');
        m.className = 'ex-opMetin';
        /* Şık metni HTML alabilir (LaTeX, .ex-bol-yok) — içerik sorumlu */
        m.innerHTML = s.metin === undefined ? s.v : s.metin;
        b.appendChild(m);
        kap.appendChild(b);
        sikEl[s.v] = b;

        bagla(b, 'click', function () {
          if (sikKilit) return;
          if (SIK_COKLU) {
            sikSecim[s.v] = !sikSecim[s.v];
          } else {
            sikSecim = {}; sikSecim[s.v] = true;
          }
          sikCiz();
          if (!opt6.kapiKapali) { if (sikSeciliVar()) butonGoster(); else butonGizle(); }
          if (opt6.degisti) opt6.degisti(sikSecilenler());
        }, 'sik');
      });

      sikKompaktYerlesimi(kap, SIKLAR.length);

      /* Şıkların A/B/C harfi YOKTUR — harf, karıştırmayla birlikte anlamsız
         hâle gelir ve "cevap C" gibi ezber üretir. */
      if (el.app) el.app.__dlSiklar = SIKLAR;
      sikCiz();
      return SIKLAR.length;
    }

    function sikCiz() {
      SIKLAR.forEach(function (s) {
        var b = sikEl[s.v], secili = !!sikSecim[s.v];
        b.classList.toggle('ex-secili', secili && !sikKilit);
        b.setAttribute('aria-checked', secili ? 'true' : 'false');
      });
    }

    /* Değerlendirme — K5 renk sözleşmesi + K15 cezalı puanlama.
       KAÇIRILAN DOĞRU: işaretlenmemiş doğru şık kesikli yeşille açığa çıkar.
       Puan düşürmez (işaretlenmemiş = boş bırakılmış, K15 ile aynı ilke) ama
       öğrenci neyi kaçırdığını görmeli. */
    function siklariDegerlendir() {
      sikKilit = true;
      var dogruSay = 0, yanlisSay = 0, kacirilan = 0, maddeler = [];
      SIKLAR.forEach(function (s) {
        var b = sikEl[s.v], secili = !!sikSecim[s.v], durum;
        b.disabled = true;
        b.classList.add('ex-kilit');
        b.classList.remove('ex-secili');
        if (secili && s.dogru)        { durum = 'dogru';     dogruSay++;  b.classList.add('ex-dogru'); }
        else if (secili && !s.dogru)  { durum = 'yanlis';    yanlisSay++; b.classList.add('ex-yanlis', 'ex-titre'); }
        else if (!secili && s.dogru)  { durum = 'kacirilan'; kacirilan++; b.classList.add('ex-kacirilan'); }
        else                          { durum = 'bos'; }      // boş bırakılan çeldirici — boyanmaz
        maddeler.push({ v: s.v, metin: s.metin === undefined ? s.v : s.metin,
                        dogru: !!s.dogru, secili: secili, durum: durum });
      });
      var max = SIKLAR.filter(function (s) { return s.dogru; }).length;
      return {
        skor: Math.max(0, dogruSay - yanlisSay), max: max,
        dogruSay: dogruSay, yanlisSay: yanlisSay, kacirilan: kacirilan,
        tamPuan: max > 0 && dogruSay === max && yanlisSay === 0,
        maddeler: maddeler
      };
    }

    /* CP "Çözümleri göster" → YALNIZCA doğru şıklar yeşil (K5 §4).
       Öğrencinin yanlışı boyanmaz; gösterilen şey doğru cevaptır. */
    function siklariCoz() {
      cozumGorunumu = true;
      sikKilit = true;
      SIKLAR.forEach(function (s) {
        var b = sikEl[s.v];
        b.classList.remove('ex-secili', 'ex-yanlis', 'ex-titre', 'ex-kacirilan');
        if (s.dogru) b.classList.add('ex-dogru');
        b.disabled = true;
        b.classList.add('ex-kilit');
      });
    }
    function siklariSifirla() {
      if (!SIKLAR) return;
      sikKilit = false; sikSecim = {};
      SIKLAR.forEach(function (s) {
        var b = sikEl[s.v];
        b.disabled = false;
        b.classList.remove('ex-secili', 'ex-dogru', 'ex-yanlis', 'ex-titre',
                           'ex-kacirilan', 'ex-kilit');
        b.setAttribute('aria-checked', 'false');
      });
    }
    function siklariYukle(secim, kilit) {
      siklariSifirla();
      (Array.isArray(secim) ? secim : []).forEach(function (v) {
        if (Object.prototype.hasOwnProperty.call(sikEl, v) &&
            (SIK_COKLU || !sikSecilenler().length)) sikSecim[v] = true;
      });
      sikCiz();
      if (kilit) { var r = siklariDegerlendir(); butonGizle(); return r; }
      else if (sikSeciliVar()) butonGoster(); else butonGizle();
    }
    function isaretleriYukle(secim, kilit) {
      isaretleriSifirla();
      (Array.isArray(secim) ? secim : []).forEach(function (v) {
        if (Object.prototype.hasOwnProperty.call(isaretEl,v)) isaretSecim[v] = true;
      });
      isaretYigin = isaretSecilenler();
      isaretCiz(); isaretKapiGuncelle();
      if (kilit) { var r = isaretleriDegerlendir(); butonGizle(); return r; }
    }
    function eslesmeleriYukle(bag, kilit) {
      eslesmeleriSifirla();
      Object.keys(bag || {}).forEach(function (v) {
        var g = bag[v];
        if (Object.prototype.hasOwnProperty.call(esleEl.sol,v) &&
            Object.prototype.hasOwnProperty.call(esleEl.sag,g) && !esleBagR[g]) {
          esleBag[v] = g; esleBagR[g] = v;
          esleYigin.push({tip:'kur',sol:v,sag:g,cozulen:[]});
        }
      });
      esleCiz(); esleKapiGuncelle();
      if (kilit) { var r = eslesmeleriDegerlendir(); butonGizle(); return r; }
    }
    function yuvalariYukle(kayit, kilit) {
      yuvalariSifirla();
      Object.keys(kayit || {}).forEach(function (v) {
        var y = kayit[v];
        if (Object.prototype.hasOwnProperty.call(ogeEl,v) &&
            Object.prototype.hasOwnProperty.call(yuvaEl,y) &&
            (YUVA_TIP === 'kume' || !yuvadakiOgeler(y).length)) {
          yerlesim[v] = y;
          yuvaYigin.push({oge:v,oncekiYuva:null,takas:null,takasOnceki:null});
        }
      });
      yuvaCiz(); yuvaKapiGuncelle();
      if (kilit) { var r = yuvalariDegerlendir(); butonGizle(); return r; }
    }
    /* Normalize the application's actual answer, not only its displayed selection.
       Invalid/unknown answers cannot fabricate a completed lock. No host events. */
    function cevapDurumunuDogrula(state, tip) {
      var key = tip === 'esle' ? 'bag' : tip === 'yuva' ? 'yerlesim' : 'secim';
      var cevap = state[key], valid = true, yukle;
      if (tip === 'sik' || tip === 'isaret') {
        var known = tip === 'sik' ? sikEl : isaretEl;
        valid = Array.isArray(cevap) && cevap.every(function(v,i) {
          return (typeof v === 'string' || typeof v === 'number') &&
            Object.prototype.hasOwnProperty.call(known,v) && cevap.indexOf(v) === i;
        });
        if (tip === 'sik' && !SIK_COKLU && valid && cevap.length > 1) valid = false;
        yukle = tip === 'sik' ? siklariYukle : isaretleriYukle;
      } else {
        valid = !!cevap && typeof cevap === 'object' && !Array.isArray(cevap);
        var kullanilan = [];
        if (valid) valid = Object.keys(cevap).every(function(v) {
          var g=cevap[v], sol=tip==='esle'?esleEl.sol:ogeEl, sag=tip==='esle'?esleEl.sag:yuvaEl;
          if ((typeof g!=='string' && typeof g!=='number') ||
              !Object.prototype.hasOwnProperty.call(sol,v) || !Object.prototype.hasOwnProperty.call(sag,g)) return false;
          if ((tip==='esle' || YUVA_TIP!=='kume') && kullanilan.indexOf(String(g))>=0) return false;
          kullanilan.push(String(g)); return true;
        });
        yukle = tip === 'esle' ? eslesmeleriYukle : yuvalariYukle;
      }
      if (!valid) {
        state[key] = tip==='sik' || tip==='isaret' ? [] : {};
        state.kontrolEdildi=false;
      }
      var kilit = state.kontrolEdildi === true;
      var r = yukle(state[key], kilit);
      state.completed = kilit;
      state.score = r ? r.skor : 0;
      state.dogru = r ? r.tamPuan : false;
      if (r) state.max = r.max;
      // Kaydedilmiş sonuç boş ve yeniden cevaplanabilir bir ekran olamaz.
      // Yalnız görünüm: puan/complete yeniden bildirilmez.
      if (kilit && r) sonucGoster(r.skor, r.max, { basarili: r.tamPuan, sahne: false, gecikme: 0 });
      return state;
    }
    function siklariAl() { return SIKLAR ? SIKLAR.slice() : []; }

    /* =================================================================
       METİN GİRİŞİ (.ex-bos) — K13 · K14 · K15
       Öğrencinin YAZARAK cevapladığı desenler. İçerik yalnız boşluk
       kaydını verir (cevaplar + gerekçe); normalize, tolerans, puanlama,
       durum sınıfları ve geri bildirim maddeleri kabuğa aittir.
       ================================================================= */
    var BOSLUKLAR = null;      // { id: { cevap:[...], aciklama, etiket } }
    var BOS_SIRA  = [];        // DOM sırası — geri bildirim bu sırayı izler
    var bosEl     = {};        // id → input
    var BOS_MIN_CH = 3;

    /* --- normalize (K14): büyük/küçük, noktalama, fazla boşluk yok sayılır.
       toLocaleLowerCase('tr') şart — 'I'→'ı', 'İ'→'i' doğru çalışsın. --- */
    function bosNorm(s) {
      var metin = (s == null ? '' : ('' + s)).toLocaleLowerCase('tr');
      var sayiVar = /[0-9]/.test(metin);
      return metin.replace(/[−﹣－]/g, '-')
        .replace(/[.,;:!?'"’“”()\[\]\/\\_]/g, ' ')
        .replace(/-/g, sayiVar ? '-' : ' ')
        .replace(/\s+/g, ' ').trim();
    }
    /* Türkçe işaret katlama: ç→c ğ→g ı→i î→i ö→o ş→s ü→u û→u â→a
       Klavyesinde Türkçe düzen olmayan öğrenci "buyuk", "ogrenci", "sarki"
       yazar. Levenshtein bunu kurtarmaz: "büyük" → "buyuk" İKİ fark, 5 harflik
       kelimenin toleransı ise 1. Katlama olmadan doğru bilen öğrenci puan
       kaybeder. Yazım/imla ölçen boşluklarda `yazimSert:true` ile kapatılır. */
    function bosKatla(s) {
      return ('' + s)
        .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/î/g, 'i')
        .replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/û/g, 'u')
        .replace(/â/g, 'a');
    }
    function bosLev(a, b) {
      var m = a.length, n = b.length, i, j;
      if (!m) return n;
      if (!n) return m;
      var d = [];
      for (i = 0; i <= m; i++) d[i] = [i];
      for (j = 0; j <= n; j++) d[0][j] = j;
      for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1,
                           d[i - 1][j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
      }
      return d[m][n];
    }
    /* K14 tolerans: <3 → 0 · 3–9 → 1 · >9 → 2 */
    function bosTolerans(uzunluk) { return uzunluk < 3 ? 0 : (uzunluk <= 9 ? 1 : 2); }
    /* Tolerans YALNIZCA rakam içermeyen cevaplara uygulanır.
       Orijinal uygulama "harf içeriyorsa tolerans ver" diyordu; '3 kg' hem harf
       hem rakam içerdiği için tolerans alıyor ve '8 kg' doğru sayılabiliyordu.
       Kural ters çevrildi: cevapta tek rakam varsa tolerans SIFIR.

       İKİ TARAF DA denetlenir. Yalnız kanonik cevaba bakmak yetmiyordu:
       kanonik 'Masum' (rakamsız → tolerans 1) iken öğrenci 'Mas9m' yazarsa
       Levenshtein 1 çıkıyor ve rakam içeren bir girdi doğru sayılıyordu. */
    function bosToleransliMi(kanonik, girilen) {
      return !/[0-9]/.test(kanonik) && !/[0-9]/.test(girilen);
    }

    /* Girilen değer kabul edilen cevaplardan birine uyuyor mu?
       Dönüş: eşleşen KANONİK OLMAYAN varyantın kendisi (yazımı göstermek için),
       eşleşme yoksa null. Önce tam eşleşme taranır, sonra tolerans. */
    function bosEsle(cevaplar, girilen, sert, toleransAcik) {
      cevaplar = cevaplar || [];
      var kat = function (s) { return sert ? bosNorm(s) : bosKatla(bosNorm(s)); };
      var d = kat(girilen), i;
      if (bosNorm(girilen) === '') return null;
      for (i = 0; i < cevaplar.length; i++) if (kat(cevaplar[i]) === d) return cevaplar[i];
      if (toleransAcik === false) return null;
      for (i = 0; i < cevaplar.length; i++) {
        var c = kat(cevaplar[i]);
        if (!bosToleransliMi(c, d)) continue;
        var tol = bosTolerans(c.length);
        if (tol > 0 && bosLev(c, d) <= tol) return cevaplar[i];
      }
      return null;
    }

    /* Genişlik `ch` ile (K13). Piksel ölçümü fit scale() altında bozulur ve
       jsdom'da layout olmadığı için 0 döner → test hiçbir şey doğrulayamaz. */
    function bosGenislet(inp) {
      var n = (inp.value || '').length;
      inp.style.width = Math.max(BOS_MIN_CH, n + 1) + 'ch';
    }
    function bosDoluMu() {
      for (var i = 0; i < BOS_SIRA.length; i++) {
        if ((bosEl[BOS_SIRA[i]].value || '').trim() !== '') return true;
      }
      return false;
    }

    /* İçeriğin çağırdığı tek kurulum.
         kayit : { b1: { cevap:['540'], aciklama:'…', etiket:'1. boşluk' }, … }
         opt4  : { degisti, enter, minCh, kapiKapali }
       Kontrol Et kapısı (en az 1 kutu dolunca buton belirir) kabuk tarafından
       yönetilir — her metin içeriğinde tekrar eden davranış. opt4.kapiKapali
       ile içerik devralabilir. */
    /* TELEFON KLAVYESİ — kabul edilen cevaplardan ÇIKARILIR (K13).

       Kural bilerek DAR: yalnız bütün kabul edilen cevaplar düz sayıysa sayı
       klavyesi açılır. Gerekçe iOS'un `inputmode` davranışı:
         · `numeric` → yalnız rakam tuşları; `/`, `x`, boşluk YAZILAMAZ
         · `decimal` → rakam + ondalık ayırıcı
       Yani `1/2`, `2x`, `3 kg` gibi cevaplarda sayı klavyesi öğrenciyi
       CEVABI YAZAMAZ hâle getirir — sessiz bir çıkmaz sokak. Bu yüzden onlar
       `text`e düşüyor.

       İçerik gerekirse kayıt bazında ezebilir: `{ cevap:[…], klavye:'text' }`.
       Otomatik çıkarım bir kolaylık, dayatma değil. */

    /* K47 — ortak matematik girişi. Yalnız opt-in: eski içerik aynı kalır.
       Taslak panelde yaşar, yalnız Tamam input/state bildirir. Cevap doğruluğu
       K14'te kalır. Gösterimler cevaplardan türetilmez (ipucu sızdırmaz). */
    var eskiMatPanel=q('.dl-mat-panel');
    if(eskiMatPanel) eskiMatPanel.remove();
    if(el.app) el.app.classList.remove('dl-mat-acik');
    var matPanel = null, matAktif = null, matTur = '', matAlan = '', matTaslak = {};
    var matAlanlar = {
      sayi: ['sayi'], kesir: ['pay', 'payda'], tamSayili: ['tam', 'pay', 'payda'],
      uslu: ['taban', 'us'], kesirUslu: ['pay', 'payda', 'us']
    };
    var matAdlar = { sayi:'Sayı', kesir:'Kesir', tamSayili:'Tam sayılı kesir', uslu:'Üslü ifade', kesirUslu:'Kesirli tabanın üssü',
      pay:'Pay', payda:'Payda', tam:'Tam kısım', taban:'Taban', us:'Üs' };
    function matAyar(k) {
      if (!k || !k.matematik) return null;
      var c = k.matematik, ts = c.turler;
      if (!Array.isArray(ts) || !ts.length || ts.some(function(t){return !matAlanlar[t];}) ||
          ts.some(function(t,i){return ts.indexOf(t)!==i;})) throw new Error('K47: geçerli, benzersiz matematik.turler gerekli');
      return c;
    }
    function matYeni(t) { var d={}; matAlanlar[t].forEach(function(a){d[a]='';}); return d; }
    function matOku(v, ts) {
      var t, d, m; v=String(v||'').trim().replace(/−/g,'-');
      for(var i=0;i<ts.length;i++) {
        t=ts[i]; d=matYeni(t);
        if(t==='sayi' && /^-?\d+(?:[.,]\d+)?$/.test(v)) {d.sayi=v.replace('.',',');return {t:t,d:d};}
        if(t==='kesir' && (m=v.match(/^(-?\d+)\/(\d+)$/))) {d.pay=m[1];d.payda=m[2];return {t:t,d:d};}
        if(t==='tamSayili' && (m=v.match(/^(-?\d+) (\d+)\/(\d+)$/))) {d.tam=m[1];d.pay=m[2];d.payda=m[3];return {t:t,d:d};}
        if(t==='uslu' && (m=v.match(/^(-?\d+(?:[.,]\d+)?)\^(-?\d+)$/))) {d.taban=m[1].replace('.',',');d.us=m[2];return {t:t,d:d};}
        if(t==='kesirUslu' && (m=v.match(/^\((-?\d+)\/(\d+)\)\^(-?\d+)$/))) {d.pay=m[1];d.payda=m[2];d.us=m[3];return {t:t,d:d};}
      }
      return null;
    }
    function matMetin(t,d) {
      if(t==='sayi') return d.sayi;
      if(t==='kesir') return d.pay+'/'+d.payda;
      if(t==='tamSayili') return d.tam+' '+d.pay+'/'+d.payda;
      if(t==='uslu') return d.taban+'^'+d.us;
      return '('+d.pay+'/'+d.payda+')^'+d.us;
    }
    function matIzin(a, ne) {
      var c=matAktif.ayar, v=c[ne];
      if(ne==='ondalik' && a!=='sayi' && a!=='taban') return false;
      if(ne==='eksi' && (a==='payda' || (matTur==='tamSayili' && a==='pay'))) return false;
      return v===true || (Array.isArray(v) && v.indexOf(a)!==-1);
    }
    function matHata(s) { if(matPanel) matPanel.querySelector('.dl-mat-hata').textContent=s; }
    function matKapat(odak) {
      var eski=matAktif;
      if(matPanel) matPanel.hidden=true;
      if(el.app) el.app.classList.remove('dl-mat-acik');
      matAktif=null; matTaslak={};
      if(eski) {eski.inp.setAttribute('aria-expanded','false');if(odak && eski.inp.isConnected) eski.inp.focus();}
    }
    function matKilitli() {return !matAktif || matAktif.inp.__dlMatematikKilit || matAktif.inp.disabled;}
    function matTamam() {
      if(matKilitli()) {matKapat(false);return false;}
      var d=matTaslak[matTur], as=matAlanlar[matTur], bos=as.every(function(a){return d[a]==='';});
      if(!bos) {
        for(var i=0;i<as.length;i++) {
          var a=as[i], re=matIzin(a,'ondalik') ? /^-?\d+(?:,\d+)?$/ : /^-?\d+$/;
          if(!re.test(d[a]) || (d[a][0]==='-' && !matIzin(a,'eksi'))) {matHata('İfadeyi tamamlayınız. '+matAdlar[a]+' alanını kontrol ediniz.');return false;}
        }
        if(d.payda && /^0+$/.test(d.payda)) {matHata('Payda sıfır olamaz.');return false;}
      }
      var inp=matAktif.inp, v=bos?'':matMetin(matTur,d), fark=inp.value!==v;
      inp.value=v; matKapat(true);
      if(fark) inp.dispatchEvent(new Event('input',{bubbles:true}));
      return true;
    }
    function matTus(v) {
      if(matKilitli()) {matKapat(false);return;}
      var d=matTaslak[matTur], s=d[matAlan];
      if(v==='sil') d[matAlan]=s.slice(0,-1);
      else if(v==='temizle') matTaslak[matTur]=matYeni(matTur);
      else if(v==='-' && matIzin(matAlan,'eksi')) d[matAlan]=s[0]==='-'?s.slice(1):'-'+s;
      else if(v===',' && matIzin(matAlan,'ondalik') && s.indexOf(',')<0) d[matAlan]=(s===''?'0':s==='-'?'-0':s)+',';
      else if(/^\d$/.test(v) && s.replace(/[-,]/g,'').length<12) d[matAlan]+=v;
      matCiz(false); matHata('');
    }
    function matDugme(metin, cl, fn) {
      var b=document.createElement('button'); b.type='button';b.className=cl||'';b.textContent=metin;
      b.addEventListener('click',fn);return b;
    }
    function matCiz(odak) {
      if(!matPanel || !matAktif) return;
      var alan=matPanel.querySelector('.dl-mat-ifade');
      var fieldFocused=alan.contains(ROOT.activeElement);
      alan.innerHTML='';
      var d=matTaslak[matTur], btns={};
      matAlanlar[matTur].forEach(function(a){
        var b=matDugme(d[a]||'?', 'dl-mat-alan', function(){matAlan=a;matCiz(true);});
        b.addEventListener('focus',function(){if(matAlan!==a){matAlan=a;matCiz(true);}});
        b.dataset.alan=a;b.setAttribute('aria-label',matAdlar[a]+': '+(d[a]||'boş'));
        b.setAttribute('aria-pressed',a===matAlan?'true':'false');btns[a]=b;
      });
      function kesir() {var f=document.createElement('span');f.className='dl-mat-kesir';f.appendChild(btns.pay);f.appendChild(btns.payda);return f;}
      if(matTur==='sayi') alan.appendChild(btns.sayi);
      if(matTur==='tamSayili') alan.appendChild(btns.tam);
      if(matTur==='kesir'||matTur==='tamSayili') alan.appendChild(kesir());
      if(matTur==='uslu') alan.appendChild(btns.taban);
      if(matTur==='kesirUslu') {alan.appendChild(document.createTextNode('('));alan.appendChild(kesir());alan.appendChild(document.createTextNode(')'));}
      if(btns.us) {btns.us.classList.add('dl-mat-us');alan.appendChild(btns.us);}
      matPanel.querySelector('.dl-mat-aktif').textContent=matAdlar[matAlan]+' alanına yazıyorsunuz';
      matPanel.querySelector('[data-tus="-"]').hidden=!matIzin(matAlan,'eksi');
      matPanel.querySelector('[data-tus=","]').hidden=!matIzin(matAlan,'ondalik');
      Array.prototype.forEach.call(matPanel.querySelectorAll('[data-tur]'),function(b){b.setAttribute('aria-pressed',b.dataset.tur===matTur?'true':'false');});
      if(odak || fieldFocused) btns[matAlan].focus();
    }
    function matAc(inp,ayar) {
      if(inp.__dlMatematikKilit || inp.disabled) return false;
      matKapat(false);matAktif={inp:inp,ayar:ayar};
      var parsed=matOku(inp.value,ayar.turler);
      matTur=parsed?parsed.t:ayar.turler[0];matTaslak[matTur]=parsed?parsed.d:matYeni(matTur);matAlan=matAlanlar[matTur][0];
      if(!matPanel) {
        matPanel=document.createElement('section');matPanel.className='dl-mat-panel';
        matPanel.setAttribute('role','dialog');matPanel.setAttribute('aria-label','Matematik giriş paneli');
        matPanel.innerHTML='<div class="dl-mat-baslik"><strong>Matematik girişi</strong></div><div class="dl-mat-turler"></div><div class="dl-mat-ifade"></div><div class="dl-mat-aktif" aria-live="polite"></div><div class="dl-mat-tuslar"></div><div class="dl-mat-hata" role="status"></div><div class="dl-mat-islemler"></div>';
        matPanel.querySelector('.dl-mat-baslik').appendChild(matDugme('Kapat','',function(){matKapat(true);}));
        var pad=matPanel.querySelector('.dl-mat-tuslar');
        ['7','8','9','4','5','6','1','2','3','-','0',','].forEach(function(v){var b=matDugme(v,'',function(){matTus(v);});b.dataset.tus=v;pad.appendChild(b);});
        var acts=matPanel.querySelector('.dl-mat-islemler');
        acts.appendChild(matDugme('Sil','',function(){matTus('sil');}));
        acts.appendChild(matDugme('Temizle','',function(){matTus('temizle');}));
        acts.appendChild(matDugme('Tamam','dl-mat-tamam',matTamam));
        matPanel.addEventListener('keydown',function(e){
          if(e.key==='Escape'){e.preventDefault();e.stopPropagation();matKapat(true);return;}
          if(e.key==='Enter' && e.target.classList.contains('dl-mat-alan')) {e.preventDefault();e.stopPropagation();matTamam();return;}
          var k=e.key==='.'?',':e.key;
          if(/^\d$/.test(k)||k==='-'||k===','||k==='Backspace'||k==='Delete') {e.preventDefault();e.stopPropagation();matTus(k==='Backspace'?'sil':k==='Delete'?'temizle':k);}
        });
        el.app.appendChild(matPanel);
      }
      matPanel.hidden=false;el.app.classList.add('dl-mat-acik');inp.setAttribute('aria-expanded','true');
      var ts=matPanel.querySelector('.dl-mat-turler');ts.innerHTML='';ts.style.display=ayar.turler.length===1?'none':'';
      ayar.turler.forEach(function(t){var b=matDugme(matAdlar[t],'',function(){matTur=t;matAlan=matAlanlar[t][0];if(!matTaslak[t])matTaslak[t]=matYeni(t);matCiz(true);matHata('');});b.dataset.tur=t;ts.appendChild(b);});
      matCiz(true);matHata(inp.value && !parsed?'Mevcut cevap bu gösterimle okunamadı. Kapat ile cevabı koruyabilir veya yeniden yazabilirsiniz.':'');
      if(inp.scrollIntoView) inp.scrollIntoView({block:'nearest',inline:'nearest'});
      return true;
    }
    function matBagla(inp,ayar) {
      inp.__dlMatematikKilit=false;inp.readOnly=true;inp.setAttribute('inputmode','none');
      inp.setAttribute('aria-haspopup','dialog');inp.setAttribute('aria-expanded','false');
      bagla(inp,'click',function(){matAc(inp,ayar);},'mat-ac');
      bagla(inp,'keydown',function(e){if(inp.__dlMatematikKilit)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();matAc(inp,ayar);}},'mat-tus');
    }

    function bosKlavye(k) {
      if (!k) return 'text';
      if (k.klavye) return k.klavye;                       /* içeriğin ezmesi */
      var cevaplar = [].concat(k.cevap === undefined ? [] : k.cevap);
      if (!cevaplar.length) return 'text';
      var tamsayi = true, ondalik = true;
      cevaplar.forEach(function (c) {
        var t = String(c).trim();
        if (!/^-?\d+$/.test(t)) tamsayi = false;
        if (!/^-?\d+([.,]\d+)?$/.test(t)) ondalik = false;
      });
      if (tamsayi) return 'numeric';
      if (ondalik) return 'decimal';
      return 'text';
    }

    function bosluklariKur(kayit, opt4) {
      opt4 = opt4 || {};
      BOSLUKLAR = kayit || {};
      if (typeof opt4.minCh === 'number' && opt4.minCh > 0) BOS_MIN_CH = opt4.minCh;
      BOS_SIRA = []; bosEl = {};

      var liste = ROOT.querySelectorAll('input.ex-bos');
      Array.prototype.forEach.call(liste, function (inp) {
        var id = inp.dataset ? inp.dataset.id : inp.getAttribute('data-id');
        if (!id || !BOSLUKLAR[id]) return;         // kayıtta yoksa kabuk dokunmaz
        BOS_SIRA.push(id); bosEl[id] = inp;
        if (!inp.getAttribute('placeholder')) inp.setAttribute('placeholder', '?');
        inp.setAttribute('autocomplete', 'off');
        inp.setAttribute('spellcheck', 'false');
        /* TELEFON KLAVYESİNİ KABUK SEÇER — içeriğin hatırlamasına bırakılmaz.
           `06-esitlikte-bilinmeyen` bunu HTML'e elle yazmıştı; unutan içerikte
           öğrenci telefonda sayı cevabı için harf klavyesi görüyor (disiplin
           4.3: tekrar eden davranış platforma ait). */
        var matConfig=matAyar(BOSLUKLAR[id]);
        if(matConfig) matBagla(inp,matConfig);
        else inp.setAttribute('inputmode', bosKlavye(BOSLUKLAR[id]));
        bosGenislet(inp);

        bagla(inp, 'input', function () {
          /* Kontrol sonrası işaretler duruyorsa temizle: öğrenci yazmaya
             devam ediyorsa gösterilen hüküm artık geçmiş denemeye ait. */
          inp.classList.remove('ex-dogru', 'ex-yanlis', 'ex-bosKaldi', 'ex-cevrildi');
          var dolu = (inp.value || '').trim() !== '';
          if (dolu) inp.classList.add('ex-dolu'); else inp.classList.remove('ex-dolu');
          bosGenislet(inp);
          if (!opt4.kapiKapali) { if (bosDoluMu()) butonGoster(); else butonGizle(); }
          if (opt4.degisti) opt4.degisti(id, inp.value);
        }, 'girdi');
        /* Enter ile kontrol ZORUNLU (PROTOKOL §10 · erişilebilirlik) */
        bagla(inp, 'keydown', function (e) {
          if (matConfig || e.key !== 'Enter') return;
          e.preventDefault();
          if (opt4.enter && bosDoluMu()) opt4.enter();
        }, 'tus');
      });

      /* METİN GİRİŞİ YALNIZ tekSeferlik moddadır — K13.
         `sinirsiz` ile birleştirilirse iki kural birden kırılır: değerlendirme
         kutuları kilitler (öğrenci ikinci denemeyi yapamaz) ve kırmızı basar
         (K3: sınırsız modda kırmızı yoktur). Sessizce yanlış çalışmasındansa
         yüksek sesle uyarsın. */
      if (MOD === 'sinirsiz' && BOS_SIRA.length && typeof console !== 'undefined') {
        console.warn('[dl-kabuk] Metin girişi (.ex-bos) yalnız mod:"tekSeferlik" ' +
          'ile desteklenir. mod:"sinirsiz" ile kutular kilitlenir ve K3 (kırmızı yok) ihlal edilir.');
      }

      /* Test bu kaydı buradan okur — DOM'a attribute olarak YAZILMAZ, cevap
         HTML kaynağında görünmesin (PROTOKOL §10 metin girişi sözleşmesi). */
      if (el.app) el.app.__dlBosluklar = BOSLUKLAR;
      return BOS_SIRA.length;
    }

    /* ---------- FLIP (K13) ----------
       Yanlış/boş kutu 850 ms sonra dönüp KANONİK cevabı gösterir. Çerçeve
       kırmızı kalır (`ex-duzeltildi`) → gerçekten doğru girilenlerden ayrışır.
       Tıklanınca öğrencinin kendi cevabına, tekrar tıklanınca doğruya döner. */
    var FLIP_BEKLE = 850, FLIP_SURE = 550;

    function flipCevir(inp) {
      if (inp.__dlDonuyor) return;
      inp.__dlDonuyor = true;
      inp.classList.remove('ex-cevrildi');
      inp.style.transform = 'perspective(560px) rotateX(90deg)';
      sonra(function () {
        var kendi = inp.classList.toggle('ex-kendi');
        if (kendi) {
          inp.value = inp.__dlEski === '' ? '(boş)' : inp.__dlEski;
          inp.setAttribute('aria-label', inp.__dlEtiket + ' — senin cevabın');
        } else {
          inp.value = inp.__dlDogru;
          inp.setAttribute('aria-label', inp.__dlEtiket + ' — doğru cevap');
        }
        bosGenislet(inp);
        inp.style.transform = 'perspective(560px) rotateX(0deg)';
        sonra(function () { inp.__dlDonuyor = false; }, FLIP_SURE);
      }, FLIP_SURE);
    }

    /* animasyonlu = false → yenileme/restore: dönmeden doğrudan düzeltilmiş hâl */
    function flipDuzelt(inp, dogru, eski, animasyonlu) {
      inp.__dlDogru = dogru;
      inp.__dlEski = eski;
      inp.__dlEtiket = inp.getAttribute('aria-label') || '';
      inp.classList.add('ex-flip');
      /* Tıkla-çevir. `bagla` sayesinde yeniden mount'ta dinleyici birikmez. */
      bagla(inp, 'click', function () { flipCevir(inp); }, 'flip');

      function yerlestir() {
        inp.value = dogru;
        bosGenislet(inp);
        inp.classList.remove('ex-yanlis', 'ex-bosKaldi', 'ex-kendi');
        inp.classList.add('ex-duzeltildi');
        inp.setAttribute('title', 'Kendi cevabını görmek için tıklayınız');
        inp.setAttribute('aria-label', inp.__dlEtiket + ' — doğru cevap');
      }
      if (!animasyonlu) { yerlestir(); return; }

      sonra(function () {
        inp.style.transform = 'perspective(560px) rotateX(90deg)';
        sonra(function () {
          yerlestir();
          inp.style.transform = 'perspective(560px) rotateX(0deg)';
          sonra(function () { inp.classList.add('ex-cevrildi'); }, 150);
        }, FLIP_SURE);
      }, FLIP_BEKLE);
    }

    /* Değerlendirme. Sınıfları uygular, kutuları kilitler ve ham sayıları
       döndürür — setScore/complete çağrısı İÇERİĞİN işi (mod'a göre değişir).
       K15: skor = max(0, doğru − yanlış); boş kutu puan DÜŞÜRMEZ.
       opt5.animasyon === false → FLIP dönmeden uygulanır (state restore). */
    function bosluklariDegerlendir(opt5) {
      matKapat(false);
      opt5 = opt5 || {};
      var animasyonlu = opt5.animasyon !== false;
      var maddeler = [], dogruSay = 0, yanlisSay = 0, bosSay = 0;
      BOS_SIRA.forEach(function (id) {
        var inp = bosEl[id], k = BOSLUKLAR[id] || {};
        var cevaplar = k.cevap || [];
        var girilen = inp.value || '';
        var durum;
        /* KİLİT `readOnly` ile — `disabled` DEĞİL.
           Tarayıcı, disabled form öğelerinde tıklama olayı ÜRETMEZ; K13'ün
           tıkla-çevir davranışı sessizce ölür. jsdom `dispatchEvent`'i doğrudan
           çalıştırdığı için test bunu göremiyordu — gerçek tarayıcıda çıktı. */
        inp.readOnly = true; inp.__dlMatematikKilit = true;
        inp.classList.remove('ex-dolu');
        /* BOŞ sayılma ölçütü normalize edilmiş değerdir, ham `trim()` değil.
           `-` ya da `?` yazan öğrenci "bilmiyorum" diyor; ham trim ile bu
           YANLIŞ sayılıp ceza alıyordu ve K15'in "bilmemek yanlış tahminden
           ucuzdur" gerekçesi tersine dönüyordu. */
        if (bosNorm(girilen) === '') {
          durum = 'bos'; bosSay++; inp.classList.add('ex-bosKaldi');
          flipDuzelt(inp, cevaplar[0] || '', '', animasyonlu);   // K13
        } else {
          var es = bosEsle(cevaplar, girilen, !!k.yazimSert, k.yazimToleransi);
          if (es !== null) {
            durum = 'dogru'; dogruSay++; inp.classList.add('ex-dogru');
            /* K14: doğru sayıldı ama yazım kanonik değil (yazım hatası, kabul
               edilen varyant, fazla boşluk…) → kutuya KANONİK yazım yazılır ve
               kısa parıltı verilir. Tek kural: girilen ≠ cevap[0] ise düzelt.
               "Yalnız yazım hatasında düzelt" ayrımı denendi ve bırakıldı:
               'masum' → 'Masum' gibi kabul edilen varyantlarda öğrenci doğru
               yazımı hiç görmüyordu, üstelik iki ayrı yol iki ayrı hata demek. */
            if (girilen !== cevaplar[0]) {
              inp.value = cevaplar[0]; bosGenislet(inp); inp.classList.add('ex-cevrildi');
            }
          } else {
            durum = 'yanlis'; yanlisSay++; inp.classList.add('ex-yanlis');
            flipDuzelt(inp, cevaplar[0] || '', girilen, animasyonlu);   // K13
          }
        }
        maddeler.push({
          id: id, etiket: k.etiket || id, girilen: girilen,
          kanonik: cevaplar[0] === undefined ? '' : cevaplar[0],
          aciklama: k.aciklama || '', durum: durum
        });
      });
      var max = BOS_SIRA.length;
      return {
        skor: Math.max(0, dogruSay - yanlisSay), max: max,
        dogruSay: dogruSay, yanlisSay: yanlisSay, bosSay: bosSay,
        tamPuan: max > 0 && dogruSay === max, maddeler: maddeler
      };
    }

    function bosEsc(s) {
      return ('' + s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    /* K15 · çok maddeli geri bildirim. Yalnız yanlış/boş kutular listelenir;
       doğrular listeye girmez. Boş kutuda "(boş)" yazılır.
       Dönüş boş string ise geri bildirim hazırlanmaz (tam puan hâli). */
    /* Biçim KARARLAR K15'te birebir yazılıdır:
         b2 · Cevabınız: “504”. Doğrusu: “540”   (ilkokul: Senin cevabın:)
       Etiketler ("Cevabınız:" / "Doğrusu:") ZORUNLU; #221 ile 5–12 resmî kipte. Etiketsiz `“504” → “540”`
       biçimi denendi ve bırakıldı: boş kutuda `(boş) → “540”` çıkıyor ve hangi
       tarafın öğrenciye ait olduğu kayboluyor.

       `aciklama` KAÇIŞSIZ enjekte edilir — içerik burada `.ex-bol-yok` gibi
       biçimlendirme kullanır (K10). Diğer üç alan kaçışlıdır. */
    function geriBildirimListesi(maddeler) {
      var satir = [];
      (maddeler || []).forEach(function (m) {
        if (m.durum === 'dogru') return;
        var senin = m.durum === 'bos' ? '(boş)' : '“' + bosEsc(m.girilen) + '”';
        satir.push('<li><span class="ex-gbCevap">' + bosEsc(m.etiket) +
          ' · ' + METIN.cevapEtiketi + ' ' + senin +
          '. Doğrusu: “' + bosEsc(m.kanonik) + '”</span>' +
          (m.aciklama ? '<span class="ex-gbAciklama">' + m.aciklama + '</span>' : '') +
          '</li>');
      });
      return satir.length ? '<ul class="ex-gbListe">' + satir.join('') + '</ul>' : '';
    }

    /* CP "Çözümleri göster" → YALNIZCA doğrular gösterilir (K5 ile aynı ilke:
       öğrencinin yanlışı boyanmaz, doğru cevap yazılır). */
    /* "Çözümleri göster": doğru cevaplar gösterilir, öğrencinin performansı
       DEĞİL. Bu yüzden `ex-duzeltildi`nin kırmızı çerçevesi kullanılmaz —
       burada "bilmedin" hükmü yoktur, yalnız cevap vardır. */
    function bosluklariCoz() {
      cozumGorunumu = true;
      matKapat(false);
      BOS_SIRA.forEach(function (id) {
        var inp = bosEl[id], k = BOSLUKLAR[id] || {};
        inp.classList.remove('ex-dolu', 'ex-yanlis', 'ex-bosKaldi', 'ex-cevrildi',
                             'ex-duzeltildi', 'ex-kendi', 'ex-flip');
        inp.style.transform = '';
        inp.value = (k.cevap || [])[0] || '';
        bosGenislet(inp);
        inp.classList.add('ex-dogru');
        inp.readOnly = true; inp.__dlMatematikKilit = true;                 // disabled DEĞİL — bkz. değerlendirme notu
      });
    }
    function bosluklariSifirla() {
      matKapat(false);
      BOS_SIRA.forEach(function (id) {
        var inp = bosEl[id];
        inp.value = '';
        inp.readOnly = !!matAyar(BOSLUKLAR[id]); inp.__dlMatematikKilit = false;
        inp.classList.remove('ex-dolu', 'ex-dogru', 'ex-yanlis', 'ex-bosKaldi',
                             'ex-cevrildi', 'ex-duzeltildi', 'ex-kendi', 'ex-flip');
        /* FLIP durumu da temizlenir — yoksa "Yeniden dene" sonrası kutu hâlâ
           eski denemenin doğru cevabını hatırlar ve tıklanınca onu gösterir. */
        inp.style.transform = '';
        inp.removeAttribute('title');
        inp.__dlDogru = inp.__dlEski = undefined;
        inp.__dlDonuyor = false;
        if (inp.__dlEtiket) inp.setAttribute('aria-label', inp.__dlEtiket);
        bosGenislet(inp);
      });
    }
    function bosluklariAl() { return BOS_SIRA.slice(); }

    /* =================================================================
       ÇOK SORULUK SIRALI AKIŞ (K17)
       Bir içerik birden çok soru taşıyabilir. Soru tipi motoru değiştirmez —
       şu an şık motoruyla çalışır, metin girişi de aynı iskelete bağlanabilir.

       K2 ile ilişki: "aynı soruda ikinci şans yok" aynen geçerli. Set içinde
       SONRAKİ soruya geçmek bu yasağın kapsamında değil. Buton metni
       "Sıradaki soru" — "Devam Et" bilerek kullanılmıyor ki iki kural
       görsel olarak da karışmasın.
       ================================================================= */
    var AKIS = null;          // [{ soru, bilgi, coklu, siklar }]
    var akisIndeks = 0;
    var akisSonuc = [];       // her soru için { skor, max, maddeler }
    var akisInceleme = false; // bitmiş soruya geri bakılıyor mu
    var akisBitti = false;
    var akisOpt = {};
    var akisTaslak = [], akisCozum = false;

    function akisEl(id, sinif, ebeveyn) {
      var e = q('#' + id);
      if (!e && ebeveyn) {
        e = document.createElement('div');
        e.id = id; e.className = sinif;
        ebeveyn.appendChild(e);
      }
      return e;
    }

    /* İlerleme göstergesi: kaçıncı sorudayız + bitmiş sorulara geri dönüş.
       Nokta tıklanabilir olduğunda inceleme moduna girilir (değiştirilemez). */
    function akisIlerlemeCiz() {
      var kap = el.akisIlerleme;
      if (!kap) return;
      kap.innerHTML = '';
      AKIS.forEach(function (s, i) {
        var d = document.createElement('button');
        d.type = 'button';
        d.className = 'ex-akisNokta';
        d.textContent = String(i + 1);
        var cevaplandi = !!akisSonuc[i];
        if (i === akisIndeks) d.classList.add('ex-simdi');
        if (cevaplandi) d.classList.add('ex-bitti');
        d.setAttribute('aria-label', (i + 1) + '. soru' +
          (cevaplandi ? ' — cevaplandı' : '') + (i === akisIndeks ? ' — şu an' : ''));
        /* Yalnız BİTMİŞ sorular tıklanabilir; ileri atlanamaz */
        if (cevaplandi && i !== akisIndeks) {
          bagla(d, 'click', function () { akisGoster(i, true); }, 'nokta' + i);
        } else {
          d.disabled = true;
        }
        kap.appendChild(d);
      });
      if (el.akisSayac) {
        el.akisSayac.textContent = (akisIndeks + 1) + ' / ' + AKIS.length;
      }
    }

    /* Bir soruyu sahneye kur. inceleme=true → cevaplar kilitli, işaretli hâl. */
    function akisGoster(i, inceleme) {
      if (akisOpt.cozumSahnesi) { zamanTemizle(); cozumSahnesiNesil++; }
      akisIndeks = i;
      akisInceleme = !!inceleme;
      var s = AKIS[i];
      if (akisOpt.cozumSahnesi) {
        var sahne = akisOpt.cozumSahnesi;
        cozumSahnesiKur(Object.assign({}, sahne, {
          kur: function (alan) { if (sahne.kur) sahne.kur(alan, s, i); },
          oynat: function (alan, bitti) { sahne.oynat(alan, bitti, s, i); },
          parcaOynat: sahne.parcaOynat ? function (parca, bitti) { sahne.parcaOynat(parca, bitti, s, i); } : undefined,
          geriDon: sahne.geriDon ? function (alan) { sahne.geriDon(alan, s, i); } : undefined
        }));
      }

      bilgiYaz(s.bilgi || '');
      var soruEl = q('#ex-soru');
      if (soruEl) soruEl.innerHTML = s.soru;

      siklariKur(s.siklar, {
        coklu: !!s.coklu,
        karistir: s.karistir,
        degisti: function () {
          if (akisInceleme || akisCozum) return;
          akisTaslak[i] = sikSecilenler();
          if (akisOpt.kaydet) akisOpt.kaydet();
          if (akisOpt.degisti) akisOpt.degisti(i);
        }
      });

      /* Kontrol Et / Sıradaki soru düğmelerinin görünürlüğü */
      butonGizle();
      akisSonrakiGizle();
      el.btn.classList.remove('ex-gizli-tam');
      el.skorPop.classList.remove('ex-acik', 'ex-beliriyor');
      el.skorAc.classList.remove('ex-gorunur');
      el.tostAc.classList.remove('ex-gorunur');
      el.tost.classList.remove('ex-acik');

      if (akisSonuc[i]) {
        /* Cevaplanmış soru — işaretli hâli geri kur, dönütü göster */
        akisIsaretleriGeriKur(i);
        if (akisSonuc[i].geriBildirim) geriBildirimHazirla(akisSonuc[i].geriBildirim);
        el.btn.classList.add('ex-gizli-tam');
        if (!akisBitti || inceleme) akisSonrakiGoster();
        if (akisOpt.cozumSahnesi) cozumSahnesiAtla();
      }
      if (!akisSonuc[i]) siklariYukle(akisTaslak[i] || [], false);
      if (akisCozum) siklariCoz();
      akisIlerlemeCiz();
    }

    /* Cevaplanmış sorunun işaretlerini yeniden basar (inceleme modu).
       Seçimleri kayıttan okuyup değerlendirmeyi tekrar koşturur — böylece
       işaretleme mantığı tek yerde kalır. */
    function akisIsaretleriGeriKur(i) {
      var kayit = akisSonuc[i];
      if (!kayit || !kayit.maddeler) return;
      kayit.maddeler.forEach(function (m) {
        if (m.secili) { sikSecim[m.v] = true; }
      });
      sikCiz();
      siklariDegerlendir();
    }

    function akisSonrakiGoster() { if (el.akisSonraki) el.akisSonraki.classList.add('ex-gorunur'); }
    function akisSonrakiGizle()  { if (el.akisSonraki) el.akisSonraki.classList.remove('ex-gorunur'); }

    /* Sorunun kontrolü — K2: aynı soruda ikinci şans yok */
    function akisKontrol() {
      if (akisInceleme || akisCozum || akisSonuc[akisIndeks]) return;
      var r = siklariDegerlendir();
      var gb = akisOpt.geriBildirim ? akisOpt.geriBildirim(r, AKIS[akisIndeks]) : '';
      akisSonuc[akisIndeks] = {
        skor: r.skor, max: r.max, maddeler: r.maddeler,
        tamPuan: r.tamPuan, geriBildirim: gb
      };
      if (!r.tamPuan) ses('yanlis');

      /* CP'ye ARA skor bildirilir; complete YALNIZ sonda (K17) */
      var t = akisToplam();
      if (akisIndeks < AKIS.length - 1 && akisOpt.bildir) akisOpt.bildir(t.skor, t.max);

      el.btn.classList.add('ex-gizli-tam');
      if (gb) geriBildirimHazirla(gb);
      akisIlerlemeCiz();

      var sonMu = akisIndeks >= AKIS.length - 1;
      if (akisOpt.cozumSahnesi) {
        if (sonMu) {
          /* Kayıt/complete animasyon bitti callback'ine bağlanmaz. */
          akisBitti = true; akisSonrakiGizle();
          if (akisOpt.bitti) akisOpt.bitti(t.skor, t.max);
          sonucGosterSimdi(t.skor, t.max,
            { basarili: t.skor === t.max, geriBildirim: gb, gecikme: 0 });
        } else {
          akisSonrakiGoster();
        }
        var soruNesli = cozumSahnesiNesil;
        sonra(function () {
          if (soruNesli !== cozumSahnesiNesil) return;
          cozumSahnesiOynat();
        }, 2000);
        return;
      }
      if (sonMu) { akisBitir(); } else { sonra(akisSonrakiGoster, 280); }
    }

    function akisToplam() {
      var skor = 0, max = 0;
      akisSonuc.forEach(function (s) { if (s) skor += s.skor; });
      (AKIS || []).forEach(function (s) {
        max += s.siklar.filter(function (x) { return x.dogru; }).length;
      });
      return { skor: skor, max: max };
    }

    function akisIlerle() {
      if (akisIndeks >= AKIS.length - 1 || !akisSonuc[akisIndeks]) return;
      akisGoster(akisIndeks + 1, false);
      if (akisOpt.kaydet) akisOpt.kaydet();
    }

    /* Set bitti → tek puan kartı, toplam skor, complete bir kez */
    function akisBitir() {
      akisBitti = true;
      akisSonrakiGizle();
      var t = akisToplam();
      if (akisOpt.bitti) akisOpt.bitti(t.skor, t.max);
      sonucGoster(t.skor, t.max, {
        basarili: t.skor === t.max,
        geriBildirim: akisSonuc[akisIndeks] ? akisSonuc[akisIndeks].geriBildirim : ''
      });
    }

    /* İçeriğin çağırdığı tek kurulum.
         sorular : [{ soru, bilgi, coklu, siklar:[{v,metin,dogru}] }]
         opt7    : { geriBildirim(r, soru), bildir(skor,max), bitti(skor,max), degisti(i) } */
    function akisKur(sorular, opt7) {
      AKIS = sorular || [];
      akisOpt = opt7 || {};
      if (akisOpt.cozumSahnesi && (typeof akisOpt.cozumSahnesi.oynat !== 'function' || !q('#ex-cozumAnim') ||
          ['tumu','parca'].indexOf(akisOpt.cozumSahnesi.cozumTekrar === undefined ? 'tumu' : akisOpt.cozumSahnesi.cozumTekrar) < 0 ||
          ((akisOpt.cozumSahnesi.cozumTekrar === undefined || akisOpt.cozumSahnesi.cozumTekrar === 'tumu') && (akisOpt.cozumSahnesi.parcaSecici || akisOpt.cozumSahnesi.parcaOynat)) ||
          (akisOpt.cozumSahnesi.cozumTekrar === 'parca' && (typeof akisOpt.cozumSahnesi.parcaSecici !== 'string' || !akisOpt.cozumSahnesi.parcaSecici || typeof akisOpt.cozumSahnesi.parcaOynat !== 'function')))) {
        cozumSahnesiUyar('K17 soru çözümü oynat kancası ve sahne gerektirir.'); return 0;
      }
      try { if (akisOpt.cozumSahnesi && akisOpt.cozumSahnesi.cozumTekrar === 'parca') q('#ex-cozumAnim').querySelectorAll(akisOpt.cozumSahnesi.parcaSecici); }
      catch (e) { cozumSahnesiUyar('Geçersiz parça seçicisi.'); return 0; }
      akisIndeks = 0; akisSonuc = []; akisBitti = false; akisInceleme = false;
      akisTaslak = []; akisCozum = false;
      if (!AKIS.length || !el.app) return 0;

      /* İlerleme çubuğu ve "Sıradaki soru" düğmesi — HTML'de yoksa kabuk kurar */
      var serit = akisEl('ex-akisSerit', 'ex-akisSerit', el.app);
      el.akisIlerleme = akisEl('ex-akisIlerleme', 'ex-akisIlerleme', serit);
      if (!el.akisSayac) {
        el.akisSayac = q('#ex-akisSayac');
        if (!el.akisSayac && serit) {
          el.akisSayac = document.createElement('span');
          el.akisSayac.id = 'ex-akisSayac';
          el.akisSayac.className = 'ex-akisSayac';
          serit.appendChild(el.akisSayac);
        }
      }
      el.akisSonraki = q('#ex-akisSonraki');
      if (!el.akisSonraki) {
        el.akisSonraki = document.createElement('button');
        el.akisSonraki.type = 'button';
        el.akisSonraki.id = 'ex-akisSonraki';
        el.akisSonraki.className = 'ex-akisSonraki';
        el.app.appendChild(el.akisSonraki);
      }
      /* K2 notu: "Devam Et" DEĞİL. Metin kabuktan zorlanır (K8 ilkesi). */
      el.akisSonraki.textContent = METIN_AKIS.sonraki;
      bagla(el.akisSonraki, 'click', akisIlerle, 'akisSonraki');
      kontrolBagla(akisKontrol);

      /* Kontrol Et kapısı: seçim yapılınca belirir — akış devralır */
      var akisKaydi = kayitliDurumOku();
      akisYukle(akisOpt.onceki || (akisKaydi && akisKaydi.__akis));
      return AKIS.length;
    }

    function akisSifirla() {
      if (!AKIS) return;
      akisIndeks = 0; akisSonuc = []; akisBitti = false; akisInceleme = false;
      akisTaslak = []; akisCozum = false;
      akisGoster(0, false);
    }
    function akisDurum() {
      return JSON.parse(JSON.stringify({ surum: 1, tanim: akisTanim(), indeks: akisIndeks,
        bitti: akisBitti, sonuc: akisSonuc, taslak: akisTaslak, toplam: akisToplam() }));
    }
    /* Yalnız görünümü kurar: score/complete göndermez. Eksik kayıt kilit üretmez. */
    function akisTanim() {
      return JSON.stringify((AKIS || []).map(function(s) {
        return { soru:s.soru, coklu:!!s.coklu, siklar:s.siklar.map(function(x) {
          return {v:String(x.v),dogru:!!x.dogru,metin:x.metin};
        }) };
      }));
    }
    function akisYukle(kayit) {
      akisSonuc = []; akisTaslak = []; akisBitti = false; akisInceleme = false;
      akisCozum = false;
      var k = kayit && kayit.surum === 1 && kayit.tanim === akisTanim() ? kayit : {};
      var sonuc = Array.isArray(k.sonuc) ? k.sonuc : [];
      var kesildi = false;
      AKIS.forEach(function (s, i) {
        var r = sonuc[i];
        var izin = s.siklar.map(function (x) { return String(x.v); });
        var sec = (Array.isArray(k.taslak) && Array.isArray(k.taslak[i])) ? k.taslak[i] : [];
        akisTaslak[i] = sec.filter(function (v, j) {
          return (typeof v === 'string' || typeof v === 'number') && izin.indexOf(String(v)) >= 0 && sec.indexOf(v) === j;
        });
        if (!s.coklu && akisTaslak[i].length > 1) akisTaslak[i] = [];
        if (kesildi || !r || !Array.isArray(r.maddeler)) { kesildi = true; return; }
        /* Sorunun tüm seçenekleri kayıtta bulunmalı; eski/eksik durum yanıt sayılmaz. */
        if (r.maddeler.length !== s.siklar.length ||
            !r.maddeler.every(function(m) { return m && typeof m.secili === 'boolean'; }) ||
            (!s.coklu && r.maddeler.filter(function(m) { return m.secili; }).length > 1) || !s.siklar.every(function (x) {
          return r.maddeler.filter(function (m) { return String(m.v) === String(x.v); }).length === 1;
        })) { kesildi = true; return; }
        var d = 0, y = 0;
        var maddeler = s.siklar.map(function (x) {
          var m = r.maddeler.filter(function (z) { return String(z.v) === String(x.v); })[0];
          var secili = m.secili === true;
          if (secili) { if (x.dogru) d++; else y++; }
          return { v:x.v, metin:x.metin === undefined ? x.v : x.metin,
            dogru:!!x.dogru, secili:secili,
            durum:secili ? (x.dogru ? 'dogru' : 'yanlis') : (x.dogru ? 'kacirilan' : 'bos') };
        });
        var max = s.siklar.filter(function (x) { return x.dogru; }).length;
        var yeni = { skor:Math.max(0,d-y), max:max, maddeler:maddeler, tamPuan:max>0 && d===max && y===0 };
        yeni.geriBildirim = akisOpt.geriBildirim ? akisOpt.geriBildirim(yeni, s) : '';
        akisSonuc[i] = yeni;
      });
      akisBitti = akisSonuc.length === AKIS.length && AKIS.every(function (_, i) { return !!akisSonuc[i]; });
      var ilkBos = akisSonuc.length;
      akisIndeks = Number.isInteger(k.indeks) && k.indeks >= 0 && k.indeks < AKIS.length &&
        k.indeks <= ilkBos ? k.indeks : Math.min(ilkBos, AKIS.length - 1);
      akisGoster(akisIndeks, !!akisSonuc[akisIndeks]);
      if (akisBitti) {
        akisSonrakiGizle();
        var t = akisToplam();
        sonucGoster(t.skor,t.max,{basarili:t.skor===t.max,gecikme:0,
          sahne:false, geriBildirim:akisSonuc[akisIndeks].geriBildirim});
      }
      return akisDurum();
    }
    function akisCoz() {
      akisCozum = true;
      if (akisOpt.cozumSahnesi) { zamanTemizle(); cozumSahnesiAtla(); }
      siklariCoz(); butonGizle();
    }

    var METIN_AKIS = { sonraki: 'Sıradaki soru' };

    /* ---------- sabit metinler (tek yerden yönetilir) ---------- */
    var METIN = {
      /* K6/K15: Puan kartı metni ortak (#233), cevap etiketi kademeye göre değişir (#221). */
      kontrol: 'Kontrol Et', puanRozeti: 'Puanını Gör',
      puanBaslik: 'Puanını Gör', geriBildirim: 'Geri bildirim',
      cevapEtiketi: 'Cevabınız:',
      /* Anlatım adımı ipuçları (K21) — kabuk yazar, içerik uydurmaz */
      adimSonraki: 'Sonraki adımı görmek için dokununuz',
      adimBastan:  'Baştan almak için dokununuz'
    };

    // İlkokul profili yalnız ortak ipucu dilini değiştirir; puan/kayıt aynı kalır.
    if (opt.yasGrubu === 'ilkokul') {
      METIN.adimSonraki = 'Sonraki adımı görmek için dokunuyoruz.';
      METIN.adimBastan = 'Baştan başlamak için dokunuyoruz.';
      // #221: ilkokul "sen" dilini korur.
      METIN.cevapEtiketi = 'Senin cevabın:';
    }

    /* Kontrol Et onay ikonu (K8).
       Tek path + fill-rule="evenodd": halka dolu, tik halkadan KESİK. Tik'in
       rengi otomatik olarak butonun zemin rengi olur — pasif durumda ayrı renk
       tanımlamak gerekmez. Harici dosya/base64 yok, SVG düğüm olarak kurulur. */
    var IKON_YOL =
      'M14 2.5A11.5 11.5 0 1 0 14 25.5A11.5 11.5 0 1 0 14 2.5Z' +
      'M12.05 20.44L5.26 13.65L7.68 11.24L12.05 15.61L20.32 7.33L22.74 9.75Z';

    (function metinleriUygula() {
      if (el.skorAc) el.skorAc.textContent = METIN.puanRozeti;
      if (el.tostAc) el.tostAc.textContent = METIN.geriBildirim;
      var b = el.skorPop && el.skorPop.querySelector('.ex-skorPopBaslik');
      if (b) b.textContent = METIN.puanBaslik;

      /* Kontrol Et: ikon + metin. Her attach'ta sıfırdan kurulur → mükerrer
         ikon oluşmaz (script'ler her render'da yeniden çalışır, PROTOKOL §0.2). */
      if (!el.btn) return;
      el.btn.textContent = '';
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'ex-kontrolIkon');
      svg.setAttribute('viewBox', '0 0 28 28');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      var yol = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      yol.setAttribute('d', IKON_YOL);
      yol.setAttribute('fill-rule', 'evenodd');
      svg.appendChild(yol);
      var etiket = document.createElement('span');
      etiket.className = 'ex-kontrolMetin';
      etiket.textContent = METIN.kontrol;
      el.btn.appendChild(svg);
      el.btn.appendChild(etiket);
    })();

    /* ---------- kabuk olayları ---------- */
    /* Şık seçim sesi: block.root'a delege edilir → içeriğin ayrıca bağlamasına
       gerek yok. (document'a DEĞİL — PROTOKOL §3) */
    /* ROOT bir ShadowRoot; düğüm gibi klonlanamıyor, dinleyici el.app üzerinde
       saklanıp bir sonraki mount'ta sökülüyor. */
    if (el.app && el.app.__dl_rootTik) ROOT.removeEventListener('click', el.app.__dl_rootTik);
    var rootTik = function (e) {
      var yol = (e.composedPath && e.composedPath()) || [e.target];
      for (var i = 0; i < yol.length; i++) {
        var n = yol[i];
        if (n && n.classList && n.classList.contains('ex-op')) {
          if (!n.disabled) sesSec();
          return;
        }
      }
    };
    if (el.app) el.app.__dl_rootTik = rootTik;
    ROOT.addEventListener('click', rootTik);

    bagla(el.skorKapat, 'click', skorPopKapat, 'kapat');
    bagla(el.skorAc,    'click', skorPopAcMorph, 'ac');
    bagla(el.tostAc,    'click', tostAcFn, 'tostAc');
    bagla(el.tostKapat, 'click', tostKapatFn, 'tostKapat');

    kartGuvenliTabloKur();

    return {
      el: el, block: block, root: ROOT,
      /* Olay bağlama — düz addEventListener YERİNE bunlar kullanılır.
         Gerekçe: script'ler her mount'ta yeniden çalışır, dinleyici birikir. */
      bagla: bagla, kontrolBagla: kontrolBagla,
      sonra: sonra, zamanTemizle: zamanTemizle,
      cozumSuresi: cozumSuresi, cozumSonra: cozumSonra,
      ses: ses, sesAcik: SES_ACIK,
      sesTik: sesTik, sesSec: sesSec, sesSnap: sesSnap, sesBirak: sesBirak,
      toContent: toContent, fontYedegi: fontYedegi,
      loaderKaniti: loaderKaniti,
      bildir: bildir, tamamla: tamamla, baslangicBildir: baslangicBildir,
      /* Durum yazmanın TEK yolu — tohumu iliştirir (K22). İçerik
         `block.setState()`'i doğrudan çağırmaz; `protokol-lint` yakalar. */
      kurulumBitir: kurulumBitir,
      durumYaz: durumYaz,
      /* Tohumlu rastgelelik (K22) — `Math.random()` içerikte yasak */
      tohum: tohum, tohumYenile: tohumYenile,
      sonucGoster: sonucGoster, sifirla: sifirla,
      butonGoster: butonGoster, butonGizle: butonGizle,
      bilgiYaz: bilgiYaz,
      mod: MOD,
      denemeYanlis: denemeYanlis, denemeAktifEt: denemeAktifEt,
      denemeSayisi: denemeSayisiAl, ipucuGizle: ipucuGizle,
      geriBildirimHazirla: geriBildirimHazirla,
      /* --- işaretleme (K19) --- */
      isaretleriKur: isaretleriKur,
      isaretleriDegerlendir: isaretleriDegerlendir,
      isaretleriCoz: isaretleriCoz,
      isaretleriSifirla: isaretleriSifirla,
      isaretGeriAl: isaretGeriAl, isaretTemizle: isaretTemizle,
      isaretDurum: isaretDurum,
      /* --- sürükle-yerleştir (K18) --- */
      yuvalariKur: yuvalariKur,
      yuvalariDegerlendir: yuvalariDegerlendir,
      yuvalariCoz: yuvalariCoz,
      yuvalariSifirla: yuvalariSifirla,
      yuvaGeriAl: yuvaGeriAl, yuvaTemizle: yuvaTemizle, yuvaDurum: yuvaDurum,
      /* --- çoğaltılabilir nesne paleti (K29 / PD-002) --- */
      cogaltmaPaletiKur: cogaltmaPaletiKur,
      /* --- tekrarsız deterministik kuyruk (PD-001) --- */
      tekrarsizKuyrukKur: tekrarsizKuyrukKur,
      /* --- parametreyle hedefleme yaşam döngüsü (PD-006) --- */
      parametreyleHedefleKur: parametreyleHedefleKur,
      /* --- seçilebilir keşif grafiği (PD-004) --- */
      kesifGrafiginiKur: kesifGrafiginiKur,
      /* --- konumsal odak ve yön tuşu komşuluğu (PD-003) --- */
      konumsalOdakKur: konumsalOdakKur,
      /* --- görsel hotspot + metin kutusu yaşam döngüsü (PD-003) --- */
      gorselHotspotMetinKur: gorselHotspotMetinKur,
      /* --- büyüteçli gizli katman incelemesi (PD-005) --- */
      incelemeMercegiKur: incelemeMercegiKur,
      /* --- eşleştirme (K20) --- */
      eslesmeleriKur: eslesmeleriKur,
      eslesmeleriDegerlendir: eslesmeleriDegerlendir,
      eslesmeleriCoz: eslesmeleriCoz,
      eslesmeleriSifirla: eslesmeleriSifirla,
      esleGeriAl: esleGeriAl, esleTemizle: esleTemizle, esleDurum: esleDurum,
      esleYenidenCiz: esleYenidenCiz,
      /* --- hafıza kartları (K28) --- */
      hafizaKartlariniKur: hafizaKartlariniKur,
      hafizaKartlariDurum: hafizaKartlariDurum,
      hafizaKartlariniYukle: hafizaKartlariniYukle,
      hafizaKartlariniCoz: hafizaKartlariniCoz,
      hafizaKartlariniSifirla: hafizaKartlariniSifirla,
      /* --- vektör çizimi (K23) --- */
      vektorleriKur: vektorleriKur,
      vektorVerilenleriKur: vektorVerilenleriKur,
      vektorleriDegerlendir: vektorleriDegerlendir,
      vektorleriCoz: vektorleriCoz,
      vektorleriSifirla: vektorleriSifirla,
      vektorleriYukle: vektorleriYukle,
      vektorGeriAl: vektorGeriAl, vektorTemizle: vektorTemizle,
      vektorDurum: vektorDurum,
      vektorGeriBildirimListesi: vektorGeriBildirimListesi,
      /* --- geometrik çizim (K27) --- */
      geometrikCizimiKur: geometrikCizimiKur,
      geometrikCizimiDegerlendir: geometrikCizimiDegerlendir,
      geometrikCizimiCoz: geometrikCizimiCoz,
      geometrikCizimiSifirla: geometrikCizimiSifirla,
      geometrikCizimiYukle: geometrikCizimiYukle,
      geometrikCizimGeriAl: geometrikCizimGeriAl,
      geometrikCizimTemizle: geometrikCizimTemizle,
      geometrikCizimDurum: geometrikCizimDurum,
      /* --- çözüm gösterimi (K24) — tek mekanizma, iki tetik --- */
      cozumKur: cozumKur,
      cozumGoster: cozumGoster,
      cozumSifirla: cozumSifirla, cozumDurum: cozumDurum,
      /* --- çözüm sahnesi (K25) --- */
      cozumSahnesiKur: cozumSahnesiKur,
      cozumSahnesiSifirla: cozumSahnesiSifirla, cozumSahnesiDurum: cozumSahnesiDurum,
      cozumAnlat: cozumAnlat,
      /* --- nesne klavye köprüsü (K26) --- */
      nesneKlavye: nesneKlavye,
      nesneKlavyeKilit: nesneKlavyeKilit, nesneKlavyeDurum: nesneKlavyeDurum,
      /* --- zincir / komşuluk kısıtlı yürüyüş (K22) --- */
      zinciriKur: zinciriKur,
      zinciriYukle: zinciriYukle,
      zincirleriDegerlendir: zincirleriDegerlendir,
      zincirleriCoz: zincirleriCoz,
      zincirleriSifirla: zincirleriSifirla,
      zincirGeriAl: zincirGeriAl, zincirTemizle: zincirTemizle,
      zincirDurum: zincirDurum,
      /* --- çok soruluk akış (K17) --- */
      akisYukle: akisYukle, akisCoz: akisCoz,
      akisKur: akisKur, akisSifirla: akisSifirla, akisDurum: akisDurum,
      akisIlerle: akisIlerle,
      /* --- anlatım / adım stepper (K21) --- */
      adimlariKur: adimlariKur,
      adimlariSifirla: adimlariSifirla,
      adimIlerle: adimIlerle, adimGeri: adimGeri, adimGit: adimGit,
      adimModSec: adimModSec, adimDurum: adimDurum,
      /* --- şık motoru (K5/K16) --- */
      siklariKur: siklariKur,
      siklariDegerlendir: siklariDegerlendir,
      siklariCoz: siklariCoz,
      siklariSifirla: siklariSifirla,
      cevapDurumunuDogrula: cevapDurumunuDogrula,
      siklar: siklariAl, siklariYukle: siklariYukle,
      isaretleriYukle: isaretleriYukle, eslesmeleriYukle: eslesmeleriYukle, yuvalariYukle: yuvalariYukle,
      sikSeciliVar: sikSeciliVar,
      /* --- metin girişi (K13/K14/K15) --- */
      bosluklariKur: bosluklariKur,
      bosluklariDegerlendir: bosluklariDegerlendir,
      bosluklariCoz: bosluklariCoz,
      bosluklariSifirla: bosluklariSifirla,
      bosluklar: bosluklariAl,
      bosluklarDoluMu: bosDoluMu,
      geriBildirimListesi: geriBildirimListesi,
      /* Eşleştirme motoru dışa açık: skill-lint ve mantik-testi K14 kurallarını
         içerikten bağımsız doğrulayabilsin (araçların kendi testi — disiplin 4.6) */
      cevapEsle: bosEsle, cevapNormalize: bosNorm,
      /* Klavye çıkarımı dışa açık: `arac-testi` ve `mantik-testi` kuralı
         içerikten bağımsız doğrulayabilsin (disiplin 4.6) */
      klavyeSec: bosKlavye,
      matematikPanelKapat: function(){matKapat(false);}
    };
  }

  window.DersligKabuk = { kur: kur };
})();
