# رحلة البيانات: ML Models Hub

صفحة ويب (Frontend + Backend) تعرض ما تم تعلمه خلال **7 أسابيع** (Python, NumPy, Pandas, Data Visualization,
Machine Learning, HTML/CSS, JavaScript, التكامل النهائي)، وتحتوي على **معمل للموديلات** لتجربة موديلات
Machine Learning المنشورة كـ APIs، مع إمكانية إضافة موديل جديد بمجرد رابطه.

## الموديلات المضافة

| الموديل | الرابط |
|---|---|
| Fitness Coach API | https://college2-j1y8.vercel.app/docs |
| Bank Marketing API | https://tadreeb-m3edaney-project.vercel.app/docs |
| Gaming Addiction API | https://the-project-weld.vercel.app/docs |

## كيف تعمل

```
المتصفح (static/)  ──►  Flask Backend (app.py)  ──►  Model API (FastAPI على Vercel مثلًا)
  HTML/CSS/JS            registry + proxy              /openapi.json , /predict ...
```

1. الـ Backend يحتفظ بقائمة الموديلات في `data/models.json`.
2. لكل موديل يقرأ الـ Backend الملف `/openapi.json` ويحوّله إلى وصف مبسط للعمليات وحقول الإدخال.
3. الصفحة تبني **فورم التجربة تلقائيًا** من هذا الوصف (قوائم للقيم المحددة، حقول رقمية بحدود min/max، وهكذا).
4. عند الضغط على «تشغيل الموديل» ترسل الصفحة القيم للـ Backend، والـ Backend يمررها للـ API ويعيد الرد.
   وجود الـ Backend كوسيط يتجنب مشاكل CORS ويمنع استدعاء أي عملية غير موجودة في وصف الـ API.
5. الرد يظهر كقيمة رئيسية + جدول + رسم بياني (Chart.js) إذا كان الرد يحتوي على احتمالات لكل فئة.

## التشغيل

```bash
python -m venv .venv
source .venv/bin/activate          # على Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

ثم افتح http://127.0.0.1:5000

## إضافة موديل جديد

من الصفحة: **معمل الموديلات ← إضافة موديل**، والصق رابط الـ API أو رابط `/docs` الخاص به.
يشترط أن يعرض الـ API الملف `/openapi.json` (وهذا هو الوضع الافتراضي في FastAPI).
الحذف من نفس القائمة يحذف الموديل من الصفحة فقط، ولا يؤثر على الـ API.

يمكنك أيضًا إضافته يدويًا في `data/models.json`:

```json
{ "id": "my-model", "name": "My Model", "base_url": "https://my-model.vercel.app",
  "description": "", "builtin": false, "added_at": "2026-12-16T00:00:00+00:00" }
```

## تعديل محتوى الأسابيع

كل نصوص الأسابيع السبعة والأكواد في `static/weeks.js`. وبه الكائن `PROJECT.author` لكتابة اسمك أعلى الصفحة.

## الاختبارات

```bash
python -m unittest discover -s tests -v
```

الاختبارات تشغّل API وهمي (`tests/mock_api.py`) بنفس شكل FastAPI، وتتحقق من إضافة موديل، قراءة الـ schema،
استدعاء الموديل، ورفض العمليات غير الموجودة والعناوين الداخلية.

## ملاحظات

- **الأمان:** الـ Backend يرفض إضافة عناوين محلية/داخلية (localhost وشبكات خاصة) ولا يتبع التحويلات (redirects).
  للتجربة المحلية فقط على موديل يعمل على جهازك استخدم `ALLOW_PRIVATE_HOSTS=1`.
- **أول طلب بطيء:** الـ APIs على Vercel قد تحتاج بضع ثوانٍ لأول استدعاء بعد فترة توقف (cold start).
- **الاستضافة:** التطبيق يكتب في `data/models.json` عند إضافة موديل، لذلك يحتاج استضافة بقرص قابل للكتابة
  (Render أو Railway أو PythonAnywhere). على Vercel نظام الملفات للقراءة فقط، فتعمل الصفحة لكن الموديلات
  المضافة لن تُحفظ.
- **الخطوط والرسوم:** الصفحة تحمّل الخطوط من Google Fonts و Chart.js من CDN، وتحتاج اتصالًا بالإنترنت لتظهر بالشكل الكامل.

## هيكل المشروع

```
ml-hub/
├── app.py              # Flask: registry + قراءة OpenAPI + proxy
├── requirements.txt
├── data/models.json    # قائمة الموديلات
├── static/
│   ├── index.html
│   ├── style.css
│   ├── app.js          # المنحنى + المعمل + بناء الفورم
│   └── weeks.js        # محتوى الأسابيع السبعة
└── tests/
    ├── mock_api.py
    └── test_app.py
```
