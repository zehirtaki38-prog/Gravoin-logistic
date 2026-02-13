import { format, parseISO } from "date-fns"
import { ar, fr, enUS } from "date-fns/locale"

export const formatDateDisplay = (dateStr: string, language: string) => {
    if (!dateStr) return ""
    const locales = { ar, fr, en: enUS }
    const currentLocale = locales[language as keyof typeof locales] || enUS

    // If it's YYYY-MM-DD (ISO)
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        try {
            return format(parseISO(dateStr), 'EEEE, MMMM d, yyyy', { locale: currentLocale })
        } catch { return dateStr }
    }
    return dateStr
}

export const formatTime24 = (timeStr: string) => {
    if (!timeStr) return ""

    // Handle formats like "08:49:53 AM", "8:49 PM", "20:49:00"
    const match = timeStr.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i)
    if (!match) return timeStr.slice(0, 5)

    const [, hours, minutes, , ampm] = match
    let h = parseInt(hours)

    if (ampm) {
        const period = ampm.toUpperCase()
        if (period === 'PM' && h < 12) h += 12
        if (period === 'AM' && h === 12) h = 0
    }

    return `${h.toString().padStart(2, '0')}:${minutes}`
}

export const renderTruckNumber = (truck: string) => {
    if (!truck) return ""
    // Moroccan format parser: "12345-A-6"
    const match = truck.match(/^(\d+)-([A-Za-z\u0627-\u064A])-(\d+)$/)
    if (match) {
        return `${match[1]}|${match[2]}|${match[3]}`
    }
    return truck
}
