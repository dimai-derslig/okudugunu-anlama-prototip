# Kitaplar Modülü — Devir Notu (Mehmet → Sezgin)

9 Aralık 2026 · Mehmet Özdemir
Canlı kopya (Claude Doc): https://claude.ai/artifact/A39tHFPEtUZjWtKA65XWhV

## Özet

Kitaplar modülünün öğrenci prototipi v5'te, şablon tanımları ve tanıtım sayfası hazır; iş 9 Aralık 2026'da Sezgin Çağlar'a devredildi. Kart son tarihi 12 Aralık 2026.

- **Amaç:** Okullara kitap okuma ve okuduğunu anlama ölçümü sunmak; öğrenci kitabı okur, değerlendirmeyi çözer, "Okundu" alır, gelişimini beceri bazında görür.
- **Trello kartı:** [Kitap Değerlendirme & Zenginleştirme Modülü](https://trello.com/c/Xear7pzZ) (DYP – Yönetim Departmanı, Doing).
- **Repo:** bu repo; çalışma `kitaplar-modulu-devir` dalında, `kitaplar-modulu/` klasöründe. Ana dala dokunulmadı.
- **İletişim:** Sezgin ile Slack ve Trello kartı üzerinden.
- **Durum:** TASLAK. Öğrenci ekranları bitti; öğretmen, okul yöneticisi ve içerik editörü ekranları başlanmadı. 17 ürün kararı açık, Derslig codebase ve DB şeması incelenmedi.

## Ürün çerçevesi

Modül üç kitap tipiyle çalışır; her tip bir H5P şablonuna karşılık gelir. Şablon, Derslig'in H5P içine yerleştirdiği özel HTML bloğudur; H5P kütüphanesi seçilmez.

| Kitap tipi | Kitap nerede | Şablon | Akış |
| --- | --- | --- | --- |
| Tip 1 Standart | Öğrencinin elinde, Derslig'de değil | Sadece değerlendirme | Kitap kartı → "Okudum" onayı → 8–10 soru → Okundu |
| Tip 2 Zenginleştirilmiş | Basılı, bölüm bölüm | Zenginleştirilmiş kitap | Bölüm oku → 3 soru → ek içerik açılır → … → final → Okundu |
| Tip 3 Tam dijital | Derslig'de, sayfa sayfa | Dijital okuma | Oku → 8–10 soru → Okundu → ek içerikler |
| Sesli | Mevcut Derslig arşivi | Yok (karar açık) | Dinle → "Dinlendi" (Okundu sayılmaz) |

Üç şablonda ortak: soru ekranı (soru, 3–4 şık, doğru cevap, beceri etiketi), sonuç ekranı, Derslig'e cevap ve sonuç bildirimi. Önerilen kural: puanı, %70 eşiğini ve deneme sayısını şablon değil Derslig hesaplar.

Beceri seti (öneri, karar açık): Bilgiyi Bulma, Neden-Sonuç, Söz Anlamı, Olay Sırası, Çıkarım, Ana Fikir.

## Dosyalar ve bağlantılar

| Ne | Nerede | Not |
| --- | --- | --- |
| Devir notu | `kitaplar-modulu/DEVIR.md` (bu dosya) | Claude ile devam talimatı dahil |
| Öğrenci prototipi v5 | `kitaplar-modulu/ogrenci-prototip/kitaplar-ogrenci-akisi.html` | Tek dosya, internetsiz açılır |
| Geliştirme notları | `ogrenci-prototip/kitaplar-ogrenci-akisi-gelistirme-notlari.md` | REQ-01…REQ-20, kabul tablosu |
| Karar kaydı | `ogrenci-prototip/is-kararlari.json` | DEC-01…DEC-20 |
| Test kanıtları | `ogrenci-prototip/dogrulama/` | Playwright sonuçları, ekran görüntüleri, kabul.json |
| Kaynak + derleme | `ogrenci-prototip/kaynak/` | `derle.sh`, `test_akis.py`, `mantik.js`, `icerik.html`, `gorunum.css`, veri dosyaları |
| Şablon tanıtım sayfası | `kitaplar-modulu/sablonlar/index.html` + [canlı sayfa](https://claude.ai/artifact/UVVfTRcDrDp983Y2GkQd46) | Geri bildirim kutulu; canlı sayfa şimdilik yalnız Mehmet'e açık |
| Proje sunumu | `kitaplar-modulu/sunumlar/Kitaplar_Modulu_Proje_Sunumu.pptx` | Trello kartında da ekli |
| Rakip analizi | `kitaplar-modulu/sunumlar/Okul_Okuma_Platformlari_Rakip_Analizi.pdf` | Okuvaryum, Okudio, Okumanya vb. |
| Mevcut prototip (önceki) | Repo kökü: `index.html`, `okuma.html` | Kitap verisi ve kapaklar buradan alındı |
| Derslig Prototip paketi v6.1 | Trello kartındaki Drive bağlantısı | Prototipi yeniden üretmek için gerekli |

## Öğrenci prototipi (v5)

Prototip Derslig öğrenci panelinin içinde çalışır; 20 arayüz kabul kriterinin hepsi 1280 px ve 390 px'te otomatik testten geçti. Üstteki mor "Prototip akış rehberi" üründe yoktur; akışlar ve giriş tasarımı arasında geçiş içindir.

**Giriş sayfası, iki seçenek (karar açık, DEC-19):**

- **A · Panel:** Derslig ders kartı tasarımında tek sayfa. Okuma özetim, kaldığın yerden devam, okuma görevlerim, aylık okuma grafiği, beceri karnem, öneriler, tüm kitaplar. Seri ve hedef yok; ayrı karne sayfası yok.
- **B · Okuma adaları:** deniz haritasında 4 ada (Zenginleştirilmiş, Dijital, Değerlendirme, Sesli), Görev Limanı ve yanda Okuma Ligi (sınıf grubu, sıra, puan). "Okuma karnem" butonu A'yı açar.

**Akışlar:**

1. Standart: detay → "Okudum" onayı → sorular → sonuç (%70 altı tekrar dene).
2. Zenginleştirilmiş: bölüm kilitleri → bölüm soruları → ek içerik → final → Okundu.
3. Tam dijital: okuyucu → sorular → sonuç + ek içerikler.
4. Sesli: dinle → "Dinlendi".
5. Boş filtre ve cevap kaydı hatası durumları.

Tüm veriler kurgusal; kitap, soru ve kapaklar önceki prototipten alındı. Başlanmayan ekranlar: öğretmen, okul yöneticisi, içerik editörü.

## Kararlar

20 kararın 3'ü onaylı, 17'si açık; açık olanlarda prototip önerilen davranışla çalışıyor. Karar sahibi Mehmet Özdemir; ayrıntı `ogrenci-prototip/is-kararlari.json`.

| Kod | Konu | Öneri ya da karar | Durum |
| --- | --- | --- | --- |
| DEC-06 | İçerik formatı | Her içerik Derslig H5P içindeki özel HTML blokla açılır; 3 şablon | Onaylı |
| DEC-14 | Giriş paneli | Seri ve hedef yok; site ders kartı tasarımı | Onaylı |
| DEC-17 | Karne yerleşimi | Okuma Karnem Kitaplar sayfasında; aylık grafik; "Okuma görevlerim"; rozet yok | Onaylı |
| DEC-01 | Beceri seti | 6 beceri; etiketi içerik ekibi koyar | Açık |
| DEC-02 | Okundu eşiği | %70, en fazla 3 deneme, şık sırası karışık | Açık |
| DEC-03 | Soru sayısı | Sayfa sayısına göre 8–12 | Açık |
| DEC-04 | Menü yeri | "Sesli Kitaplar" → "Kitaplar", sesli bir sekme | Açık |
| DEC-05 | Bölüm kuralı / erişim | 3'te 2 doğru; yayınevi anlaşması yoksa sadece değerlendirme | Açık |
| DEC-07 | Sesli kitap | "Dinlendi" ayrı sayaç, Okundu sayılmaz | Açık |
| DEC-08 | Okuma görevleri altyapısı | Mevcut Ödevlerim'e "okuma görevi" tipi | Açık |
| DEC-09 | Yarıda bırakma | Her cevap anında kayıt, kaldığı sorudan devam | Açık |
| DEC-10 | "Okudum" beyanı | Beyan + değerlendirme yeterli; ISBN ile kitap ekleme v2 | Açık |
| DEC-11 | Yayına alma | 10–20 pilot özel okul, 1 dönem | Açık |
| DEC-12 | Eski sesli kitap verisi | Arşiv kalır, geçmiş geriye dönük eklenmez | Açık |
| DEC-13 | Verinin görünürlüğü | Öğretmen/yönetici sınıf bazında, veli kendi çocuğunu | Açık |
| DEC-15 | Sorular nerede çalışır | Puan, eşik ve deneme Derslig'de hesaplanır; şablon cevapları bildirir | Açık |
| DEC-16 | Öneri mantığı | En zayıf beceriye göre 4 kitap | Açık |
| DEC-18 | Aylık grafik | Eğitim yılı Eyl–Haz, yalnız Okundu kitaplar | Açık |
| DEC-19 | Giriş tasarımı A/B | 1–4. sınıf B, üstü A | Açık |
| DEC-20 | Okuma Ligi | Sınıf içi, aylık, 10'luk grup; kitap başına puan bir kez | Açık |

## Sıradaki adımlar (Sezgin)

Sıra önemli: kararlar kapanmadan ve codebase eşlemesi yapılmadan yazılıma devir yapılmaz.

- [ ] Prototipi aç, iki giriş tasarımını (A/B) ve 4 akışı HTML'deki Test rehberiyle gez
- [ ] Şablon tanıtım sayfasını incele, geri bildirim kutularına not bırak (Mehmet sayfayı paylaşınca)
- [ ] Açık kararları Mehmet ile bir toplantıda kapat; öncelik DEC-19 (A/B), DEC-02, DEC-05, DEC-15, DEC-20
- [ ] İçerik / tasarım ekibinden 3 şablonun H5P içi tasarımını iste (şablon sayfası brif olarak kullanılabilir)
- [ ] Derslig codebase ve DB şeması erişimi al; mevcut Ödevlerim, Ligler ve Sesli Kitaplar ile eşleştir
- [ ] Öğretmen ekranlarını prototiple (görev atama, sınıf okuma raporu, beceri dağılımı)
- [ ] Okul yöneticisi ve içerik editörü ekranlarını prototiple
- [ ] Trello kartını ve Slack'i ilerledikçe güncelle; bu dosyadaki tabloyu güncel tut

Yarım kalırsa: yapılan işi bu dala commit et ve bu listede tamamlananları işaretle.

## Mehmet devralırsa: Claude ile devam

Yeni bir Claude sohbetinde aşağıdaki metni yapıştırman yeterli; Claude repoyu bağlayıp kaldığı yerden devam eder.

```
Kitaplar modülü projesine kaldığımız yerden devam ediyoruz.
1) dimai-derslig/okudugunu-anlama-prototip reposunu bağla, kitaplar-modulu-devir dalını aç.
2) kitaplar-modulu/DEVIR.md dosyasını oku: durum, dosyalar, kararlar ve sıradaki adımlar orada.
3) Sezgin'in sonradan yaptığı commit'lere ve Trello kartına (https://trello.com/c/Xear7pzZ) bak, neyin bittiğini çıkar.
4) Derslig Prototip paketini Trello kartındaki Drive bağlantısından indir, SKILL.md'yi oku.
5) Öğrenci prototipini kitaplar-modulu/ogrenci-prototip/kaynak/derle.sh ile yeniden üret, test_akis.py ile test et.
Özetle bana nerede kaldığımızı ve sıradaki 3 işi söyle.
```

Notlar:

- Prototipin kaynağı `ogrenci-prototip/kaynak/` altında; HTML üzerinde elle değil, kaynakta değişiklik yapıp `derle.sh` ile üret.
- Şablon tanıtım sayfasındaki geri bildirimler sayfanın kendisinde saklanıyor; Claude'a "şablon sayfasındaki geri bildirimleri oku" demen yeterli.
