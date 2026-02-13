import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load environment variables
const envPath = path.join(__dirname, '../.env.local')
const envContent = fs.readFileSync(envPath, 'utf8')
const envVars = {}
envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=')
    if (key && valueParts.length) {
        envVars[key.trim()] = valueParts.join('=').trim()
    }
})

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('❌ Missing Supabase credentials in .env.local')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Helper to parse CSV line properly respecting quotes
function parseCSVLine(text) {
    const result = []
    let cur = ""
    let inQuote = false
    for (let i = 0; i < text.length; i++) {
        const ch = text[i]
        if (inQuote) {
            if (ch === '"') {
                if (i + 1 < text.length && text[i + 1] === '"') {
                    cur += '"'
                    i++
                } else {
                    inQuote = false
                }
            } else {
                cur += ch
            }
        } else {
            if (ch === '"') {
                inQuote = true
            } else if (ch === ',') {
                result.push(cur)
                cur = ""
            } else {
                cur += ch
            }
        }
    }
    result.push(cur)
    return result
}

// Parse date to YYYY-MM-DD format
function parseDate(dateStr) {
    if (!dateStr) return null

    try {
        // Handle formats like "Thursday, January 8, 2026"
        const date = new Date(dateStr)
        if (isNaN(date.getTime())) return null

        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')

        return `${year}-${month}-${day}`
    } catch (e) {
        console.warn(`⚠️  Could not parse date: ${dateStr}`)
        return null
    }
}

// Parse time to HH:MM:SS format
function parseTime(timeStr) {
    if (!timeStr) return '00:00:00'

    const cleaned = timeStr.trim()
    if (cleaned.includes(':')) {
        const parts = cleaned.split(':')
        const hours = parts[0].padStart(2, '0')
        const minutes = (parts[1] || '00').padStart(2, '0')
        const seconds = (parts[2] || '00').padStart(2, '0')
        return `${hours}:${minutes}:${seconds}`
    }

    return '00:00:00'
}

async function parseCSVFile(filename) {
    const filePath = path.join(__dirname, '../public/datasets', filename)
    if (!fs.existsSync(filePath)) {
        console.log(`⚠️  File not found: ${filename}`)
        return []
    }

    const fileContent = fs.readFileSync(filePath, 'utf8')
    const lines = fileContent.split('\n')
    const loads = []

    // Detect format from header
    const headerLine = lines[0]?.toLowerCase() || ""
    const isNewFormat = headerLine.includes("receipt") && headerLine.includes("truck number")

    // Extract year from filename
    let fileYear = 2026
    const yearMatch = filename.match(/(\d{2})$|(\d{4})/)
    if (yearMatch) {
        const y = yearMatch[0]
        fileYear = y.length === 2 ? 2000 + parseInt(y) : parseInt(y)
    }

    console.log(`📄 Processing ${filename} (${isNewFormat ? 'New' : 'Old'} format, Year: ${fileYear})`)

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim()
        if (!line) continue

        // Skip headers
        if (line.includes("التاريخ") || line.includes("Date") || line.includes("رقم المركبة") || line.includes("Receipt")) continue

        let cols = parseCSVLine(line)

        let loadData = null

        if (isNewFormat) {
            // New Format: Receipt, date, time, Truck Number, Driver, Type, Volume
            const id = cols[0]?.trim()
            if (!id || isNaN(Number(id.replace(/[^0-9]/g, '')))) continue

            loadData = {
                receipt_id: id,
                driver: cols[4]?.trim() || "Unknown",
                truck: cols[3]?.trim() || "N/A",
                date: parseDate(cols[1]?.trim()),
                time: parseTime(cols[2]?.trim()),
                type: cols[5]?.trim() || "-",
                volume: parseFloat(cols[6]?.trim() || "0"),
                year: fileYear,
                synced: true
            }
        } else {
            // Old Format
            if (cols[1]?.includes(',') && cols[2]?.includes(':')) {
                cols = [cols[0], "", ...cols.slice(1)]
            }

            const id = cols[0]?.trim()
            if (!id || isNaN(Number(id))) continue

            loadData = {
                receipt_id: id,
                driver: cols[5]?.trim() || "Unknown",
                truck: cols[4]?.trim() || "N/A",
                date: parseDate(cols[2]?.trim()),
                time: parseTime(cols[3]?.trim()),
                type: cols[6]?.trim() || "-",
                volume: parseFloat(cols[7]?.trim() || "0"),
                year: fileYear,
                synced: true
            }
        }

        if (loadData && loadData.date) {
            loads.push(loadData)
        }
    }

    console.log(`✅ Parsed ${loads.length} loads from ${filename}`)
    return loads
}

async function migrateData() {
    console.log('🚀 Starting CSV to Supabase migration...\n')

    const datasetsDir = path.join(__dirname, '../public/datasets')
    if (!fs.existsSync(datasetsDir)) {
        console.error('❌ Datasets directory not found!')
        process.exit(1)
    }

    const files = fs.readdirSync(datasetsDir).filter(f => f.endsWith('.csv'))
    console.log(`📁 Found ${files.length} CSV files: ${files.join(', ')}\n`)

    let allLoads = []

    // Parse all CSV files
    for (const file of files) {
        const fileLoads = await parseCSVFile(file)
        allLoads = [...allLoads, ...fileLoads]
    }

    console.log(`\n📊 Total loads to migrate: ${allLoads.length}`)

    if (allLoads.length === 0) {
        console.log('⚠️  No data to migrate!')
        return
    }

    // Sort by receipt_id (descending)
    allLoads.sort((a, b) => {
        const idA = parseInt(a.receipt_id.toString().replace(/[^0-9]/g, ''))
        const idB = parseInt(b.receipt_id.toString().replace(/[^0-9]/g, ''))
        return idB - idA
    })

    console.log('\n🔄 Uploading to Supabase...')

    // Upload in batches of 100
    const batchSize = 100
    let successCount = 0
    let errorCount = 0

    for (let i = 0; i < allLoads.length; i += batchSize) {
        const batch = allLoads.slice(i, i + batchSize)

        const { data, error } = await supabase
            .from('loads')
            .upsert(batch, {
                onConflict: 'receipt_id',
                ignoreDuplicates: false
            })

        if (error) {
            console.error(`❌ Batch ${Math.floor(i / batchSize) + 1} failed:`, error.message)
            errorCount += batch.length
        } else {
            successCount += batch.length
            console.log(`✅ Batch ${Math.floor(i / batchSize) + 1}: ${batch.length} loads uploaded`)
        }
    }

    console.log('\n' + '='.repeat(50))
    console.log('📈 Migration Summary:')
    console.log(`   ✅ Success: ${successCount} loads`)
    console.log(`   ❌ Errors: ${errorCount} loads`)
    console.log(`   📊 Total: ${allLoads.length} loads`)
    console.log('='.repeat(50))

    if (successCount > 0) {
        console.log('\n🎉 Migration completed successfully!')
        console.log('💡 You can now remove CSV files and update your app to fetch from Supabase.')
    }
}

migrateData().catch(console.error)
