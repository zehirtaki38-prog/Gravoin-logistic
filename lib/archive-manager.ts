import { db, LocalLoad, ArchivedLoad } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import { startOfMonth, endOfMonth, isWithinInterval, parseISO, subMonths } from 'date-fns';

/**
 * أرشفة حمولات شهر معين
 * Archive loads for a specific month
 */
export async function archiveMonthLoads(month: number, year: number): Promise<{
    success: boolean;
    message: string;
    archivedCount: number;
}> {
    try {
        // التحقق من أن الشهر ليس الشهر الحالي
        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        if (month === currentMonth && year === currentYear) {
            return {
                success: false,
                message: 'لا يمكن أرشفة الشهر الحالي',
                archivedCount: 0
            };
        }

        // الحصول على جميع الحمولات
        const allLoads = await db.loads.toArray();

        // فلترة الحمولات حسب الشهر والسنة
        const monthStart = startOfMonth(new Date(year, month - 1));
        const monthEnd = endOfMonth(new Date(year, month - 1));

        const loadsToArchive = allLoads.filter(load => {
            try {
                const loadDate = parseISO(load.date);
                return isWithinInterval(loadDate, { start: monthStart, end: monthEnd });
            } catch {
                return false;
            }
        });

        if (loadsToArchive.length === 0) {
            return {
                success: false,
                message: 'لا توجد حمولات لأرشفتها في هذا الشهر',
                archivedCount: 0
            };
        }

        // حساب الحجم الكلي
        const totalVolume = loadsToArchive.reduce((sum, load) => sum + (load.volume || 0), 0);

        // نقل الحمولات إلى جدول الأرشيف
        const archivedLoads: ArchivedLoad[] = loadsToArchive.map(load => ({
            ...load,
            archived_at: new Date().toISOString(),
            archive_month: month,
            archive_year: year
        }));

        await db.archived_loads.bulkAdd(archivedLoads);

        // حفظ معلومات الأرشفة
        await db.archive_metadata.add({
            month,
            year,
            archived_at: new Date().toISOString(),
            loads_count: loadsToArchive.length,
            total_volume: totalVolume
        });

        // حذف الحمولات من الجدول الرئيسي
        const idsToDelete = loadsToArchive.map(load => load.id!);
        await db.loads.bulkDelete(idsToDelete);

        // Note: We no longer delete from Supabase cloud. 
        // This ensures a permanent backup exists even if local browser data is lost.
        // The sync engine in use-loads.ts will skip these records if they are archived locally.

        return {
            success: true,
            message: `تم أرشفة ${loadsToArchive.length} حمولة بنجاح`,
            archivedCount: loadsToArchive.length
        };
    } catch (error) {
        console.error('خطأ في الأرشفة:', error);
        return {
            success: false,
            message: 'حدث خطأ أثناء الأرشفة',
            archivedCount: 0
        };
    }
}

/**
 * أرشفة تلقائية للشهر السابق
 * Auto-archive previous month loads
 */
export async function autoArchivePreviousMonth(): Promise<{
    success: boolean;
    message: string;
    archivedCount: number;
}> {
    const now = new Date();
    const previousMonth = subMonths(now, 1);
    const month = previousMonth.getMonth() + 1;
    const year = previousMonth.getFullYear();

    // التحقق من أن الأرشفة لم تتم بالفعل
    const existingArchive = await db.archive_metadata
        .where('[month+year]')
        .equals([month, year])
        .first();

    if (existingArchive) {
        return {
            success: false,
            message: 'تم أرشفة هذا الشهر مسبقاً',
            archivedCount: 0
        };
    }

    return await archiveMonthLoads(month, year);
}

/**
 * الحصول على الحمولات المؤرشفة لشهر معين
 * Get archived loads for a specific month
 */
export async function getArchivedLoads(month: number, year: number): Promise<ArchivedLoad[]> {
    return await db.archived_loads
        .where({ archive_month: month, archive_year: year })
        .toArray();
}

/**
 * الحصول على جميع الأرشيفات
 * Get all archive metadata
 */
export async function getAllArchives() {
    return await db.archive_metadata.orderBy('year').reverse().toArray();
}

/**
 * التحقق من الحاجة للأرشفة التلقائية
 * Check if auto-archiving is needed
 */
export async function checkAutoArchiveNeeded(): Promise<boolean> {
    const now = new Date();
    const currentDay = now.getDate();

    // التحقق فقط في أول 3 أيام من الشهر
    if (currentDay > 3) {
        return false;
    }

    const previousMonth = subMonths(now, 1);
    const month = previousMonth.getMonth() + 1;
    const year = previousMonth.getFullYear();

    // التحقق من أن الأرشفة لم تتم بالفعل
    const existingArchive = await db.archive_metadata
        .where('[month+year]')
        .equals([month, year])
        .first();

    return !existingArchive;
}

/**
 * استعادة حمولات من الأرشيف
 * Restore loads from archive
 */
export async function restoreArchivedLoads(month: number, year: number): Promise<{
    success: boolean;
    message: string;
    restoredCount: number;
}> {
    try {
        const archivedLoads = await getArchivedLoads(month, year);

        if (archivedLoads.length === 0) {
            return {
                success: false,
                message: 'لا توجد حمولات مؤرشفة لهذا الشهر',
                restoredCount: 0
            };
        }

        // إعادة الحمولات إلى الجدول الرئيسي
        const loadsToRestore: LocalLoad[] = archivedLoads.map(({ archived_at, archive_month, archive_year, ...load }) => load);
        await db.loads.bulkAdd(loadsToRestore);

        // حذف من الأرشيف
        const idsToDelete = archivedLoads.map(load => load.id!);
        await db.archived_loads.bulkDelete(idsToDelete);

        // حذف معلومات الأرشفة
        await db.archive_metadata
            .where('[month+year]')
            .equals([month, year])
            .delete();

        return {
            success: true,
            message: `تم استعادة ${archivedLoads.length} حمولة بنجاح`,
            restoredCount: archivedLoads.length
        };
    } catch (error) {
        console.error('خطأ في الاستعادة:', error);
        return {
            success: false,
            message: 'حدث خطأ أثناء الاستعادة',
            restoredCount: 0
        };
    }
}
