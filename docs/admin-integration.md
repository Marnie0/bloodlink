# تكامل لوحة الإدارة مع باك إند BloodLink

تم الربط داخل الفرونت الحالي مع الحفاظ على العربية وRTL وTailwind والشكل المتجاوب والهيدر والنوافذ والجداول. لا توجد بيانات أدمن احتياطية مزيفة أو قرارات محلية. كل قرار ينتظر نجاح الخادم قبل إغلاق النافذة وتحديث القائمة والإحصائيات.

## المرجع والنطاق

- مصدر العقود: المستودع المحلي `../bloodlink-server`، برانش `khalidatef` عند `c7e156e351c63f95a2d2169b33d3205dd2d09cf0`. تم التأكد بـ`git ls-remote` أن رأس البرانش على GitHub يطابقه.
- الفرونت بدأ على `khalidatef` عند `ba3021c`. كان متقدمًا 33 commit عن tracking branch قبل العمل؛ لم تُنشأ فروع ولم يُعمل commit أو push أو merge.
- لم يتغير أي ملف باك إند، ولم يُكتب شيء في قاعدة المشروع. الاختبارات شغّلت نفس كود الباك إند على قاعدة MongoDB مؤقتة منفصلة.
- لم تتغير صفحات donor/requester/hospital/public أو الفوتر أو التصميم المشترك. التعديل المشترك مقتصر على عميل HTTP المستخدم للمصادقة والأدمن، وإبطال حالة الجلسة عند 401، وإعداد البروكسي.

## التشغيل المحلي

في طرفية الباك إند:

```bash
cd bloodlink-server
npm install
npm run dev
```

يحتاج الباك إند إلى `MONGO_URL` و`JWT_SECRET` مضبوطين مسبقًا، و`PORT=4000`. معاملات المراجعة الموجودة في الباك إند تحتاج Atlas أو replica set. لا تغيّر بيانات الدخول الملتزم بها أو تضع أسرارًا في متغيرات `VITE_`.

في طرفية الفرونت:

```bash
cd bloodlink/client
npm install
npm run dev
```

افتح `/admin` على رابط Vite. لو مفيش جلسة، يذهب المستخدم إلى صفحة الدخول الموجودة ثم يعود للمسار الذي طلبه. يلزم حساب فريق فعلي نشط له `roles: ["admin"]`؛ لا يوجد bypass أو بيانات دخول أدمن ثابتة في الفرونت.

الإعداد الافتراضي يعمل دون إضافة `.env` جديد. الخيارات التالية موثقة في `client/.env.example`، ولم يتغير ملف `.env` الحالي:

```dotenv
VITE_SESSION_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:4000
```

- `VITE_SESSION_API_BASE_URL`: قاعدة API للمصادقة والأدمن معًا؛ تشمل `/api` ولا تحتاج trailing slash. القيمة النسبية هي الموصى بها.
- `VITE_API_PROXY_TARGET`: هدف بروكسي Vite المحلي، مثل `http://localhost:4000`. يمكن تغييره لمنفذ آخر للاختبار دون تغيير كود التطبيق.
- متغيرات hospital/demo القديمة مثل `VITE_MOCK_MODE` و`VITE_API_BASE_URL` لم تُستخدم للأدمن ولم يتم تعطيل mock mode لباقي الأدوار.
- أعد تشغيل Vite بعد تعديل متغيرات البيئة.

## الكوكي وCORS والنشر

`lib/api.js` يرسل `credentials: 'include'` لكل طلب auth/admin. لم نقرأ `document.cookie` داخل التطبيق، ولم نخزن توكن في localStorage. المصدر الوحيد للجلسة هو AuthProvider الموجود ومسار `/auth/me`.

محليًا المتصفح يطلب `/api` من نفس أصل Vite، والبروكسي يمرره للباك إند. تم اختبار دخول حقيقي بالمتصفح، ووجود كوكي `token` كـHttpOnly وSameSite=Lax، واستمرار الجلسة بعد reload.

إعداد Vercel الموجود في `client/vercel.json` لم يتغير:

```text
/api/* → https://bloodlink-server-tan.vercel.app/api/*
/*     → /index.html
```

المقصود إبقاء المتصفح على نفس أصل الفرونت حتى تعمل كوكي الإنتاج. عنوان الباك إند في rewrite يجب أن يستضيف نفس نسخة endpoints المتفق عليها. لم ننشر أو نختبر جلسة مستخدم على الإنتاج، ولم نثبت أن deployment الحالي يعكس هذا البرانش.

**حد التوافق الموجود:** `app.js` في الباك إند لا يضيف CORS. لذلك تغيير قاعدة المتصفح مباشرة إلى أصل مختلف سيحتاج تعديلًا عند فريق الباك إند. الاقتراح المحدد وقتها: allowlist صريحة لأصل الفرونت مع `Access-Control-Allow-Credentials: true` ودعم OPTIONS، وعدم استعمال `*`. ولو الأصلان مختلفان في الموقع أيضًا، فإن SameSite=Lax الحالية لا تكفي؛ يلزم مراجعة SameSite=None + Secure وحماية CSRF ضمن تصميم auth. لم نغيّر أي إعداد من دول؛ البروكسي الموجود يغطي السيناريو المحلي والنشر على نفس الأصل.

## خريطة الـ12 endpoint إلى الواجهة

كل المسارات تبدأ بـ`/api/dashboard`:

| Method / endpoint        | الواجهة                                                | الاستخدام                                                           |
| ------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------- |
| `GET /overview`          | `AdminProvider` + `AdminDashboardPage` + `AdminLayout` | الإحصائيات وneedsAttention والعدادات وآخر الأوراق والإجراءات        |
| `GET /papers`            | `AdminPapersPage`                                      | القائمة وsearch/status/type/page/limit                              |
| `GET /papers/:id`        | `RecordDialog` في صفحة الأوراق                         | تحميل أحدث تفاصيل الورقة عند فتحها، بما فيها رابط المستند           |
| `PATCH /papers/:id`      | `DecisionForm` في صفحة الأوراق                         | `{ status, reviewNote }` للقبول أو الرفض                            |
| `GET /reports`           | `AdminReportsPage`                                     | قائمة البلاغات وsearch/status/page/limit                            |
| `GET /reports/:id`       | `RecordDialog` في صفحة البلاغات                        | الحساب المبلّغ عنه، صاحب البلاغ، الطلب المرتبط، التفاصيل والدليل    |
| `PATCH /reports/:id`     | `DecisionForm` في صفحة البلاغات                        | `{ status, note }` بحالة dismissed/warned/banned                    |
| `GET /bans`              | تبويب الحسابات المحظورة                                | البحث والترقيم server-side                                          |
| `PATCH /users/:id/unban` | نافذة إلغاء الحظر                                      | `{ note }` دون تعديل البلاغ التاريخي                                |
| `GET /hospitals`         | `AdminHospitalsPage`                                   | القائمة وsearch/status/page/limit وإحصائيات الطلبات من `statistics` |
| `GET /hospitals/:id`     | `RecordDialog` في صفحة المستشفيات                      | التواصل والترخيص والمستند والحساب المرتبط                           |
| `PATCH /hospitals/:id`   | `DecisionForm` في صفحة المستشفيات                      | `{ status, note }` للقبول أو الرفض                                  |

كل القوائم تستخدم `data` و`pagination.{total,page,limit,totalPages}` كما هي في الباك إند. الصفحة خمس سجلات، وواجهة الترقيم تعرض نافذة حتى خمس صفحات. لا يتم تحميل القائمة كلها أو تقطيع نتائج السيرفر مرة أخرى. عند إزالة آخر سجل من آخر صفحة يتم الرجوع لآخر صفحة متاحة.

اختيار «الكل» يُحذف من query بدل إرسال `status=all` أو `type=all`، لأن الباك إند لا يقبل القيمة all. البحث مؤجل 300ms، مع إلغاء الطلبات القديمة وتجاهل الردود التي لم تعد تخص البحث الحالي. تغيير المرشح يعيد الصفحة إلى 1.

## تحويل البيانات دون اختراع عقود

`adminApi.js` هو طبقة التحويل بين عقود الخادم والـUI الحالي:

- `Paper` يستخدم `_id`, `owner`, `hospital`, `referenceNumber`, `documentType`, `bloodType`, `isUrgent`, `reviewReason`, `reviewNote`.
- `Hospital` يستخدم `id` من toJSON و`referenceCode`, `area/governorate`, `contact/email/phone/license/documentUrl` و`note`.
- `Report` يستخدم `_id` و`userId/reporterId/requestId` بعد populate. قائمة البلاغات لا تحتوي التفاصيل والدليل، لذلك تُجلب من endpoint التفاصيل عند فتح النافذة.
- قائمة الحظر تستخدم `id`, `name`, `moderationNote`, `moderatedAt`. لا يوجد endpoint مستقل لتفاصيل المحظور؛ نافذته تعتمد على صف القائمة.
- الـObjectId فقط يستخدم داخل URL. الرقم المرجعي يُعرض للمستخدم، ولا يُرسل بدل الـObjectId.
- القيم والتواريخ والحقول الاختيارية المفقودة تظهر كـ«غير متاح» أو «غير مرتبط بطلب»، بدون اختراع اسم أو تاريخ أو رقم.
- بعد PATCH الورقة أو المستشفى لا ننفذ تغييرًا منفصلًا على Request أو User؛ المعاملة الموجودة في الباك إند مسؤولة عنهما.

حقول overview تُقرأ من `statistics` و`needsAttention` و`latestPendingPapers` و`recentActions`. `verifiedDonors` و`averageFirstResponseMinutes` لا يكتبهما الفرونت كأرقام ثابتة، وتظهر علامة «قيمة توضيحية» لكل منهما فقط عندما يذكره `demoFields` في الرد. بقية العدادات فعلية من الخادم.

## الحالات والقرارات

- كل القوائم والتفاصيل والملخص لها loading/error/retry وempty state حيث يلزم.
- الأخطاء 400/401/403/404/409/429/500 لها رسالة عربية مع عرض رسالة الخادم الأصلية عندما توجد، بدل إخفائها أو إنشاء رد نجاح.
- 401 يبطل حالة المستخدم داخل AuthProvider، فيتولى ProtectedRoute الموجود الرجوع للدخول مع مسار العودة. 403 يظهر خطأ صلاحية دون redirect loop أو فرض تسجيل خروج على أدمن رُفض قراره بسبب قاعدة عمل.
- دور المستخدم يُفحص قبل mounting بيانات الأدمن؛ زائر مسجّل بدور آخر لا يرسل dashboard requests. الباك إند يظل المرجع النهائي للصلاحيات.
- نموذج القرار يحتفظ بالسبب عند الفشل. عند التعارض يمكن تحديث التفاصيل والقائمة. لا يعاد إرسال mutation تلقائيًا.
- سبب القرار مطلوب من 5 إلى 2000 حرف. هناك قفل على مستوى النموذج والـProvider لمنع الإرسال المكرر. الأزرار والحقول والإغلاق وEscape تتوقف أثناء الحفظ.
- الإشعار بالنجاح وتحديث overview يأتيان بعد HTTP success فقط. القائمة تُعاد قراءتها من السيرفر؛ لا optimistic moderation ولا تعديل محلي لسجل تاريخي.
- معايير مراجعة المستندات ليست إثباتًا طبيًا. صياغة تسجيل التحذير لا تدعي توصيل إشعار، لأن controller الحالي لا يؤكد إرسال إشعار.
- `DocumentPreview` يعرض الصورة/ملف PDF الموجود في `documentUrl` ورابط فتح منفصل. الروابط غير الصالحة أو غير HTTP(S) لا تُفتح. فشل الصورة يظهر بوضوح. PDF يُعرض داخل iframe sandbox؛ قد تمنع بعض المتصفحات المعاينة ويظل رابط الفتح متاحًا.

## ملاحظات توافق مع أحدث الموديلات

- `Hospital` في آخر main يسمح بمستشفيات مدرجة بلا owner أو ترخيص. GET القائمة والإحصائيات يشملها. لذلك لا نصف كل مستشفى approved بأنه شريك بحساب؛ التسمية العامة في الجدول هي «معتمد». الحقول الناقصة تظهر بوضوح. طلبات pending المملوكة تُراجع وفق قواعد الخادم.
- `Paper` ما زال يستخدم أسماء حقول مختلفة عن باقي الموديلات. التطبيع لا يرسل `note` للورقة بدل `reviewNote`.
- رد مراجعة البلاغ أو الورقة قد يحتوي IDs غير populated؛ لا ندمجه في نسخة تفاصيل قديمة، بل نحدّث القوائم وoverview من GET.
- لا توجد تغييرات مقترحة مطلوبة على endpoints لإنجاز الربط الحالي. القيد المعروف للإعدادات هو CORS عند الاستغناء عن البروكسي.

## اختبارات قابلة للإعادة

أدوات الاختبار اختيارية وتُثبت خارج المستودع؛ لم تُضف تبعيات تشغيل أو حزم اختبار إلى package-lock الخاص بالتطبيق:

```bash
npm install --prefix /tmp/bloodlink-admin-test-tools --no-save --no-package-lock playwright mongodb-memory-server
node /tmp/bloodlink-admin-test-tools/node_modules/playwright/cli.js install chromium
cd bloodlink/client
npm run test:admin
```

يمكن تغيير المسارات عند الحاجة:

```bash
BLOODLINK_BACKEND_DIR=/absolute/path/to/bloodlink-server \
BLOODLINK_TEST_TOOLS=/tmp/bloodlink-admin-test-tools \
BLOODLINK_TEST_RESULTS=/tmp/bloodlink-admin-results \
npm run test:admin
```

الاختبار ينشئ MongoMemoryReplSet جديدة، ويضبط MONGO_URL وJWT_SECRET عشوائيًا داخل عملية الاختبار قبل تحميل app.js الفعلي، ويولّد حسابات وكلمة مرور للاختبار فقط. يشغّل الباك إند على منفذ محلي عشوائي وVite على 4175 (يمكن تغيير `BLOODLINK_TEST_UI_PORT`). ثم يُغلق المتصفح والخادمين والقاعدة المؤقتة. لا يغيّر ملفات backend أو `.env`، ولا يقرأ أو يحذف سجلات قاعدة المشروع.

ملف PNG صغير مخصص للاختبار يتم اعتراض عنوانه داخل متصفح الاختبار فقط؛ ليس مستندًا احتياطيًا داخل التطبيق. أخطاء 400/403/500 وبعض تأخيرات التحميل تُحقن فقط لاختبار تعافي الواجهة. قرارات القبول والرفض والتنبيه والحظر وفكه، وتعارض 409 و404، اختُبرت على كود الباك إند الفعلي والقاعدة المعزولة.

نتائج آخر تشغيل ولقطات الكمبيوتر/التابلت/الموبايل والدارك في `/tmp/bloodlink-admin-results`. `results.json` يسجل السيناريوهات وendpoint coverage وأخطاء JavaScript والكونسول وطلبات الشبكة الفاشلة. رسائل HTTP 401/400/403/404/409/500 واختبار انقطاع الشبكة مقصودة ضمن سيناريوهات الفشل، ولا توصف كأنها لم تحدث.

## النتائج والحدود

نتيجة التشغيل النهائي: **19 سيناريو ناجحًا** عبر Chromium، مع تغطية الـ12 endpoint من تفاعلات الواجهة. لا يتم احتساب تأكيدات الاختبارات القديمة للباك إند ضمن اختبارات الفرونت الجديدة.

| الفحص                               | النتيجة الفعلية                                                                                                                                    |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:admin`                | نجح: 19/19 سيناريو، وكل الـ12 method/endpoint تمت زيارتها من المتصفح                                                                               |
| JavaScript داخل المتصفح             | لا توجد أخطاء pageerror غير معالجة                                                                                                                 |
| فشل طلبات الشبكة                    | لا توجد إخفاقات غير متوقعة؛ حالات HTTP الفشل وانقطاع الشبكة مقصودة ومُسجّلة                                                                        |
| ESLint للملفات المعدلة              | ناجح، 0 أخطاء                                                                                                                                      |
| `npm run lint` للمشروع كله          | يفشل بسبب خطأين موجودين في `client/src/pages/donor/RequestsContext.jsx`: set-state-in-effect عند 28 وonly-export-components عند 36؛ الملف لم يتغير |
| `npm run build`                     | ناجح، 2097 modules؛ JS 707.04 kB / gzip 210.11 kB، CSS 200.41 kB / gzip 32.68 kB                                                                   |
| تحذير البناء                        | bundle أكبر من 500 kB؛ لم نُجرِ إعادة هيكلة أو code splitting لباقي الموقع خارج النطاق                                                             |
| `git diff --check`                  | ناجح                                                                                                                                               |
| type-check / اختبارات سابقة للفرونت | لا توجد scripts مخصصة لهما في package.json؛ أُضيف أمر test:admin فقط                                                                               |
| Git الباك إند                       | لا ملفات متغيرة، عند c7e156e                                                                                                                       |

ملخص Git: **14 ملفًا معدّلًا + 5 ملفات جديدة = 19 ملفًا**، دون حذف ملفات أو تعديل package-lock أو ملفات البيئة الحقيقية. تنسيقات التصميم وخطوطه و`adminClasses.js` لم تتغير في مهمة الربط.

- overview: جلب الإحصائيات الفعلية وdemoFields والعدادات؛ تحديثها بعد القرارات.
- papers: GET list/details، search/type/status/page، المعاينة، الملاحظات المطلوبة، القبول والرفض، والتحقق من حالة Request المرتبط في القاعدة.
- reports/bans: GET list/details/bans، تفاصيل الأطراف والدليل، dismissed/warned/banned/unban، والتحقق من User وتاريخ Report بعد فك الحظر.
- hospitals: GET list/details/statistics، البحث والتصفية، القبول والرفض، والتحقق من تفعيل الحساب أو إبقائه pending.
- المصادقة: دخول حقيقي من UI، HttpOnly cookie غير مقروءة من JavaScript، reload، انتهاء الجلسة، ودور غير أدمن دون حلقة إعادة توجيه.
- التعافي: loading/empty/error/retry، 400/403/404/409/500، قفل الإرسال، وردود بحث متأخرة.
- العرض: RTL، عروض 390 و768 و1440، فحص عدم وجود تمدد أفقي، عرض النافذة، والدارك مود.
- لم تُجرَ mutations أو جلسة دخول على البيئة المنشورة أو قاعدة الفريق. المعاينة الفعلية لملفات الفريق في Cloudinary وPDF على كل متصفح تعتمد على الملفات وصلاحيات روابطها؛ الاختبار الآلي الحالي على Chromium وصورة اختبار.

## الملفات المتغيرة والمضافة

| الملف                                           | ما تغيّر                                                                                                  |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `client/src/lib/api.js`                         | جديد: عميل fetch مشترك للمصادقة والأدمن، base من البيئة، credentials include، AbortSignal وأخطاء الشبكة   |
| `client/src/pages/auth/auth.js`                 | إعادة استخدام العميل المشترك مع الحفاظ على وظائف الدخول والتسجيل والخروج وme الحالية                      |
| `client/src/context/AuthProvider.jsx`           | إضافة invalidateSession لمسح حالة جلسة منتهية دون قراءة التوكن أو إنشاء flow دخول جديد                    |
| `client/src/pages/admin/adminApi.js`            | جديد: الـ12 endpoint، query serialization، payloads الصحيحة، ID/populate normalization ورسائل الأخطاء     |
| `client/src/pages/admin/useAdminQuery.js`       | جديد: جلب وإلغاء وتحديث الطلبات، البحث المؤجل، الترقيم وإعادة ضبط المرشحات                                |
| `client/src/pages/admin/AdminProvider.jsx`      | استبدال mock/localStorage بالـoverview الحقيقي وإدارة mutation locks وإشعارات النجاح                      |
| `client/src/pages/admin/adminData.js`           | حذف fixtures والبحث المحلي؛ الإبقاء على تسميات الحالات وتنسيق أرقام وتواريخ آمن                           |
| `client/src/pages/admin/AdminLayout.jsx`        | هوية المستخدم الحقيقية، عدادات الخادم، بوابة دور admin، وإزالة شريط وإعادة ضبط البيانات التجريبية         |
| `client/src/pages/admin/AdminDashboardPage.jsx` | قراءة statistics/needsAttention/latestPendingPapers/recentActions وdemoFields من overview                 |
| `client/src/pages/admin/AdminPapersPage.jsx`    | قائمة ومرشحات وصفحات وتفاصيل وقرار الورقة من API                                                          |
| `client/src/pages/admin/AdminReportsPage.jsx`   | البلاغات والحسابات المحظورة والتفاصيل والقرارات وفك الحظر من API                                          |
| `client/src/pages/admin/AdminHospitalsPage.jsx` | قائمة وإحصائيات وتفاصيل ومستندات واعتماد المستشفى من API                                                  |
| `client/src/pages/admin/AdminUI.jsx`            | server pagination، تحميل وخطأ وإعادة محاولة، نافذة تفاصيل تجلب سجلها، مستند حقيقي، نموذج async وقفل الحفظ |
| `client/vite.config.js`                         | هدف البروكسي قابل للضبط بالبيئة، دون تغيير الافتراضي المحلي                                               |
| `client/.env.example`                           | توثيق متغيري session API/proxy؛ ملف البيئة الحقيقي لم يتغير                                               |
| `client/package.json`                           | إضافة أمر test:admin فقط، دون dependencies جديدة                                                          |
| `tests/admin-integration.cjs`                   | جديد: اختبارات متصفح وربط حقيقية بقاعدة معزولة وتوليد النتائج والصور                                      |
| `docs/admin-ui.md`                              | تحديث الدليل القديم لإزالة وصف demo/localStorage وCSS الذي لم يعد ينطبق                                   |
| `docs/admin-integration.md`                     | هذا التقرير والعقود والتشغيل والاختبارات والقيود                                                          |

## رسالة commit مقترحة

```text
feat(admin): integrate dashboard with cookie-authenticated backend APIs
```

لم يتم تنفيذ commit أو push أو دمج فروع تلقائيًا.
