
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("❌ Error: Keys not found in .env.local");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Helper to parse CSV
function parseCSVLine(text) {
    const result = [];
    let cur = "";
    let inQuote = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuote) {
            if (ch === '"') {
                if (i + 1 < text.length && text[i + 1] === '"') {
                    cur += '"';
                    i++;
                } else {
                    inQuote = false;
                }
            } else {
                cur += ch;
            }
        } else {
            if (ch === '"') {
                inQuote = true;
            } else if (ch === ',') {
                result.push(cur);
                cur = "";
            } else {
                cur += ch;
            }
        }
    }
    result.push(cur);
    return result;
}

async function migrate() {
    console.log("🚀 Starting migration...");

    // 0. WIPE OLD DATA (To fix bad IDs/Dates)
    console.log("🧹 Wiping existing data...");
    const { error: deleteError } = await supabase.from('loads').delete().neq('id', 0); // Delete all
    if (deleteError) console.error("⚠️ Error wiping data:", deleteError.message);

    // 1. Read CSV
    const filePath = path.join(process.cwd(), "public/datasets/abderahim-12-2025.csv");
    if (!fs.existsSync(filePath)) {
        console.error("❌ CSV file not found at:", filePath);
        return;
    }

    const fileContent = fs.readFileSync(filePath, "utf8");
    const lines = fileContent.split("\n");
    const loads = [];

    console.log(`📄 Found ${lines.length} lines in CSV.`);

    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cols = parseCSVLine(line);
        const id = cols[0]?.trim();

        if (!id || isNaN(Number(id))) continue;

        // Date Fix: Parse DD/MM/YYYY to YYYY-MM-DD
        const rawDate = cols[2]?.trim() || ""; // e.g. "28/11/2025"
        let formattedDate = rawDate;
        if (rawDate.includes('/')) {
            const parts = rawDate.split('/');
            if (parts.length === 3) {
                // Assuming DD/MM/YYYY -> YYYY-MM-DD
                formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
            }
        }

        loads.push({
            id: parseInt(id), // <--- PRESERVE ORIGINAL ID
            driver: cols[5]?.trim() || "Unknown",
            truck: cols[4]?.trim() || "N/A",
            date: formattedDate,
            time: cols[3]?.trim() || "",
            type: cols[6]?.trim() || "-",
            volume: parseFloat(cols[7]?.trim()) || 0,
            notes: `Imported from CSV`
        });
    }

    console.log(`📦 Prepared ${loads.length} records for insertion.`);

    if (loads.length === 0) {
        console.log("⚠️ No valid records found.");
        return;
    }

    // 3. Insert in batches
    const BATCH_SIZE = 50;
    for (let i = 0; i < loads.length; i += BATCH_SIZE) {
        const batch = loads.slice(i, i + BATCH_SIZE);
        const { error } = await supabase.from('loads').insert(batch);

        if (error) {
            console.error(`❌ Error inserting batch ${i}:`, error.message);
        } else {
            console.log(`✅ Indexed ${i + batch.length} / ${loads.length}`);
        }
    }

    console.log("🎉 Migration Complete!");
}

migrate();
