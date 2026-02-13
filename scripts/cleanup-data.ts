/**
 * Data Cleanup and Re-import Script
 * 
 * هذا السكريبت يقوم بـ:
 * 1. حذف جميع البيانات المكررة من قاعدة البيانات
 * 2. إعادة استيراد البيانات الصحيحة من ملف CSV
 * 3. التأكد من عدم وجود تكرارات
 */

import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'

// Supabase configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabase = createClient(supabaseUrl, supabaseKey)

interface LoadData {
    truck: string
    driver: string
    type: string
    volume: number
    date: string
    time: string
    notes?: string
}

/**
 * Parse CSV file and extract load data
 */
function parseCSV(filePath: string): LoadData[] {
    const content = fs.readFileSync(filePath, 'utf-8')
    const lines = content.split('\n').filter(line => line.trim())

    const loads: LoadData[] = []

    for (const line of lines) {
        // Skip empty lines
        if (!line.trim()) continue

        // Parse CSV line (handle quoted fields)
        const fields = line.split(',').map(f => f.trim().replace(/^"|"$/g, ''))

        // Skip if not enough fields or header
        if (fields.length < 9 || !fields[4]) continue

        const [, , dateStr, timeStr, truck, driver, type, volumeStr] = fields

        // Skip invalid data
        if (!truck || !driver || !type || !volumeStr || !dateStr || !timeStr) continue

        // Parse date (format: "Monday, December 1, 2025")
        const dateParts = dateStr.match(/(\w+),\s+(\w+)\s+(\d+),\s+(\d+)/)
        if (!dateParts) continue

        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December']
        const month = monthNames.indexOf(dateParts[2]) + 1
        const day = parseInt(dateParts[3])
        const year = parseInt(dateParts[4])

        const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

        // Parse time (format: "10:20" or "10:20:00")
        const time = timeStr.includes(':') ? timeStr.split(':').slice(0, 2).join(':') : timeStr

        // Parse volume
        const volume = parseFloat(volumeStr)

        loads.push({
            truck: truck.trim(),
            driver: driver.trim(),
            type: type.trim(),
            volume,
            date,
            time: time + ':00', // Add seconds
            notes: `Imported from CSV - Original ID: ${fields[0]}`
        })
    }

    return loads
}

/**
 * Remove duplicate loads from database
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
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
    const seen = new Map<string, LoadData & { id: string; created_at: string }>()
    const duplicates: string[] = []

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
    console.log('🗑️  Clearing all loads from database...')

    const { error } = await supabase
        .from('loads')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all

    if (error) {
        console.error('❌ Error clearing loads:', error)
        return false
    }

    console.log('✅ All loads cleared')
    return true
}

/**
 * Import loads from CSV
 */
async function importLoads(loads: LoadData[]) {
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
    const csvPath = path.join(process.cwd(), 'public', 'datasets', 'abderahim-12-2025.csv')

    if (!fs.existsSync(csvPath)) {
        console.error('❌ CSV file not found:', csvPath)
        return
    }

    console.log('📄 Reading CSV file...')
    const loads = parseCSV(csvPath)
    console.log(`✅ Parsed ${loads.length} loads from CSV\n`)

    // Option 1: Remove duplicates only
    // await removeDuplicates()

    // Option 2: Clear all and re-import (recommended for clean start)
    const cleared = await clearAllLoads()

    if (cleared) {
        await importLoads(loads)
    }

    console.log('\n✅ Done!')
}

// Run the script
main().catch(console.error)
