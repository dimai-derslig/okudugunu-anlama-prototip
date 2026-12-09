#!/usr/bin/env bash
# Öğrenci akışı prototipini yeniden üretir.
# Gerekli: Derslig Prototip paketi v6.1 (Trello kartındaki Drive bağlantısı). PAKET=paketin derslig-prototip klasörü.
set -euo pipefail
cd "$(dirname "$0")"
: "${PAKET:?PAKET değişkenine derslig-prototip klasörünün yolunu ver}"
cat veri.js kapak.js horoz.js mantik.js > davranis.js
python3 "$PAKET/scripts/render.py" --family panel --content icerik.html \
  --title "Kitaplar — Öğrenci akışı (TASLAK)" --output ../kitaplar-ogrenci-akisi.html \
  --script davranis.js --style gorunum.css --active "Sesli Kitaplar"
rm -f davranis.js
echo "Test: python3 test_akis.py   (Playwright + Chromium gerekir)"
echo "Teslim kapısı: python3 \"$PAKET/scripts/check.py\" ../kitaplar-ogrenci-akisi.html ../kitaplar-ogrenci-akisi-gelistirme-notlari.md --delivery"
