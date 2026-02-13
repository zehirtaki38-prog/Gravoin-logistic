import { Load } from "@/types"
import { format, isWithinInterval, subDays, startOfMonth, endOfMonth, startOfYear, isValid } from "date-fns"
import { useCallback, useMemo } from "react"

export function useLoadsFilters(loads: Load[], getAvailableDates: string[]) {
    // Helper to convert any date string to YYYY-MM-DD for stable comparison
    const normalizeDate = useCallback((dateStr: string) => {
        if (!dateStr) return '';
        const trimmed = dateStr.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
        try {
            if (trimmed.includes('/') || trimmed.includes('-')) {
                const d = new Date(trimmed);
                if (isValid(d)) return format(d, 'yyyy-MM-dd');
            }
            const d = new Date(trimmed);
            if (isValid(d)) return format(d, 'yyyy-MM-dd');
        } catch {
            return trimmed;
        }
        return trimmed;
    }, [])

    const getCurrentMonthDays = useMemo(() => {
        const today = new Date()
        const start = startOfMonth(today)
        const end = endOfMonth(today)
        const days = []
        const firstDayOfWeek = start.getDay()
        const offset = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1
        for (let i = 0; i < offset; i++) {
            days.push({ date: '', hasLoads: false, dayNumber: 0 })
        }
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const dateStr = format(d, 'yyyy-MM-dd')
            days.push({
                date: dateStr,
                hasLoads: getAvailableDates.some(availDate => normalizeDate(availDate) === dateStr),
                dayNumber: d.getDate()
            })
        }
        return days
    }, [getAvailableDates, normalizeDate])

    const getQuickSelectDates = useCallback((period: 'today' | 'yesterday' | 'week' | 'month' | 'year' | 'all') => {
        let interval: { start: Date; end: Date } | null = null
        const now = new Date()

        if (period === 'today') {
            interval = { start: now, end: now }
        } else if (period === 'yesterday') {
            const yesterday = subDays(now, 1)
            interval = { start: yesterday, end: yesterday }
        } else if (period === 'week') {
            interval = { start: subDays(now, 7), end: now }
        } else if (period === 'month') {
            interval = { start: startOfMonth(now), end: endOfMonth(now) }
        } else if (period === 'year') {
            interval = { start: startOfYear(now), end: now }
        } else if (period === 'all') {
            return getAvailableDates
        }

        if (interval) {
            interval.start.setHours(0, 0, 0, 0)
            interval.end.setHours(23, 59, 59, 999)

            return getAvailableDates.filter(d => {
                let date: Date
                if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
                    const [y, m, day] = d.split('-').map(Number)
                    date = new Date(y, m - 1, day)
                } else {
                    date = new Date(d)
                }
                return isWithinInterval(date, {
                    start: interval!.start,
                    end: interval!.end
                })
            })
        }
        return []
    }, [getAvailableDates])

    return { normalizeDate, getCurrentMonthDays, getQuickSelectDates }
}
