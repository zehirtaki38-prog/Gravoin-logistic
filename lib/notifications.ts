import { toast } from 'sonner'

export const notifications = {
    success: (message: string) => {
        toast.success(message, {
            duration: 3000,
            position: 'top-right',
        })
    },

    error: (message: string) => {
        toast.error(message, {
            duration: 4000,
            position: 'top-right',
        })
    },

    warning: (message: string) => {
        toast.warning(message, {
            duration: 3500,
            position: 'top-right',
        })
    },

    info: (message: string) => {
        toast.info(message, {
            duration: 3000,
            position: 'top-right',
        })
    },

    // Specific notifications
    lowProductivity: (percentage: number) => {
        toast.warning(`⚠️ انخفاض الإنتاج بنسبة ${percentage.toFixed(1)}% مقارنة بالأمس!`, {
            duration: 5000,
            position: 'top-right',
        })
    },

    highProductivity: (percentage: number) => {
        toast.success(`🎉 زيادة الإنتاج بنسبة ${percentage.toFixed(1)}% مقارنة بالأمس!`, {
            duration: 4000,
            position: 'top-right',
        })
    },

    newLoad: (truckNumber: string) => {
        toast.success(`✅ تم تسجيل حمولة جديدة للشاحنة ${truckNumber}`, {
            duration: 3000,
            position: 'top-right',
        })
    },

    dataExported: (format: string) => {
        toast.success(`📥 تم تصدير البيانات بصيغة ${format} بنجاح`, {
            duration: 3000,
            position: 'top-right',
        })
    },

    dataRefreshed: () => {
        toast.success('🔄 تم تحديث البيانات', {
            duration: 2000,
            position: 'top-right',
        })
    }
}
