import path from "path"
import fs from "fs"
import { LoadsList } from "@/components/loads-list"

// Helper to parse CSV line properly respecting quotes
function parseCSVLine(text: string) {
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

async function getLoadsFromFile(filename: string) {
    const filePath = path.join(process.cwd(), `public/datasets/${filename}`)
    if (!fs.existsSync(filePath)) return []

    const fileContent = fs.readFileSync(filePath, "utf8")
    const lines = fileContent.split("\n")
    const loads = []

    // Detect format from header
    const headerLine = lines[0]?.toLowerCase() || ""
    const isNewFormat = headerLine.includes("receipt") && headerLine.includes("truck number")

    // Attempt to extract year from filename (e.g., FEDAB-01-26 -> 2026)
    let fileYear = 2026
    const yearMatch = filename.match(/(\d{2})$|(\d{4})/)
    if (yearMatch) {
        const y = yearMatch[0]
        fileYear = y.length === 2 ? 2000 + parseInt(y) : parseInt(y)
    }

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim()
        if (!line) continue

        // Skip headers
        if (line.includes("التاريخ") || line.includes("Date") || line.includes("رقم المركبة") || line.includes("Receipt")) continue

        let cols = parseCSVLine(line)

        if (isNewFormat) {
            // New Format (FEDAB-01-26.csv):
            // 0: Receipt, 1: date, 2: time, 3: Truck Number, 4: Driver, 5: Type, 6: Volume
            const id = cols[0]?.trim()
            if (!id || isNaN(Number(id.replace(/[^0-9]/g, '')))) continue

            loads.push({
                id: id,
                driver: cols[4]?.trim() || "Unknown",
                truck: cols[3]?.trim() || "N/A",
                date: cols[1]?.trim() || "",
                time: cols[2]?.trim() || "",
                type: cols[5]?.trim() || "-",
                volume: cols[6]?.trim() || "0",
                year: fileYear
            })
        } else {
            // Old Format
            if (cols[1]?.includes(',') && cols[2]?.includes(':')) {
                cols = [cols[0], "", ...cols.slice(1)]
            }

            const id = cols[0]?.trim()
            if (!id || isNaN(Number(id))) continue

            loads.push({
                id: id,
                driver: cols[5]?.trim() || "Unknown",
                truck: cols[4]?.trim() || "N/A",
                date: cols[2]?.trim() || "",
                time: cols[3]?.trim() || "",
                type: cols[6]?.trim() || "-",
                volume: cols[7]?.trim() || "0",
                year: fileYear
            })
        }
    }
    return loads
}

async function getLoads() {
    const datasetsDir = path.join(process.cwd(), "public/datasets")
    if (!fs.existsSync(datasetsDir)) return []

    const files = fs.readdirSync(datasetsDir).filter(f => f.endsWith(".csv"))
    let allLoads: any[] = []

    for (const file of files) {
        const fileLoads = await getLoadsFromFile(file)
        allLoads = [...allLoads, ...fileLoads]
    }

    return allLoads.sort((a, b) => {
        const idA = parseInt(a.id.toString().replace(/[^0-9]/g, ''))
        const idB = parseInt(b.id.toString().replace(/[^0-9]/g, ''))
        return idB - idA
    })
}

export default async function LoadsPage() {
    const data = await getLoads()

    return <LoadsList data={data} />
}