# JetztBuchbar – Yol Haritası & Durum

> **Son Güncelleme:** 23 Mai 2026
> Bu dosya her büyük değişiklikte güncellenir. Yeni bir oturuma başlarken buradan bağlamı yeniden kur.

---

## Hotel-Aufrufzaehler abgeschaltet (08.10.2026)

- In `components/hotel-carousel.js` und `components/hotel-ranking.js` wurden die Zaehleranfragen, Session-Cache-Logik und Zaehleranzeigen entfernt.
- `api/views.js` antwortet nur noch mit HTTP 200 und `{ count: 0, enabled: false }`, ohne Supabase- oder Netzwerkzugriff. Der Endpunkt bleibt fuer alte Browserseiten erreichbar.
- Validiert: JavaScript-Syntax beider Komponenten, keine verbliebenen Zaehleraufrufe, drei API-Testfaelle mit null Netzwerkzugriffen; keine Editor-Diagnosen.
- Deployment: am 08.10.2026 erfolgreich live auf `https://www.jetztbuchbar.de`; Deployment `https://jetztbuchbar-3twhbwiot-ilhanyalcin3307s-projects.vercel.app`.
- Live-Pruefung erfolgreich: beide Komponenten ohne Zaehleraufrufe; POST `/api/views?id=4022` liefert HTTP 200 und `{ count: 0, enabled: false }`.
- Bestehende Supabase-Daten wurden nicht geloescht. Die Abschaltung ist vor dem Entfernen der Tabelle/RPC live verifiziert.
- Deployment mit `vercel --prod --yes --build-env GIATA_API_KEY=`; Build-Protokoll bestaetigt, dass der GIATA-Rebuild uebersprungen wurde. Bestehender Index unveraendert.
- Achtung beim Deployment: Der Build kann den GIATA-Index erneuern; einen solchen Rebuild nur nach ausdruecklicher Freigabe starten.

---

## ✅ Tamamlananlar

### Faz 1 – Temel Altyapı (Tamamlandı)
- [x] Proje Vercel'e bağlandı, `https://jetztbuchbar.de` canlıya alındı
- [x] GIATA API entegrasyonu (`api/giata.js`) — `top / search / detail / property` action'ları
- [x] `components/hotel-carousel.js` — tüm destinasyon sayfalarında çalışan carousel motoru
- [x] JB Experten-Score algoritması (ağırlıklı, 0–100 arası) carousel'e ve detay sayfasına eklendi
- [x] SVG Score Mühürü (JB Badge) otel kartlarına entegre edildi
- [x] Google Analytics (`G-YCDTX8ZEQ3`) ve Crisp Chat entegrasyonu

### Faz 2 – UX & Mimari Yeniden Yapılanma (Tamamlandı)
- [x] **Eski hantal karşılaştırma widget kodu (`initHotelCompare`, `FACILITIES` array, `DEMO_HOTELS` vs.)** tamamen silindi (~880 satır dead code temizlendi)
- [x] **`window.JB_COMPARE` Store** (localStorage kalıcı, `jb_cmp_v1`) kuruldu
- [x] **Sticky Compare Bar** (`#jb-cbar`) — carousel'de checkbox seçince altta belirir, "Jetzt Vergleichen" butonu
- [x] **Carousel Checkbox Overlay** — her otel kartında "Vergleichen" checkbox'ı
- [x] **`vergleich.html`** — dinamik düello sayfası (`?hotels=ID1,ID2,ID3`), winner tespiti, fazit metni, otel ekle arama
- [x] **`hotel.html`** — "⇄ Mit anderem Hotel vergleichen" butonu + picker sidebar'a eklendi
- [x] **Ana Sayfa Hero Yenilendi** — eski statik hero kaldırıldı, iki butonlu (Suchen + Vergleichen) akıllı arama çubuğu eklendi
- [x] GIATA "Powered by" satırı hero'nun altından kaldırıldı

### Faz 2 – Hotfix'ler (Tamamlandı)
- [x] **Hero Search HTML eksikliği fix** — `id="hs-input"` elementi sayfa HTML'inde yoktu (eski widget HTML yerinde kalmıştı); yeni dual-action arama HTML'i eklendi
- [x] **JS crash fix** — `sed` silme işleminden kalan orphan `clearTimeout(el._t)` satırı ReferenceError atıyordu; temizlendi
- [x] **Vergleichen akış fix** — otel seçince isim kutuda kalıyordu; artık "⇄ Vergleichen" basınca seçili otel listeye eklenir, input otomatik boşalır, dinamik slot sayacı gösterilir ("Noch X Hotels hinzufügen")

---

## 🔄 Mevcut Durum (23 Mai 2026)

Ana karşılaştırma altyapısı çalışır durumda:
- `vergleich.html` canlı ve çalışıyor
- Hero arama kutusu + autocomplete + compare flow çalışıyor
- Carousel compare checkbox'ları ve sticky bar çalışıyor

**Bilinen açık sorunlar:** Şu an kritik bir hata yoktur.

---

## 🗺️ Gelecek Planlar (Next Steps)

### Faz 3 – Score Motor & Backend (Yüksek Öncelik)
- [ ] **JB Experten-Score v2** — Gerçek GIATA `property` verisinden otomatik hesaplama (şu an bazı kategoriler statik)
- [ ] **Score API endpoint** — `action=score&id=...` → JSON olarak skor döner (B2B SaaS temeli)
- [ ] **Score Akreditasyon Badge** — "Geprüft von JetztBuchbar" SVG rozetinin otel sitelerine gömülebilir versiyonu

### Faz 4 – UX Geliştirmeleri (Orta Öncelik)
- [ ] **Sticky Top Navigation & Quick Filters** — Sayfanın üstünde blur'lu sabit navigasyon; ülke/tema filtre chip'leri
- [ ] **Mobil Optimizasyon Pass** — Carousel swipe, karşılaştırma ekranı responsive düzenlemeler
- [ ] **`vergleich.html` Paylaşım Butonu** — "Düelloyu Paylaş" → unique URL kopyala / sosyal medya
- [ ] **Otel Fotoğraf Galerisi** — `hotel.html`'de lightbox galeri (şu an tek görsel)

### Faz 5 – İçerik & SEO (Orta Öncelik)
- [ ] **Content Engine otomasyonu** — Yeni destinasyon/otel sayfaları `content-engine/` ile otomatik üretim
- [ ] **Reisezeit sayfaları** — Türkiye, Yunanistan, İspanya gibi destinasyonlar için en iyi seyahat zamanı içerikleri
- [ ] **Strukturierte Daten (JSON-LD)** — Google Rich Results için schema.org markup

### Faz 6 – Sosyal & Viral Motor (Uzun Vadeli)
- [ ] **Otomatik Sosyal Medya İçerik/Düello Motoru** — "Hotel Battle of the Week" formatında otomatik görsel/post üretimi
- [ ] **TikTok / Instagram Reels formatında otel düello videosu** — Canva API veya benzeri entegrasyon
- [ ] **B2B API Dokümantasyonu** — TUI/DERTOUR gibi operatörler için JB Score API lisans sayfası

---

## 📋 Teknik Notlar & Uyarılar

- `sed -i '' 'Xd'` komutunu kullanırken dikkat: satır numaraları değişebilir ve önceki script bloklarından orphan kod satırları kalabilir. Büyük silmeleri python scripti ile yap.
- `replace_string_in_file` Unicode karakterleri (`ü`, `ö`, `─` vs.) bazen escape farkı nedeniyle eşleşmeyebilir. Eşleşmezse `sed -i ''` ile direkt satır sil.
- `multi_replace_string_in_file` başarısız sayısı: 1 → genelde son replacement (en uzun oldStrings) başarısız olur. Ayrı çağrıya böl.
- Vercel deploy: `vercel --prod` (lokal CLI: `/opt/homebrew/bin/vercel`). Her deploy ~2 dakika sürer.
- Git branch: `main`. Force push yasak. Her özellik doğrudan main'e commit edilir.

---

## Son Oturum Güncel Handoff (22.12.2026)

### Tamamlanan temel SEO & AI Visibility işleri
- Otel SSR aktif: `/hotel.html?id=<numeric>` istekleri `api/hotel-ssr.js` ve `hotel-template.html` üzerinden otel özel title, meta description, canonical, OG/Twitter alanları ve Hotel JSON-LD döndürüyor.
- `vercel.json` içinde `/hotel.html` rewrite'i ve eski `/ueber-uns.html` redirect'i aktif.
- Global light-theme, header hizalama, iç sayfa spacing ve koyu autocomplete/otel kartı kontrastları tamamlandı.
- `/jb-score/` temel sayfası yayınlandı: 55 % tesis, 15 % ülke/güvenlik, 20 % deneyim, 10 % kategori ağırlıkları, eksik veri davranışı, kaynaklar ve FAQPage şeması.
- `/ueber-jetztbuchbar/` platform tanıtım sayfası yayınlandı: Hotelvergleich, Destination Intelligence ve JB-Score ilişkisi; Organization/AboutPage/BreadcrumbList şemaları.
- `llms.txt` içinde iki yeni temel kaynak listeleniyor.
- Ana sitemap güncel: `https://www.jetztbuchbar.de/sitemap.xml`
- Sayfa sitemapinde `/jb-score/`, `/ueber-jetztbuchbar/` ve güncel foundation URL'leri bulunuyor.
- 2272 otelin sitemap `lastmod` değeri `2026-12-21` yapıldı.
- Mobil kontrol: HB-Score ve Über JetztBuchbar sayfalarında shared header 64px, hero alanları relatif ve textler örtüşmüyor.

### Mallorca görünürlük durumu
- Kapsam mevcut: `/spanien/mallorca/`, `/spanien/hotels-mallorca/`, `/vergleiche/mallorca-vs-kreta/`, `/vergleiche/mallorca-vs-tuerkei/`.
- GIATA indexinde yaklaşık 81 Mallorca/Palma/Alcúdia/Soller/Calvia benzeri otel eşleşmesi tespit edildi.
- Mallorca destinasyon sayfasında Top 5 statik otel listesi, aile/lüks carousel'leri, bölge, klima, derin içerik ve FAQ mevcut.
- `hotel auf mallorca`, `hotel in mallorca`, `hotels mallorca` niyetleri için ana eksik: `/spanien/hotels-mallorca/` daha güçlü bir otel karşılaştırma landing page'e dönüştürülmeli.
- İkinci öncelik: Palma, Alcúdia, Paguera, Playa de Palma ve Cala Millor gibi bölge niyetlerini kontrollü biçimde eklemek.
- Yeni sayfa üretmekten önce mevcut CTR ve iki otel sayfası arasındaki niyet ayrımı/net iç linkleme öncelikli.

### Sonraki görevin temel kararı
- **Devam noktası:** `/spanien/hotels-mallorca/` sayfasını ana “Mallorca Hotelvergleich” sayfası olarak güçlendirmek.
- Eklenecekler: bölge bazlı otel seçim tablosu, transfer/konum farkları, aile-çift-lüks filtre metinleri, daha güçlü H1/meta description, FAQ ve `/spanien/mallorca/` ile otel detaylarına iç bağlantılar.
- Sonra aynı şablonu diğer yoğun otel destinasyonlarına genişletmek.

### Son doğrulanan commitler
- `33ca974` – otel SSR cache header
- `f6db0ca` – otel sayfasını SSR template'e yönlendirme
- `0b969b2` – JB-Score ve Über JetztBuchbar foundation sayfaları
- `1d49e65` – foundation sayfa hero/layout düzeltmesi

### IndexNow durumu (22.12.2026)
- Bing IndexNow API key `INDEXNOW_API_KEY` olarak Vercel Production environment’a eklendi.
- `.env.local` içindeki key Git’e commitlenmez; public doğrulama dosyası root’taki `<KEY>.txt` olarak sunulur.
- Public key dosyası: `https://www.jetztbuchbar.de/a414e21dcb1748fd8ba8818eb3aa7b21.txt`
- Bildirim endpoint’i: `POST https://www.jetztbuchbar.de/api/indexnow`
- Endpoint lokal ve canlı dry-run ile doğrulandı; 3 örnek URL kabul edildi.
- Commit: `0b34fec` – Add IndexNow endpoint and key file
- İlk gerçek URL bildirimi henüz yapılmadı; öncelik `/jb-score/`, `/ueber-jetztbuchbar/`, `/spanien/mallorca/` ve seçili otel URL’leri.

### Rechtliche Informationen (22.12.2026)
- Betreiberinformationen auf Kosko GmbH, Operngasse 34, 1040 Wien aktualisiert.
- USt-IdNr. ATU65625834, Firmenbuchnummer FN344025w und Geschäftsführung Erdal Kasko eingetragen.
- Neue Seiten: `/arb/`, `/einreisebestimmungen/`, `/cookie-richtlinie-eu/`.
- Kontakt-, Impressum-, Datenschutz-, Footer- und JSON-LD-Nennungen auf die operative Adresse `sales@jetztbuchbar.de` und die neue Telefonnummer vereinheitlicht.
- Datenschutzerklärung korrigiert: Google Analytics/Tag, Microsoft Clarity, eingebettete Karten und Partnerdienste sind transparent beschrieben.

### Uyarılar
- Diğer çalışma ağacındaki değişiklikler mevcut; yalnızca Mallorca, SEO und rechtliche Seiten oturumunda önce scope kontrollü commit/push uygulanmalı.
- `api/giata-search-index.json` build ile değişebilir; yalnızca açık talep/gerekçe varsa rebuild yapılmalı.
