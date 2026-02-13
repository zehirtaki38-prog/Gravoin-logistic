# 🔧 سكريبت تنظيف البيانات

## 📋 الوصف

هذا السكريبت يقوم بحل مشكلة التكرارات في قاعدة البيانات من خلال:

1. ✅ حذف جميع البيانات الموجودة في قاعدة البيانات
2. ✅ قراءة البيانات الصحيحة من ملف CSV
3. ✅ إعادة استيراد البيانات بدون تكرارات
4. ✅ التأكد من صحة البيانات

---

## 🚀 كيفية الاستخدام

### الخطوة 1: تأكد من وجود ملف CSV

تأكد من وجود الملف:
```
public/datasets/abderahim-12-2025.csv
```

### الخطوة 2: تشغيل السكريبت

```bash
node scripts/cleanup-data.js
```

### الخطوة 3: انتظر 5 ثواني

السكريبت سيعطيك 5 ثواني للإلغاء إذا أردت. اضغط `Ctrl+C` للإلغاء.

### الخطوة 4: تحقق من النتائج

السكريبت سيعرض:
- ✅ عدد الحمولات المقروءة من CSV
- ✅ عدد الحمولات المستوردة
- ✅ أي أخطاء حدثت

---

## 📊 مثال على المخرجات

```
🚀 Starting data cleanup and re-import...

📄 Reading CSV file: C:\...\public\datasets\abderahim-12-2025.csv
✅ Parsed 123 loads from CSV

📋 Sample load:
{
  truck: '61343-A-13/1',
  driver: 'هشام',
  type: '0/4',
  volume: 4,
  date: '2025-12-01',
  time: '10:20:00',
  notes: 'Imported from CSV'
}

⚠️  This will DELETE all existing loads and re-import from CSV.
⚠️  Press Ctrl+C to cancel, or wait 5 seconds to continue...

🗑️  Clearing all loads from database...
✅ All loads cleared

📥 Importing 123 loads...
✅ Imported 100/123 loads
✅ Imported 123/123 loads

🎉 Import complete! 123 loads imported.

✅ Done!

📊 Summary:
   - CSV file: C:\...\public\datasets\abderahim-12-2025.csv
   - Loads parsed: 123
   - Database: Cleared and re-imported

🎉 Data cleanup complete!
```

---

## 🔍 ما الذي يفعله السكريبت؟

### 1. قراءة ملف CSV

```javascript
function parseCSV(filePath) {
  // يقرأ الملف
  // يحلل كل سطر
  // يستخرج: الشاحنة، السائق، النوع، الحجم، التاريخ، الوقت
  // يحول التاريخ من "Monday, December 1, 2025" إلى "2025-12-01"
  // يحول الوقت من "10:20" إلى "10:20:00"
}
```

### 2. حذف البيانات القديمة

```javascript
async function clearAllLoads() {
  // يحذف جميع الحمولات من قاعدة البيانات
  await supabase.from('loads').delete().neq('id', '...')
}
```

### 3. استيراد البيانات الجديدة

```javascript
async function importLoads(loads) {
  // يستورد البيانات على دفعات (100 حمولة في كل دفعة)
  // يعرض التقدم
  // يتعامل مع الأخطاء
}
```

---

## ⚠️ تحذيرات مهمة

### 1. النسخ الاحتياطي

**قبل تشغيل السكريبت:**
- ✅ تأكد من وجود نسخة احتياطية من قاعدة البيانات
- ✅ أو قم بتصدير البيانات الحالية إلى Excel

### 2. البيانات ستُحذف

**السكريبت سيحذف جميع البيانات الموجودة!**
- ❌ لا يمكن التراجع عن هذا
- ✅ تأكد من أن ملف CSV يحتوي على جميع البيانات الصحيحة

### 3. الاتصال بالإنترنت

- ✅ تأكد من وجود اتصال بالإنترنت
- ✅ تأكد من صحة بيانات Supabase في `.env.local`

---

## 🐛 حل المشاكل

### المشكلة: "CSV file not found"

**الحل:**
```bash
# تأكد من وجود الملف في المسار الصحيح
ls public/datasets/abderahim-12-2025.csv
```

### المشكلة: "Error connecting to Supabase"

**الحل:**
```bash
# تحقق من ملف .env.local
cat .env.local

# يجب أن يحتوي على:
NEXT_PUBLIC_SUPABASE_URL=your-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
```

### المشكلة: "Error importing batch"

**الحل:**
- تحقق من صحة البيانات في CSV
- تحقق من أن جدول `loads` موجود في Supabase
- تحقق من أن الأعمدة صحيحة

---

## 📝 البيانات المتوقعة في CSV

### الصيغة:

```csv
id,number,date,time,truck,driver,type,volume,total
11715,,"Monday, December 1, 2025",10:20,61343-A-13/1,هشام,0/4,4,4
11716,1717,"Monday, December 1, 2025",10:40,74895-A-61,عزيز,0/8,25,25
```

### الأعمدة المطلوبة:

1. **id** - معرف (يُتجاهل)
2. **number** - رقم (يُتجاهل)
3. **date** - التاريخ (صيغة: "Monday, December 1, 2025")
4. **time** - الوقت (صيغة: "10:20")
5. **truck** - رقم الشاحنة
6. **driver** - اسم السائق
7. **type** - نوع المادة (0/4, 0/8, إلخ)
8. **volume** - الحجم (رقم)
9. **total** - الإجمالي (يُتجاهل)

---

## 🔄 خيارات بديلة

### الخيار 1: حذف التكرارات فقط (بدون حذف كل شيء)

افتح `scripts/cleanup-data.js` وعدّل:

```javascript
// استبدل هذا:
const cleared = await clearAllLoads()
if (cleared) {
  await importLoads(loads)
}

// بهذا:
await removeDuplicates()
```

### الخيار 2: استيراد بيانات إضافية (بدون حذف)

```javascript
// استبدل:
const cleared = await clearAllLoads()

// بـ:
const cleared = true // لا تحذف شيء
```

---

## 📊 التحقق من النتائج

بعد تشغيل السكريبت، تحقق من النتائج:

### 1. في Dashboard

```
افتح: http://localhost:3000/dashboard
تحقق من: عدد الحمولات الإجمالي
```

### 2. في صفحة الحمولات

```
افتح: http://localhost:3000/dashboard/loads
تحقق من: عدم وجود تكرارات
ابحث عن: 88444-A-1
```

### 3. في Supabase

```
افتح: Supabase Dashboard
اذهب إلى: Table Editor > loads
تحقق من: عدد السجلات
```

---

## 🎯 الحالات الخاصة

### الشاحنة 88444-A-1

هذه الشاحنة كانت مكررة في:
- ✅ Tuesday, December 9, 2025 - 17:30
- ✅ Wednesday, November 12, 2025 - 16:20
- ✅ Saturday, December 13, 2025 - 12:10

بعد تشغيل السكريبت، ستظهر مرة واحدة فقط في كل تاريخ.

---

## 📞 الدعم

إذا واجهت أي مشاكل:

1. تحقق من console.log للأخطاء
2. تحقق من Supabase logs
3. تحقق من صحة ملف CSV
4. تحقق من اتصال الإنترنت

---

**تاريخ الإنشاء**: 22 ديسمبر 2025  
**الإصدار**: 1.0.0  
**الحالة**: ✅ جاهز للاستخدام
