# 𝐄𝐒𝐂𝐀𝐍𝛩𝐑 بانل

واجهة جديدة بتتكلم مع لوحة Pterodactyl عن طريق Server Routes. مفتاح الـ API موجود في السيرفر بس.

## الهيكل
- `lib/pterodactyl.ts` كل دوال الـ API و types (`server-only` يمنع استيراده في كود المتصفح)
- `lib/security.ts` rate limit + تحقق المدخلات + معالجة الأخطاء
- `app/api/**` بروكسيات للّوحة (الصفحات بتكلم `/api/...` بس)
- `middleware.ts` + `app/login` حماية اللوحة بكلمة مرور
- `app/page.tsx` قائمة السيرفرات، `app/servers/[id]/page.tsx` صفحة السيرفر
- `components/` الكونسول، الملفات، النسخ الاحتياطي، الإعدادات

## التشغيل محلياً
```bash
cp .env.example .env.local   # عبّي القيم
npm install
npm run dev
```

## النشر على Vercel
1. ارفع المشروع على GitHub.
2. من Vercel: **Add New → Project** واختار الريبو (Framework: Next.js تلقائي).
3. في **Settings → Environment Variables** ضيف: `PANEL_URL` و `PANEL_API_KEY` و `APP_PASSWORD` و `SESSION_SECRET` (نص عشوائي طويل، 32 حرف أو أكتر).
4. اضغط **Deploy**.

## ملاحظات مهمة
- **حماية اللوحة:** من غير `APP_PASSWORD` الموقع بيرفض يشتغل (عمدًا)، لأن أي حد يعرف الرابط كان هيتحكم في سيرفراتك.
- **الكونسول (WebSocket):** المتصفح بيتصل بـ Wings مباشرة بتوكن قصير العمر (مش مفتاح الـ API). لازم تضيف دومين Vercel بتاعك في `allowed_origins` في `config.yml` بتاع Wings (أو اطلب من مزود الاستضافة)، وإلا الاتصال هيترفض.
- **إعادة التسمية:** Pterodactyl بيستخدم `PUT` لـ `files/rename` (مش POST)، والكود متعدّل على كده.
- **Rate limit** في الذاكرة لكل instance؛ للحماية الأقوى استخدم Upstash/Vercel KV.
- مفتاح الـ API لازم يكون Client API key من حساب مخصص بصلاحيات السيرفرات المطلوبة بس.

## الوضع التجريبي (من غير لوحة حقيقية)
ضيف في Environment Variables: `DEMO_MODE=true` (و`APP_PASSWORD` و`SESSION_SECRET`). مش محتاج `PANEL_URL` ولا `PANEL_API_KEY`.
اللوحة هتشتغل ببيانات وهمية: ٣ سيرفرات، أزرار طاقة بتغيّر الحالة، كونسول بيطبع لوج ويرد على أوامر زي `help` و`list` و`say`، وملفات وباك أب تجريبية.
البيانات في ذاكرة السيرفر، فممكن ترجع لحالتها الأولى لما Vercel يعمل instance جديد.
للتحويل للوضع الحقيقي: شيل `DEMO_MODE` (أو خليه `false`) وحط `PANEL_URL` و`PANEL_API_KEY`.
