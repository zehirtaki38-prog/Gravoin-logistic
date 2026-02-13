"use client"

import { Activity, Package, CalendarDays, BarChart3, TrendingUp, TrendingDown, Truck, Users, Star } from "lucide-react"
import { cn } from "@/lib/utils"
import { format, isThisWeek, isThisMonth, startOfMonth, eachDayOfInterval, endOfMonth } from "date-fns"
import { ar, fr, enUS } from "date-fns/locale"
import { useMemo } from "react"

interface Load {
    id: string
    driver: string
    truck: string
    date: string
    time: string
    type: string
    volume: string
    company?: string
}

interface AnalyticsStatsPageProps {
    loads: Load[]
    language: string
    t: (key: string) => string
}

export function AnalyticsStatsPage({ loads, language, t }: AnalyticsStatsPageProps) {
    const locales = { ar, fr, en: enUS }
    const currentLocale = locales[language as keyof typeof locales] || enUS

    const parseLocalDate = (dateStr: string) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            const [y, m, d] = dateStr.split('-').map(Number)
            return new Date(y, m - 1, d)
        }
        return new Date(dateStr)
    }

    const today = new Date()
    const todayStr = format(today, 'yyyy-MM-dd')

    const normalizeToYYYYMMDD = (dStr: string) => {
        if (!dStr) return ""
        if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return dStr
        try {
            return format(new Date(dStr), 'yyyy-MM-dd')
        } catch {
            return dStr
        }
    }

    // Calculate all statistics
    const stats = useMemo(() => {
        const todayLoads = loads.filter(l => normalizeToYYYYMMDD(l.date) === todayStr)
        const weekLoads = loads.filter(l => {
            const normalized = normalizeToYYYYMMDD(l.date)
            const d = parseLocalDate(normalized)
            return isThisWeek(d, { weekStartsOn: 6 })
        })
        const monthLoads = loads.filter(l => {
            const normalized = normalizeToYYYYMMDD(l.date)
            const d = parseLocalDate(normalized)
            return isThisMonth(d)
        })

        const volToday = todayLoads.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0)
        const volWeek = weekLoads.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0)
        const volMonth = monthLoads.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0)

        // Unique drivers and trucks
        const uniqueDrivers = new Set(monthLoads.map(l => l.driver)).size
        const uniqueTrucks = new Set(monthLoads.map(l => l.truck)).size

        // Type distribution
        const typeDistribution = monthLoads.reduce((acc, curr) => {
            const type = curr.type || 'Unknown'
            if (!acc[type]) acc[type] = { count: 0, volume: 0 }
            acc[type].count += 1
            acc[type].volume += parseFloat(curr.volume) || 0
            return acc
        }, {} as Record<string, { count: number, volume: number }>)

        // Company breakdown
        const companyStats = Object.entries(
            loads.reduce((acc, curr) => {
                const comp = curr.company === "FEDAB" ? "FEDAB" : "Abdrahim"
                if (!acc[comp]) acc[comp] = []
                acc[comp].push(curr)
                return acc
            }, {} as Record<string, Load[]>)
        ).map(([name, compLoads]) => {
            const cToday = compLoads.filter(l => normalizeToYYYYMMDD(l.date) === todayStr)
            const cWeek = compLoads.filter(l => {
                const normalized = normalizeToYYYYMMDD(l.date)
                const d = parseLocalDate(normalized)
                return isThisWeek(d, { weekStartsOn: 6 })
            })
            const cMonth = compLoads.filter(l => {
                const normalized = normalizeToYYYYMMDD(l.date)
                const d = parseLocalDate(normalized)
                return isThisMonth(d)
            })

            return {
                name,
                todayCount: cToday.length,
                todayVol: cToday.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0),
                weekCount: cWeek.length,
                weekVol: cWeek.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0),
                monthCount: cMonth.length,
                monthVol: cMonth.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0)
            }
        }).sort((a, b) => b.monthCount - a.monthCount)

        // Daily trend for current month
        const monthStart = startOfMonth(today)
        const monthEnd = endOfMonth(today)
        const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })

        const dailyTrend = daysInMonth.map(day => {
            const dayStr = format(day, 'yyyy-MM-dd')
            const dayLoads = loads.filter(l => normalizeToYYYYMMDD(l.date) === dayStr)
            return {
                date: dayStr,
                count: dayLoads.length,
                volume: dayLoads.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0)
            }
        })

        const avgVolume = monthLoads.length > 0 ? (volMonth / monthLoads.length) : 0

        // Best Drivers calculation
        const getBestDrivers = (loadsList: Load[]) => {
            const counts = loadsList.reduce((acc, curr) => {
                const driver = (curr.driver || 'Unknown').trim()
                const truck = (curr.truck || '???').trim()
                const key = `${driver}|${truck}`
                acc[key] = (acc[key] || 0) + 1
                return acc
            }, {} as Record<string, number>)

            return Object.entries(counts)
                .map(([key, count]) => {
                    const [name, truck] = key.split('|')
                    return { name, truck, count }
                })
                .sort((a, b) => b.count - a.count)
                .slice(0, 3)
        }

        const bestDriversToday = getBestDrivers(todayLoads)
        const bestDriversWeek = getBestDrivers(weekLoads)
        const bestDriversMonth = getBestDrivers(monthLoads)

        return {
            todayLoads,
            weekLoads,
            monthLoads,
            volToday,
            volWeek,
            volMonth,
            uniqueDrivers,
            uniqueTrucks,
            typeDistribution,
            companyStats,
            dailyTrend,
            avgVolume,
            bestDriversToday,
            bestDriversWeek,
            bestDriversMonth
        }
    }, [loads, todayStr])

    const maxDailyCount = Math.max(...stats.dailyTrend.map(d => d.count), 1)

    return (
        <div className="space-y-5 pb-6">
            {/* Compact Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-xl p-4 text-white shadow-md">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                            <BarChart3 className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold">
                                {language === 'ar' ? 'لوحة التحليلات' : 'Tableau d\'analyse'}
                            </h1>
                            <p className="text-blue-100 text-xs">
                                {format(today, 'd MMMM yyyy', { locale: currentLocale })}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Today's Loads */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-all">
                    <div className="flex items-start justify-between mb-3">
                        <div className="p-2.5 bg-blue-50 rounded-lg">
                            <Package className="size-5 text-blue-600" />
                        </div>
                        <div className="text-right">
                            <div className="text-2xl font-bold text-slate-900">{stats.todayLoads.length}</div>
                            <div className="text-xs text-slate-500 font-medium">
                                {language === 'ar' ? 'حمولات' : 'charges'}
                            </div>
                        </div>
                    </div>
                    <div className="text-sm font-semibold text-slate-700 mb-1">
                        {language === 'ar' ? 'حمولات اليوم' : 'Charges aujourd\'hui'}
                    </div>
                    <div className="flex items-baseline gap-2">
                        <div className="text-xl font-bold text-blue-600">{stats.volToday.toFixed(1)}</div>
                        <div className="text-xs text-slate-400 font-medium">m³ {language === 'ar' ? 'الحجم' : 'volume'}</div>
                    </div>
                </div>

                {/* This Month */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-all">
                    <div className="flex items-start justify-between mb-3">
                        <div className="p-2.5 bg-emerald-50 rounded-lg">
                            <Activity className="size-5 text-emerald-600" />
                        </div>
                        <div className="text-right">
                            <div className="text-2xl font-bold text-slate-900">{stats.monthLoads.length}</div>
                            <div className="text-xs text-slate-500 font-medium">
                                {language === 'ar' ? 'حمولات' : 'charges'}
                            </div>
                        </div>
                    </div>
                    <div className="text-sm font-semibold text-slate-700 mb-1">
                        {language === 'ar' ? 'هذا الشهر' : 'Ce mois'}
                    </div>
                    <div className="flex items-baseline gap-2">
                        <div className="text-xl font-bold text-emerald-600">{stats.volMonth.toLocaleString()}</div>
                        <div className="text-xs text-slate-400 font-medium">m³ {language === 'ar' ? 'الحجم' : 'volume'}</div>
                    </div>
                </div>
            </div>

            {/* Material Distribution */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <Package className="size-4 text-slate-600" />
                    {language === 'ar' ? 'توزيع المواد' : 'Distribution des matériaux'}
                </h3>
                <div className="space-y-2.5">
                    {Object.entries(stats.typeDistribution)
                        .sort((a, b) => b[1].count - a[1].count)
                        .slice(0, 3)
                        .map(([type, data]) => {
                            const percentage = (data.count / stats.monthLoads.length) * 100
                            return (
                                <div key={type}>
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-xs font-semibold text-slate-700">{type}</span>
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-bold text-slate-900">{data.count}</span>
                                            <span className="text-xs text-slate-400">({data.volume.toFixed(0)}m³)</span>
                                        </div>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-1.5">
                                        <div
                                            className="bg-gradient-to-r from-blue-500 to-indigo-500 h-1.5 rounded-full transition-all"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            )
                        })}
                </div>
            </div>

            {/* Best Drivers Card */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                    <Users className="size-4 text-slate-600" />
                    {language === 'ar' ? 'أفضل السائقين' : 'Meilleurs chauffeurs'}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Best Drivers Today */}
                    <div className="bg-slate-50 rounded-lg p-3">
                        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center justify-between">
                            {language === 'ar' ? 'اليوم' : 'Aujourd\'hui'}
                            <TrendingUp className="size-3 text-emerald-500" />
                        </h4>
                        {stats.bestDriversToday.length > 0 ? (
                            <div className="space-y-2">
                                {stats.bestDriversToday.map((driver, idx) => (
                                    <div key={`${driver.name}-${driver.truck}`} className="flex items-center justify-between group/d">
                                        <div className="flex items-center gap-2 truncate pr-2">
                                            <div className={cn("size-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0",
                                                idx === 0 ? "bg-amber-100 text-amber-700" : "bg-slate-200 text-slate-600")}>
                                                {idx + 1}
                                            </div>
                                            <div className="flex flex-col truncate">
                                                <span className="text-xs font-bold text-slate-700 truncate">{driver.name}</span>
                                                <span className="text-[10px] text-slate-400 font-mono font-medium">{driver.truck}</span>
                                            </div>
                                        </div>
                                        <span className="text-xs font-black text-indigo-600 shrink-0">{driver.count}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-[10px] text-slate-400 text-center py-2 italic">
                                {language === 'ar' ? 'لا توجد بيانات' : 'Pas de données'}
                            </div>
                        )}
                    </div>

                    {/* Best Drivers This Week */}
                    <div className="bg-indigo-50/50 rounded-lg p-3 ring-1 ring-indigo-100">
                        <h4 className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mb-3 flex items-center justify-between">
                            {language === 'ar' ? 'هذا الأسبوع' : 'Cette semaine'}
                            <Activity className="size-3 text-indigo-500" />
                        </h4>
                        {stats.bestDriversWeek.length > 0 ? (
                            <div className="space-y-2">
                                {stats.bestDriversWeek.map((driver, idx) => (
                                    <div key={`${driver.name}-${driver.truck}`} className="flex items-center justify-between group/d">
                                        <div className="flex items-center gap-2 truncate pr-2">
                                            <div className={cn("size-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0",
                                                idx === 0 ? "bg-amber-100 text-amber-700" : "bg-indigo-200 text-indigo-700")}>
                                                {idx + 1}
                                            </div>
                                            <div className="flex flex-col truncate">
                                                <span className="text-xs font-bold text-slate-700 truncate">{driver.name}</span>
                                                <span className="text-[10px] text-indigo-400 font-mono font-medium">{driver.truck}</span>
                                            </div>
                                        </div>
                                        <span className="text-xs font-black text-indigo-600 shrink-0">{driver.count}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-[10px] text-slate-400 text-center py-2 italic">
                                {language === 'ar' ? 'لا توجد بيانات' : 'Pas de données'}
                            </div>
                        )}
                    </div>

                    {/* Best Drivers This Month */}
                    <div className="bg-blue-50/50 rounded-lg p-3 ring-1 ring-blue-100">
                        <h4 className="text-[10px] font-bold text-blue-600 uppercase tracking-wider mb-3 flex items-center justify-between">
                            {language === 'ar' ? 'هذا الشهر' : 'Ce mois'}
                            <TrendingUp className="size-3 text-blue-500" />
                        </h4>
                        {stats.bestDriversMonth.length > 0 ? (
                            <div className="space-y-2">
                                {stats.bestDriversMonth.map((driver, idx) => (
                                    <div key={`${driver.name}-${driver.truck}`} className="flex items-center justify-between group/d">
                                        <div className="flex items-center gap-2 truncate pr-2">
                                            <div className={cn("size-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0",
                                                idx === 0 ? "bg-amber-100 text-amber-700 shadow-sm" : "bg-blue-200 text-blue-700")}>
                                                {idx + 1}
                                            </div>
                                            <div className="flex flex-col truncate">
                                                <span className="text-xs font-bold text-slate-700 truncate">{driver.name}</span>
                                                <span className="text-[10px] text-blue-400 font-mono font-medium">{driver.truck}</span>
                                            </div>
                                        </div>
                                        <span className="text-xs font-black text-blue-700 shrink-0">{driver.count}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-[10px] text-slate-400 text-center py-2 italic">
                                {language === 'ar' ? 'لا توجد بيانات' : 'Pas de données'}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Company Performance */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <Truck className="size-4 text-slate-600" />
                    {language === 'ar' ? 'أداء الشركات' : 'Performance des entreprises'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {stats.companyStats.map((comp) => (
                        <div key={comp.name} className="border border-slate-200 rounded-lg p-3 hover:border-indigo-300 transition-all">
                            <div className="flex items-center justify-between mb-3">
                                <h4 className="text-base font-bold text-slate-900">{comp.name}</h4>
                                <div className="px-2 py-0.5 bg-indigo-50 rounded-full text-xs font-bold text-indigo-600">
                                    {comp.monthCount}
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                                <div className="text-center p-2 bg-slate-50 rounded-lg">
                                    <div className="text-[10px] text-slate-500 mb-0.5 font-medium uppercase">
                                        {language === 'ar' ? 'اليوم' : 'Aujourd\'hui'}
                                    </div>
                                    <div className="text-lg font-bold text-slate-900">{comp.todayCount}</div>
                                    <div className="text-[10px] text-slate-400">{comp.todayVol.toFixed(0)}m³</div>
                                </div>
                                <div className="text-center p-2 bg-slate-50 rounded-lg">
                                    <div className="text-[10px] text-slate-500 mb-0.5 font-medium uppercase">
                                        {language === 'ar' ? 'الأسبوع' : 'Semaine'}
                                    </div>
                                    <div className="text-lg font-bold text-slate-900">{comp.weekCount}</div>
                                    <div className="text-[10px] text-slate-400">{comp.weekVol.toFixed(0)}m³</div>
                                </div>
                                <div className="text-center p-2 bg-indigo-50 rounded-lg">
                                    <div className="text-[10px] text-indigo-600 mb-0.5 font-medium uppercase">
                                        {language === 'ar' ? 'الشهر' : 'Mois'}
                                    </div>
                                    <div className="text-lg font-bold text-indigo-600">{comp.monthCount}</div>
                                    <div className="text-[10px] text-indigo-400">{comp.monthVol.toLocaleString()}m³</div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Detailed Material Statistics */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <Package className="size-4 text-slate-600" />
                    {language === 'ar' ? 'إحصائيات المواد التفصيلية' : 'Statistiques détaillées des matériaux'}
                </h3>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b border-slate-200">
                                <th className="text-left py-2 px-3 text-[10px] font-bold text-slate-600 uppercase">
                                    {language === 'ar' ? 'النوع' : 'Type'}
                                </th>
                                <th className="text-right py-2 px-3 text-[10px] font-bold text-slate-600 uppercase">
                                    {language === 'ar' ? 'العدد' : 'Nombre'}
                                </th>
                                <th className="text-right py-2 px-3 text-[10px] font-bold text-slate-600 uppercase">
                                    {language === 'ar' ? 'الحجم (م³)' : 'Volume (m³)'}
                                </th>
                                <th className="text-right py-2 px-3 text-[10px] font-bold text-slate-600 uppercase">
                                    {language === 'ar' ? 'المتوسط' : 'Moyenne'}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {Object.entries(stats.typeDistribution)
                                .sort((a, b) => b[1].volume - a[1].volume)
                                .map(([type, data]) => (
                                    <tr key={type} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                        <td className="py-2 px-3 text-sm font-semibold text-slate-800">{type}</td>
                                        <td className="py-2 px-3 text-right text-base font-bold text-slate-900">{data.count}</td>
                                        <td className="py-2 px-3 text-right text-base font-bold text-indigo-600">{data.volume.toFixed(1)}</td>
                                        <td className="py-2 px-3 text-right text-xs font-medium text-slate-600">
                                            {(data.volume / data.count).toFixed(1)} m³
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
