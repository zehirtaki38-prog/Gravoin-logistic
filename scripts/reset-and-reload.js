/**
 * سكريبت لحذف جميع البيانات وإعادة التحميل من CSV
 * 
 * كيفية الاستخدام:
 * 1. افتح console المتصفح (F12)
 * 2. انسخ هذا الكود والصقه
 * 3. اضغط Enter
 */

(async function resetAndReload() {
    console.log('🚀 بدء عملية إعادة التعيين...');

    try {
        // 1. حذف قاعدة البيانات المحلية
        console.log('🧹 حذف قاعدة البيانات المحلية...');

        const deleteDB = indexedDB.deleteDatabase('FeydapOfflineDB');

        await new Promise((resolve, reject) => {
            deleteDB.onsuccess = () => {
                console.log('✅ تم حذف قاعدة البيانات المحلية');
                resolve(true);
            };
            deleteDB.onerror = () => {
                console.error('❌ فشل حذف قاعدة البيانات المحلية');
                reject(deleteDB.error);
            };
        });

        // 2. مسح localStorage
        console.log('🧹 مسح localStorage...');
        localStorage.removeItem('feydap_deleted_queue');
        console.log('✅ تم مسح localStorage');

        // 3. تحديث الصفحة
        console.log('🔄 سيتم تحديث الصفحة الآن...');
        console.log('📝 سيقوم النظام تلقائياً بتحميل البيانات من ملف CSV');

        setTimeout(() => {
            window.location.reload();
        }, 1000);

    } catch (error) {
        console.error('❌ خطأ:', error);
    }
})();
