# ClickTone

<p align="center">
  <img src="branding/clicktone.svg" width="128" alt="ClickTone logo">
</p>

macOS ve Windows'ta fare tıklamalarına ve klavye vuruşlarına ses ekleyen masaüstü uygulaması.

## Geliştirme

Node.js 20 veya üzeri gerekir.

```sh
npm install
npm start
```

Uygulama global giriş dinlemeyi kendiliğinden başlatmaz. **Dinlemeyi başlat** seçildiğinde macOS veya Windows'tan istenen sistem iznini verin. macOS'ta ClickTone için Erişilebilirlik izni gerekebilir.

## Paketleme

```sh
npm run dist:mac
npm run dist:win
```

Paketler `dist/` klasörüne çıkar. Windows yükleyicisini macOS'ta üretmek için ek derleme gereksinimleri olabilir; en güvenilir seçenek ilgili işletim sisteminde paketlemektir.

## Gizlilik

ClickTone yalnızca genel bir tuş vuruşu veya fare tıklaması olayı algılar ve buna göre yerel ses çalar. Klavye ve fare sesleri uygulamayla birlikte gelen MP3 dosyalarıdır. Tuş kodları/metinleri okunmaz, saklanmaz veya ağ üzerinden gönderilmez.

Pencere kapatma düğmesi uygulamayı sistem tepsisine (macOS menü çubuğuna) gizler; dinleme devam eder. Uygulamayı yeniden açmak veya tamamen kapatmak için tepsi simgesinin menüsünü kullanın. Uygulama ses seviyesi ve desteklenen sistemlerde ses çıkışı uygulama içinden ayarlanabilir. İşletim sisteminin sessize alınması geçerliliğini korur; sanal ses sürücüsü kullanılmaz.

## Kullanım hakları

Bu depo herkese açık olarak görüntülenebilir, ancak açık kaynak lisansı sunmaz. Kodun kopyalanması, değiştirilmesi veya yeniden dağıtılması için önceden yazılı izin gerekir. Paketlenen üçüncü taraf ses dosyaları kendi lisans koşullarına tabidir.

## Ses kaynakları

- Fare tıklaması: [Universfield — Mouse click UI sound effect](https://pixabay.com/sound-effects/film-special-effects-mouse-click-351398/)
- Klavye: [Lightningbulb — Spacebar click keyboard sound effect](https://pixabay.com/sound-effects/film-special-effects-spacebar-click-keyboard-199448/)

Her iki ses Pixabay İçerik Lisansı kapsamındadır. Bu sesleri uygulama dışında bağımsız içerik olarak yeniden dağıtmayın.
