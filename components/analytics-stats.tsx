"use client"

import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { BarChart3, Activity, Package, CalendarDays } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import { format, isThisWeek, isThisMonth } from "date-fns"
import { ar, fr, enUS } from "date-fns/locale"

interface Load {
    id: string
    driver: string
    truck: string
    date: string
    time: string
    type: string
    volume: string
    year?: number
}

interface AnalyticsStatsProps {
    loads: Load[]
    trigger?: React.ReactNode
}

export function AnalyticsStats({ loads, trigger }: AnalyticsStatsProps) {
    const { t, language } = useLanguage()

    // Map language to date-fns locale
    const locales = { ar, fr, en: enUS }
    const currentLocale = locales[language as keyof typeof locales] || enUS

    // Helper to parse date string as local date
    const parseLocalDate = (dateStr: string) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            const [y, m, d] = dateStr.split('-').map(Number)
            return new Date(y, m - 1, d)
        }
        return new Date(dateStr)
    }

    // Calculate Stats
    const today = new Date()
    const todayStr = format(today, 'yyyy-MM-dd')

    // Helper to normalize date
    const normalizeToYYYYMMDD = (dStr: string) => {
        if (!dStr) return ""
        if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return dStr
        try {
            return format(new Date(dStr), 'yyyy-MM-dd')
        } catch {
            return dStr
        }
    }

    // Today's loads
    const todayLoads = loads.filter(l => normalizeToYYYYMMDD(l.date) === todayStr)

    // Week loads
    const weekLoads = loads.filter(l => {
        const normalized = normalizeToYYYYMMDD(l.date)
        const d = parseLocalDate(normalized)
        return isThisWeek(d, { weekStartsOn: 6 })
    })

    // Monthly Loads
    const monthLoads = loads.filter(l => {
        const normalized = normalizeToYYYYMMDD(l.date)
        const d = parseLocalDate(normalized)
        return isThisMonth(d)
    })

    // Volume Stats
    const volToday = todayLoads.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0)
    const volMonth = monthLoads.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0)

    // Type Distribution
    const typeDistribution = monthLoads.reduce((acc, curr) => {
        const type = curr.type || 'Unknown'
        if (!acc[type]) acc[type] = { count: 0, volume: 0 }
        acc[type].count += 1
        acc[type].volume += parseFloat(curr.volume) || 0
        return acc
    }, {} as Record<string, { count: number, volume: number }>)

    // Average volume per truck
    const avgVolume = monthLoads.length > 0 ? (volMonth / monthLoads.length) : 0

    // Detailed Company Breakdown
    const companyStats = Object.entries(
        loads.reduce((acc, curr) => {
            const comp = (curr as any).company === "Abdrahim" ? "Abdrahim" : "FEDAB"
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
            monthCount: cMonth.length,
            monthVol: cMonth.reduce((acc, curr) => acc + (parseFloat(curr.volume) || 0), 0)
        }
    }).sort((a, b) => b.monthCount - a.monthCount)

    return (
        <Dialog>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="ghost" size="icon">
                        <BarChart3 className="size-5" />
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="!max-w-6xl w-full bg-slate-50 p-6 border-0 shadow-2xl overflow-y-auto max-h-[90vh] rounded-3xl">
                <DialogHeader className="mb-5">
                    <DialogTitle className="flex items-center gap-3 text-2xl font-bold text-slate-800">
                        <div className="p-3 bg-indigo-100 rounded-2xl text-indigo-700">
                            <Activity className="size-6" />
                        </div>
                        Analytics
                        <div className="ml-auto text-sm font-bold text-indigo-600 bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100">
                            {format(today, 'MMMM yyyy', { locale: currentLocale })}
                        </div>
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-5">
                    {/* KPI Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                        {/* Loads Today */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between mb-3">
                                <div className="p-2.5 bg-blue-50 rounded-xl">
                                    <Package className="size-6 text-blue-600" />
                                </div>
                                <div className="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                                    ↑ 11.01%
                                </div>
                            </div>
                            <div className="text-sm font-medium text-slate-500 mb-1.5">Loads Today</div>
                            <div className="text-4xl font-black text-slate-900">{todayLoads.length}</div>
                        </div>

                        {/* This Week */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between mb-3">
                                <div className="p-2.5 bg-indigo-50 rounded-xl">
                                    <CalendarDays className="size-6 text-indigo-600" />
                                </div>
                                <div className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                                    ↓ 9.05%
                                </div>
                            </div>
                            <div className="text-sm font-medium text-slate-500 mb-1.5">This Week</div>
                            <div className="text-4xl font-black text-slate-900">{weekLoads.length}</div>
                        </div>

                        {/* Volume Today */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between mb-3">
                                <div className="p-2.5 bg-emerald-50 rounded-xl">
                                    <Activity className="size-6 text-emerald-600" />
                                </div>
                                <div className="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                                    ↑ 8.2%
                                </div>
                            </div>
                            <div className="text-sm font-medium text-slate-500 mb-1.5">Volume Today</div>
                            <div className="text-4xl font-black text-slate-900">{volToday.toFixed(0)}<span className="text-lg font-semibold text-slate-400 ml-1">m³</span></div>
                        </div>

                        {/* Volume Month */}
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between mb-3">
                                <div className="p-2.5 bg-purple-50 rounded-xl">
                                    <BarChart3 className="size-6 text-purple-600" />
                                </div>
                                <div className="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                                    ↑ 15.3%
                                </div>
                            </div>
                            <div className="text-sm font-medium text-slate-500 mb-1.5">Volume Month</div>
                            <div className="text-4xl font-black text-slate-900">{volMonth.toLocaleString()}</div>
                        </div>
                    </div>

                    {/* Detailed Company Breakdown Section */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 px-2">
                            <Activity className="size-5 text-indigo-600" />
                            <h3 className="text-xl font-extrabold text-slate-800">
                                {language === 'ar' ? 'تحليل الشركات' : 'Company Breakdown'}
                            </h3>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {companyStats.map((comp) => (
                                <div key={comp.name} className="bg-white rounded-3xl shadow-sm border border-indigo-100 overflow-hidden hover:shadow-md transition-all group">
                                    <div className="bg-gradient-to-r from-slate-50 to-slate-100/50 p-5 border-b border-slate-100 flex justify-between items-center text-indigo-600">
                                        <h4 className="text-lg font-black">{comp.name}</h4>
                                        <Package className="size-5 opacity-40 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                    <div className="p-6 space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t('today') || 'Today'}</div>
                                                <div className="text-2xl font-black text-slate-800">{comp.todayCount} <span className="text-xs font-medium text-slate-400">loads</span></div>
                                            </div>
                                            <div className="space-y-1 text-right">
                                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{language === 'ar' ? 'الحجم اليومي' : 'Vol Today'}</div>
                                                <div className="text-2xl font-black text-emerald-600">{comp.todayVol.toFixed(0)}<span className="text-xs font-medium ml-0.5">m³</span></div>
                                            </div>
                                        </div>

                                        <div className="h-px bg-slate-50" />

                                        <div className="flex justify-between items-center bg-slate-50/50 rounded-2xl p-4">
                                            <div className="text-center">
                                                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t('thisWeek') || 'Week'}</div>
                                                <div className="text-xl font-black text-slate-700">{comp.weekCount}</div>
                                            </div>
                                            <div className="w-px h-8 bg-slate-200" />
                                            <div className="text-center">
                                                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">{t('thisMonth') || 'Month'}</div>
                                                <div className="text-xl font-black text-slate-700">{comp.monthCount}</div>
                                            </div>
                                            <div className="w-px h-8 bg-slate-200" />
                                            <div className="text-center">
                                                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">{language === 'ar' ? 'حجم الشهر' : 'Vol Month'}</div>
                                                <div className="text-xl font-black text-indigo-600">{comp.monthVol.toLocaleString()}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Type Distribution Breakdown */}
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center gap-2 mb-6">
                            <BarChart3 className="size-5 text-slate-600" />
                            <h3 className="text-lg font-bold text-slate-800">{t('distribution') || 'Distribution'}</h3>
                            <div className="ml-auto text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
                                📅 {t('thisMonth') || 'This Month'}
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-slate-200">
                                        <th className="text-left py-3 px-4 text-sm font-bold text-slate-500 uppercase">TYPE</th>
                                        <th className="text-right py-3 px-4 text-sm font-bold text-slate-500 uppercase">LOADS</th>
                                        <th className="text-right py-3 px-4 text-sm font-bold text-slate-500 uppercase">VOLUME (M³)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Object.entries(typeDistribution)
                                        .sort((a, b) => b[1].count - a[1].count)
                                        .map(([type, stats]) => (
                                            <tr key={type} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-4 px-4 text-base font-semibold text-slate-800">{type}</td>
                                                <td className="py-4 px-4 text-right text-2xl font-black text-slate-900">{stats.count}</td>
                                                <td className="py-4 px-4 text-right text-2xl font-black text-slate-900">{stats.volume.toFixed(1)}</td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Efficiency Overview */}
                    <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-violet-600 rounded-3xl shadow-lg p-8 text-white relative overflow-hidden">
                        <div className="absolute right-0 top-0 w-64 h-64 bg-white/10 rounded-full -translate-y-32 translate-x-32"></div>
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-3 opacity-90">
                                <Package className="size-5" />
                                <span className="text-xs font-bold uppercase tracking-widest">EFFICIENCY OVERVIEW</span>
                            </div>
                            <div className="flex items-baseline gap-3">
                                <div className="text-6xl font-black">
                                    {avgVolume.toFixed(1)}
                                    <span className="text-xl font-medium opacity-80 ml-2">m³/Truck</span>
                                </div>
                                <div className="text-sm font-medium opacity-90">
                                    Based on {monthLoads.length} loads this month
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
