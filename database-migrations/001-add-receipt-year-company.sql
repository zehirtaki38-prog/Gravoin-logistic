-- ============================================
-- تحديث جدول loads لدعم receipt_id و year و company
-- ============================================

-- 1. إضافة الأعمدة الجديدة
ALTER TABLE loads 
ADD COLUMN IF NOT EXISTS receipt_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS year INTEGER,
ADD COLUMN IF NOT EXISTS company TEXT,
ADD COLUMN IF NOT EXISTS synced BOOLEAN DEFAULT true;

-- 2. إنشاء فهارس للأداء
CREATE INDEX IF NOT EXISTS idx_loads_receipt_id ON loads(receipt_id);
CREATE INDEX IF NOT EXISTS idx_loads_year ON loads(year DESC);
CREATE INDEX IF NOT EXISTS idx_loads_company ON loads(company);

-- 3. تحديث القيم الافتراضية للسجلات الموجودة
UPDATE loads 
SET year = EXTRACT(YEAR FROM date)
WHERE year IS NULL;

-- 4. جعل receipt_id إلزامي بعد الترحيل
-- (قم بتشغيل هذا بعد نقل البيانات من CSV)
-- ALTER TABLE loads ALTER COLUMN receipt_id SET NOT NULL;

-- ============================================
-- ملاحظات:
-- - receipt_id: رقم الوصل الفريد
-- - year: السنة المستخرجة من التاريخ
-- - company: اسم الشركة (Abdrahim أو F.E.D.A.B.)
-- - synced: حالة المزامنة (للعمل Offline)
-- ============================================
