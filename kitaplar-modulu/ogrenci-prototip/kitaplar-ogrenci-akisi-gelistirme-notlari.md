# Kitaplar — Öğrenci akışı — geliştirme notları

## Teslim durumu
**TASLAK.** Paket: Derslig Prototip v6.1.0. 17 ürün kararı açık, 3 onaylı (DEC-06 içerikler H5P, DEC-14 seri/hedef yok, DEC-17 karne sayfaya gömülü), Derslig codebase ve DB şemasına erişim yok. Bu yüzden devir paketi yazılıma hazır değil; ürün incelemesi ve karar toplantısı için.

## Sorun, hedef ve kapsam
Okullara kitap okuma ve okuduğunu anlama ölçümü sunuyoruz. Öğrenci üç tip kitabı (Standart, Zenginleştirilmiş, Tam dijital) ve mevcut sesli kitapları tek sayfada bulur, okur, değerlendirmeyi çözer, “Okundu” alır ve gelişimini aynı sayfada (özet, aylık grafik, beceri karnesi) görür.
- Dahil: öğrenci ekranları (liste, detay, okudum onayı, okuyucu, değerlendirme, sonuç, zenginleştirme, sesli, karne), boş/hata durumları, mobil.
- Hariç: öğretmen, okul yöneticisi, içerik editörü ekranları; gerçek kayıt/API; yayınevi anlaşması; okuma hızı/akıcılık ölçümü.

## Karar özeti
DEC-06, DEC-14 ve DEC-17 dışında hepsi **açık**. Karar sahibi Mehmet Özdemir; öneri prototipte uygulanan davranıştır.

| Karar | Soru | Öneri (prototipte) | Bağlı |
|---|---|---|---|
| DEC-01 | Beceri seti ve soru etiketi | 6 beceri, etiketi içerik ekibi koyar (Horoz ZO etiketli, diğerlerinde tahmin) | REQ-04, REQ-05, REQ-11 |
| DEC-02 | Okundu eşiği / tekrar | %70; prototipte sınırsız tekrar, öneri en fazla 3 deneme | REQ-05, REQ-08 |
| DEC-03 | Standart soru sayısı | 8–12, sayfa sayısına göre | REQ-04 |
| DEC-04 | Menü yeri | “Sesli Kitaplar” → “Kitaplar”, sesli bir sekme | REQ-01 |
| DEC-05 | Tip 2 bölüm kuralı / erişim | 3 sorudan 2 doğru; anlaşma yoksa Standart gibi | REQ-06, REQ-07 |
| DEC-06 | İçerik formatı | **ONAYLI** (Mehmet, 9 Aralık): her türlü içerik Derslig H5P yapısıyla açılır | REQ-09, REQ-16 |
| DEC-07 | Sesli kitap karnede | “Dinlendi” ayrı sayaç | REQ-10, REQ-11 |
| DEC-08 | Okuma görevleri altyapısı | Mevcut ödev altyapısına “okuma görevi” tipi; ilk sürümde tüm kitap | REQ-18, REQ-14 |
| DEC-09 | Kayıt / yarıda bırakma | Her cevap anında kayıt, kaldığı sorudan devam | REQ-12, REQ-13 |
| DEC-10 | “Okudum” beyanı | Beyan + değerlendirme; ISBN ekleme v2 | REQ-02, REQ-03 |
| DEC-11 | Yayına alma | 10–20 pilot özel okul, 1 dönem | REQ-01 |
| DEC-12 | Mevcut sesli kitap verisi | Arşiv aynen kalır; geçmiş dinleme geriye dönük eklenmez | REQ-10 |
| DEC-13 | Okuma verisinin görünürlüğü | Öğretmen/yönetici sınıf bazında, veli kendi çocuğunu | REQ-11, REQ-14 |
| DEC-14 | Kitaplar giriş paneli | **ONAYLI** (Mehmet, 9 Aralık): seri ve hedef yok; panel = okuma özeti, devam, okuma görevleri, öneri; site ders kartı tasarımı | REQ-15 |
| DEC-15 | Değerlendirme soruları H5P mi | Sorular Derslig soru motorunda; H5P QuestionSet seçilirse xAPI skoru beceri etiketine eşlenmeli | REQ-04, REQ-05 |
| DEC-17 | Karne yerleşimi | **ONAYLI** (Mehmet, 9 Aralık): Okuma Karnem Kitaplar sayfasına gömülü; aylık grafik; “Okuma görevlerim”; rozetler çıkarıldı | REQ-11, REQ-17, REQ-18 |
| DEC-18 | Aylık grafik dönemi | Eğitim yılı Eyl–Haz; yalnız Okundu kitaplar; ay = değerlendirmenin geçildiği tarih | REQ-17 |
| DEC-19 | Giriş tasarımı A/B | A Panel ile B Okuma adaları karşılaştırılıyor; öneri: 1–4. sınıf B, üstü A | REQ-15, REQ-19 |
| DEC-20 | Okuma Ligi | Sınıf içi aylık 10’luk grup, ilk 3 yükselir; kitap +50, doğru +5, sesli +10; mevcut Ligler mantığı | REQ-20 |
| DEC-16 | Öneri mantığı | Okunmamış, görevde olmayan; en zayıf beceriye göre 4 kitap (önce Zenginleştirilmiş) | REQ-15 |

Ayrıntı: [is-kararlari.json](is-kararlari.json).

## Kaynak ve teknik eşleme
- SRC-01: `dimai-derslig/okudugunu-anlama-prototip` @ 0f7669e: kitap verisi, sorular, zenginleştirmeler, Horoz ZO'nun ilk 6 sayfası.
- SRC-02: Kitaplar modülü proje sunumu (Trello kartı).
- SRC-03: Derslig codebase / DB şeması: **erişim yok.** Route, model ve tablo eşlemesi yapılmadı. Önerilen veri varlıkları (doğrulanmadı): kitap, kitap_bolum, soru (+beceri), zenginlestirme, okuma_denemesi, okuma_cevap, kitap_odev.

## Görünür davranış
- Giriş: öğrenci paneli, menüde “Sesli Kitaplar” aktif (DEC-04).
- Kitaplar sayfası (tek sayfa, Derslig ders kartı dili): başlık altında sayfa içi bölüm düğmeleri (Okuma özetim · Okuma görevlerim [aktif sayı] · Beceri karnem · Önerilen · Tüm kitaplar).
  - OKUMA ÖZETİM: okunan kitap, sayfa, anlama %, dinlenen sesli kitap.
  - KALDIĞIN YERDEN DEVAM ET + OKUMA GÖREVLERİM (Aktif/Tamamlanan; kitap, görev, veren öğretmen, ilerleme, son gün, kalan gün ≤3 pembe).
  - AYLIK OKUMA grafiği (Eyl–Haz, Kitap/Sayfa; aya tıklayınca o ay bitirilen kitaplar ve puanları = okuma geçmişi) + BECERİ KARNEM (6 beceri, en zayıf beceri → önerilere bağlantı).
  - SENİN İÇİN ÖNERİLER, en altta TÜM KİTAPLAR.
  - Ayrı Okuma Karnem ekranı ve rozetler yok (DEC-17); seri ve hedef yok (DEC-14).
- Giriş tasarımı B · Okuma adaları (DEC-19, rehberden seçilir): deniz haritasında 4 ada (Zenginleştirilmiş, Dijital Kitaplar, Değerlendirme, Sesli Kitaplar) okundu/toplam ilerlemesiyle; Görev Limanı (aktif görev, en yakın son gün); yanda Okuma Ligi (sınıf grubu, sıra, puan, ilk 3 üst gruba) ve Görevlerim. Adaya girince o türün kitapları, ilerleme ve adadan gelen lig puanı. “Okuma karnem” A panelini açar. Sınıf arkadaşı adları ve puanları örnektir.
- Tüm kitaplar: tür sekmeleri, arama, durum filtresi. Boş sonuçta “Filtreleri temizle”.
- İçerikler (dijital kitap ve tüm zenginleştirmeler) Derslig H5P oynatıcısında açılır: InteractiveBook, Accordion, DragText, InteractiveVideo, SortParagraphs, ImageHotspots, BranchingScenario, Blanks, ImageSlider. Tamamlanma xAPI ile kaydedilir. Prototipte H5P çerçevesi taklit edilir, gerçek kütüphane yüklenmez.
- Standart: detay → “Okudum” onayı → tek tek sorular → sonuç. %70 altında Okundu yok, tekrar dene.
- Zenginleştirilmiş: bölümler sırayla açılır; bölüm geçilince içerik (bilgi kartı, eşleştirme, video, sıralama) açılır; final → Okundu.
- Tam dijital: okuyucu (sayfa, ilerleme), son sayfada bitir → sorular → sonuç + içerikler.
- Sesli: oynatıcı, bitince “Dinlendi”; değerlendirme yok.
- Hata: cevap kaydı başarısızsa seçim korunur, “Tekrar dene”.
- Prototip akış rehberi şeridi ve Test rehberi üründe yer almaz. Demo durumu sayfa yenilenince sıfırlanır.

## Uygulama sırası
Kararlar kapanıp codebase eşlemesi yapılmadan başlanmaz. Sonra: veri modeli → değerlendirme API (REQ-13) → liste/detay → değerlendirme/sonuç → Tip 2 kilit mantığı → okuyucu → karne. Kaynak: [gelistirici/icerik.html](gelistirici/icerik.html), [gelistirici/davranis.js](gelistirici/davranis.js), [gelistirici/gorunum.css](gelistirici/gorunum.css). Bu kod production parçası değil.

## Kabul ve test
| REQ | Kapsam | Beklenen | Sonuç |
|---|---|---|---|
| REQ-01 | ui | Tüm kitaplar listesi, filtre, görev son günü | GEÇTİ |
| REQ-02 | ui | Detay künye + tip açıklaması | GEÇTİ |
| REQ-03 | ui | Okudum onayı olmadan başlamaz | GEÇTİ |
| REQ-04 | ui | Tek soru, onay kuralı, ilerleme | GEÇTİ |
| REQ-05 | ui | Eşik altı/üstü sonuç | GEÇTİ |
| REQ-06 | ui | Bölüm kilitleri | GEÇTİ |
| REQ-07 | ui | Zenginleştirme açılır | GEÇTİ |
| REQ-08 | ui | Final → Okundu | GEÇTİ |
| REQ-09 | ui | Dijital okuyucu | GEÇTİ |
| REQ-10 | ui | Sesli → Dinlendi | GEÇTİ |
| REQ-11 | ui | Beceri karnem Kitaplar sayfasında, sayfa içi gezinme | GEÇTİ |
| REQ-12 | ui | Boş ve hata durumları | GEÇTİ |
| REQ-15 | ui | Kitaplar sayfası paneli (özet, devam, öneri; seri/hedef yok); liste altta | GEÇTİ |
| REQ-16 | ui | İçerikler H5P oynatıcı çerçevesinde | GEÇTİ |
| REQ-17 | ui | Aylık okuma grafiği + ay detayı | GEÇTİ |
| REQ-18 | ui | Okuma görevlerim (Aktif/Tamamlanan, kalan gün) | GEÇTİ |
| REQ-19 | ui | B · Okuma adaları haritası ve ada sayfası | GEÇTİ |
| REQ-20 | ui | B · Okuma Ligi tablosu, puan ve sıra güncellemesi | GEÇTİ |
| REQ-13 | backend | Cevap/sonuç kaydı, tekrar gönderimde tek kayıt | KOŞULMADI |
| REQ-14 | backend | Okuma görevi ataması ve yetki | KOŞULMADI |

Kanıt: [dogrulama/kabul.json](dogrulama/kabul.json), [dogrulama/islev.json](dogrulama/islev.json), [dogrulama/gorsel.json](dogrulama/gorsel.json), [dogrulama/olcum.json](dogrulama/olcum.json). UI testleri Playwright ile 1280×900 ve 390×844'te koşuldu; backend testleri gerçek uygulama olmadığı için koşulmadı.

## Yeniden üretim ve sınırlar
`python3 scripts/render.py --family panel --content icerik.html --title "Kitaplar — Öğrenci akışı (TASLAK)" --output kitaplar-ogrenci-akisi/kitaplar-ogrenci-akisi.html --script davranis.js --style gorunum.css --active "Sesli Kitaplar"` ve `python3 scripts/check.py ... --delivery`. Yalnız yerel prototip testi yapıldı; DEV/PROD, WebView ve canlı ekranla piksel karşılaştırma yapılmadı. Anlam/tutarlılık incelemesi bekliyor.
