// استعادة حمولات يناير المؤرشفة
// Restore January archived loads

import { db } from './lib/db'
import { restoreArchivedLoads } from './lib/archive-manager'

async function checkAndRestoreJanuary() {
    console.log('🔍 Checking archived loads...')

    // 1. Check archived loads
    const archivedLoads = await db.archived_loads.toArray()
    console.log('📦 Total archived loads:', archivedLoads.length)
    console.log('Archived loads:', archivedLoads)

    // 2. Check archive metadata
    const metadata = await db.archive_metadata.toArray()
    console.log('📊 Archive metadata:', metadata)

    // 3. Check current loads
    const currentLoads = await db.loads.toArray()
    console.log('📋 Current loads:', currentLoads.length)

    // 4. If January is archived, restore it
    const januaryArchive = metadata.find(m => m.month === 1 && m.year === 2026)
    if (januaryArchive) {
        console.log('✅ Found January 2026 archive!')
        console.log('Restoring...')
        const result = await restoreArchivedLoads(1, 2026)
        console.log('Result:', result)
    } else {
        console.log('❌ No January 2026 archive found')
    }
}

// Run in browser console:
// Copy and paste this entire file content into the browser console
checkAndRestoreJanuary()
