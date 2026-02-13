/**
 * أداة لحذف الحمولات المكررة من Supabase
 * 
 * كيفية الاستخدام:
 * 1. افتح console المتصفح (F12)
 * 2. انسخ هذا الكود بالكامل والصقه في console
 * 3. اضغط Enter
 * 4. سيتم حذف جميع الحمولات المكررة تلقائياً
 */

(async function cleanupDuplicates() {
    console.log('🚀 بدء عملية حذف الحمولات المكررة...');

    try {
        // استيراد Supabase client
        const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');

        // تكوين Supabase (استخدم بياناتك الخاصة)
        const SUPABASE_URL = 'YOUR_SUPABASE_URL'; // ضع رابط Supabase هنا
        const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY'; // ضع المفتاح هنا

        const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

        // جلب جميع الحمولات
        console.log('📥 جلب البيانات من Supabase...');
        const { data: allLoads, error } = await supabase
            .from('loads')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('❌ خطأ في جلب البيانات:', error);
            return;
        }

        console.log(`📊 إجمالي الحمولات: ${allLoads.length}`);

        // تجميع الحمولات حسب البصمة
        const signatureMap = new Map();

        for (const load of allLoads) {
            const time = load.time?.toString().slice(0, 5) || '';
            const sig = `${load.truck}_${load.driver}_${load.date}_${time}_${load.volume}`;

            if (!signatureMap.has(sig)) {
                signatureMap.set(sig, []);
            }
            signatureMap.get(sig).push(load);
        }

        const idsToDelete = [];
        let duplicateGroups = 0;

        // البحث عن المكررات
        for (const [sig, items] of signatureMap.entries()) {
            if (items.length > 1) {
                duplicateGroups++;
                console.log(`🔄 وجدت ${items.length} حمولات مكررة للتوقيع: ${sig}`);
                console.log('   الأرقام:', items.map(i => i.id));

                // ترتيب لإيجاد أفضل سجل
                const sorted = items.sort((a, b) => {
                    const aIdStr = a.id?.toString() || '';
                    const bIdStr = b.id?.toString() || '';

                    // تفضيل الأرقام الطويلة (أرقام الوصل الحقيقية مثل 11946)
                    if (aIdStr.length > bIdStr.length) return -1;
                    if (aIdStr.length < bIdStr.length) return 1;

                    const aId = parseInt(aIdStr);
                    const bId = parseInt(bIdStr);

                    if (aId > bId) return -1;
                    if (aId < bId) return 1;

                    return 0;
                });

                console.log('   ✅ الاحتفاظ بـ:', sorted[0].id);
                console.log('   🗑️  حذف:', sorted.slice(1).map(i => i.id));

                // حذف الكل ماعدا الأفضل
                for (let i = 1; i < sorted.length; i++) {
                    idsToDelete.push(sorted[i].id);
                }
            }
        }

        console.log(`\n📋 ملخص:`);
        console.log(`   - مجموعات مكررة: ${duplicateGroups}`);
        console.log(`   - إجمالي السجلات للحذف: ${idsToDelete.length}`);

        if (idsToDelete.length === 0) {
            console.log('✅ لا توجد حمولات مكررة!');
            return;
        }

        // تأكيد الحذف
        if (!confirm(`تم العثور على ${idsToDelete.length} حمولة مكررة. هل تريد حذفها؟`)) {
            console.log('❌ تم إلغاء العملية');
            return;
        }

        // تنفيذ الحذف الجماعي
        console.log(`🗑️  حذف ${idsToDelete.length} حمولات من Supabase...`);

        const { error: deleteError } = await supabase
            .from('loads')
            .delete()
            .in('id', idsToDelete);

        if (deleteError) {
            console.error('❌ خطأ في الحذف:', deleteError);
            return;
        }

        console.log('✅ تم الحذف بنجاح!');
        console.log('🔄 يرجى تحديث الصفحة لرؤية النتائج');

        // مسح قاعدة البيانات المحلية
        if (typeof indexedDB !== 'undefined') {
            const request = indexedDB.deleteDatabase('FeydapOfflineDB');
            request.onsuccess = () => {
                console.log('✅ تم مسح قاعدة البيانات المحلية');
                alert('تم حذف الحمولات المكررة بنجاح! سيتم تحديث الصفحة الآن.');
                window.location.reload();
            };
        }

    } catch (error) {
        console.error('❌ خطأ:', error);
    }
})();
