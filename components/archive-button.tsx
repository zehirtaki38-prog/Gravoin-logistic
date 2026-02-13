"use client"

import { useState } from "react"
import { GlassButton } from "@/components/ui/glass-button"
import { useLanguage } from "@/contexts/language-context"
import { Archive, AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import { archiveMonthLoads, autoArchivePreviousMonth } from "@/lib/archive-manager"
import { notifications } from "@/lib/notifications"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

interface ArchiveButtonProps {
    onArchiveComplete?: () => void
}

export function ArchiveButton({ onArchiveComplete }: ArchiveButtonProps) {
    const { language } = useLanguage()
    const [isOpen, setIsOpen] = useState(false)
    const [isArchiving, setIsArchiving] = useState(false)
    const [selectedMonth, setSelectedMonth] = useState<number | null>(null)
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear())

    const months = [
        { value: 1, labelAr: 'يناير', labelFr: 'Janvier' },
        { value: 2, labelAr: 'فبراير', labelFr: 'Février' },
        { value: 3, labelAr: 'مارس', labelFr: 'Mars' },
        { value: 4, labelAr: 'أبريل', labelFr: 'Avril' },
        { value: 5, labelAr: 'مايو', labelFr: 'Mai' },
        { value: 6, labelAr: 'يونيو', labelFr: 'Juin' },
        { value: 7, labelAr: 'يوليو', labelFr: 'Juillet' },
        { value: 8, labelAr: 'أغسطس', labelFr: 'Août' },
        { value: 9, labelAr: 'سبتمبر', labelFr: 'Septembre' },
        { value: 10, labelAr: 'أكتوبر', labelFr: 'Octobre' },
        { value: 11, labelAr: 'نوفمبر', labelFr: 'Novembre' },
        { value: 12, labelAr: 'ديسمبر', labelFr: 'Décembre' },
    ]

    const handleArchivePreviousMonth = async () => {
        setIsArchiving(true)
        try {
            const result = await autoArchivePreviousMonth()
            if (result.success) {
                notifications.success(result.message)
                setIsOpen(false)
                onArchiveComplete?.()
            } else {
                notifications.error(result.message)
            }
        } catch (error) {
            notifications.error(language === 'ar' ? 'حدث خطأ أثناء الأرشفة' : 'Erreur lors de l\'archivage')
        } finally {
            setIsArchiving(false)
        }
    }

    const handleArchiveSpecificMonth = async () => {
        if (!selectedMonth) {
            notifications.error(language === 'ar' ? 'الرجاء اختيار شهر' : 'Veuillez sélectionner un mois')
            return
        }

        setIsArchiving(true)
        try {
            const result = await archiveMonthLoads(selectedMonth, selectedYear)
            if (result.success) {
                notifications.success(result.message)
                setIsOpen(false)
                setSelectedMonth(null)
                onArchiveComplete?.()
            } else {
                notifications.error(result.message)
            }
        } catch (error) {
            notifications.error(language === 'ar' ? 'حدث خطأ أثناء الأرشفة' : 'Erreur lors de l\'archivage')
        } finally {
            setIsArchiving(false)
        }
    }

    return (
        <>
            <GlassButton
                onClick={() => setIsOpen(true)}
                className="gap-2"
            >
                <Archive className="size-4" />
                <span>{language === 'ar' ? 'أرشفة الحمولات' : 'Archiver les charges'}</span>
            </GlassButton>

            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Archive className="size-5 text-indigo-600" />
                            {language === 'ar' ? 'أرشفة الحمولات الشهرية' : 'Archiver les charges mensuelles'}
                        </DialogTitle>
                        <DialogDescription>
                            {language === 'ar'
                                ? 'اختر طريقة الأرشفة المناسبة'
                                : 'Choisissez la méthode d\'archivage appropriée'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        {/* Auto Archive Previous Month */}
                        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-4 border border-indigo-100">
                            <div className="flex items-start gap-3 mb-3">
                                <CheckCircle2 className="size-5 text-indigo-600 mt-0.5" />
                                <div className="flex-1">
                                    <h4 className="font-bold text-slate-900 mb-1">
                                        {language === 'ar' ? 'أرشفة الشهر السابق تلقائياً' : 'Archivage automatique du mois précédent'}
                                    </h4>
                                    <p className="text-sm text-slate-600">
                                        {language === 'ar'
                                            ? 'سيتم أرشفة جميع حمولات الشهر الماضي وتفريغ صفحة الحمولات'
                                            : 'Toutes les charges du mois dernier seront archivées et la page sera vidée'}
                                    </p>
                                </div>
                            </div>
                            <GlassButton
                                onClick={handleArchivePreviousMonth}
                                disabled={isArchiving}
                                className="w-full"
                            >
                                {isArchiving ? (
                                    <>
                                        <Loader2 className="size-4 animate-spin" />
                                        <span>{language === 'ar' ? 'جاري الأرشفة...' : 'Archivage en cours...'}</span>
                                    </>
                                ) : (
                                    <>
                                        <Archive className="size-4" />
                                        <span>{language === 'ar' ? 'أرشفة الشهر السابق' : 'Archiver le mois précédent'}</span>
                                    </>
                                )}
                            </GlassButton>
                        </div>

                        {/* Manual Archive Specific Month */}
                        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-4 border border-amber-100">
                            <div className="flex items-start gap-3 mb-3">
                                <AlertCircle className="size-5 text-amber-600 mt-0.5" />
                                <div className="flex-1">
                                    <h4 className="font-bold text-slate-900 mb-1">
                                        {language === 'ar' ? 'أرشفة شهر محدد' : 'Archiver un mois spécifique'}
                                    </h4>
                                    <p className="text-sm text-slate-600">
                                        {language === 'ar'
                                            ? 'اختر شهراً وسنة محددين للأرشفة'
                                            : 'Sélectionnez un mois et une année spécifiques'}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        {language === 'ar' ? 'السنة' : 'Année'}
                                    </label>
                                    <select
                                        value={selectedYear}
                                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    >
                                        {[2024, 2025, 2026, 2027].map(year => (
                                            <option key={year} value={year}>{year}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-2">
                                        {language === 'ar' ? 'الشهر' : 'Mois'}
                                    </label>
                                    <select
                                        value={selectedMonth || ''}
                                        onChange={(e) => setSelectedMonth(Number(e.target.value))}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    >
                                        <option value="">
                                            {language === 'ar' ? 'اختر شهراً' : 'Sélectionner un mois'}
                                        </option>
                                        {months.map(month => (
                                            <option key={month.value} value={month.value}>
                                                {language === 'ar' ? month.labelAr : month.labelFr}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <GlassButton
                                    onClick={handleArchiveSpecificMonth}
                                    disabled={isArchiving || !selectedMonth}
                                    className="w-full"
                                >
                                    {isArchiving ? (
                                        <>
                                            <Loader2 className="size-4 animate-spin" />
                                            <span>{language === 'ar' ? 'جاري الأرشفة...' : 'Archivage en cours...'}</span>
                                        </>
                                    ) : (
                                        <>
                                            <Archive className="size-4" />
                                            <span>{language === 'ar' ? 'أرشفة الشهر المحدد' : 'Archiver ce mois'}</span>
                                        </>
                                    )}
                                </GlassButton>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    )
}
