"use client"

import React, { useState, useMemo, useEffect } from "react"
import {
    X, UserPlus, Edit2, Trash2, Wallet, TrendingUp,
    AlertCircle, ArrowLeft, Phone, CreditCard,
    Calendar, User, CheckCircle2, XCircle, Clock,
    Search, UserCheck, UserX, Clock3, Truck, Banknote,
    CheckCheck, Hourglass, Coins, Briefcase, Plus, DollarSign
} from "lucide-react"
import { GlassButton } from "@/components/ui/glass-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/contexts/language-context"
import { useEmployees, Employee } from "@/hooks/use-employees"
import { PageProtection } from "@/components/page-protection"

interface EmployeesManagementProps {
    onBack: () => void
}

export function EmployeesManagement({ onBack }: EmployeesManagementProps) {
    const { language, t } = useLanguage()
    const {
        employees,
        isLoading,
        handleAddEmployee,
        handleUpdateEmployee,
        handleDeleteEmployee,
        toggleAttendance,
        addAdvance,
        updatePaymentStatus
    } = useEmployees(language)

    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null)
    const [showDialog, setShowDialog] = useState(false)
    const [showAdvanceDialog, setShowAdvanceDialog] = useState(false)
    const [showAttendancePanel, setShowAttendancePanel] = useState(false)
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)
    const [advanceAmount, setAdvanceAmount] = useState<string>("")

    const [formData, setFormData] = useState<Partial<Employee>>({
        fullName: "",
        nationalId: "",
        phone: "",
        position: "",
        salary: 0,
        paymentStatus: 'pending'
    })

    const selectedEmployee = useMemo(() =>
        employees.find(e => e.id === selectedEmployeeId) || null
        , [employees, selectedEmployeeId])

    // Dashboard Stats - MOVED TO TOP to avoid Hook order errors
    const stats = useMemo(() => {
        const todayStr = new Date().toISOString().split('T')[0]
        return {
            totalItems: employees.length,
            presentToday: employees.reduce((count, emp) => {
                const att = emp.attendance.find(a => a.date === todayStr)
                return count + (att?.status === 'present' ? 1 : 0)
            }, 0),
            totalSalaries: employees.reduce((sum, emp) => sum + (emp.salary || 0), 0),
            totalAdvances: employees.reduce((sum, emp) => sum + (emp.advance || 0), 0)
        }
    }, [employees])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (editingEmployee) {
            await handleUpdateEmployee(editingEmployee.id, formData)
        } else {
            await handleAddEmployee(formData)
        }
        handleCloseDialog()
    }

    const handleCloseDialog = () => {
        setShowDialog(false)
        setEditingEmployee(null)
        setFormData({
            fullName: "",
            nationalId: "",
            phone: "",
            position: "",
            salary: 0,
            paymentStatus: 'pending'
        })
    }

    const handleEdit = (employee: Employee) => {
        setEditingEmployee(employee)
        setFormData({
            fullName: employee.fullName,
            nationalId: employee.nationalId,
            phone: employee.phone,
            position: employee.position,
            salary: employee.salary,
            paymentStatus: employee.paymentStatus
        })
        setShowDialog(true)
    }

    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const [idToDelete, setIdToDelete] = useState<string | null>(null)

    const handleDeleteClick = (id: string) => {
        setIdToDelete(id)
        setDeleteConfirmOpen(true)
    }

    const handleConfirmDelete = async () => {
        if (idToDelete) {
            await handleDeleteEmployee(idToDelete)
            if (selectedEmployeeId === idToDelete) setSelectedEmployeeId(null)
            setDeleteConfirmOpen(false)
            setIdToDelete(null)
        }
    }

    const handleAdvanceSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const amount = parseFloat(advanceAmount)
        if (isNaN(amount) || amount <= 0) return

        if (selectedEmployeeId) {
            await addAdvance(selectedEmployeeId, amount)
        }
        setAdvanceAmount("")
        setShowAdvanceDialog(false)
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'paid': return <div className="size-2 rounded-full bg-emerald-500" />
            case 'pending': return <div className="size-2 rounded-full bg-rose-500" />
            case 'partial': return <div className="size-2 rounded-full bg-amber-500" />
            default: return null
        }
    }

    // Attendance Management Panel
    const renderAttendancePanel = () => {
        const todayStr = new Date().toISOString().split('T')[0]
        const displayDate = new Date().toLocaleDateString(language === 'ar' ? 'ar-MA' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

        return (
            <div className="space-y-8 animate-in fade-in duration-300" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setShowAttendancePanel(false)}
                            className="p-3 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 transition-all border border-slate-200 shadow-sm"
                        >
                            <ArrowLeft className={cn("size-5", language === 'ar' && "rotate-180")} />
                        </button>
                        <div>
                            <h1 className="text-xl font-black text-slate-900 tracking-tight">
                                {language === 'ar' ? 'تسجيل الحضور والغياب اليومي' : 'Pointage Quotidien'}
                            </h1>
                            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">
                                {displayDate}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {employees.map((emp) => {
                        const att = emp.attendance.find(a => a.date === todayStr)
                        const currentStatus = att?.status

                        return (
                            <div key={emp.id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:border-slate-300 transition-all group">
                                <div className="flex items-center gap-4 mb-8">
                                    <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 p-2.5">
                                        <img src="/icons/ouvrier.png" alt="worker" className="size-full object-contain" />
                                    </div>
                                    <div>
                                        <p className="font-black text-slate-900 text-base leading-none mb-1.5">{emp.fullName}</p>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{emp.position}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <button
                                        onClick={() => toggleAttendance(emp.id, 'present')}
                                        className={cn(
                                            "h-12 rounded-2xl flex items-center justify-center gap-2 transition-all font-black uppercase text-[11px] tracking-wider",
                                            currentStatus === 'present'
                                                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-50"
                                                : "bg-slate-50 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                                        )}
                                    >
                                        {language === 'ar' ? 'حاضر' : 'Présent'}
                                    </button>
                                    <button
                                        onClick={() => toggleAttendance(emp.id, 'absent')}
                                        className={cn(
                                            "h-12 rounded-2xl flex items-center justify-center gap-2 transition-all font-black uppercase text-[11px] tracking-wider",
                                            currentStatus === 'absent'
                                                ? "bg-rose-600 text-white shadow-lg shadow-rose-50"
                                                : "bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                        )}
                                    >
                                        {language === 'ar' ? 'غائب' : 'Absent'}
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        )
    }

    const renderEmployeeModal = () => {
        return (
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto border-none shadow-2xl p-6">
                    <DialogHeader className="pb-4">
                        <DialogTitle className="text-xl flex items-center gap-2 text-indigo-950">
                            <div className="p-2 bg-indigo-50 rounded-lg">
                                <UserPlus className="h-5 w-5 text-indigo-600" />
                            </div>
                            {editingEmployee ? (language === 'ar' ? 'تعديل بيانات الموظف' : 'Modifier Profile') : (language === 'ar' ? 'إضافة موظف جديد' : 'Nouveau Membre')}
                        </DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="grid gap-4 py-2">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="fullName" className="font-semibold text-slate-700 text-sm">
                                {language === 'ar' ? 'الاسم الكامل' : 'Nom Complet'}
                            </Label>
                            <Input
                                id="fullName"
                                required
                                value={formData.fullName}
                                onChange={(e) => setFormData(prev => ({ ...prev, fullName: e.target.value }))}
                                placeholder={language === 'ar' ? 'أدخل الاسم الكامل...' : 'Entrez le nom complet...'}
                                className="h-11 text-base font-medium border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all font-bold"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="nationalId" className="font-semibold text-slate-700 text-sm">
                                    {language === 'ar' ? 'رقم البطاقة الوطنية' : 'CIN'}
                                </Label>
                                <Input
                                    id="nationalId"
                                    required
                                    value={formData.nationalId}
                                    onChange={(e) => setFormData(prev => ({ ...prev, nationalId: e.target.value.toUpperCase() }))}
                                    placeholder="AB123456"
                                    className="h-11 text-base font-mono uppercase border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="phone" className="font-semibold text-slate-700 text-sm">
                                    {language === 'ar' ? 'رقم الهاتف' : 'Téléphone'}
                                </Label>
                                <Input
                                    id="phone"
                                    required
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                                    placeholder="0612345678"
                                    className="h-11 text-base border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="position" className="font-semibold text-slate-700 text-sm">
                                    {language === 'ar' ? 'المنصب / المهمة' : 'Poste / Métier'}
                                </Label>
                                <Input
                                    id="position"
                                    required
                                    value={formData.position}
                                    onChange={(e) => setFormData(prev => ({ ...prev, position: e.target.value }))}
                                    placeholder={language === 'ar' ? 'سائق، مشرف...' : 'Chauffeur, Superviseur...'}
                                    className="h-11 text-base border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all font-bold"
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="salary" className="font-semibold text-slate-700 text-sm">
                                    {language === 'ar' ? 'الراتب الشهري' : 'Salaire Mensuel'}
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="salary"
                                        required
                                        type="number"
                                        value={formData.salary || ''}
                                        onChange={(e) => setFormData(prev => ({ ...prev, salary: parseFloat(e.target.value) || 0 }))}
                                        placeholder="5000"
                                        className="h-11 pr-10 text-base font-black border-slate-200 bg-white text-indigo-600 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                                    />
                                    <span className="absolute right-3 top-3 text-sm text-slate-400 font-medium">DH</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between py-3 px-4 bg-slate-50 rounded-lg border border-slate-200 mt-2">
                            <Label className="font-semibold text-slate-700 text-sm">{language === 'ar' ? 'الحالة المالية' : 'Statut Financier'}</Label>
                            <select
                                value={formData.paymentStatus}
                                onChange={(e) => setFormData(prev => ({ ...prev, paymentStatus: e.target.value as any }))}
                                className="h-10 w-36 text-sm border-none bg-white shadow-sm rounded-md px-2 font-bold cursor-pointer outline-none focus:ring-2 focus:ring-blue-100"
                            >
                                <option value="pending">{language === 'ar' ? 'معلق' : 'En attente'}</option>
                                <option value="partial">{language === 'ar' ? 'جزئي' : 'Partiel'}</option>
                                <option value="paid">{language === 'ar' ? 'مدفوع' : 'Payé'}</option>
                            </select>
                        </div>

                        <DialogFooter className="flex gap-2 sm:gap-2 pt-4">
                            <GlassButton type="button" onClick={handleCloseDialog} size="sm" className="w-full sm:w-auto opacity-70 hover:opacity-100 h-10 text-xs">
                                {language === 'ar' ? 'إلغاء' : 'Annuler'}
                            </GlassButton>
                            <GlassButton type="submit" size="sm" className="w-full sm:w-auto font-bold text-blue-700 border-blue-200 h-10 text-xs">
                                {editingEmployee ? (language === 'ar' ? 'حفظ التعديلات' : 'Sauver') : (language === 'ar' ? 'إضافة الموظف' : 'Ajouter')}
                            </GlassButton>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        )
    }

    if (showAttendancePanel) return renderAttendancePanel()

    if (selectedEmployee) {
        const netToPay = selectedEmployee.salary - (selectedEmployee.advance || 0)

        return (
            <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                {/* Delete Confirmation for Profile */}
                <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                    <DialogContent className="sm:max-w-[400px]">
                        <DialogHeader>
                            <DialogTitle>{language === 'ar' ? 'تأكيد الحذف' : 'Confirmation de suppression'}</DialogTitle>
                            <DialogDescription>
                                {language === 'ar' ? 'هل أنت متأكد من رغبتك في حذف هذا الموظف؟ لا يمكن التراجع عن هذا الإجراء.' : 'Êtes-vous sûr de vouloir supprimer cet employé ? Cette action est irréversible.'}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="flex gap-2 pt-4">
                            <GlassButton onClick={() => setDeleteConfirmOpen(false)} className="flex-1 bg-slate-100 text-slate-600 border-slate-200">
                                {language === 'ar' ? 'إلغاء' : 'Annuler'}
                            </GlassButton>
                            <GlassButton onClick={handleConfirmDelete} className="flex-1 bg-red-600 text-white border-none hover:bg-red-700 shadow-none">
                                {language === 'ar' ? 'حذف نهائي' : 'Supprimer'}
                            </GlassButton>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => setSelectedEmployeeId(null)}
                                className="p-3 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 transition-all border border-slate-200 shadow-sm"
                            >
                                <ArrowLeft className={cn("size-5", language === 'ar' && "rotate-180")} />
                            </button>
                            <div>
                                <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none mb-1">
                                    {selectedEmployee.fullName}
                                </h1>
                                <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">{selectedEmployee.position}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <GlassButton onClick={() => handleEdit(selectedEmployee)} className="!p-3 !min-w-0 !h-auto !rounded-xl">
                                <Edit2 className="size-5 text-indigo-600" />
                            </GlassButton>
                            <GlassButton onClick={() => handleDeleteClick(selectedEmployee.id)} className="!p-3 !min-w-0 !h-auto !rounded-xl bg-rose-50 border-rose-100">
                                <Trash2 className="size-5 text-rose-600" />
                            </GlassButton>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    {/* Left Side: Personal Info (2/5) - Gray with Darker Separators */}
                    <div className="lg:col-span-2 bg-slate-100/40 border border-slate-200 rounded-3xl p-8 shadow-sm space-y-7 font-sans">
                        <h3 className="font-black text-slate-900 flex items-center gap-3 border-b-2 border-slate-200 pb-5 text-base">
                            <img src="/icons/ouvrier.png" alt="user" className="size-6 object-contain" />
                            {language === 'ar' ? 'المعلومات الشخصية' : 'Informations Personnelles'}
                        </h3>
                        <div className="space-y-5">
                            <div className="flex justify-between items-center pb-4 border-b border-slate-300/40 last:border-0">
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{language === 'ar' ? 'الاسم بالكامل' : 'Nom Complet'}</p>
                                    <p className="font-bold text-slate-900 text-base">{selectedEmployee.fullName}</p>
                                </div>
                                <div className="p-2 bg-white rounded-lg border border-slate-100"><img src="/icons/ouvrier.png" alt="icon" className="size-4 object-contain opacity-60" /></div>
                            </div>
                            <div className="flex justify-between items-center pb-4 border-b border-slate-300/40 last:border-0">
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{language === 'ar' ? 'رقم البطاقة الوطنية' : 'N° CIN'}</p>
                                    <p className="font-bold text-slate-900 flex items-center gap-2 text-base font-mono uppercase">{selectedEmployee.nationalId}</p>
                                </div>
                                <div className="p-2 bg-white rounded-lg border border-slate-100"><CreditCard className="size-4 text-slate-300" /></div>
                            </div>
                            <div className="flex justify-between items-center pb-4 border-b border-slate-300/40 last:border-0">
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{language === 'ar' ? 'المنصب / المهمة' : 'Poste / Métier'}</p>
                                    <p className="font-bold text-slate-900 text-base">{selectedEmployee.position}</p>
                                </div>
                                <div className="p-2 bg-white rounded-lg border border-slate-100"><Briefcase className="size-4 text-slate-300" /></div>
                            </div>
                            <div className="flex justify-between items-center pb-4 border-b border-slate-300/40 last:border-0">
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{language === 'ar' ? 'الراتب الأساسي' : 'Salaire de Base'}</p>
                                    <p className="font-black text-indigo-600 text-xl">{selectedEmployee.salary.toLocaleString()} <span className="text-xs font-bold text-slate-400">DH</span></p>
                                </div>
                                <div className="p-2 bg-indigo-50 rounded-lg border border-indigo-100"><Banknote className="size-5 text-indigo-400" /></div>
                            </div>
                            <div className="flex justify-between items-center">
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{language === 'ar' ? 'رقم الهاتف' : 'N° Téléphone'}</p>
                                    <p className="font-bold text-slate-900 text-base font-mono">{selectedEmployee.phone}</p>
                                </div>
                                <div className="p-2 bg-white rounded-lg border border-slate-100"><Phone className="size-4 text-slate-300" /></div>
                            </div>
                        </div>
                    </div>

                    {/* Right Side: Financial Summary - Compacted */}
                    <div className="lg:col-span-3 bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-6 font-sans">
                        <div className="flex items-center justify-between border-b border-slate-50 pb-5">
                            <h3 className="font-black text-slate-900 flex items-center gap-3 text-base">
                                <TrendingUp className="size-5 text-emerald-600" />
                                {language === 'ar' ? 'كشف الحساب والمردودية' : 'Bilan de Compte & Activité'}
                            </h3>
                            <div className="flex items-center gap-2">
                                <Clock className="size-4 text-slate-300" />
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-tight">
                                    {new Date().toLocaleDateString(language === 'ar' ? 'ar-MA' : 'fr-FR', { month: 'long', year: 'numeric' })}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Stats Column */}
                            <div className="space-y-4">
                                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between">
                                    <div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase mb-0.5">{language === 'ar' ? 'أيام الحضور' : 'Jours Travaillés'}</p>
                                        <p className="text-2xl font-black text-slate-900">{selectedEmployee.workDays} <span className="text-xs text-slate-400">Jrs</span></p>
                                    </div>
                                    <CheckCircle2 className="size-5 text-emerald-500" />
                                </div>

                                <div className="p-4 bg-rose-50/40 rounded-2xl border border-rose-100 flex items-center justify-between">
                                    <div>
                                        <p className="text-[10px] font-black text-rose-500/80 uppercase mb-0.5">{language === 'ar' ? 'إجمالي السلفات' : 'Total Avances'}</p>
                                        <p className="text-2xl font-black text-rose-600">{selectedEmployee.advance.toLocaleString()} <span className="text-xs">DH</span></p>
                                    </div>
                                    <Wallet className="size-5 text-rose-500" />
                                </div>

                                <GlassButton
                                    onClick={() => setShowAdvanceDialog(true)}
                                    className="w-full !rounded-xl !h-11 shadow-sm border-rose-100 hover:bg-rose-50 transition-all font-black text-[10px] uppercase text-rose-600"
                                >
                                    <Wallet className="size-3.5 mr-2" />
                                    {language === 'ar' ? 'منح تسبيق جديد' : 'Grant Advance'}
                                </GlassButton>
                            </div>

                            {/* Net to Pay - More Compact & No Empty Space */}
                            <div className="bg-emerald-600 rounded-2xl p-6 text-white shadow-lg shadow-emerald-50 flex flex-col justify-center relative overflow-hidden h-full min-h-[160px]">
                                <div className="absolute top-0 right-0 p-3 opacity-20">
                                    <Banknote className="size-16 rotate-12" />
                                </div>
                                <div className="relative z-10">
                                    <p className="text-[10px] font-black uppercase opacity-90 mb-1 tracking-widest">{language === 'ar' ? 'المبلغ الصافي المستحق' : 'Reste à Payer'}</p>
                                    <p className="text-4xl font-black leading-tight">{netToPay.toLocaleString()} <span className="text-base uppercase">DH</span></p>
                                    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/20">
                                        <CheckCheck className="size-4 opacity-90" />
                                        <span className="text-[9px] font-black uppercase tracking-wider opacity-90">{language === 'ar' ? 'جاهز للأداء المالي' : 'Transaction Prête'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Status Bar */}
                        <div className="bg-slate-50/60 p-5 rounded-2xl border border-slate-100 space-y-4">
                            <div className="flex items-center gap-2 px-1">
                                <AlertCircle className="size-3.5 text-slate-400" />
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{language === 'ar' ? 'إدارة وضعية الدفع' : 'Gestion du Paiement'}</p>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <button
                                    onClick={() => updatePaymentStatus(selectedEmployee.id, 'paid')}
                                    className={cn(
                                        "flex flex-col items-center justify-center gap-1.5 h-14 rounded-xl border transition-all font-black text-[9px] uppercase",
                                        selectedEmployee.paymentStatus === 'paid' ? "bg-white border-emerald-300 text-emerald-600 shadow-sm ring-2 ring-emerald-50" : "bg-transparent border-slate-200 text-slate-400 hover:bg-white hover:text-slate-600"
                                    )}
                                >
                                    <Coins className="size-4" />
                                    {language === 'ar' ? 'مدفوع' : 'Payé'}
                                </button>
                                <button
                                    onClick={() => updatePaymentStatus(selectedEmployee.id, 'partial')}
                                    className={cn(
                                        "flex flex-col items-center justify-center gap-1.5 h-14 rounded-xl border transition-all font-black text-[9px] uppercase",
                                        selectedEmployee.paymentStatus === 'partial' ? "bg-white border-amber-300 text-amber-600 shadow-sm ring-2 ring-amber-50" : "bg-transparent border-slate-200 text-slate-400 hover:bg-white hover:text-slate-600"
                                    )}
                                >
                                    <TrendingUp className="size-4" />
                                    {language === 'ar' ? 'جزئي' : 'Partiel'}
                                </button>
                                <button
                                    onClick={() => updatePaymentStatus(selectedEmployee.id, 'pending')}
                                    className={cn(
                                        "flex flex-col items-center justify-center gap-1.5 h-14 rounded-xl border transition-all font-black text-[9px] uppercase",
                                        selectedEmployee.paymentStatus === 'pending' ? "bg-white border-rose-300 text-rose-600 shadow-sm ring-2 ring-rose-50" : "bg-transparent border-slate-200 text-slate-400 hover:bg-white hover:text-slate-600"
                                    )}
                                >
                                    <Hourglass className="size-4" />
                                    {language === 'ar' ? 'معلق' : 'Attente'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {showAdvanceDialog && (
                    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowAdvanceDialog(false)} />
                        <div className="relative w-full max-w-sm bg-white rounded-[2rem] p-8 shadow-2xl animate-in zoom-in-95 duration-200 border border-slate-100">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><Wallet className="size-6" /></div>
                                <h3 className="text-lg font-black text-slate-900">{language === 'ar' ? 'تسجيل سلفة' : 'Avance Cash'}</h3>
                            </div>
                            <form onSubmit={handleAdvanceSubmit} className="space-y-6">
                                <Input autoFocus required type="number" value={advanceAmount} onChange={(e) => setAdvanceAmount(e.target.value)} className="h-14 rounded-2xl text-2xl font-black text-center text-indigo-600 border-slate-200 bg-slate-50" placeholder="0.00" />
                                <div className="flex gap-3">
                                    <GlassButton type="button" onClick={() => setShowAdvanceDialog(false)} className="flex-1 !h-12 !rounded-xl">{language === 'ar' ? 'إلغاء' : 'Annuler'}</GlassButton>
                                    <GlassButton type="submit" variant="success" className="flex-1 !h-12 !rounded-xl">{language === 'ar' ? 'تأكيد' : 'Confirm'}</GlassButton>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
                {renderEmployeeModal()}
            </div>
        )
    }


    return (
        <PageProtection pageKey="employees">
            <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                {/* Delete Confirmation Dialog */}
                <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                    <DialogContent className="sm:max-w-[400px]">
                        <DialogHeader>
                            <DialogTitle>{language === 'ar' ? 'تأكيد الحذف' : 'Confirmation de suppression'}</DialogTitle>
                            <DialogDescription>
                                {language === 'ar' ? 'هل أنت متأكد من رغبتك في حذف هذا الموظف؟ لا يمكن التراجع عن هذا الإجراء.' : 'Êtes-vous sûr de vouloir supprimer cet employé ? Cette action est irréversible.'}
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="flex gap-2 pt-4">
                            <GlassButton onClick={() => setDeleteConfirmOpen(false)} className="flex-1 bg-slate-100 text-slate-600 border-slate-200">
                                {language === 'ar' ? 'إلغاء' : 'Annuler'}
                            </GlassButton>
                            <GlassButton onClick={handleConfirmDelete} className="flex-1 bg-red-600 text-white border-none hover:bg-red-700 shadow-none">
                                {language === 'ar' ? 'حذف نهائي' : 'Supprimer'}
                            </GlassButton>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50 rounded-full -mr-32 -mt-32 opacity-40" />
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={onBack}
                                className="p-3.5 bg-white text-slate-600 rounded-2xl hover:bg-slate-50 transition-all border border-slate-200 shadow-sm group"
                            >
                                <ArrowLeft className={cn("size-5 group-hover:-translate-x-0.5 transition-transform", language === 'ar' && "rotate-180 group-hover:translate-x-0.5")} />
                            </button>
                            <div>
                                <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-2">
                                    {language === 'ar' ? 'إدارة فريق العمل' : 'Gestion d\'Équipe'}
                                </h1>
                                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                                    <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                    {language === 'ar' ? `${employees.length} موظفاً ناشطاً` : `${employees.length} Membres Actifs`}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <GlassButton
                                onClick={() => setShowAttendancePanel(true)}
                                className="!rounded-2xl !h-auto py-3.5 px-6 text-indigo-700 bg-indigo-50/50 border-indigo-100 shadow-none"
                            >
                                <UserCheck className="size-4 mr-2" />
                                <span className="font-bold text-sm">{language === 'ar' ? 'تسجيل الحضور' : 'Pointage'}</span>
                            </GlassButton>
                            <GlassButton
                                onClick={() => setShowDialog(true)}
                                className="!rounded-2xl !h-auto py-3.5 px-8 bg-slate-900 border-none text-white hover:bg-black shadow-lg shadow-slate-200"
                            >
                                <Plus className="size-4 mr-2" />
                                <span className="font-bold text-sm">{language === 'ar' ? 'إضافة موظف' : 'Nouveau'}</span>
                            </GlassButton>
                        </div>
                    </div>
                </div>

                {/* Dashboard Stats - 4 Premium Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 rounded-full -mr-12 -mt-12 opacity-50" />
                        <div className="relative z-10 space-y-3">
                            <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-600 border border-slate-100">
                                <Briefcase className="size-5" />
                            </div>
                            <div className="space-y-0.5">
                                <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider font-sans">
                                    {language === 'ar' ? 'إجمالي الفريق' : 'Total Équipe'}
                                </p>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-black text-slate-900 tabular-nums lowercase tracking-tighter">
                                        {stats.totalItems}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                        {language === 'ar' ? 'موظف' : 'Pers.'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-full -mr-12 -mt-12 opacity-50" />
                        <div className="relative z-10 space-y-3">
                            <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 border border-emerald-100">
                                <UserCheck className="size-5" />
                            </div>
                            <div className="space-y-0.5">
                                <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider font-sans">
                                    {language === 'ar' ? 'حاضر اليوم' : 'Présents Aujourd\'hui'}
                                </p>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-3xl font-black text-slate-900 tabular-nums tracking-tighter">
                                        {stats.presentToday}
                                    </span>
                                    <div className="flex flex-col -space-y-1">
                                        <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-tighter font-mono">
                                            {Math.round((stats.presentToday / (stats.totalItems || 1)) * 100)}%
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-full -mr-12 -mt-12 opacity-50" />
                        <div className="relative z-10 space-y-3">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 border border-indigo-100">
                                <DollarSign className="size-5" />
                            </div>
                            <div className="space-y-0.5">
                                <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider font-sans">
                                    {language === 'ar' ? 'كتلة الأجور' : 'Masse Salariale'}
                                </p>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-2xl font-black text-slate-900 tabular-nums tracking-tighter">
                                        {stats.totalSalaries.toLocaleString()}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">DH</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-rose-50 rounded-full -mr-12 -mt-12 opacity-50" />
                        <div className="relative z-10 space-y-3">
                            <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600 border border-rose-100">
                                <Wallet className="size-5" />
                            </div>
                            <div className="space-y-0.5">
                                <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider font-sans">
                                    {language === 'ar' ? 'إجمالي السلفات' : 'Total Avances'}
                                </p>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-2xl font-black text-slate-900 tabular-nums tracking-tighter">
                                        {stats.totalAdvances.toLocaleString()}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">DH</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-10 shadow-sm min-h-[400px]">
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-8 gap-y-12">
                        {employees.map((emp) => (
                            <button
                                key={emp.id}
                                onClick={() => setSelectedEmployeeId(emp.id)}
                                className="flex flex-col items-center transition-all duration-300"
                            >
                                <div className="relative mb-6">
                                    <div className="w-24 h-24 bg-slate-50 rounded-[2.5rem] flex items-center justify-center border border-slate-100 transition-all p-5 overflow-hidden">
                                        <img
                                            src="/icons/ouvrier.png"
                                            alt="emp"
                                            className="w-full h-full object-contain filter drop-shadow-md transition-transform duration-500"
                                        />
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 size-7 rounded-2xl border-2 border-white shadow-md flex items-center justify-center bg-white transition-transform">
                                        {getStatusIcon(emp.paymentStatus)}
                                    </div>
                                </div>
                                <div className="text-center space-y-1">
                                    <h3 className="font-extrabold text-slate-800 text-sm leading-tight transition-colors">
                                        {emp.fullName}
                                    </h3>
                                    <p className="text-[9px] font-black text-slate-400 opacity-60 uppercase tracking-[0.2em]">
                                        {emp.position}
                                    </p>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {renderEmployeeModal()}
            </div>
        </PageProtection>
    )
}
