-- ============================================
-- حذف الحمولات المكررة من Supabase
-- ============================================

-- هذا الاستعلام سيحذف جميع السجلات التي:
-- 1. لها نفس (truck, driver, date, time) كسجل آخر
-- 2. رقم الـ id الخاص بها هو رقم صغير (أقل من 1000)
-- 3. يوجد سجل آخر بنفس البيانات برقم id أكبر أو برقم receipt_id حقيقي

-- الخطوة 1: حذف المكررات بناءً على البصمة
DELETE FROM loads a
USING loads b
WHERE 
    a.truck = b.truck 
    AND a.driver = b.driver 
    AND a.date = b.date 
    AND a.time::time = b.time::time
    AND a.id < b.id
    AND a.id < 1000;

-- الخطوة 2: التحقق من النتيجة
SELECT COUNT(*) as remaining_loads FROM loads;
