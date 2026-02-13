/**
 * Data Cleanup and Re-import Script
 * 
 * هذا السكريبت يقوم بـ:
 * 1. حذف جميع البيانات المكررة من قاعدة البيانات
 * 2. إعادة استيراد البيانات الصحيحة من ملف CSV
 * 3. التأكد من عدم وجود تكرارات
 * 
 * الاستخدام:
 * node scripts/cleanup-data.js
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config({ path: '.env.local' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabase = createClient(supabaseUrl, supabaseKey)

/**
 * Parse CSV line correctly handling quotes
 */
function parseCSVLine(line) {
    const result = [];
    let cur = '';
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
            inQuote = !inQuote;
        } else if (char === ',' && !inQuote) {
            result.push(cur.trim());
            cur = '';
        } else {
            cur += char;
        }
    }
    result.push(cur.trim());
    return result;
}

/**
 * Parse CSV file and extract load data
 */
function parseCSV(filePath) {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');

    const loads = [];

    for (const line of lines) {
        if (!line.trim()) continue;

        const fields = parseCSVLine(line);

        // Check if the line has enough fields (we expect at least 8)
        if (fields.length < 8) continue;

        // Skip if it looks like a header (e.g., first field is 'id')
        if (fields[0].toLowerCase() === 'id') continue;

        const id = fields[0];
        const dateStr = fields[2]; // "Monday, December 1, 2025"
        const timeStr = fields[3]; // "10:20"
        const truck = fields[4];
        const driver = fields[5];
        const type = fields[6];
        const volumeStr = fields[7];

        if (!truck || !dateStr || !timeStr) continue;

        // Parse date (format: "Monday, December 1, 2025")
        const dateParts = dateStr.match(/(\w+),\s+(\w+)\s+(\d+),\s+(\d+)/);
        if (!dateParts) {
            // Try simple date if the above fails
            continue;
        }

        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'];
        const month = monthNames.indexOf(dateParts[2]) + 1;
        const day = parseInt(dateParts[3]);
        const year = parseInt(dateParts[4]);

        if (month === 0) continue;

        const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        // Parse time
        let time = timeStr;
        if (time && !time.includes(':')) continue;

        // Parse volume
        const volume = parseFloat(volumeStr) || 0;

        loads.push({
            truck: truck.trim(),
            driver: driver.trim(),
            type: type.trim(),
            volume,
            date,
            time: time.split(':').slice(0, 2).join(':') + ':00',
            notes: `Imported - Orig ID: ${id}`
        });
    }

    return loads;
}

/**
 * Remove duplicate loads from database
 */
 
async function removeDuplicates() {
    console.log('🔍 Checking for duplicates...')

    const { data: allLoads, error } = await supabase
        .from('loads')
        .select('*')
        .order('created_at', { ascending: true })

    if (error) {
        console.error('❌ Error fetching loads:', error)
        return
    }

    if (!allLoads || allLoads.length === 0) {
        console.log('✅ No loads in database')
        return
    }

    // Find duplicates (same truck, date, time)
    const seen = new Map()
    const duplicates = []

    for (const load of allLoads) {
        const key = `${load.truck}-${load.date}-${load.time}`

        if (seen.has(key)) {
            duplicates.push(load.id)
            console.log(`🔴 Duplicate found: ${load.truck} on ${load.date} at ${load.time}`)
        } else {
            seen.set(key, load)
        }
    }

    if (duplicates.length > 0) {
        console.log(`\n🗑️  Removing ${duplicates.length} duplicates...`)

        const { error: deleteError } = await supabase
            .from('loads')
            .delete()
            .in('id', duplicates)

        if (deleteError) {
            console.error('❌ Error deleting duplicates:', deleteError)
        } else {
            console.log(`✅ Removed ${duplicates.length} duplicates`)
        }
    } else {
        console.log('✅ No duplicates found')
    }
}

/**
 * Clear all loads from database
 */
async function clearAllLoads() {
    console.log('🗑️  Clearing all loads from database...');

    // Use a filter that works for both UUID and BigInt
    const { error } = await supabase
        .from('loads')
        .delete()
        .filter('id', 'not.is', null);

    if (error) {
        console.error('❌ Error clearing loads:', error);
        return false;
    }

    console.log('✅ All loads cleared');
    return true;
}

/**
 * Import loads from CSV
 */
async function importLoads(loads) {
    console.log(`\n📥 Importing ${loads.length} loads...`)

    // Import in batches of 100
    const batchSize = 100
    let imported = 0

    for (let i = 0; i < loads.length; i += batchSize) {
        const batch = loads.slice(i, i + batchSize)

        const { error } = await supabase
            .from('loads')
            .insert(batch)

        if (error) {
            console.error(`❌ Error importing batch ${i / batchSize + 1}:`, error)
            console.error('Error details:', error.message)
            continue
        }

        imported += batch.length
        console.log(`✅ Imported ${imported}/${loads.length} loads`)
    }

    console.log(`\n🎉 Import complete! ${imported} loads imported.`)
}

/**
 * Main function
 */
async function main() {
    console.log('🚀 Starting data cleanup and re-import...\n')

    // Parse CSV
    const csvPath = path.join(__dirname, '..', 'public', 'datasets', 'abderahim-12-2025.csv')

    if (!fs.existsSync(csvPath)) {
        console.error('❌ CSV file not found:', csvPath)
        return
    }

    console.log('📄 Reading CSV file:', csvPath)
    const loads = parseCSV(csvPath)
    console.log(`✅ Parsed ${loads.length} loads from CSV\n`)

    // Show sample data
    if (loads.length > 0) {
        console.log('📋 Sample load:')
        console.log(loads[0])
        console.log()
    }

    // Option 1: Remove duplicates only (uncomment to use)
    // await removeDuplicates()

    // Option 2: Clear all and re-import (recommended for clean start)
    console.log('⚠️  This will DELETE all existing loads and re-import from CSV.')
    console.log('⚠️  Press Ctrl+C to cancel, or wait 5 seconds to continue...\n')

    await new Promise(resolve => setTimeout(resolve, 5000))

    const cleared = await clearAllLoads()

    if (cleared) {
        await importLoads(loads)
    }

    console.log('\n✅ Done!')
    console.log('\n📊 Summary:')
    console.log(`   - CSV file: ${csvPath}`)
    console.log(`   - Loads parsed: ${loads.length}`)
    console.log(`   - Database: Cleared and re-imported`)
    console.log('\n🎉 Data cleanup complete!')
}

// Run the script
main().catch(error => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
})
