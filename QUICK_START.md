# 🚀 خطوات سريعة لنقل البيانات

## 1. افتح Supabase SQL Editor ونفذ:

```sql
-- إضافة الأعمدة المطلوبة
ALTER TABLE loads 
ADD COLUMN IF NOT EXISTS receipt_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS year INTEGER,
ADD COLUMN IF NOT EXISTS company TEXT,
ADD COLUMN IF NOT EXISTS synced BOOLEAN DEFAULT true;

-- إنشاء الفهارس
CREATE INDEX IF NOT EXISTS idx_loads_receipt_id ON loads(receipt_id);
CREATE INDEX IF NOT EXISTS idx_loads_year ON loads(year DESC);
CREATE INDEX IF NOT EXISTS idx_loads_company ON loads(company);
```

## 2. شغل سكريبت النقل:

```bash
node scripts/migrate-csv-to-supabase.mjs
```

## 3. تحقق من النتائج في Supabase Dashboard

✅ انتهى! البيانات الآن في قاعدة البيانات مع نفس الترتيب.

---

📖 للتفاصيل الكاملة، راجع: `MIGRATION_GUIDE.md`
