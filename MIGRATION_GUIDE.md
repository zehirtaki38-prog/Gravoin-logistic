# 📋 دليل نقل البيانات من CSV إلى Supabase

## الخطوات المطلوبة:

### 1️⃣ تحديث قاعدة البيانات في Supabase

1. افتح **Supabase Dashboard** → اذهب إلى مشروعك
2. اضغط على **SQL Editor** من القائمة الجانبية
3. افتح ملف `database-migrations/001-add-receipt-year-company.sql`
4. انسخ المحتوى والصقه في SQL Editor
5. اضغط **Run** لتنفيذ الأوامر

**ماذا يفعل هذا؟**
- يضيف عمود `receipt_id` (رقم الوصل)
- يضيف عمود `year` (السنة)
- يضيف عمود `company` (اسم الشركة)
- يضيف عمود `synced` (حالة المزامنة)
- ينشئ فهارس للأداء

---

### 2️⃣ تشغيل سكريبت النقل

في Terminal، قم بتشغيل:

```bash
node scripts/migrate-csv-to-supabase.mjs
```

**ماذا يفعل هذا؟**
- يقرأ جميع ملفات CSV من مجلد `public/datasets`
- يحول التواريخ والأوقات إلى التنسيق الصحيح
- يرفع البيانات إلى Supabase بنفس الترتيب
- يعرض تقرير مفصل عن النتائج

---

### 3️⃣ التحقق من النتائج

بعد اكتمال النقل:

1. افتح **Supabase Dashboard** → **Table Editor**
2. اختر جدول `loads`
3. تحقق من وجود البيانات مرتبة حسب `receipt_id` (من الأحدث للأقدم)

---

### 4️⃣ تحديث التطبيق (اختياري - بعد التأكد)

بعد التأكد من نجاح النقل، يمكنك:

1. **حذف ملفات CSV** (احتفظ بنسخة احتياطية أولاً!)
   ```bash
   # لا تنفذ هذا إلا بعد التأكد التام
   # rm -rf public/datasets/*.csv
   ```

2. **تحديث `app/loads/page.tsx`** لجلب البيانات من Supabase مباشرة بدلاً من CSV

---

## ⚠️ ملاحظات مهمة:

- ✅ تم حذف المكتبات غير الضرورية (39 حزمة)
- ✅ الموقع سيعمل بنفس الشكل تماماً
- ✅ البيانات ستكون في Supabase مع ترتيب صحيح
- ⚠️ احتفظ بنسخة احتياطية من CSV قبل الحذف
- 💡 يمكنك تشغيل السكريبت عدة مرات (سيحدث البيانات فقط)

---

## 🆘 في حالة وجود مشاكل:

### خطأ: "Missing Supabase credentials"
- تأكد من وجود ملف `.env.local` مع:
  ```
  NEXT_PUBLIC_SUPABASE_URL=your-url
  NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
  ```

### خطأ: "Column does not exist"
- تأكد من تنفيذ خطوة 1️⃣ (تحديث قاعدة البيانات)

### خطأ: "Permission denied"
- تحقق من Row Level Security policies في Supabase
- قد تحتاج لتعطيل RLS مؤقتاً أثناء النقل

---

## 📊 النتيجة المتوقعة:

```
🚀 Starting CSV to Supabase migration...

📁 Found 1 CSV files: FEDAB-01-26.csv

📄 Processing FEDAB-01-26.csv (New format, Year: 2026)
✅ Parsed 47 loads from FEDAB-01-26.csv

📊 Total loads to migrate: 47

🔄 Uploading to Supabase...
✅ Batch 1: 47 loads uploaded

==================================================
📈 Migration Summary:
   ✅ Success: 47 loads
   ❌ Errors: 0 loads
   📊 Total: 47 loads
==================================================

🎉 Migration completed successfully!
```

---

هل أنت جاهز لبدء النقل؟ 🚀
