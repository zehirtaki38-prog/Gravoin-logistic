import { useState, useCallback, useEffect, useRef } from "react"
import { Load } from "@/types"
import { db } from "@/lib/db"
import { supabase } from "@/lib/supabase"
import { notifications } from "@/lib/notifications"
import { checkAutoArchiveNeeded, autoArchivePreviousMonth } from "@/lib/archive-manager"

export function useLoads(initialData: any[], isMounted: boolean, language: string) {
    const [loads, setLoads] = useState<Load[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const isSyncing = useRef(false)

    // ==========================================
    // 1. REFRESH UI (Local DB -> State)
    // ==========================================
    const refreshUI = useCallback(async () => {
        try {
            // STEP 1: SELF-REPAIR (Deduplicate Local DB)
            const allRaw = await db.loads.toArray();
            const seen = new Map<string, number>();
            const duplicatesToDelete: number[] = [];

            for (const item of allRaw) {
                if (!item.receipt_id) continue;

                if (seen.has(item.receipt_id)) {
                    const existingId = seen.get(item.receipt_id)!;
                    duplicatesToDelete.push(existingId);
                    seen.set(item.receipt_id, item.id!);
                } else {
                    seen.set(item.receipt_id, item.id!);
                }
            }

            if (duplicatesToDelete.length > 0) {
                console.warn(`🧹 Cleaning up ${duplicatesToDelete.length} duplicate records...`);
                await db.loads.bulkDelete(duplicatesToDelete);
            }

            // STEP 2: Normal Fetch
            const allLoads = await db.loads.orderBy('date').reverse().toArray()
            const tombstones = await db.tombstones.toArray()
            const deletedIds = new Set(tombstones.map(t => (t.receipt_id || '').toString()))

            const validLoads = allLoads.filter(l => l.receipt_id && !deletedIds.has(l.receipt_id.toString()))

            const sorted = validLoads.sort((a, b) => {
                // Primary Sort: Receipt ID (Numeric Descending)
                const aId = parseInt(a.receipt_id || "0");
                const bId = parseInt(b.receipt_id || "0");

                if (!isNaN(aId) && !isNaN(bId) && aId > 0 && bId > 0) {
                    if (bId !== aId) return bId - aId;
                }

                // Secondary Sort: Date Descending (Fallback)
                const dateComp = (b.date || "").localeCompare(a.date || "");
                if (dateComp !== 0) return dateComp;

                return (b.time || "").localeCompare(a.time || "");
            });

            setLoads(sorted.map(item => ({
                id: item.id!.toString(),
                receipt_id: item.receipt_id,
                driver: item.driver,
                truck: item.truck,
                date: item.date,
                time: item.time,
                type: item.type,
                volume: (item.volume || 0).toString(),
                company: item.company || "FEDAB",
                year: item.year
            })))
            setIsLoading(false)
        } catch (e) {
            console.error("UI Refresh Error", e)
        }
    }, [])

    // ==========================================
    // 2. SYNC ENGINE
    // ==========================================
    const performSync = useCallback(async () => {
        if (isSyncing.current || !navigator.onLine) return
        isSyncing.current = true
        console.log("🔄 Starting Sync Process...")

        try {
            // A. PUSH CHANGES (Local -> Cloud)
            // 1. Push Tombstones (Deletes)
            const pendingDeletes = await db.tombstones.toArray()
            if (pendingDeletes.length > 0) {
                const idsToDelete = pendingDeletes.map(t => t.receipt_id)
                const { error } = await supabase.from('loads').delete().in('receipt_id', idsToDelete)
                if (!error) {
                    console.log(`🗑️ Synced ${idsToDelete.length} deletions to cloud.`)
                } else {
                    console.error("Sync Deletes Error", error)
                }
            }

            // 2. Push Pending Inserts/Updates
            const pendingUploads = await db.loads.filter(l => l.synced === false).toArray()
            if (pendingUploads.length > 0) {
                console.log(`📤 Uploading ${pendingUploads.length} pending items...`)
                for (const item of pendingUploads) {
                    try {
                        const payload = {
                            id: item.receipt_id, // FORCE Strict ID (Match Receipt ID)
                            receipt_id: item.receipt_id,
                            driver: item.driver,
                            truck: item.truck,
                            date: item.date,
                            time: item.time,
                            type: item.type,
                            volume: item.volume,
                            company: item.company,
                            year: item.year || 2026,
                            notes: item.notes || null,
                            created_at: item.created_at || new Date().toISOString()
                        }

                        // MANUAL UPSERT Logic (Check then Insert/Update)
                        const { data: existingCloud } = await supabase
                            .from('loads')
                            .select('id')
                            .eq('receipt_id', item.receipt_id)
                            .maybeSingle()

                        let error;
                        if (existingCloud) {
                            const { error: updateErr } = await supabase
                                .from('loads')
                                .update(payload)
                                .eq('receipt_id', item.receipt_id)
                            error = updateErr
                        } else {
                            const { error: insertErr } = await supabase
                                .from('loads')
                                .insert(payload)
                            error = insertErr
                        }

                        if (!error) {
                            await db.loads.update(item.id!, { synced: true })
                        } else {
                            console.error(`Failed to upload ${item.receipt_id}`, error)
                        }
                    } catch (itemErr) {
                        console.error(`Crash processing item ${item.receipt_id}`, itemErr)
                    }
                }
            }

            // B. PULL CHANGES (Cloud -> Local)
            const { data: cloudLoads, error: fetchError } = await supabase
                .from('loads')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(500)

            if (!fetchError && cloudLoads) {
                const localTombstones = await db.tombstones.toArray()
                const deletedSet = new Set(localTombstones.map(t => t.receipt_id.toString()))

                // Get all archived receipt IDs to avoid pulling them back to active list
                const archivedLoads = await db.archived_loads.toArray()
                const archivedSet = new Set(archivedLoads.map(l => l.receipt_id.toString()))

                const updates = []
                for (const cloudItem of cloudLoads) {
                    if (deletedSet.has(cloudItem.receipt_id)) continue
                    if (archivedSet.has(cloudItem.receipt_id)) continue

                    const existing = await db.loads.where('receipt_id').equals(cloudItem.receipt_id).first()

                    if (!existing || existing.synced === true) {
                        updates.push({
                            id: existing?.id,
                            receipt_id: cloudItem.receipt_id,
                            driver: cloudItem.driver,
                            truck: cloudItem.truck,
                            date: cloudItem.date,
                            time: cloudItem.time,
                            type: cloudItem.type,
                            volume: cloudItem.volume,
                            company: cloudItem.company,
                            year: cloudItem.year || 2026,
                            synced: true,
                            created_at: cloudItem.created_at
                        })
                    }
                }
                if (updates.length > 0) {
                    await db.loads.bulkPut(updates)
                    await refreshUI()
                }
            }
            console.log("✅ Sync Complete")

        } catch (err) {
            console.error("Sync Critical Error", err)
        } finally {
            isSyncing.current = false
        }
    }, [refreshUI])


    // ==========================================
    // 3. LISTENERS
    // ==========================================
    useEffect(() => {
        refreshUI()
        const handleOnline = () => performSync()
        window.addEventListener('online', handleOnline)
        if (navigator.onLine) performSync()
        return () => window.removeEventListener('online', handleOnline)
    }, [refreshUI, performSync])

    // ==========================================
    // 4. AUTO-ARCHIVE CHECK
    // ==========================================
    useEffect(() => {
        const checkAndArchive = async () => {
            try {
                const needsArchive = await checkAutoArchiveNeeded()
                if (needsArchive) {
                    console.log('🗄️ Auto-archiving previous month...')
                    const result = await autoArchivePreviousMonth()
                    if (result.success) {
                        console.log(`✅ ${result.message}`)
                        // Refresh UI after archiving
                        await refreshUI()
                        if (navigator.onLine) await performSync()
                    }
                }
            } catch (error) {
                console.error('Auto-archive check failed:', error)
            }
        }

        // Check on mount
        if (isMounted) {
            checkAndArchive()
        }
    }, [isMounted, refreshUI, performSync])


    // ==========================================
    // 5. ACTIONS (CRUD)
    // ==========================================
    const handleAddLoad = useCallback(async (loadData: Omit<Load, 'id'>) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { id: _ig, ...cleanData } = loadData as any;

        // STRICT VALIDATION: Uniqueness Check
        const targetReceiptId = (cleanData.receipt_id || "").trim();
        if (!targetReceiptId) {
            notifications.error(language === 'ar' ? "رقم الوصل مطلوب" : "Receipt ID required");
            return;
        }

        try {
            const existing = await db.loads.where('receipt_id').equals(targetReceiptId).first();
            if (existing) {
                notifications.error(language === 'ar' ? `رقم الوصل ${targetReceiptId} موجود بالفعل!` : `Receipt ID ${targetReceiptId} already exists!`);
                return; // BLOCK DUPLICATE
            }

            await db.tombstones.delete(targetReceiptId)
            await db.loads.add({
                ...cleanData,
                receipt_id: targetReceiptId,
                volume: parseFloat(cleanData.volume) || 0,
                synced: false,
                created_at: new Date().toISOString()
            })
            notifications.success("تم الحفظ")
            refreshUI()
            if (navigator.onLine) performSync()
        } catch (e) {
            console.error(e)
            notifications.error("خطأ في الحفظ المحلي")
        }
    }, [refreshUI, performSync, language])

    const handleDeleteLoad = useCallback(async (uiId: string) => {
        console.log(`🗑️ Delete Request for UI ID: ${uiId}`);
        try {
            let localItem = null;
            const numericId = parseInt(uiId);
            if (!isNaN(numericId)) localItem = await db.loads.get(numericId);

            if (!localItem) localItem = await db.loads.where('receipt_id').equals(uiId).first();

            if (!localItem) {
                const uiItem = loads.find(l => l.id === uiId || l.receipt_id === uiId);
                if (uiItem) localItem = await db.loads.where('receipt_id').equals(uiItem.receipt_id).first();
            }

            if (!localItem) {
                console.error("❌ Delete failed: Item not found.");
                notifications.error("فشل الحذف");
                refreshUI();
                return;
            }

            const targetReceiptId = localItem.receipt_id;
            await db.tombstones.put({ receipt_id: targetReceiptId, deleted_at: new Date().toISOString() })
            await db.loads.delete(localItem.id!);

            console.log("✅ Deleted from Local DB");
            notifications.success("تم الحذف بنجاح");
            refreshUI();
            if (navigator.onLine) performSync();

        } catch (e) {
            console.error("Delete Exception:", e);
            notifications.error("حدث خطأ أثناء الحذف");
        }
    }, [loads, refreshUI, performSync])

    const handleUpdateLoad = useCallback(async (updatedLoad: Load, originalId: string) => {
        try {
            const targetReceiptId = (updatedLoad.receipt_id || "").trim();
            const pkId = parseInt(originalId);

            // Check for conflict if changing receipt_id
            const potentialConflict = await db.loads.where('receipt_id').equals(targetReceiptId).first()

            if (potentialConflict) {
                if (potentialConflict.id !== pkId) {
                    notifications.error(language === 'ar' ? `رقم الوصل ${targetReceiptId} مستخدم!` : `Receipt ID ${targetReceiptId} is taken!`);
                    return;
                }
            }

            const recordToUpdate = !isNaN(pkId) ? await db.loads.get(pkId) : await db.loads.where('receipt_id').equals(updatedLoad.receipt_id).first();

            if (recordToUpdate && recordToUpdate.id) {
                await db.loads.update(recordToUpdate.id, {
                    driver: updatedLoad.driver,
                    truck: updatedLoad.truck,
                    date: updatedLoad.date,
                    time: updatedLoad.time,
                    type: updatedLoad.type,
                    volume: parseFloat(updatedLoad.volume) || 0,
                    company: updatedLoad.company,
                    receipt_id: targetReceiptId,
                    synced: false
                })
            }
            notifications.success(language === 'ar' ? "تم التعديل" : "Modifié")
            refreshUI()
            if (navigator.onLine) performSync()
        } catch (e) {
            console.error(e)
            notifications.error(language === 'ar' ? "خطأ في التعديل" : "Erreur de modification")
        }
    }, [refreshUI, performSync, language])

    const handleBulkUpdate = useCallback(async (updatedItems: Record<string, Load>) => {
        const ids = Object.keys(updatedItems);
        if (ids.length === 0) return;

        try {
            const updates = [];
            for (const id of ids) {
                const updatedLoad = updatedItems[id];
                const pkId = parseInt(id);
                if (isNaN(pkId)) continue;

                updates.push(db.loads.update(pkId, {
                    driver: updatedLoad.driver,
                    truck: updatedLoad.truck,
                    date: updatedLoad.date,
                    time: updatedLoad.time,
                    type: updatedLoad.type,
                    volume: parseFloat(updatedLoad.volume) || 0,
                    company: updatedLoad.company,
                    receipt_id: updatedLoad.receipt_id.trim(),
                    synced: false
                }));
            }

            await Promise.all(updates);

            notifications.success(language === 'ar' ? `تم تحديث ${ids.length} حمولة` : `${ids.length} charges mises à jour`);
            refreshUI();
            if (navigator.onLine) performSync();
        } catch (e) {
            console.error("Bulk update error", e);
            notifications.error(language === 'ar' ? "فشل التحديث الجماعي" : "Échec de la mise à jour groupée");
        }
    }, [refreshUI, performSync, language])

    const handleBulkDelete = useCallback(async (uiIds: string[]) => {
        try {
            const idsToDelete: number[] = []
            const receiptIdsToDelete: string[] = []

            for (const uiId of uiIds) {
                let localItem = null;
                const numericId = parseInt(uiId);
                if (!isNaN(numericId)) localItem = await db.loads.get(numericId);
                if (!localItem) localItem = await db.loads.where('receipt_id').equals(uiId).first();

                if (localItem) {
                    idsToDelete.push(localItem.id!)
                    receiptIdsToDelete.push(localItem.receipt_id)
                }
            }

            if (idsToDelete.length > 0) {
                const tombstones = receiptIdsToDelete.map(rid => ({ receipt_id: rid, deleted_at: new Date().toISOString() }))
                await db.tombstones.bulkPut(tombstones)
                await db.loads.bulkDelete(idsToDelete)

                notifications.success(language === 'ar' ? 'تم الحذف' : 'Deleted')
                refreshUI()
                if (navigator.onLine) performSync()
            }
        } catch (e) {
            console.error("Bulk Delete Error", e)
            notifications.error("Failed to delete")
        }
    }, [refreshUI, performSync, language])

    return { loads, isLoading, handleAddLoad, handleDeleteLoad, handleUpdateLoad, handleBulkDelete, handleBulkUpdate }
}
