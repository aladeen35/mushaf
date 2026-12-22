# خلود — تطبيق أندرويد

غلاف أندرويد أصلي خفيف لموسوعة «خلود». الكتاب نفسه في `../khulood`. يُنسخ ذلك المجلد إلى أصول التطبيق في كل بناء، ثم يُعرض من أصل آمن (`https://appassets.androidplatform.net`) عبر `WebViewAssetLoader`، فيعمل التطبيق كاملًا دون إنترنت.

- **معرّف التطبيق:** `app.albushra.khulood`
- **مستويات SDK:** الحد الأدنى 24، والمستهدف 36.
- **أداة البناء:** Gradle 8.14.3 مع Android Gradle Plugin 8.13.2، ويحتاج JDK 17 أو أحدث.

## البناء

```bash
echo "sdk.dir=/path/to/android-sdk" > local.properties
cp /path/to/khulood-upload.jks .
cat > keystore.properties <<EOF
storeFile=khulood-upload.jks
storePassword=…
keyAlias=upload
keyPassword=…
EOF
./gradlew bundleRelease assembleRelease
```

- **AAB:** `app/build/outputs/bundle/release/app-release.aab`، وهو الملف الذي يُرفع إلى Google Play.
- **APK:** `app/build/outputs/apk/release/app-release.apk`، للتجربة المباشرة على الجوال.

لا تضع `keystore.properties` ولا ملف المفتاح `*.jks` في git، فكلاهما مدرج في `.gitignore`.

## ما يضيفه الغلاف الأصلي

- **شاشة البداية:** الأيقونة المتكيفة مع طبقة أحادية اللون، وشاشة البداية الرسمية (SplashScreen).
- **الحافة إلى الحافة:** يعرض الشاشة كاملة، ويمرّر مقاسات شريط الحالة وشريط التنقل إلى الصفحة كمتغيرات CSS:
  - `--safe-t` و`--safe-b`
  - `--gutter-l` و`--gutter-r`
- **الرجوع:** زر الرجوع وإيماءة الرجوع التنبؤية يتنقلان داخل صفحات الكتاب.
- **الروابط الخارجية:** روابط quran.com وsunnah.com والبريد تُفتح خارج التطبيق.
- **الاستماع إلى القصص:** جسر `AndroidTTS` إلى محرك النطق في الجوال. يكمّله ملف `js/android-tts.js` في الموقع، ويختار أفضل صوت عربي متاح، ويلوّن الكلمة المنطوقة.
- **النسخ الاحتياطي:** المفضلة والإعدادات تدخل في النسخ الاحتياطي لأندرويد وفي نقل البيانات إلى جهاز جديد.

## الأدوات

| الأداة | ما تفعله |
|---|---|
| `tools/make_icons.py` | تولّد الأيقونات وأيقونة المتجر من `../khulood/img/khulood-logo.webp` |
| `tools/store_shots.js` | تولّد صورة العرض ولقطات المتجر من التطبيق نفسه، وتحتاج Playwright |

إعادة توليد صور المتجر:

```bash
python3 -m http.server 8766 --directory ..
node tools/store_shots.js http://localhost:8766/khulood store/graphics
```

دليل الرفع خطوة بخطوة في: `store/دليل-الرفع-على-Google-Play.md`
