-- ============================================
-- حذف الحمولات المكررة من قاعدة بيانات Supabase
-- ============================================
-- 
-- التعليمات:
-- 1. افتح Supabase Dashboard
-- 2. اذهب إلى SQL Editor
-- 3. انسخ هذا الكود والصقه
-- 4. اضغط Run
--
-- ============================================

-- الخطوة 1: عرض الحمولات المكررة قبل الحذف
SELECT 
    truck, 
    driver, 
    date, 
    LEFT(time::text, 5) as time_short,
    volume,
    COUNT(*) as count,
    STRING_AGG(id::text, ', ' ORDER BY id) as ids
FROM loads
GROUP BY truck, driver, date, LEFT(time::text, 5), volume
HAVING COUNT(*) > 1
ORDER BY count DESC;

-- الخطوة 2: حذف المكررات (الاحتفاظ بالسجل ذو الرقم الأكبر)
DELETE FROM loads a
USING (
    SELECT 
        truck, 
        driver, 
        date, 
        LEFT(time::text, 5) as time_short,
        volume,
        MAX(id) as max_id
    FROM loads
    GROUP BY truck, driver, date, LEFT(time::text, 5), volume
    HAVING COUNT(*) > 1
) b
WHERE 
    a.truck = b.truck 
    AND a.driver = b.driver 
    AND a.date = b.date 
    AND LEFT(a.time::text, 5) = b.time_short
    AND a.volume = b.volume
    AND a.id < b.max_id;

-- الخطوة 3: التحقق من النتيجة
SELECT COUNT(*) as total_loads FROM loads;

-- الخطوة 4: عرض الحمولات المتبقية
SELECT * FROM loads ORDER BY created_at DESC LIMIT 10;
