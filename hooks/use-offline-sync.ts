"use client"

import { useState, useEffect, useCallback } from 'react';
import { db } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import { notifications } from '@/lib/notifications';

export type SyncStatus = 'online' | 'offline' | 'syncing' | 'synced' | 'error';

export function useOfflineSync() {
    // Initialize state with proper values from the start
    const [isOnline, setIsOnline] = useState<boolean>(
        typeof window !== 'undefined' ? navigator.onLine : true
    );
    const [syncStatus, setSyncStatus] = useState<SyncStatus>(
        typeof window !== 'undefined' && navigator.onLine ? 'synced' : 'offline'
    );
    const [pendingCount, setPendingCount] = useState<number>(0);

    // Update pending count
    const updatePendingCount = useCallback(async () => {
        const count = await db.loads.where('synced').equals(0).count();
        setPendingCount(count);
    }, []);

    // Sync function
    const syncData = useCallback(async () => {
        if (!navigator.onLine) {
            setSyncStatus('offline');
            return;
        }

        // 1. Handle Deleted Items Queue
        const deletedQueue = JSON.parse(localStorage.getItem('gravion_deleted_queue') || '[]');
        if (deletedQueue.length > 0) {
            setSyncStatus('syncing');
            for (const id of deletedQueue) {
                try {
                    await supabase.from('loads').delete().or(`id.eq.${id},receipt_id.eq.${id}`);
                } catch (e) {
                    console.error("Failed to sync delete for", id, e);
                }
            }
            localStorage.setItem('gravion_deleted_queue', '[]');
        }

        // 2. Handle Unsynced New/Updated Items
        const unsyncedItems = await db.loads.where('synced').equals(0).toArray();
        if (unsyncedItems.length === 0) {
            setSyncStatus('synced');
            await updatePendingCount();
            return;
        }

        setSyncStatus('syncing');
        let successCount = 0;

        try {
            for (const item of unsyncedItems) {
                // Prepare data for Supabase (exclude local ID and synced flag)
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { id, synced, ...supabaseData } = item;

                // Use upsert to handle updates as well
                const { error } = await supabase
                    .from('loads')
                    .upsert([supabaseData], { onConflict: 'receipt_id' });

                if (!error) {
                    await db.loads.update(item.id!, { synced: true });
                    successCount++;
                } else {
                    console.error('Sync error for item:', item.receipt_id, error);
                }
            }

            if (successCount > 0) {
                notifications.success(
                    navigator.language.startsWith('ar')
                        ? `تمت مزامنة ${successCount} سجل بنجاح`
                        : `Successfully synced ${successCount} records`
                );
            }

            await updatePendingCount();
            setSyncStatus('synced');
        } catch (error) {
            console.error('Sync process failed:', error);
            setSyncStatus('error');
        }
    }, [updatePendingCount]);

    // Monitor connectivity
    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            setSyncStatus('synced');
            syncData(); // Trigger auto-sync when back online
        };
        const handleOffline = () => {
            setIsOnline(false);
            setSyncStatus('offline');
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        // Initial pending count update (deferred to avoid cascading renders)
        setTimeout(() => {
            updatePendingCount();
        }, 0);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [syncData, updatePendingCount]);

    // Periodically update pending count
    useEffect(() => {
        const interval = setInterval(updatePendingCount, 10000);
        return () => clearInterval(interval);
    }, [updatePendingCount]);

    return {
        isOnline,
        syncStatus,
        pendingCount,
        syncData,
        updatePendingCount
    };
}
