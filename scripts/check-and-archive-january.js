/**
 * Script to check and archive January 2026 loads
 * Run this in the browser console to diagnose and fix the archive issue
 */

(async function checkAndArchiveJanuary() {
    console.log('🔍 Starting January 2026 Archive Diagnostic...\n');

    try {
        // Import required modules
        const { db } = await import('/lib/db.js');
        const { archiveMonthLoads } = await import('/lib/archive-manager.js');

        // Step 1: Check current loads
        console.log('📊 Step 1: Checking current loads...');
        const allLoads = await db.loads.toArray();
        console.log(`Total loads in main table: ${allLoads.length}`);

        // Filter January 2026 loads
        const januaryLoads = allLoads.filter(load => {
            if (!load.date) return false;
            const loadDate = new Date(load.date);
            return loadDate.getMonth() === 0 && loadDate.getFullYear() === 2026;
        });
        console.log(`January 2026 loads in main table: ${januaryLoads.length}`);
        if (januaryLoads.length > 0) {
            console.log('Sample January loads:', januaryLoads.slice(0, 3));
        }

        // Step 2: Check archived loads
        console.log('\n📦 Step 2: Checking archived loads...');
        const archivedLoads = await db.archived_loads.toArray();
        console.log(`Total archived loads: ${archivedLoads.length}`);

        const januaryArchived = archivedLoads.filter(load => 
            load.archive_month === 1 && load.archive_year === 2026
        );
        console.log(`January 2026 archived loads: ${januaryArchived.length}`);

        // Step 3: Check archive metadata
        console.log('\n📋 Step 3: Checking archive metadata...');
        const metadata = await db.archive_metadata.toArray();
        console.log('All archive metadata:', metadata);

        const januaryMetadata = metadata.find(m => m.month === 1 && m.year === 2026);
        if (januaryMetadata) {
            console.log('✅ January 2026 metadata found:', januaryMetadata);
        } else {
            console.log('❌ No January 2026 metadata found');
        }

        // Step 4: Decision and action
        console.log('\n🎯 Step 4: Taking action...');
        
        if (januaryLoads.length > 0 && !januaryMetadata) {
            console.log(`📁 Found ${januaryLoads.length} unarchived January loads. Archiving now...`);
            const result = await archiveMonthLoads(1, 2026);
            
            if (result.success) {
                console.log(`✅ SUCCESS: ${result.message}`);
                console.log(`📊 Archived ${result.archivedCount} loads`);
                console.log('🔄 Please refresh the page to see the changes');
                
                // Verify the archive
                const verifyArchived = await db.archived_loads
                    .where({ archive_month: 1, archive_year: 2026 })
                    .toArray();
                console.log(`✅ Verification: ${verifyArchived.length} loads now in archive`);
            } else {
                console.error(`❌ FAILED: ${result.message}`);
            }
        } else if (januaryArchived.length > 0) {
            console.log(`✅ January 2026 is already archived with ${januaryArchived.length} loads`);
            console.log('📊 Archive statistics:', {
                loads: januaryArchived.length,
                totalVolume: januaryArchived.reduce((sum, l) => sum + (l.volume || 0), 0)
            });
        } else {
            console.log('⚠️ No January 2026 loads found in either main table or archive');
            console.log('💡 This could mean:');
            console.log('   1. No loads were created in January 2026');
            console.log('   2. The data was cleared/deleted');
            console.log('   3. The loads have different date formats');
        }

        console.log('\n✅ Diagnostic complete!');
        
    } catch (error) {
        console.error('❌ Error during diagnostic:', error);
        console.error('Stack:', error.stack);
    }
})();
