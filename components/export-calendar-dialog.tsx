'use client'

import { X, Calendar as CalendarIcon, Download, FileText, Building2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/contexts/language-context"
import { useState, useMemo } from "react"
import { GlassButton } from "@/components/ui/glass-button"
import type { Load } from "@/lib/export-pdf-fast"

interface ExportCalendarDialogProps {
    isOpen: boolean
    onClose: () => void
    selectedDates: string[]
    onToggleDate: (date: string) => void
    onQuickSelect: (period: 'today' | 'yesterday' | 'week' | 'month' | 'year' | 'all', company?: 'ABDRAHIM' | 'FEDAB') => void
    availableDates: string[]
    monthDays: { date: string; hasLoads: boolean; dayNumber: number }[]
    loads: Load[]
    onExportPDF: (company: 'ABDRAHIM' | 'FEDAB') => void
}

export function ExportCalendarDialog({
    isOpen,
    onClose,
    selectedDates,
    onToggleDate,
    onQuickSelect,
    availableDates,
    monthDays,
    loads,
    onExportPDF
}: ExportCalendarDialogProps) {
    const { t, language } = useLanguage()
    const [selectedCompany, setSelectedCompany] = useState<'ABDRAHIM' | 'FEDAB'>('ABDRAHIM')

    // Filter days to show only those with loads for the selected company
    const daysWithLoadsForCompany = useMemo(() => {
        if (!isOpen) return []
        return monthDays.filter(day => {
            if (!day.date) return false

            // Normalize dates for stable comparison
            const targetDate = day.date.split('T')[0]

            // Check if there are any loads for this day and company (case-insensitive)
            return loads.some(load => {
                if (!load.date || !load.company) return false

                const loadDate = load.date.split('T')[0]
                const matchDate = loadDate === targetDate
                const matchCompany = load.company.trim().toUpperCase() === selectedCompany.toUpperCase()

                return matchDate && matchCompany
            })
        })
    }, [monthDays, loads, selectedCompany, isOpen])

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-md transition-all duration-300">
            <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden flex flex-col max-h-[80vh] border border-slate-200">

                {/* Header */}
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
                    <div>
                        <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                            {t("exportData") || "Exporter les données"}
                        </h2>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                            {selectedDates.length} {t("selected") || "jours sélectionnés"}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-slate-100 text-slate-400 transition-colors"
                    >
                        <X className="size-5" />
                    </button>
                </div>

                {/* Quick Select Periods */}
                <div className="px-5 py-3 bg-slate-50/50 border-b border-slate-100">
                    <div className="flex items-center justify-between mb-3">
                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.15em]">
                            {language === 'ar' ? 'خيارات سريعة' : 'Options Rapides'}
                        </div>
                        <GlassButton
                            onClick={() => onQuickSelect('month', selectedCompany)}
                            className={cn(
                                "h-8 !rounded-full flex items-center gap-2 px-3 transition-all hover:scale-[1.02] active:scale-[0.98] border-indigo-100 bg-indigo-50/30",
                            )}
                        >
                            <CalendarIcon className="size-3.5 text-indigo-600" />
                            <span className="text-[10px] font-bold text-indigo-700">
                                {language === 'ar' ? 'تحديد الشهر كاملاً' : 'Tout le mois'}
                            </span>
                        </GlassButton>
                    </div>

                    {/* Company Selection */}
                    <div className="flex items-center gap-2">
                        <Building2 className="size-4 text-slate-400" />
                        <span className="text-xs font-bold text-slate-600">
                            {t("company")}:
                        </span>
                        <div className="flex gap-2 flex-1">
                            <button
                                onClick={() => setSelectedCompany('ABDRAHIM')}
                                className={cn(
                                    "flex-1 h-8 rounded-lg text-xs font-bold transition-all",
                                    selectedCompany === 'ABDRAHIM'
                                        ? "bg-blue-600 text-white shadow-md"
                                        : "bg-white border border-slate-200 text-slate-600 hover:border-blue-300"
                                )}
                            >
                                ABDRAHIM
                            </button>
                            <button
                                onClick={() => setSelectedCompany('FEDAB')}
                                className={cn(
                                    "flex-1 h-8 rounded-lg text-xs font-bold transition-all",
                                    selectedCompany === 'FEDAB'
                                        ? "bg-blue-600 text-white shadow-md"
                                        : "bg-white border border-slate-200 text-slate-600 hover:border-blue-300"
                                )}
                            >
                                FEDAB
                            </button>
                        </div>
                    </div>
                </div>

                {/* Calendar - Only Days with Loads */}
                <div className="flex-1 p-5 overflow-y-auto max-h-[320px]">
                    <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-3">
                        {language === 'ar' ? 'الأيام المتاحة' : 'Available Days'}
                    </div>
                    <div className="grid grid-cols-5 gap-2.5">
                        {daysWithLoadsForCompany.length > 0 ? (
                            daysWithLoadsForCompany.map((day) => (
                                <button
                                    key={day.date}
                                    onClick={() => onToggleDate(day.date)}
                                    className={cn(
                                        "aspect-square rounded-lg flex flex-col items-center justify-center text-sm font-bold transition-all relative group border-2",
                                        selectedDates.includes(day.date)
                                            ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-200"
                                            : "text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50"
                                    )}
                                >
                                    {day.dayNumber}
                                    {!selectedDates.includes(day.date) && (
                                        <span className="absolute bottom-1.5 size-1 rounded-full bg-blue-400 group-hover:bg-blue-600 transition-colors" />
                                    )}
                                </button>
                            ))
                        ) : (
                            <div className="col-span-5 text-center py-8 text-slate-500">
                                <p className="text-sm font-medium">
                                    {language === 'ar'
                                        ? `لا توجد حمولات لشركة ${selectedCompany} في هذا الشهر`
                                        : `Aucune charge pour ${selectedCompany} ce mois-ci`
                                    }
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Export Button */}
                <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/30">
                    <div className="grid grid-cols-2 gap-2.5">
                        <GlassButton
                            onClick={onClose}
                            className="h-11 !rounded-xl font-bold text-slate-600"
                        >
                            {t("cancel")}
                        </GlassButton>
                        <GlassButton
                            onClick={() => onExportPDF(selectedCompany)}
                            className={cn(
                                "h-11 !rounded-xl font-bold text-rose-600 border-rose-200 hover:border-rose-400 hover:bg-rose-50/30 transition-all active:scale-[0.98]",
                                selectedDates.length === 0 && "opacity-50 cursor-not-allowed"
                            )}
                            disabled={selectedDates.length === 0}
                        >
                            <FileText className="size-4 mr-2" />
                            {language === 'ar' ? 'تصدير PDF' : 'Exporter PDF'} ({selectedDates.length})
                        </GlassButton>
                    </div>
                </div>
            </div>
        </div>
    )
}
