// ============================================
// أداة لمسح قاعدة البيانات المحلية وإعادة المزامنة
// ============================================

import { db } from './db';

export async function clearLocalDatabaseAndResync() {
    try {
        console.log('🧹 Clearing local database...');

        // حذف جميع البيانات المحلية
        await db.loads.clear();
        await db.tombstones.clear();

        // مسح أي قوائم انتظار للحذف
        localStorage.removeItem('feydap_deleted_queue');

        console.log('✅ Local database cleared successfully');
        console.log('🔄 Please refresh the page to resync from Supabase');

        return true;
    } catch (error) {
        console.error('❌ Error clearing database:', error);
        return false;
    }
}

// استدعاء هذه الدالة من console المتصفح:
// import { clearLocalDatabaseAndResync } from './lib/clear-db'
// clearLocalDatabaseAndResync()
