"use client"

import { useState, useMemo, useEffect } from "react"
import { GlassButton } from "@/components/ui/glass-button"
import { useLanguage } from "@/contexts/language-context"
import { Folder, Calendar, Package, TrendingUp, ArrowLeft, ArrowRight, Download, FileText, Table2, X, AlertCircle, Archive, RefreshCw } from "lucide-react"
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from "date-fns"
import { ar, fr } from "date-fns/locale"
import { LoadsList } from "@/components/loads-list"
import { db, ArchivedLoad } from "@/lib/db"
import { archiveMonthLoads } from "@/lib/archive-manager"
import { notifications } from "@/lib/notifications"

interface MonthlyArchiveProps {
    onBack: () => void
}

interface MonthData {
    month: number
    name: string
    nameAr: string
    loads: any[]
    totalVolume: number
    color: string
}

export function FilesManagement({ onBack }: MonthlyArchiveProps) {
    const { language } = useLanguage()
    const [selectedMonth, setSelectedMonth] = useState<number | null>(null)
    const [showLoadsTable, setShowLoadsTable] = useState(false)
    const [archivedLoads, setArchivedLoads] = useState<ArchivedLoad[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isChecking, setIsChecking] = useState(false)
    const [januaryStatus, setJanuaryStatus] = useState<{ inMain: number, inArchive: number } | null>(null)
    const currentYear = new Date().getFullYear()
    const [selectedYear, setSelectedYear] = useState<number>(currentYear)

    const locales = { ar, fr }
    const currentLocale = locales[language as keyof typeof locales] || fr

    // Load archived loads from database
    useEffect(() => {
        const loadArchivedLoads = async () => {
            try {
                const loads = await db.archived_loads.toArray()
                setArchivedLoads(loads)

                // Check January status
                await checkJanuaryStatus()
            } catch (error) {
                console.error('Error loading archived loads:', error)
            } finally {
                setIsLoading(false)
            }
        }
        loadArchivedLoads()
    }, [])

    // Check January 2026 status
    const checkJanuaryStatus = async () => {
        try {
            // Check main loads table
            const allLoads = await db.loads.toArray()
            const januaryInMain = allLoads.filter(load => {
                if (!load.date) return false
                const loadDate = new Date(load.date)
                return loadDate.getMonth() === 0 && loadDate.getFullYear() === 2026
            }).length

            // Check archived loads
            const archivedLoads = await db.archived_loads
                .where({ archive_month: 1, archive_year: 2026 })
                .toArray()
            const januaryInArchive = archivedLoads.length

            setJanuaryStatus({ inMain: januaryInMain, inArchive: januaryInArchive })

            console.log('📊 January 2026 Status:', {
                inMain: januaryInMain,
                inArchive: januaryInArchive
            })
        } catch (error) {
            console.error('Error checking January status:', error)
        }
    }

    // Archive January manually
    const handleArchiveJanuary = async () => {
        setIsChecking(true)
        try {
            const result = await archiveMonthLoads(1, 2026)
            if (result.success) {
                notifications.success(result.message)
                // Reload archived loads
                const loads = await db.archived_loads.toArray()
                setArchivedLoads(loads)
                await checkJanuaryStatus()
            } else {
                notifications.error(result.message)
            }
        } catch (error) {
            console.error('Error archiving January:', error)
            notifications.error(language === 'ar' ? 'حدث خطأ أثناء الأرشفة' : 'Erreur lors de l\'archivage')
        } finally {
            setIsChecking(false)
        }
    }

    // Sync data from Supabase (General)
    const handleSyncFromSupabase = async () => {
        setIsChecking(true)
        try {
            notifications.info(language === 'ar' ? 'جاري تحميل البيانات من السحابة...' : 'Chargement des données du cloud...')
            const { supabase } = await import('@/lib/supabase')
            const { data: cloudLoads, error } = await supabase.from('loads').select('*').limit(1000)

            if (error) throw error

            if (cloudLoads && cloudLoads.length > 0) {
                const localLoads = cloudLoads.map(load => ({
                    receipt_id: load.receipt_id,
                    driver: load.driver,
                    truck: load.truck,
                    date: load.date,
                    time: load.time,
                    type: load.type,
                    volume: load.volume,
                    company: load.company || 'FEDAB',
                    year: load.year || 2026,
                    synced: true,
                    created_at: load.created_at
                }))
                await db.loads.bulkPut(localLoads)
                notifications.success(language === 'ar' ? `تم تحميل ${cloudLoads.length} حمولة` : `${cloudLoads.length} charges téléchargées`)
                await checkJanuaryStatus()
            }
        } catch (error) {
            console.error('Error syncing:', error)
            notifications.error(language === 'ar' ? 'حدث خطأ أثناء التحميل' : 'Erreur de chargement')
        } finally {
            setIsChecking(false)
        }
    }

    // Recover archived month from Cloud (Supabase)
    const handleRecoverFromCloud = async (month: number, year: number) => {
        setIsChecking(true)
        try {
            notifications.info(language === 'ar' ? `جاري البحث في السحابة عن شهر ${month}...` : `Recherche du mois ${month} dans le cloud...`)

            const { supabase } = await import('@/lib/supabase')
            const monthStart = format(startOfMonth(new Date(year, month - 1)), 'yyyy-MM-dd')
            const monthEnd = format(endOfMonth(new Date(year, month - 1)), 'yyyy-MM-dd')

            const { data: cloudLoads, error } = await supabase
                .from('loads')
                .select('*')
                .gte('date', monthStart)
                .lte('date', monthEnd)

            if (error) throw error

            if (cloudLoads && cloudLoads.length > 0) {
                // Prepare for local archive
                const archivedData = cloudLoads.map(load => ({
                    receipt_id: load.receipt_id,
                    driver: load.driver,
                    truck: load.truck,
                    date: load.date,
                    time: load.time,
                    type: load.type,
                    volume: load.volume,
                    company: load.company || 'FEDAB',
                    year: load.year || 2026,
                    archived_at: new Date().toISOString(),
                    archive_month: month,
                    archive_year: year,
                    synced: true
                }))

                // Add to local database (bulkPut to avoid duplicates)
                await db.archived_loads.bulkPut(archivedData)

                // Update metadata
                const totalVolume = cloudLoads.reduce((sum, l) => sum + (l.volume || 0), 0)
                await db.archive_metadata.put({
                    month,
                    year,
                    archived_at: new Date().toISOString(),
                    loads_count: cloudLoads.length,
                    total_volume: totalVolume
                })

                notifications.success(
                    language === 'ar'
                        ? `تم استعادة ${cloudLoads.length} حمولة من السحابة.`
                        : `${cloudLoads.length} charges récupérées du cloud.`
                )

                // Refresh UI
                const updated = await db.archived_loads.toArray()
                setArchivedLoads(updated)
                await checkJanuaryStatus()
            } else {
                notifications.info(
                    language === 'ar'
                        ? 'لا توجد بيانات لهذا الشهر في السحابة'
                        : 'Aucune donnée pour ce mois dans le cloud'
                )
            }
        } catch (error) {
            console.error('Error recovering from cloud:', error)
            notifications.error(language === 'ar' ? 'فشلت عملية الاستعادة' : 'Échec de la récupération')
        } finally {
            setIsChecking(false)
        }
    }

    // Manual Restore for January 2026 from CSV
    const handleRestoreJanuary = async () => {
        setIsChecking(true)
        console.log("🚀 Starting Aggressive Restore for January 2026...")
        try {
            notifications.info(language === 'ar' ? 'جاري البدء في العملية...' : 'Démarrage de la restauration...')

            // 1. Fetch CSV (Encode space as %20)
            const csvUrl = '/datasets/table%20(1).csv'
            const response = await fetch(csvUrl)
            if (!response.ok) throw new Error(`Failed to load file: ${response.statusText}`)

            const text = await response.text()
            const lines = text.split('\n').filter(line => line.trim())
            console.log(`📄 CSV loaded: ${lines.length} lines`)

            // 2. AGGRESSIVE CLEANUP
            console.log("🧹 Cleaning up old January 2026 data...")

            // Delete from Archived Loads
            const oldArchived = await db.archived_loads
                .filter(l => l.archive_month === 1 && l.archive_year === 2026)
                .toArray()
            if (oldArchived.length > 0) {
                await db.archived_loads.bulkDelete(oldArchived.map(l => l.id!))
            }

            // Delete from Active Loads
            const oldActive = await db.loads
                .filter(l => l.date && l.date.includes('2026-01'))
                .toArray()
            if (oldActive.length > 0) {
                await db.loads.bulkDelete(oldActive.map(l => l.id!))
            }

            // Delete Metadata
            await db.archive_metadata.where('[month+year]').equals([1, 2026]).delete()

            // 3. PARSE AND ADD RECORD DIRECTLY
            const newLoads: any[] = []
            let totalVolume = 0

            for (let i = 1; i < lines.length; i++) {
                const line = lines[i]
                const parts = line.split(',')

                if (parts.length >= 7) {
                    const receipt_id = parts[0].trim()
                    const dateRaw = parts[1].trim() // "08-01-2026"
                    const truck = parts[2].trim()
                    const driver = parts[3].trim()
                    const type = parts[4].trim()
                    const volume = parseFloat(parts[5].trim())
                    const time = parts[6].trim()

                    let dateIso = ""
                    if (dateRaw.includes('-')) {
                        const dp = dateRaw.split('-')
                        if (dp.length === 3) dateIso = `${dp[2]}-${dp[1].padStart(2, '0')}-${dp[0].padStart(2, '0')}`
                    }

                    if (receipt_id && dateIso) {
                        totalVolume += volume
                        newLoads.push({
                            receipt_id,
                            driver,
                            truck,
                            date: dateIso,
                            time,
                            type,
                            volume,
                            company: 'FEDAB',
                            year: 2026,
                            synced: false,
                            created_at: new Date().toISOString(),
                            archived_at: new Date().toISOString(),
                            archive_month: 1,
                            archive_year: 2026
                        })
                    }
                }
            }

            if (newLoads.length > 0) {
                await db.archived_loads.bulkAdd(newLoads)
                await db.archive_metadata.add({
                    month: 1,
                    year: 2026,
                    archived_at: new Date().toISOString(),
                    loads_count: newLoads.length,
                    total_volume: totalVolume
                })

                notifications.success(
                    language === 'ar'
                        ? `نجاح! تم استعادة وأرشفة ${newLoads.length} حمولة بنجاح.`
                        : `Succès ! ${newLoads.length} charges importées et archivées.`
                )

                // Force UI Refresh
                const updated = await db.archived_loads.toArray()
                setArchivedLoads(updated)
                await checkJanuaryStatus()
            }

        } catch (e) {
            console.error(e)
            notifications.error("Restore failed: " + (e instanceof Error ? e.message : String(e)))
        } finally {
            setIsChecking(false)
        }
    }

    // Helper to parse date
    const parseLocalDate = (dateStr: string) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            const [y, m, d] = dateStr.split('-').map(Number)
            return new Date(y, m - 1, d)
        }
        return new Date(dateStr)
    }

    // Organize loads by month
    const monthlyData: MonthData[] = useMemo(() => {
        console.log('🔍 Building monthly data...')
        console.log('Total archived loads:', archivedLoads.length)
        console.log('Selected year:', selectedYear)

        const months = [
            { month: 1, name: 'Janvier', nameAr: 'يناير', color: 'from-blue-400 to-blue-600' },
            { month: 2, name: 'Février', nameAr: 'فبراير', color: 'from-purple-400 to-purple-600' },
            { month: 3, name: 'Mars', nameAr: 'مارس', color: 'from-pink-400 to-pink-600' },
            { month: 4, name: 'Avril', nameAr: 'أبريل', color: 'from-rose-400 to-rose-600' },
            { month: 5, name: 'Mai', nameAr: 'مايو', color: 'from-orange-400 to-orange-600' },
            { month: 6, name: 'Juin', nameAr: 'يونيو', color: 'from-amber-400 to-amber-600' },
            { month: 7, name: 'Juillet', nameAr: 'يوليو', color: 'from-yellow-400 to-yellow-600' },
            { month: 8, name: 'Août', nameAr: 'أغسطس', color: 'from-lime-400 to-lime-600' },
            { month: 9, name: 'Septembre', nameAr: 'سبتمبر', color: 'from-green-400 to-green-600' },
            { month: 10, name: 'Octobre', nameAr: 'أكتوبر', color: 'from-emerald-400 to-emerald-600' },
            { month: 11, name: 'Novembre', nameAr: 'نوفمبر', color: 'from-teal-400 to-teal-600' },
            { month: 12, name: 'Décembre', nameAr: 'ديسمبر', color: 'from-cyan-400 to-cyan-600' },
        ]

        return months.map(month => {
            // Filter archived loads for this specific month and year
            const monthLoads = archivedLoads.filter(load => {
                const match = load.archive_month === month.month && load.archive_year === selectedYear
                if (match) {
                    console.log(`✅ Found load for ${month.name}:`, load)
                }
                return match
            })

            console.log(`📊 ${month.name} (${month.month}/${currentYear}): ${monthLoads.length} loads`)

            // Convert ArchivedLoad to the format expected by LoadsList
            const formattedLoads = monthLoads.map(load => ({
                id: load.id?.toString() || '',
                receipt_id: load.receipt_id,
                driver: load.driver,
                truck: load.truck,
                date: load.date,
                time: load.time,
                type: load.type,
                volume: load.volume?.toString() || '0',
                company: load.company || 'FEDAB',
                year: load.year
            }))

            const totalVolume = monthLoads.reduce((sum, load) => sum + (load.volume || 0), 0)

            return {
                ...month,
                loads: formattedLoads,
                totalVolume
            }
        })
    }, [archivedLoads, selectedYear])

    const selectedMonthData = selectedMonth ? monthlyData.find(m => m.month === selectedMonth) : null

    // Calculate statistics for selected month
    const monthStats = useMemo(() => {
        if (!selectedMonthData) return null

        const typeDistribution = selectedMonthData.loads.reduce((acc, load) => {
            const type = load.type || 'Unknown'
            if (!acc[type]) acc[type] = { count: 0, volume: 0 }
            acc[type].count += 1
            acc[type].volume += parseFloat(load.volume) || 0
            return acc
        }, {} as Record<string, { count: number, volume: number }>)

        const companyStats = Object.entries(
            selectedMonthData.loads.reduce((acc, load) => {
                const comp = load.company === "FEDAB" ? "FEDAB" : "Abdrahim"
                if (!acc[comp]) acc[comp] = { count: 0, volume: 0 }
                acc[comp].count += 1
                acc[comp].volume += parseFloat(load.volume) || 0
                return acc
            }, {} as Record<string, { count: number, volume: number }>)
        )

        const uniqueDrivers = new Set(selectedMonthData.loads.map(l => l.driver)).size
        const uniqueTrucks = new Set(selectedMonthData.loads.map(l => l.truck)).size

        return {
            typeDistribution,
            companyStats,
            uniqueDrivers,
            uniqueTrucks,
            avgVolume: selectedMonthData.loads.length > 0
                ? selectedMonthData.totalVolume / selectedMonthData.loads.length
                : 0
        }
    }, [selectedMonthData])

    if (selectedMonth && selectedMonthData) {
        // Month Detail View
        return (
            <div className="space-y-4">
                {/* Header */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => setSelectedMonth(null)}
                                className="p-2.5 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-all border border-slate-200"
                            >
                                <ArrowLeft className="size-5" />
                            </button>
                            <div>
                                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                                    {language === 'ar' ? selectedMonthData.nameAr : selectedMonthData.name} {selectedYear}
                                </h1>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-slate-500 text-sm font-medium">
                                        {selectedMonthData.loads.length} {language === 'ar' ? 'حمولة' : 'charges'}
                                    </span>
                                    <span className="w-1 h-1 bg-slate-300 rounded-full" />
                                    <span className="text-indigo-600 text-sm font-bold">
                                        {selectedMonthData.totalVolume.toFixed(1)} m³
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3">
                        <div className="flex items-center gap-2 mb-2">
                            <Package className="size-4 text-blue-600" />
                            <div className="text-xs text-slate-500 font-medium">
                                {language === 'ar' ? 'الحمولات' : 'Charges'}
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-slate-900">{selectedMonthData.loads.length}</div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3">
                        <div className="flex items-center gap-2 mb-2">
                            <TrendingUp className="size-4 text-emerald-600" />
                            <div className="text-xs text-slate-500 font-medium">
                                {language === 'ar' ? 'الحجم الكلي' : 'Volume total'}
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-emerald-600">{selectedMonthData.totalVolume.toFixed(0)}</div>
                        <div className="text-xs text-slate-400">m³</div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3">
                        <div className="flex items-center gap-2 mb-2">
                            <Calendar className="size-4 text-indigo-600" />
                            <div className="text-xs text-slate-500 font-medium">
                                {language === 'ar' ? 'السائقين' : 'Chauffeurs'}
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-indigo-600">{monthStats?.uniqueDrivers || 0}</div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-3">
                        <div className="flex items-center gap-2 mb-2">
                            <FileText className="size-4 text-purple-600" />
                            <div className="text-xs text-slate-500 font-medium">
                                {language === 'ar' ? 'المتوسط' : 'Moyenne'}
                            </div>
                        </div>
                        <div className="text-2xl font-bold text-purple-600">{monthStats?.avgVolume.toFixed(1) || 0}</div>
                        <div className="text-xs text-slate-400">m³</div>
                    </div>
                </div>

                {/* Company Stats */}
                {monthStats && monthStats.companyStats.length > 0 && (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                        <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                            <Package className="size-4 text-slate-600" />
                            {language === 'ar' ? 'إحصائيات الشركات' : 'Statistiques des entreprises'}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {(monthStats.companyStats as [string, { count: number, volume: number }][]).map(([name, stats]) => (
                                <div key={name} className="border border-slate-200 rounded-lg p-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <h4 className="font-bold text-slate-900">{name}</h4>
                                        <div className="px-2 py-0.5 bg-indigo-50 rounded-full text-xs font-bold text-indigo-600">
                                            {stats.count}
                                        </div>
                                    </div>
                                    <div className="text-lg font-bold text-indigo-600">{stats.volume.toFixed(1)} m³</div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Material Distribution */}
                {monthStats && Object.keys(monthStats.typeDistribution).length > 0 && (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                        <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                            <Package className="size-4 text-slate-600" />
                            {language === 'ar' ? 'توزيع المواد' : 'Distribution des matériaux'}
                        </h3>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-slate-200">
                                        <th className="text-left py-2 px-3 text-xs font-bold text-slate-600">
                                            {language === 'ar' ? 'النوع' : 'Type'}
                                        </th>
                                        <th className="text-right py-2 px-3 text-xs font-bold text-slate-600">
                                            {language === 'ar' ? 'العدد' : 'Nombre'}
                                        </th>
                                        <th className="text-right py-2 px-3 text-xs font-bold text-slate-600">
                                            {language === 'ar' ? 'الحجم' : 'Volume'}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(Object.entries(monthStats.typeDistribution) as [string, { count: number, volume: number }][])
                                        .sort((a, b) => b[1].volume - a[1].volume)
                                        .map(([type, data]) => (
                                            <tr key={type} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-2 px-3 text-sm font-semibold text-slate-800">{type}</td>
                                                <td className="py-2 px-3 text-right text-base font-bold text-slate-900">{data.count}</td>
                                                <td className="py-2 px-3 text-right text-base font-bold text-indigo-600">{data.volume.toFixed(1)} m³</td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* View Loads Table Button & Table */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                            <Table2 className="size-4 text-slate-600" />
                            {language === 'ar' ? 'جدول الحمولات' : 'Tableau des charges'}
                        </h3>
                        <GlassButton
                            size="sm"
                            onClick={() => setShowLoadsTable(!showLoadsTable)}
                            className="text-xs"
                        >
                            {showLoadsTable ? (
                                <>
                                    <X className="size-4" />
                                    <span>{language === 'ar' ? 'إخفاء' : 'Masquer'}</span>
                                </>
                            ) : (
                                <>
                                    <Table2 className="size-4" />
                                    <span>{language === 'ar' ? 'عرض الجدول' : 'Afficher le tableau'}</span>
                                </>
                            )}
                        </GlassButton>
                    </div>

                    {showLoadsTable && (
                        <div className="mt-4">
                            <LoadsList data={selectedMonthData.loads} readOnly={true} />
                        </div>
                    )}
                </div>
            </div>
        )
    }

    // Month Grid View
    return (
        <div className="max-w-7xl mx-auto space-y-6 pb-12">
            {/* Header Area: Clean & Professional */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center border border-slate-200">
                        <Folder className="size-6 text-slate-600" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            {language === 'ar' ? 'أرشيف الحمولات' : 'Archives des Charges'}
                        </h1>
                        <p className="text-sm text-slate-500 font-medium">
                            {language === 'ar' ? `استعراض بيانات سنة ${selectedYear}` : `Consultation de l'année ${selectedYear}`}
                        </p>
                    </div>
                </div>

                <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
                    {Array.from(new Set([...archivedLoads.map(l => l.archive_year), currentYear]))
                        .sort((a, b) => b - a)
                        .map(year => (
                            <button
                                key={year}
                                onClick={() => setSelectedYear(year)}
                                className={`
                                    px-5 py-2 text-xs font-bold rounded-lg transition-all
                                    ${selectedYear === year
                                        ? 'bg-white text-indigo-600 shadow-sm'
                                        : 'text-slate-500 hover:text-slate-900'
                                    }
                                `}
                            >
                                {year}
                            </button>
                        ))}
                </div>
            </div>

            {/* Alert Notifications: Clean Banners */}
            <div className="space-y-3">
                {januaryStatus && (januaryStatus.inMain > 0 || januaryStatus.inArchive === 0) && (
                    <div className={`p-4 rounded-xl border-l-4 shadow-sm flex items-center justify-between gap-4 ${januaryStatus.inMain > 0 ? 'bg-amber-50 border-amber-500' : 'bg-blue-50 border-blue-500'
                        }`}>
                        <div className="flex items-center gap-3">
                            <AlertCircle className={`size-5 ${januaryStatus.inMain > 0 ? 'text-amber-600' : 'text-blue-600'}`} />
                            <div>
                                <h3 className={`text-sm font-bold ${januaryStatus.inMain > 0 ? 'text-amber-900' : 'text-blue-900'}`}>
                                    {language === 'ar'
                                        ? (januaryStatus.inMain > 0 ? 'تنبيه: حمولات غير مؤرشفة' : 'بيانات يناير غير متوفرة')
                                        : (januaryStatus.inMain > 0 ? 'Charges non archivées' : 'Données de janvier manquantes')
                                    }
                                </h3>
                                <p className={`text-xs ${januaryStatus.inMain > 0 ? 'text-amber-700' : 'text-blue-700'}`}>
                                    {language === 'ar'
                                        ? (januaryStatus.inMain > 0 ? `يوجد ${januaryStatus.inMain} حمولة تحتاج للأرشفة.` : 'لم يتم العثور على سجلات ليناير 2026 في القاعدة المحلية.')
                                        : (januaryStatus.inMain > 0 ? `${januaryStatus.inMain} charges en attente.` : 'Aucune donnée trouvée pour janvier 2026.')
                                    }
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            {januaryStatus.inMain > 0 && (
                                <GlassButton size="sm" onClick={handleArchiveJanuary} className="bg-amber-600 text-white hover:bg-amber-700 border-none shadow-none">
                                    <Archive className="size-4" />
                                    <span>{language === 'ar' ? 'أرشفة الآن' : 'Archiver'}</span>
                                </GlassButton>
                            )}
                            {januaryStatus.inArchive === 0 && (
                                <>
                                    <GlassButton size="sm" onClick={handleRestoreJanuary} className="bg-indigo-600 text-white hover:bg-indigo-700 border-none shadow-none">
                                        <RefreshCw className="size-4" />
                                        <span>{language === 'ar' ? 'استعادة CSV' : 'Restaurer CSV'}</span>
                                    </GlassButton>
                                    <GlassButton size="sm" onClick={handleSyncFromSupabase} className="bg-slate-200 text-slate-700 hover:bg-slate-300 border-none shadow-none">
                                        <RefreshCw className="size-4" />
                                        <span>{language === 'ar' ? 'مزامنة السحابة' : 'Cloud Sync'}</span>
                                    </GlassButton>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {januaryStatus && januaryStatus.inArchive > 0 && januaryStatus.inArchive < 76 && (
                    <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-xl shadow-sm flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Package className="size-5 text-emerald-600" />
                            <div>
                                <h3 className="text-sm font-bold text-emerald-900">
                                    {language === 'ar' ? `تم أرشفة ${januaryStatus.inArchive} حمولة` : `${januaryStatus.inArchive} charges archivées`}
                                </h3>
                                <p className="text-xs text-emerald-700">
                                    {language === 'ar' ? '⚠️ تتوفر نسخة كاملة (76 حمولة) للاستيراد.' : '⚠️ Version complète (76 charges) disponible.'}
                                </p>
                            </div>
                        </div>
                        <GlassButton size="sm" onClick={handleRestoreJanuary} className="bg-emerald-600 text-white hover:bg-emerald-700 border-none shadow-none">
                            <Download className="size-4" />
                            <span>{language === 'ar' ? 'استيراد الكل (76)' : 'Tout importer (76)'}</span>
                        </GlassButton>
                    </div>
                )}
            </div>

            {/* Months Data Cards */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 overflow-hidden">
                <div className="flex items-center gap-3 mb-8">
                    <Calendar className="size-5 text-slate-400" />
                    <h2 className="text-lg font-bold text-slate-900">{language === 'ar' ? 'بيانات الأشهر' : 'Données Mensuelles'}</h2>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6">
                    {monthlyData
                        .filter(m => m.loads.length > 0 || (m.month === 2 && selectedYear === 2026))
                        .map((month) => {
                            const isInProgress = month.month === 2 && selectedYear === 2026 && month.loads.length === 0;

                            return (
                                <button
                                    key={month.month}
                                    onClick={() => !isInProgress && setSelectedMonth(month.month)}
                                    className={`bg-white border border-slate-200 rounded-3xl p-5 flex flex-col items-center text-center gap-4 shadow-sm relative ${isInProgress ? 'cursor-default opacity-80' : ''}`}
                                >
                                    {/* Folder Icon */}
                                    <div className="relative">
                                        <img
                                            src="/icons/years.png"
                                            alt="folder"
                                            className={`w-24 h-24 object-contain ${isInProgress ? 'grayscale-[0.5]' : ''}`}
                                        />
                                        {!isInProgress && (
                                            <div className="absolute -top-1 -right-1 bg-slate-900 text-white text-[10px] font-black rounded-lg px-2 py-0.5 border-2 border-white shadow-sm">
                                                {month.loads.length}
                                            </div>
                                        )}
                                        {isInProgress && (
                                            <div className="absolute -top-1 -right-1 bg-amber-500 text-white text-[8px] font-black rounded-lg px-2 py-0.5 border-2 border-white shadow-sm animate-pulse">
                                                {language === 'ar' ? 'مفتوح' : 'EN COURS'}
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <h3 className="text-base font-extrabold text-slate-800">
                                            {language === 'ar' ? month.nameAr : month.name}
                                        </h3>
                                        <div className="flex items-center justify-center gap-1.5">
                                            {isInProgress ? (
                                                <span className="text-amber-600 font-black text-xs uppercase tracking-tight">
                                                    {language === 'ar' ? 'قيد العمل' : 'En cours...'}
                                                </span>
                                            ) : month.loads.length > 0 ? (
                                                <>
                                                    <span className="text-slate-600 font-extrabold text-sm">{month.totalVolume.toFixed(0)}</span>
                                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">m³</span>
                                                </>
                                            ) : (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleRecoverFromCloud(month.month, selectedYear);
                                                    }}
                                                    className="text-indigo-600 hover:text-indigo-800 text-[10px] font-bold flex items-center gap-1 bg-indigo-50 px-2 py-0.5 rounded-full transition-colors"
                                                >
                                                    <RefreshCw className={cn("size-3", isChecking && "animate-spin")} />
                                                    {language === 'ar' ? 'استعادة من السحاب' : 'Cloud Sync'}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                </div>
            </div>
        </div>
    )
}
