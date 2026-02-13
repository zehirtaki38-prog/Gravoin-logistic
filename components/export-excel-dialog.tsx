"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Download, FileSpreadsheet, Loader2 } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import { supabase } from "@/lib/supabase"
import * as XLSX from 'xlsx'
import { notifications } from "@/lib/notifications"
import { format } from "date-fns"

interface ExportExcelDialogProps {
    trigger?: React.ReactNode
}

export function ExportExcelDialog({ trigger }: ExportExcelDialogProps) {
    const { t } = useLanguage()
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)

    const exportToExcel = async (period: 'today' | 'week' | 'month' | 'all') => {
        setLoading(true)

        try {
            let query = supabase.from('loads').select('*').order('date', { ascending: false })

            const today = new Date().toISOString().split('T')[0]

            if (period === 'today') {
                query = query.eq('date', today)
            } else if (period === 'week') {
                const weekAgo = new Date()
                weekAgo.setDate(weekAgo.getDate() - 7)
                query = query.gte('date', weekAgo.toISOString().split('T')[0])
            } else if (period === 'month') {
                const monthAgo = new Date()
                monthAgo.setMonth(monthAgo.getMonth() - 1)
                query = query.gte('date', monthAgo.toISOString().split('T')[0])
            }

            const { data, error } = await query

            if (error) throw error

            if (!data || data.length === 0) {
                notifications.warning(t("noResults") || 'Aucune donnée à exporter')
                setLoading(false)
                return
            }

            // Prepare data for Excel
            const excelData = data.map((load, index) => ({
                '#': index + 1,
                [t("truck")]: load.truck,
                [t("driver")]: load.driver,
                [t("type")]: load.type,
                [t("volume")]: load.volume,
                [t("date")]: load.date,
                [t("time")]: load.time,
                'Notes': load.notes || '-'
            }))

            // Create workbook
            const ws = XLSX.utils.json_to_sheet(excelData)
            const wb = XLSX.utils.book_new()
            XLSX.utils.book_append_sheet(wb, ws, t("loads") || 'Charges')

            // Auto-size columns
            const maxWidth = 20
            const wscols = [
                { wch: 5 },  // #
                { wch: 15 }, // رقم الشاحنة
                { wch: 20 }, // السائق
                { wch: 15 }, // نوع المادة
                { wch: 12 }, // الحجم
                { wch: 12 }, // التاريخ
                { wch: 10 }, // الوقت
                { wch: 30 }, // ملاحظات
            ]
            ws['!cols'] = wscols

            // Generate filename
            const periodName = period === 'today' ? (t("today") || 'today') :
                period === 'week' ? (t("thisWeek") || 'week') :
                    period === 'month' ? (t("thisMonth") || 'month') : (t("all") || 'all')
            const filename = `${t("loads")}_${periodName}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`

            // Download
            XLSX.writeFile(wb, filename)

            notifications.dataExported('Excel')
            setOpen(false)
        } catch (error) {
            console.error('Export error:', error)
            notifications.error(t("errorOccurred") || 'Erreur lors de l’exportation')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline" size="sm">
                        <FileSpreadsheet className="h-4 w-4 mr-2" />
                        Excel
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileSpreadsheet className="h-5 w-5" />
                        {t("export")} Excel
                    </DialogTitle>
                    <DialogDescription>
                        {t("selectPeriod") || "Choisir la période"}
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-3 py-4">
                    <Button
                        onClick={() => exportToExcel('today')}
                        disabled={loading}
                        className="w-full justify-start"
                        variant="outline"
                    >
                        {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                        {t("today")}
                    </Button>

                    <Button
                        onClick={() => exportToExcel('week')}
                        disabled={loading}
                        className="w-full justify-start"
                        variant="outline"
                    >
                        {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                        {t("thisWeek")}
                    </Button>

                    <Button
                        onClick={() => exportToExcel('month')}
                        disabled={loading}
                        className="w-full justify-start"
                        variant="outline"
                    >
                        {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                        {t("thisMonth")}
                    </Button>

                    <Button
                        onClick={() => exportToExcel('all')}
                        disabled={loading}
                        className="w-full justify-start"
                        variant="outline"
                    >
                        {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}
                        {t("all") || "Toutes les données"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
