# أدلة المراجعة المستقلة — أجيبها V5

حزمة مختصرة تكفي لمراجعة نتيجة جولة المطابقة 1:1 دون تشغيل المشروع. الأدلة الكاملة بالحجم الأصلي
لا تُدفع إلى المستودع (`artifacts/` في `.gitignore`) لأنها ~96MB؛ ما هنا نسخ مصغّرة كافية للحكم البصري،
مع أوامر إعادة توليد كل شيء محليًا.

## المقارنات (`comparisons/`)

كل ملف صورة واحدة: **المرجع المعتمد على اليسار، التنفيذ على اليمين**، بفاصل قرمزي، مصغّرة إلى عرض 1400px
(الأصل 3344px من لقطتين بمقاس المرجع 1672×941 لكل جانب).

| الملف | المرجع في حزمة التصميم | الحالة الملتقطة |
|---|---|---|
| `home-hero.jpg` | `screens/home-hero.png` | `/` بلا مباراة محفوظة |
| `home-below-hero.jpg` | `screens/home-below-hero.png` | `/` كامل الصفحة تحت الهيرو |
| `setup-teams.jpg` | `screens/setup-teams.png` | `/setup` بالاسمين |
| `categories.jpg` | `screens/categories-locked.png` | `/categories` بفئتين مختارتين |
| `setup-abilities.jpg` | `screens/setup-abilities.png` | `/abilities` بقدرة واحدة |
| `auction.jpg` | `screens/auction.png` | مزاد: أهل الديرة ٤، الرد ٣ |
| `image-hint.jpg` | `screens/image-hint.png` | تلميح مصوّر ٢ من ٣، المؤقت ١٨ث |
| `text-hint.jpg` | `screens/text-hint.png` | تلميح نصي ٢ من ٣ |
| `challenge.jpg` | `screens/challenge.png` | نافذة أجيبها ٥ث |
| `judgment.jpg` | `screens/judgment.png` | الحكم ونجوم التحدي مختار |
| `result.jpg` | `screens/result.png` | خطفتوها ٦ ← ٩ |
| `how-to-play.jpg` | `screens/how-to-play.jpeg` | `/how-to-play` |

الفروق المتبقية المقبولة وأسبابها في `FIDELITY-REPORT.md` §6. لا يُدّعى تطابق بكسلي؛ المُثبت هو
التكوين والنسب والمحاذاة والمقاسات والألوان والطبقات والحالات.

## مقاطع الحركة (`motion/`)

أربعة مقاطع webm مسجّلة من التطبيق المشغّل بنقر فعلي (1280×720)، لا تجميع لقطات:

- `00-home-entrance.webm` — دخول الرئيسية (كولاج ← عنوان ← فرشاة ← زر).
- `01-auction-to-hint.webm` — المزاد ← بيت قفل الرهان ← التلميح الأول بلا نقرة.
- `02-challenge-judgment-result.webm` — نافذة أجيبها ← الحكم بنقرة واحدة ← النتيجة.
- `03-reduced-motion-and-mobile.webm` — تخفيف الحركة والجوال.

## إعادة التوليد محليًا

```bash
npm install
npm run dev -- --port 4173          # في طرفية منفصلة؛ تأكد أنه يجيب 200 قبل تشغيل e2e
FIDELITY=1 npx playwright test e2e/fidelity.spec.ts   # لقطات بمعطيات المراجع نفسها
python scripts/compare-fidelity.py                    # side / overlay / diff بالحجم الكامل
npx playwright test e2e/motion.spec.ts                # إعادة تسجيل المقاطع
POLISH=1 POLISH_DIR=fidelity-after npx playwright test e2e/polish.spec.ts   # حالات ومقاسات إضافية
```

يتطلب `compare-fidelity.py` وجود حزمة التصميم على المسار المذكور في أول السكربت، وPillow.
المخرجات تذهب إلى `artifacts/v5-fidelity/` (غير مدفوعة).
