/* Derslig Kitaplar — öğrenci akışı prototipi (TASLAK). Demo durum bellekte tutulur; gerçek kayıt yok. */
(function () {
  "use strict";
  var ESIK = 0.7;                       /* DEC-02 açık: Okundu eşiği */
  var BOLUM_ESIK = 2;                   /* DEC-05 açık: 3 sorudan en az 2 doğru */
  var TIP = {
    standart: {ad: "Standart", renk: "standart", aciklama: "Bu kitap Derslig kütüphanesinde değil. Basılı kitabını oku, sonra değerlendirme sorularını cevapla."},
    zengin: {ad: "Zenginleştirilmiş", renk: "zengin", aciklama: "Kitabı bölüm bölüm oku. Her bölümün sorularını doğru cevaplayınca o bölümün ek içeriği ve sonraki bölüm açılır. Son adım final değerlendirmesi."},
    dijital: {ad: "Tam dijital", renk: "dijital", aciklama: "Kitabın tamamı Derslig'de. Sayfaları burada oku, bitince soruları cevapla; ek içerikler kitabı bitirince açılır."},
    sesli: {ad: "Sesli", renk: "sesli", aciklama: "Derslig sesli kitap arşivi."}
  };
  var BECERI = ["Bilgiyi Bulma", "Neden-Sonuç", "Söz Anlamı", "Olay Sırası", "Çıkarım", "Ana Fikir"];
  /* Okuma görevleri: öğretmenin atadığı kitaplar (kurgusal veri). BUGUN = 9 Aralık */
  var BUGUN = 9, BU_AY = 3;
  var GOREV = [
    {id: "g1", kitap: "bulut", is: "Kitabı oku, değerlendirmeyi tamamla", veren: "Ayşe Öğretmen", son: 12},
    {id: "g2", kitap: "horoz-zo", is: "Dijital kitabı oku, soruları çöz", veren: "Ayşe Öğretmen", son: 16},
    {id: "g3", kitap: "tosbi", is: "3 bölümü ve finali tamamla", veren: "Ayşe Öğretmen", son: 19},
    {id: "g4", kitap: "kedi", is: "Kitabı oku, değerlendirmeyi tamamla", veren: "Ayşe Öğretmen", son: 28, sonAy: "Kasım"},
    {id: "g5", kitap: "bisiklet", is: "Kitabı oku, değerlendirmeyi tamamla", veren: "Ayşe Öğretmen", son: 14, sonAy: "Kasım"}
  ];
  var ODEV = {}; GOREV.forEach(function (g) { ODEV[g.kitap] = g.son + " " + (g.sonAy || "Aralık"); });
  var AYLAR = ["Eyl", "Eki", "Kas", "Ara", "Oca", "Şub", "Mar", "Nis", "May", "Haz"];
  var AY_TAM = ["Eylül", "Ekim", "Kasım", "Aralık", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran"];
  /* DEC-06 onaylı: tüm içerikler Derslig H5P yapısında açılır */
  var H5P = {liste: ["H5P.Accordion", "Akordeon"], eslestir: ["H5P.DragText", "Sürükle-bırak eşleştirme"], video: ["H5P.InteractiveVideo", "Etkileşimli video"],
    sirala: ["H5P.SortParagraphs", "Sıralama"], harita: ["H5P.ImageHotspots", "Görsel üzerinde noktalar"], secim: ["H5P.BranchingScenario", "Dallanan senaryo"],
    harf: ["H5P.Blanks", "Boşluk doldurma"], ay: ["H5P.ImageSlider", "Görsel kaydırıcı"]};
  function h5pTip(z) { var c = z.icerik; for (var k in H5P) if (c[k]) return H5P[k]; return ["H5P.Column", "İçerik"]; }
  var AKIS = {
    standart: {kitap: "bulut", adimlar: [["liste", "Kitaplar"], ["detay", "Kitap detayı"], ["onay", "Okudum onayı"], ["soru", "Değerlendirme"], ["sonuc", "Sonuç / Okundu"], ["karne", "Özet & beceri karnem"]]},
    zengin: {kitap: "tosbi", adimlar: [["liste", "Kitaplar"], ["detay", "Bölümler"], ["soru:bolum", "Bölüm soruları"], ["zen", "Açılan içerik"], ["soru:final", "Final"], ["sonuc", "Sonuç / Okundu"]]},
    dijital: {kitap: "horoz-zo", adimlar: [["liste", "Kitaplar"], ["detay", "Kitap detayı"], ["okuyucu", "Dijital okuyucu"], ["soru", "Değerlendirme"], ["sonuc", "Sonuç + içerikler"], ["karne", "Özet & beceri karnem"]]},
    sesli: {kitap: null, adimlar: [["liste", "Sesli kitaplar"], ["sesli", "Dinle"], ["karne", "Dinlendi → Özet"]]},
    karne: {kitap: null, adimlar: [["karne", "Özet, grafik & karne"]]}
  };

  var KITAPLAR = (window.KITAP_VERI || []).slice();
  (window.SESLI || []).forEach(function (ad, i) {
    var id = "ses" + (i < 9 ? "0" : "") + (i + 1);
    KITAPLAR.push({id: id, tip: "sesli", ad: ad, yazar: "Derslig Sesli Kitap", yayinevi: "Derslig", sayfa: 0, sinif: "1-2. Sınıf", tur: "Sesli öykü", ozet: ""});
  });
  KITAPLAR.forEach(function (k) {
    if (k.id === "horoz-zo") k.sorular = window.HOROZ.sorular.map(function (q) { return {s: q.s, c: q.c, d: q.d, b: q.b}; });
  });
  var byId = {}; KITAPLAR.forEach(function (k) { byId[k.id] = k; });

  function beceriTahmin(s) {          /* DEC-01 açık: soru-beceri etiketi içerik ekibinden gelecek */
    var t = s.toLocaleLowerCase("tr");
    if (/anlam|ne demektir|kelime/.test(t)) return "Söz Anlamı";
    if (/sıra|ilk olarak|önce|sonra/.test(t)) return "Olay Sırası";
    if (/neden|niçin|niye/.test(t)) return "Neden-Sonuç";
    if (/nasıl bir|özelliğ|ders|öğren|mesaj|anlatmak/.test(t)) return "Ana Fikir";
    if (/sence|olabilir|tahmin|hissetti|görevi/.test(t)) return "Çıkarım";
    return "Bilgiyi Bulma";
  }
  function soruBeceri(q) { return q.b || beceriTahmin(q.s); }

  /* ---------- demo durumu ---------- */
  var S;
  function ilkDurum() {
    return {
      ekran: "liste", akis: "standart", filtre: "tumu", durumF: "tumu", ara: "", kitap: null,
      k: {
        robot: {durum: "okundu", deneme: 1, puan: 75, ay: 0, tarih: "18 Eylül", beceri: {"Bilgiyi Bulma": [3, 4], "Çıkarım": [1, 2], "Olay Sırası": [2, 2]}},
        kutuphane: {durum: "okundu", deneme: 1, puan: 90, ay: 1, tarih: "9 Ekim", beceri: {"Bilgiyi Bulma": [4, 4], "Neden-Sonuç": [2, 2], "Çıkarım": [2, 3], "Söz Anlamı": [1, 1]}},
        sincap: {durum: "okundu", deneme: 2, puan: 80, ay: 1, tarih: "27 Ekim", beceri: {"Bilgiyi Bulma": [3, 3], "Ana Fikir": [1, 2], "Olay Sırası": [2, 2], "Çıkarım": [2, 3]}},
        bisiklet: {durum: "okundu", deneme: 1, puan: 75, ay: 2, tarih: "14 Kasım", beceri: {"Bilgiyi Bulma": [3, 3], "Neden-Sonuç": [1, 2], "Çıkarım": [1, 2], "Söz Anlamı": [1, 1]}},
        kedi: {durum: "okundu", deneme: 1, puan: 88, ay: 2, tarih: "28 Kasım", beceri: {"Bilgiyi Bulma": [3, 3], "Neden-Sonuç": [1, 1], "Olay Sırası": [1, 1], "Söz Anlamı": [1, 1], "Ana Fikir": [1, 2]}},
        "horoz-zo": {durum: "devam", deneme: 0}
      },
      ses: {ses03: true},
      okuyucu: 2, test: null, zen: null, oynuyor: null, hataSim: false, gorevSekme: "aktif", olcu: "kitap", ay: BU_AY, odak: null, tasarim: S && S.tasarim || "A", ada: "zengin"
    };
  }
  function kd(id) { if (!S.k[id]) S.k[id] = {durum: "yeni", deneme: 0}; return S.k[id]; }

  /* ---------- yardımcılar ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function esc(x) { return String(x).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function kapak(id) { return (window.KAPAKLAR || {})[id] || ""; }
  function durumEtiket(k) {
    if (k.tip === "sesli") return S.ses[k.id] ? ["Dinlendi", "okundu"] : ["Dinle", "yeni"];
    var d = kd(k.id);
    if (d.durum === "okundu") return ["✓ Okundu", "okundu"];
    if (d.durum === "devam") return ["Devam ediyor", "devam"];
    if (d.durum === "tekrar") return ["Tekrar dene", "tekrar"];
    return ["Okunmadı", "yeni"];
  }
  function zenListesi(k) {
    if (k.tip === "dijital") return k.zen || [];
    if (k.tip === "zengin") { var a = []; k.bolumler.forEach(function (b) { a = a.concat(Array.isArray(b.zen) ? b.zen : [b.zen]); }); return a; }
    return [];
  }

  /* ---------- ekran geçişi ---------- */
  function git(ekran) {
    S.odak = null;
    if (ekran === "karne") { ekran = "liste"; S.odak = "kp-b-karne"; }
    S.ekran = ekran;
    var gorunen = ekran === "liste" && S.tasarim === "B" && !S.odak ? "adalar" : ekran;
    var hepsi = document.querySelectorAll("#kp .kp-ekran");
    for (var i = 0; i < hepsi.length; i++) hepsi[i].hidden = hepsi[i].getAttribute("data-ekran") !== gorunen;
    if (gorunen === "adalar") { cizListe(); cizAdalar(); } else ({ada: cizAda, liste: cizListe, detay: cizDetay, onay: cizOnay, okuyucu: cizOkuyucu, soru: cizSoru, sonuc: function () {}, zen: cizZen, sesli: cizSesli})[ekran]();
    cizRehber();
    var pc = document.getElementById("page-content"); if (pc) pc.scrollTop = 0; window.scrollTo(0, 0);
    if (S.odak) kaydir(S.odak, true);
  }
  function kaydir(id, ani) { var el = $(id); if (el && el.scrollIntoView) el.scrollIntoView({block: "start", behavior: ani ? "auto" : "smooth"}); }

  function cizRehber() {
    var b = document.querySelectorAll("[data-akis]");
    for (var i = 0; i < b.length; i++) b[i].setAttribute("aria-selected", b[i].getAttribute("data-akis") === S.akis ? "true" : "false");
    var tb = document.querySelectorAll("[data-tasarim]");
    for (var j = 0; j < tb.length; j++) tb[j].setAttribute("aria-pressed", tb[j].getAttribute("data-tasarim") === S.tasarim ? "true" : "false");
    var anahtar = S.ekran === "soru" && S.test ? "soru:" + S.test.mod : S.odak === "kp-b-karne" ? "karne" : S.ekran;
    var adimlar = AKIS[S.akis].adimlar, aktif = -1;
    adimlar.forEach(function (a, i) { if (a[0] === anahtar || (a[0] === "soru" && S.ekran === "soru")) aktif = i; });
    $("kp-adimlar").innerHTML = adimlar.map(function (a, i) {
      return '<li class="' + (i === aktif ? "aktif" : i < aktif ? "gecti" : "") + '"><span>' + (i + 1) + "</span>" + esc(a[1]) + "</li>";
    }).join("");
  }

  /* ---------- 1. liste ---------- */
  function kart(k) {
    var e = durumEtiket(k), odev = ODEV[k.id] && kd(k.id).durum !== "okundu";
    return '<button type="button" class="kp-kitap" data-kitap="' + k.id + '">' +
      '<span class="kp-kapak-kutu"><img src="' + kapak(k.id) + '" alt=""><span class="kp-tip-serit kp-t-' + TIP[k.tip].renk + '">' + TIP[k.tip].ad + "</span></span>" +
      '<span class="kp-k-ad">' + esc(k.ad) + "</span>" +
      '<span class="kp-k-alt">' + esc(k.tip === "sesli" ? k.sinif : k.yazar) + "</span>" +
      '<span class="kp-durum kp-d-' + e[1] + '">' + e[0] + "</span>" +
      (odev ? '<span class="kp-odev-etiket">Görev · son gün ' + ODEV[k.id] + "</span>" : "") + "</button>";
  }
  function cizListe() {
    var sek = document.querySelectorAll("[data-filtre]");
    for (var i = 0; i < sek.length; i++) sek[i].setAttribute("aria-selected", sek[i].getAttribute("data-filtre") === S.filtre ? "true" : "false");
    $("kp-durum").value = S.durumF; $("kp-ara").value = S.ara;
    var ara = S.ara.trim().toLocaleLowerCase("tr");
    var liste = KITAPLAR.filter(function (k) {
      if (S.filtre !== "tumu" && k.tip !== S.filtre) return false;
      if (ara && (k.ad + " " + k.yazar).toLocaleLowerCase("tr").indexOf(ara) < 0) return false;
      if (S.durumF !== "tumu") {
        var d = k.tip === "sesli" ? (S.ses[k.id] ? "okundu" : "yeni") : kd(k.id).durum;
        if (d === "tekrar") d = "devam";
        if (d !== S.durumF) return false;
      }
      return true;
    });
    cizDash();
    $("kp-izgara").innerHTML = liste.map(kart).join("");
    $("kp-izgara").hidden = !liste.length;
    $("kp-bos").hidden = !!liste.length;
  }

  function cizDash() {
    var okunan = KITAPLAR.filter(function (k) { return k.tip !== "sesli" && kd(k.id).durum === "okundu"; });
    $("kp-dash-okunan").textContent = okunan.length;
    $("kp-dash-sayfa").textContent = okunan.reduce(function (t, k) { return t + k.sayfa; }, 0);
    $("kp-dash-anlama").textContent = okunan.length ? "%" + Math.round(okunan.reduce(function (t, k) { return t + kd(k.id).puan; }, 0) / okunan.length) : "–";
    $("kp-dash-dinlenen").textContent = Object.keys(S.ses).length;
    /* beceri bazlı öneri (DEC-01'e bağlı) */
    var top = {};
    okunan.forEach(function (k) { var b = kd(k.id).beceri || {}; Object.keys(b).forEach(function (x) { top[x] = top[x] || [0, 0]; top[x][0] += b[x][0]; top[x][1] += b[x][1]; }); });
    var zayif = Object.keys(top).sort(function (a, b) { return top[a][0] / top[a][1] - top[b][0] / top[b][1]; })[0];
    var oneri = KITAPLAR.filter(function (k) { return k.tip !== "sesli" && kd(k.id).durum === "yeni" && !ODEV[k.id]; })
      .sort(function (a, b) { return (b.tip === "zengin") - (a.tip === "zengin"); }).slice(0, 4);
    $("kp-dash-oneri-not").textContent = zayif ? "“" + zayif + "” becerini geliştirmen için seçildi." : "Sınıf düzeyine uygun kitaplar.";
    $("kp-dash-oneri").innerHTML = oneri.map(function (k) {
      return '<button type="button" class="kp-oneri-kart" data-kitap="' + k.id + '"><img src="' + kapak(k.id) + '" alt=""><span><b>' + esc(k.ad) + '</b><small>' + TIP[k.tip].ad + " · " + k.sayfa + " sayfa</small></span></button>";
    }).join("");
    var devam = KITAPLAR.filter(function (k) { return k.tip !== "sesli" && (kd(k.id).durum === "devam" || kd(k.id).durum === "tekrar"); })[0];
    if (devam) {
      var d = kd(devam.id), yuzde, alt;
      if (devam.id === "horoz-zo" && d.durum === "devam") { yuzde = Math.round((S.okuyucu + 1) / window.HOROZ.sayfalar.length * 100); alt = "Sayfa " + (S.okuyucu + 1) + " / " + window.HOROZ.sayfalar.length; }
      else if (devam.tip === "zengin") { yuzde = Math.round((d.bolum || 0) / (devam.bolumler.length + 1) * 100); alt = "Bölüm " + ((d.bolum || 0) + 1) + " seni bekliyor"; }
      else { yuzde = 50; alt = d.durum === "tekrar" ? "Değerlendirmeyi tekrar dene" : "Değerlendirme yarıda"; }
      $("kp-dash-devam").innerHTML = '<img src="' + kapak(devam.id) + '" alt=""><div><small>' + TIP[devam.tip].ad + '</small><b>' + esc(devam.ad) + '</b><span class="kp-ilerleme"><i style="width:' + yuzde + '%"></i></span><small>' + alt + " · %" + yuzde + '</small><button type="button" class="btn" data-kitap="' + devam.id + '">Devam et</button></div>';
    } else {
      $("kp-dash-devam").innerHTML = '<div><b>Yarım kalan kitabın yok</b><small>Önerilerden ya da listeden yeni bir kitap seç.</small></div>';
    }
    cizGorevler(); cizGrafik(); cizBeceri();
  }

  function gorevIlerleme(k) {
    var d = kd(k.id);
    if (d.durum === "okundu") return [100, "Tamamlandı · %" + d.puan];
    if (k.tip === "zengin") { var b = d.bolum || 0; return [Math.round(b / (k.bolumler.length + 1) * 100), b >= k.bolumler.length ? "Final kaldı" : "Bölüm " + b + "/" + k.bolumler.length]; }
    if (k.id === "horoz-zo") return [Math.round((S.okuyucu + 1) / window.HOROZ.sayfalar.length * 100), "Sayfa " + (S.okuyucu + 1) + "/" + window.HOROZ.sayfalar.length];
    if (d.durum === "tekrar") return [50, "Değerlendirmeyi tekrar dene"];
    if (d.durum === "devam") return [50, "Değerlendirme yarıda"];
    return [0, "Başlamadın"];
  }
  function gorevKart(g) {
      var k = byId[g.kitap], il = gorevIlerleme(k), kalan = g.son - BUGUN, bitti = il[0] === 100;
      var sag = bitti ? '<em class="kp-gun tamam">✓</em>' : '<em class="kp-gun' + (kalan <= 3 ? " acil" : "") + '">' + kalan + "<small>gün</small></em>";
      return '<button type="button" class="kp-gorev" data-kitap="' + k.id + '"><img src="' + kapak(k.id) + '" alt=""><span class="kp-gorev-orta"><b>' + esc(k.ad) + "</b><small>" + esc(g.is) + " · " + esc(g.veren) + '</small><span class="kp-ilerleme"><i style="width:' + il[0] + '%"></i></span><small>' + il[1] + " · son gün " + g.son + " " + (g.sonAy || "Aralık") + "</small></span>" + sag + "</button>";
  }
  function cizGorevler() {
    var aktif = GOREV.filter(function (g) { return kd(g.kitap).durum !== "okundu"; });
    var tamam = GOREV.filter(function (g) { return kd(g.kitap).durum === "okundu"; });
    $("kp-g-aktif-n").textContent = aktif.length; $("kp-g-tamam-n").textContent = tamam.length;
    $("kp-nav-gorev").textContent = aktif.length || "";
    var sek = document.querySelectorAll("[data-gorev-sekme]");
    for (var i = 0; i < sek.length; i++) sek[i].setAttribute("aria-selected", sek[i].getAttribute("data-gorev-sekme") === S.gorevSekme ? "true" : "false");
    var liste = S.gorevSekme === "aktif" ? aktif.sort(function (a, b) { return a.son - b.son; }) : tamam;
    $("kp-gorevler").innerHTML = liste.length ? liste.map(gorevKart).join("") : '<p class="kp-gorev-bos">' + (S.gorevSekme === "aktif" ? "Aktif okuma görevin yok. 🎉" : "Henüz tamamladığın görev yok.") + "</p>";
  }
  /* ---------- 1B. okuma adaları (tasarım B) ---------- */
  var ADA = {zengin: ["Zenginleştirilmiş Ada", "Bölüm bölüm oku, her bölümde bir sandık aç. Sandıkta bilgi kartları, videolar ve etkinlikler var."],
    dijital: ["Dijital Kitaplar Adası", "Kitabın tamamı burada. Sayfa sayfa oku, bitirince soruları çöz, ek içerikleri aç."],
    standart: ["Değerlendirme Adası", "Elindeki basılı kitabı okudun mu? Fenerin sorularını cevapla, kitabı Okundu yap."],
    sesli: ["Sesli Kitaplar Adası", "Kulaklığını tak, dinle ve hayal et."]};
  var LIG = [["Ela K.", 720], ["Mert A.", 655], ["Zeynep T.", 610], ["Ali R.", 540], ["Defne S.", 470], ["Can B.", 415], ["Elif Y.", 380], ["Kerem D.", 325], ["Ada N.", 290]];
  function ligPuani(tip) {
    var p = 0;
    KITAPLAR.forEach(function (k) {
      if (tip && k.tip !== tip) return;
      if (k.tip === "sesli") { if (S.ses[k.id]) p += 10; return; }
      var d = kd(k.id); if (d.durum !== "okundu") return;
      p += 50; var b = d.beceri || {}; Object.keys(b).forEach(function (x) { p += b[x][0] * 5; });
    });
    return p;
  }
  function adaSay(tip) {
    var hepsi = KITAPLAR.filter(function (k) { return k.tip === tip; });
    var bitti = hepsi.filter(function (k) { return tip === "sesli" ? S.ses[k.id] : kd(k.id).durum === "okundu"; });
    return [bitti.length, hepsi.length];
  }
  function cizAdalar() {
    Object.keys(ADA).forEach(function (t) {
      var n = adaSay(t);
      $("kp-ada-bar-" + t).style.width = Math.round(n[0] / n[1] * 100) + "%";
      $("kp-ada-say-" + t).textContent = n[0] + "/" + n[1] + (t === "sesli" ? " dinlendi" : " okundu");
    });
    var aktif = GOREV.filter(function (g) { return kd(g.kitap).durum !== "okundu"; }).sort(function (a, b) { return a.son - b.son; });
    $("kp-liman-alt").textContent = aktif.length ? aktif.length + " aktif görev · en yakını " + (aktif[0].son - BUGUN) + " gün" : "Aktif görev yok";
    $("kp-ada-gorevler").innerHTML = aktif.length ? aktif.map(gorevKart).join("") : '<p class="kp-gorev-bos">Aktif okuma görevin yok. 🎉</p>';
    var ben = ligPuani(), tablo = LIG.concat([["Sen (Deniz Y.)", ben, true]]).sort(function (a, b) { return b[1] - a[1]; });
    var sira = tablo.findIndex(function (r) { return r[2]; }) + 1;
    $("kp-lig-sira").textContent = sira + ".";
    $("kp-lig-puan").textContent = ben;
    $("kp-lig-tablo").innerHTML = tablo.map(function (r, i) {
      return '<li class="' + (r[2] ? "ben" : "") + (i < 3 ? " ust" : "") + '"><span>' + (i + 1) + '</span><b>' + esc(r[0]) + "</b><em>" + r[1] + "</em></li>";
    }).join("");
  }
  function cizAda() {
    var t = S.ada, n = adaSay(t);
    $("kp-ada-bas").className = "kp-ada-bas kp-ada-bas-" + t;
    $("kp-ada-resim").innerHTML = document.querySelector(".kp-ada-" + t + " svg").outerHTML;
    $("kp-ada-ad").textContent = ADA[t][0]; $("kp-ada-alt").textContent = ADA[t][1];
    $("kp-ada-okundu").textContent = n[0] + "/" + n[1];
    $("kp-ada-okundu").nextElementSibling.textContent = t === "sesli" ? "dinlendi" : "okundu";
    $("kp-ada-puan").textContent = ligPuani(t);
    $("kp-ada-izgara").innerHTML = KITAPLAR.filter(function (k) { return k.tip === t; }).map(kart).join("");
  }

  function okunanlar() { return KITAPLAR.filter(function (k) { return k.tip !== "sesli" && kd(k.id).durum === "okundu"; }); }
  function cizGrafik() {
    var sek = document.querySelectorAll("[data-olcu]");
    for (var i = 0; i < sek.length; i++) sek[i].setAttribute("aria-selected", sek[i].getAttribute("data-olcu") === S.olcu ? "true" : "false");
    var deger = AYLAR.map(function () { return 0; }), ok = okunanlar();
    ok.forEach(function (k) { var a = kd(k.id).ay; if (a != null) deger[a] += S.olcu === "kitap" ? 1 : k.sayfa; });
    var ust = Math.max.apply(null, deger.concat([S.olcu === "kitap" ? 4 : 100]));
    $("kp-grafik").innerHTML = AYLAR.map(function (ad, i) {
      var gelecek = i > BU_AY, h = Math.round(deger[i] / ust * 100);
      return '<button type="button" class="kp-sutun' + (i === S.ay ? " secili" : "") + (i === BU_AY ? " bu-ay" : "") + '" data-ay="' + i + '"' + (gelecek ? " disabled" : "") +
        ' aria-label="' + AY_TAM[i] + ": " + deger[i] + " " + (S.olcu === "kitap" ? "kitap" : "sayfa") + '"><span class="kp-sutun-alan"><em>' + (gelecek ? "" : deger[i]) + '</em><i style="height:' + h + '%"></i></span><span class="kp-sutun-ad">' + ad + "</span></button>";
    }).join("");
    var buAy = ok.filter(function (k) { return kd(k.id).ay === S.ay; });
    $("kp-ay-baslik").textContent = AY_TAM[S.ay] + (S.ay === BU_AY ? " (bu ay)" : "") + ": " + buAy.length + " kitap · " + buAy.reduce(function (t, k) { return t + k.sayfa; }, 0) + " sayfa";
    $("kp-ay-liste").innerHTML = buAy.map(function (k) { var d = kd(k.id); return '<li><img src="' + kapak(k.id) + '" alt=""><span><b>' + esc(k.ad) + "</b><small>" + TIP[k.tip].ad + " · " + d.tarih + "</small></span><em>%" + d.puan + "</em></li>"; }).join("");
    $("kp-ay-bos").hidden = !!buAy.length;
  }
  function cizBeceri() {
    var top = {};
    okunanlar().forEach(function (k) { var b = kd(k.id).beceri || {}; Object.keys(b).forEach(function (x) { top[x] = top[x] || [0, 0]; top[x][0] += b[x][0]; top[x][1] += b[x][1]; }); });
    $("kp-k-beceri").innerHTML = BECERI.map(function (b) { return top[b] ? beceriSatir(b, top[b]) : '<div class="kp-beceri bos"><span>' + b + '</span><span class="kp-cubuk"></span><b>–</b></div>'; }).join("");
    var zayif = BECERI.filter(function (b) { return top[b]; }).sort(function (a, b) { return top[a][0] / top[a][1] - top[b][0] / top[b][1]; })[0];
    $("kp-k-oneri").innerHTML = zayif ? "En çok gelişebileceğin beceri: <b>" + esc(zayif) + '</b>. <button type="button" class="kp-link" data-kaydir="kp-b-oneri">Bunun için önerilen kitaplar</button>' : "";
  }

  /* ---------- 2. detay ---------- */
  function cizDetay() {
    var k = byId[S.kitap]; if (!k) return git("liste");
    var d = kd(k.id);
    $("kp-d-kapak").src = kapak(k.id); $("kp-d-kapak").alt = k.ad + " kapağı";
    $("kp-d-tip").textContent = TIP[k.tip].ad; $("kp-d-tip").className = "kp-rozet kp-t-" + TIP[k.tip].renk;
    $("kp-d-ad").textContent = k.ad;
    $("kp-d-yazar").textContent = k.yazar; $("kp-d-yayinevi").textContent = k.yayinevi;
    $("kp-d-sayfa").textContent = k.sayfa; $("kp-d-sinif").textContent = k.sinif; $("kp-d-tur").textContent = k.tur;
    $("kp-d-ozet").textContent = k.ozet;
    $("kp-d-aciklama").innerHTML = "<strong>" + TIP[k.tip].ad + " kitap.</strong> " + esc(TIP[k.tip].aciklama);
    var od = $("kp-d-odev");
    od.hidden = !(ODEV[k.id] && d.durum !== "okundu");
    od.textContent = "Bu kitap okuma görevlerinde. Son gün: " + ODEV[k.id] + ".";
    var cta = "";
    if (d.durum === "okundu") {
      cta = '<span class="kp-okundu">✓ Okundu · %' + d.puan + "</span>";
      if (zenListesi(k).length) cta += '<button type="button" class="btn kp-btn-ikincil" data-zen-ac="0">İçerikleri gör</button>';
      cta += '<button type="button" class="kp-link" data-git="karne">Beceri karneme bak</button>';
    } else if (k.tip === "standart") {
      cta = S.test && S.test.kitap === k.id && S.test.i > 0
        ? '<button type="button" class="btn" data-devam>Kaldığın yerden devam et (Soru ' + (S.test.i + 1) + ")</button>"
        : '<button type="button" class="btn" data-git="onay">' + (d.durum === "tekrar" ? "Değerlendirmeyi tekrar dene" : "Okudum, değerlendirmeye geç") + "</button>";
    } else if (k.tip === "dijital") {
      if (k.id !== "horoz-zo") cta = '<button type="button" class="btn" disabled>Okumaya başla</button><span class="kp-kucuk">Prototipte yalnız “3D Gözlüklü Horoz ZO” sayfaları var.</span>';
      else if (d.durum === "tekrar") cta = '<button type="button" class="btn" data-test="kitap">Soruları tekrar dene</button><button type="button" class="kp-link" data-git="okuyucu">Kitabı yeniden oku</button>';
      else cta = '<button type="button" class="btn" data-git="okuyucu">' + (S.okuyucu > 0 ? "Okumaya devam et (Sayfa " + (S.okuyucu + 1) + ")" : "Okumaya başla") + "</button>";
    } else if (k.tip === "zengin") {
      var acik = d.bolum || 0;
      cta = acik >= k.bolumler.length
        ? '<button type="button" class="btn kp-btn-pembe" data-test="final">Final değerlendirmesine başla</button>'
        : '<span class="kp-kucuk">Sıradaki: Bölüm ' + (acik + 1) + " · sayfa " + esc(k.bolumler[acik].sayfalar) + "</span>";
    }
    $("kp-d-cta").innerHTML = cta;
    var bl = $("kp-bolumler");
    bl.hidden = k.tip !== "zengin";
    if (k.tip === "zengin") {
      var acikB = d.bolum || 0;
      $("kp-bolum-liste").innerHTML = k.bolumler.map(function (b, i) {
        var zen = Array.isArray(b.zen) ? b.zen : [b.zen];
        var hal = i < acikB ? "bitti" : i === acikB ? "acik" : "kilit";
        var sag = hal === "bitti"
          ? zen.map(function (z, j) { return '<button type="button" class="kp-zen-cip" data-zen-ac="' + zenIndex(k, i, j) + '" title="' + h5pTip(z)[0] + '">▶ ' + esc(z.tur) + ": " + esc(z.ad) + "</button>"; }).join("")
          : hal === "acik" ? '<button type="button" class="btn" data-test="bolum" data-bolum="' + i + '">Bölümü okudum, soruları aç</button>'
          : '<span class="kp-kilit">🔒 Önceki bölümü tamamla</span>';
        return '<li class="kp-bolum kp-b-' + hal + '"><div><b>Bölüm ' + (i + 1) + ": " + esc(b.ad) + "</b><small>Sayfa " + esc(b.sayfalar) + " · " + b.sorular.length + " soru · Açılacak: " + zen.map(function (z) { return esc(z.tur); }).join(", ") + '</small></div><div class="kp-bolum-sag">' + sag + "</div></li>";
      }).join("") + '<li class="kp-bolum kp-b-' + (acikB >= k.bolumler.length ? (d.durum === "okundu" ? "bitti" : "acik") : "kilit") + '"><div><b>Final değerlendirmesi</b><small>' + k.final.length + " soru · kitabın tamamından</small></div><div class=\"kp-bolum-sag\">" + (d.durum === "okundu" ? "✓" : acikB >= k.bolumler.length ? "Açık" : "🔒") + "</div></li>";
    }
  }
  function zenIndex(k, bi, j) { var n = 0; for (var i = 0; i < bi; i++) n += (Array.isArray(k.bolumler[i].zen) ? k.bolumler[i].zen.length : 1); return n + j; }

  /* ---------- 3. onay ---------- */
  function cizOnay() {
    var k = byId[S.kitap];
    $("kp-o-soru").textContent = k.sorular.length + " soru var, yaklaşık " + Math.ceil(k.sorular.length * 0.75) + " dakika sürer.";
    $("kp-o-okudum").checked = false; $("kp-o-basla").disabled = true;
  }

  /* ---------- 4. okuyucu ---------- */
  function cizOkuyucu() {
    var H = window.HOROZ, i = S.okuyucu, son = H.sayfalar.length - 1;
    $("kp-r-ad").textContent = byId["horoz-zo"].ad;
    $("kp-r-sayfa").textContent = "Sayfa " + (i + 1) + " / " + H.sayfalar.length;
    $("kp-r-bar").style.width = Math.round((i + 1) / H.sayfalar.length * 100) + "%";
    $("kp-r-img").src = H.sayfalar[i];
    $("kp-r-not").textContent = i === son ? "Prototip: kitabın " + H.toplam + " sayfasından ilk " + H.sayfalar.length + " sayfa gösteriliyor." : "";
    $("kp-r-onceki").disabled = i === 0;
    $("kp-r-sonraki").hidden = i === son;
    $("kp-r-bitir").hidden = i !== son;
    var d = kd("horoz-zo"); if (d.durum === "yeni") d.durum = "devam";
  }

  /* ---------- 5. soru ---------- */
  function testBaslat(mod, bolum) {
    var k = byId[S.kitap], sorular, baslik;
    if (mod === "bolum") { sorular = k.bolumler[bolum].sorular; baslik = "Bölüm " + (bolum + 1) + " · " + k.bolumler[bolum].ad; }
    else if (mod === "final") { sorular = k.final; baslik = "Final · " + k.ad; }
    else { sorular = k.sorular; baslik = k.ad; }
    S.test = {kitap: k.id, mod: mod, bolum: bolum, sorular: sorular, i: 0, cevap: [], secili: null, baslik: baslik, hataGosterildi: false};
    var d = kd(k.id); if (d.durum === "yeni") d.durum = "devam";
    git("soru");
  }
  function cizSoru() {
    var t = S.test, q = t.sorular[t.i];
    $("kp-s-baslik").textContent = t.baslik;
    $("kp-s-sayac").textContent = "Soru " + (t.i + 1) + " / " + t.sorular.length;
    $("kp-s-bar").style.width = Math.round(t.i / t.sorular.length * 100) + "%";
    $("kp-s-metin").textContent = q.s;
    $("kp-s-secenekler").innerHTML = q.c.map(function (c, j) {
      return '<button type="button" role="radio" aria-checked="' + (t.secili === j) + '" class="kp-secenek' + (t.secili === j ? " secili" : "") + '" data-sec="' + j + '"><span>' + "ABCD"[j] + "</span>" + esc(c) + "</button>";
    }).join("");
    $("kp-s-onayla").disabled = t.secili === null;
    $("kp-s-onayla").textContent = t.i === t.sorular.length - 1 ? "Cevabı onayla ve bitir" : "Cevabı onayla";
    $("kp-s-hata").hidden = true;
  }
  function onayla(zorla) {
    var t = S.test; if (t.secili === null) return;
    if (S.hataSim && !zorla && !t.hataGosterildi) { t.hataGosterildi = true; $("kp-s-hata").hidden = false; return; }
    t.hataGosterildi = false;
    t.cevap.push(t.secili); t.secili = null; t.i++;
    if (t.i < t.sorular.length) return cizSoru();
    bitir();
  }
  function bitir() {
    var t = S.test, k = byId[t.kitap], d = kd(k.id);
    var dogru = 0, bec = {};
    t.sorular.forEach(function (q, i) {
      var ok = t.cevap[i] === q.d; if (ok) dogru++;
      var b = soruBeceri(q); bec[b] = bec[b] || [0, 0]; bec[b][1]++; if (ok) bec[b][0]++;
    });
    var oran = dogru / t.sorular.length, yuzde = Math.round(oran * 100);
    var gecti, baslik, metin, cta = "", zenAd = null;
    if (t.mod === "bolum") {
      gecti = dogru >= BOLUM_ESIK;
      if (gecti) {
        d.bolum = Math.max(d.bolum || 0, t.bolum + 1);
        var zz = k.bolumler[t.bolum].zen; zz = Array.isArray(zz) ? zz : [zz];
        zenAd = zz.map(function (z) { return z.tur + ": " + z.ad; }).join(" · ");
        baslik = "Bölüm " + (t.bolum + 1) + " tamam!";
        metin = d.bolum >= k.bolumler.length ? "Tüm bölümleri bitirdin. Şimdi final değerlendirmesi açıldı." : "Bölüm " + (t.bolum + 2) + " açıldı.";
        cta = '<button type="button" class="btn kp-btn-turuncu" data-zen-ac="' + zenIndex(k, t.bolum, 0) + '">Açılan içeriğe bak</button><button type="button" class="btn kp-btn-ikincil" data-git="detay">Bölümlere dön</button>';
      } else {
        baslik = "Bu bölümü bir daha gözden geçir";
        metin = "3 sorudan en az 2'sini doğru cevaplayınca sonraki bölüm ve ek içerik açılır. Sayfa " + k.bolumler[t.bolum].sayfalar + " arasına tekrar göz at.";
        cta = '<button type="button" class="btn" data-test="bolum" data-bolum="' + t.bolum + '">Soruları tekrar dene</button><button type="button" class="btn kp-btn-ikincil" data-git="detay">Bölümlere dön</button>';
      }
    } else {
      gecti = oran >= ESIK;
      d.deneme = (d.deneme || 0) + 1;
      if (gecti) {
        d.durum = "okundu"; d.puan = yuzde; d.tarih = "9 Aralık"; d.ay = BU_AY; d.beceri = bec; S.ay = BU_AY;
        baslik = "Tebrikler, kitabı bitirdin!";
        metin = k.ad + " Aralık okumalarına ve beceri karnene eklendi.";
        var zl = zenListesi(k);
        if (k.tip === "dijital" && zl.length) zenAd = zl.map(function (z) { return z.tur + ": " + z.ad; }).join(" · ");
        cta = (k.tip === "dijital" && zl.length ? '<button type="button" class="btn kp-btn-turuncu" data-zen-ac="0">Açılan içeriklere bak</button>' : "") +
              '<button type="button" class="btn" data-git="karne">Beceri karneme bak</button><button type="button" class="btn kp-btn-ikincil" data-git="liste">Yeni kitap seç</button>';
      } else {
        if (d.durum !== "okundu") d.durum = "tekrar";
        baslik = oran >= 0.5 ? "Neredeyse oldu!" : "Bir daha deneyelim";
        metin = "Okundu için en az %" + Math.round(ESIK * 100) + " doğru gerekiyor. Kitabın zorlandığın bölümlerine tekrar göz atıp yeniden deneyebilirsin. (" + d.deneme + ". deneme)";
        cta = '<button type="button" class="btn" data-test="' + t.mod + '">Tekrar dene</button><button type="button" class="btn kp-btn-ikincil" data-git="detay">Kitaba dön</button>';
      }
    }
    $("kp-c-yuzde").textContent = "%" + yuzde;
    $("kp-c-halka").className = "kp-halka " + (gecti ? "iyi" : "zayif");
    $("kp-c-halka").style.setProperty("--oran", yuzde);
    $("kp-c-baslik").textContent = baslik; $("kp-c-metin").textContent = metin + " (" + dogru + "/" + t.sorular.length + " doğru)";
    $("kp-c-rozet").hidden = !(gecti && t.mod !== "bolum");
    $("kp-c-zen").hidden = !zenAd; $("kp-c-zen-ad").textContent = zenAd || "";
    $("kp-c-beceri").innerHTML = t.mod === "bolum" ? "" : "<h2>Bu kitapta becerilerin</h2>" + Object.keys(bec).map(function (b) { return beceriSatir(b, bec[b]); }).join("");
    $("kp-c-cta").innerHTML = cta;
    S.test = null;
    git("sonuc");
  }
  function beceriSatir(b, v) {
    var o = v[1] ? Math.round(v[0] / v[1] * 100) : 0;
    return '<div class="kp-beceri"><span>' + esc(b) + '</span><span class="kp-cubuk"><i class="' + (o >= 80 ? "iyi" : o >= 50 ? "orta" : "zayif") + '" style="width:' + o + '%"></i></span><b>' + v[0] + "/" + v[1] + "</b></div>";
  }

  /* ---------- 7. zenginleştirme ---------- */
  function cizZen() {
    var k = byId[S.kitap], liste = zenListesi(k), z = liste[S.zen] || liste[0];
    $("kp-z-tur").textContent = z.tur; $("kp-z-ad").textContent = z.ad;
    var ht = h5pTip(z); $("kp-z-h5p").textContent = ht[0]; $("kp-z-h5p-ad").textContent = ht[1];
    var c = z.icerik, html = "";
    $("kp-z-video").hidden = !c.video;
    if (c.video) $("kp-z-video").textContent = "▶ " + z.tur + " · " + c.video + " — etkileşimli video (prototipte oynatılmaz)";
    if (c.liste) html = c.liste.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    else if (c.eslestir) html = c.eslestir.map(function (p) { return "<li><b>" + esc(p[0]) + "</b> — " + esc(p[1]) + "</li>"; }).join("");
    else if (c.sirala) html = '<li class="kp-yonerge">' + esc(c.yonerge || "Doğru sırayla dokun.") + '</li><li><div class="kp-sirala" data-dizi="' + esc(JSON.stringify(c.sirala)) + '">' +
        c.sirala.slice().sort().map(function (x) { return '<button type="button" class="kp-zen-cip" data-sira="' + esc(x) + '">' + esc(x) + "</button>"; }).join("") + '</div><span id="kp-sira-sonuc" class="kp-kucuk"></span></li>';
    else if (c.harita) html = c.harita.map(function (h) { return "<li><b>" + esc(h.ad) + ":</b> " + esc(h.alinti) + "</li>"; }).join("");
    else if (c.secim) html = "<li>" + esc(c.secim.sahne) + "</li><li><b>" + esc(c.secim.soru) + "</b></li>";
    else if (c.harf) html = c.harf.map(function (h) { return "<li>" + esc(h[0]) + " → eksik harf: <b>" + esc(h[1]) + "</b></li>"; }).join("");
    else if (c.ay) html = c.ay.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    $("kp-z-liste").innerHTML = html;
    $("kp-z-devam").textContent = S.zen < liste.length - 1 && (k.tip === "dijital" || zenAcik(k, S.zen + 1)) ? "Sonraki içerik" : "Kitaba dön";
  }
  function zenAcik(k, idx) {
    if (k.tip !== "zengin") return true;
    var b = kd(k.id).bolum || 0, n = 0;
    for (var i = 0; i < b; i++) n += Array.isArray(k.bolumler[i].zen) ? k.bolumler[i].zen.length : 1;
    return idx < n;
  }

  /* ---------- 8. sesli ---------- */
  var zamanlayici = null, gecen = 0;
  function cizSesli() {
    var k = byId[S.kitap];
    $("kp-a-kapak").src = kapak(k.id); $("kp-a-kapak").alt = k.ad + " kapağı";
    $("kp-a-ad").textContent = k.ad;
    gecen = S.ses[k.id] ? 270 : 0; sesGuncelle();
  }
  function sesGuncelle() {
    $("kp-a-bar").style.width = Math.round(gecen / 270 * 100) + "%";
    $("kp-a-gecen").textContent = Math.floor(gecen / 60) + ":" + ("0" + gecen % 60).slice(-2);
    $("kp-a-oynat").textContent = zamanlayici ? "❚❚ Duraklat" : "▶ Dinle";
    $("kp-a-durum").textContent = S.ses[S.kitap] ? "✓ Dinlendi — Okuma Karnem'e eklendi." : "";
  }
  function sesDurdur() { if (zamanlayici) { clearInterval(zamanlayici); zamanlayici = null; } }
  function sesBitti() { sesDurdur(); gecen = 270; S.ses[S.kitap] = true; sesGuncelle(); }

  /* ---------- olaylar ---------- */
  function kitapAc(id) {
    S.kitap = id; var k = byId[id];
    if (k.tip === "sesli") { sesDurdur(); return git("sesli"); }
    git("detay");
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("button") : null;
    if (!t || !$("kp").contains(t)) return;
    var a;
    if ((a = t.getAttribute("data-akis"))) {
      S.akis = a; sesDurdur();
      if (a === "karne") return git("karne");
      if (a === "sesli") { S.filtre = "sesli"; S.durumF = "tumu"; S.ara = ""; return git("liste"); }
      S.filtre = "tumu"; S.kitap = AKIS[a].kitap; return git("liste");
    }
    if ((a = t.getAttribute("data-filtre"))) { S.filtre = a; return cizListe(); }
    if ((a = t.getAttribute("data-kaydir"))) return kaydir(a);
    if ((a = t.getAttribute("data-tasarim"))) { S.tasarim = a; return git("liste"); }
    if ((a = t.getAttribute("data-ada"))) { S.ada = a; return git("ada"); }
    if ((a = t.getAttribute("data-gorev-sekme"))) { S.gorevSekme = a; return cizGorevler(); }
    if ((a = t.getAttribute("data-olcu"))) { S.olcu = a; return cizGrafik(); }
    if ((a = t.getAttribute("data-ay")) !== null) { S.ay = +a; return cizGrafik(); }
    if ((a = t.getAttribute("data-filtre-git"))) { S.filtre = a; cizListe(); var g = $("kp-izgara"); if (g.scrollIntoView) g.scrollIntoView({block: "start"}); return; }
    if ((a = t.getAttribute("data-kitap"))) return kitapAc(a);
    if ((a = t.getAttribute("data-git"))) { sesDurdur(); return git(a); }
    if ((a = t.getAttribute("data-test"))) return testBaslat(a, +t.getAttribute("data-bolum"));
    if (t.hasAttribute("data-devam")) return git("soru");
    if ((a = t.getAttribute("data-zen-ac")) !== null) { S.zen = +a; return git("zen"); }
    if ((a = t.getAttribute("data-sec")) !== null) { S.test.secili = +a; return cizSoru(); }
    if ((a = t.getAttribute("data-sira")) !== null) {
      var kutu = t.parentNode, dizi = JSON.parse(kutu.getAttribute("data-dizi")), n = kutu.querySelectorAll(".dogru").length;
      if (dizi[n] === a) { t.classList.add("dogru"); t.disabled = true; $("kp-sira-sonuc").textContent = n + 1 === dizi.length ? "Harika, doğru sıra!" : ""; }
      else $("kp-sira-sonuc").textContent = "Bu değil, tekrar düşün.";
      return;
    }
    switch (t.id) {
      case "kp-sifirla": sesDurdur(); S = ilkDurum(); $("kp-hata-sim").checked = false; return git("liste");
      case "kp-filtre-temizle": S.filtre = "tumu"; S.durumF = "tumu"; S.ara = ""; return cizListe();
      case "kp-o-basla": return testBaslat("kitap");
      case "kp-r-onceki": S.okuyucu--; return cizOkuyucu();
      case "kp-r-sonraki": S.okuyucu++; return cizOkuyucu();
      case "kp-r-bitir": return testBaslat("kitap");
      case "kp-s-onayla": return onayla(false);
      case "kp-s-tekrar": return onayla(true);
      case "kp-s-cik": return git("detay");
      case "kp-z-devam":
        var k = byId[S.kitap];
        if (S.zen < zenListesi(k).length - 1 && (k.tip === "dijital" || zenAcik(k, S.zen + 1))) { S.zen++; return cizZen(); }
        return git("detay");
      case "kp-a-oynat":
        if (zamanlayici) sesDurdur();
        else zamanlayici = setInterval(function () { gecen += 15; if (gecen >= 270) sesBitti(); else sesGuncelle(); }, 250);
        return sesGuncelle();
      case "kp-a-bitir": return sesBitti();
    }
  });
  document.addEventListener("input", function (e) {
    if (e.target.id === "kp-ara") { S.ara = e.target.value; cizListe(); }
  });
  document.addEventListener("change", function (e) {
    if (e.target.id === "kp-durum") { S.durumF = e.target.value; cizListe(); }
    if (e.target.id === "kp-o-okudum") $("kp-o-basla").disabled = !e.target.checked;
    if (e.target.id === "kp-hata-sim") S.hataSim = e.target.checked;
  });

  S = ilkDurum();
  git("liste");
})();
