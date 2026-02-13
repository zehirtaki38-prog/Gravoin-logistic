"use client"

import React, { useState, useEffect, useMemo } from "react"
import { GlassButton } from "@/components/ui/glass-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Plus,
    Pencil,
    Trash2,
    Wrench,
    DollarSign,
    Store,
    Truck,
    X,
    Save,
    ArrowLeft,
    TrendingUp,
    CalendarDays
} from "lucide-react"
import { notifications } from "@/lib/notifications"
import { db, EquipmentItem } from "@/lib/db"
import { useLanguage } from "@/contexts/language-context"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

interface EquipmentManagementProps {
    onBack: () => void
}

export function EquipmentManagement({ onBack }: EquipmentManagementProps) {
    const { language } = useLanguage()
    const [items, setItems] = useState<EquipmentItem[]>([])
    const [isLoading, setIsLoading] = useState(true)

    // Form State
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [editingItem, setEditingItem] = useState<EquipmentItem | null>(null)
    const [formData, setFormData] = useState({
        name: "",
        price: "",
        supplier: "",
        machine: "",
        date: new Date().toISOString().split('T')[0],
        notes: ""
    })

    // Delete Confirmation states
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const [itemToDelete, setItemToDelete] = useState<number | null>(null)

    // Fetch Data
    const refreshData = async () => {
        try {
            const data = await db.equipment.orderBy('date').reverse().toArray();
            setItems(data);
        } catch (e) {
            console.error("Failed to load equipment", e);
        } finally {
            setIsLoading(false);
        }
    }

    useEffect(() => { refreshData() }, [])

    // Stats Calculations
    const totalSpent = useMemo(() => items.reduce((sum, item) => sum + (item.price || 0), 0), [items])

    const monthlySpent = useMemo(() => {
        const now = new Date()
        const currentMonth = now.getMonth()
        const currentYear = now.getFullYear()

        return items.reduce((sum, item) => {
            const itemDate = new Date(item.date)
            if (itemDate.getMonth() === currentMonth && itemDate.getFullYear() === currentYear) {
                return sum + (item.price || 0)
            }
            return sum
        }, 0)
    }, [items])

    const topMachine = useMemo(() => {
        if (items.length === 0) return { name: "---", total: 0 }

        const machineTotals: Record<string, number> = {}
        items.forEach(item => {
            if (item.machine) {
                machineTotals[item.machine] = (machineTotals[item.machine] || 0) + (item.price || 0)
            }
        })

        let top = { name: "---", total: 0 }
        Object.entries(machineTotals).forEach(([name, total]) => {
            if (total > top.total) {
                top = { name, total }
            }
        })
        return top
    }, [items])

    // Actions
    const handleSubmit = async () => {
        if (!formData.name || !formData.price) {
            notifications.error(language === 'ar' ? 'الاسم والثمن مطلوبان' : "Le nom et le prix sont requis");
            return;
        }

        try {
            const payload = {
                name: formData.name,
                price: parseFloat(formData.price),
                supplier: formData.supplier,
                machine: formData.machine,
                date: formData.date,
                notes: formData.notes,
                synced: false,
                created_at: new Date().toISOString()
            };

            if (editingItem && editingItem.id) {
                await db.equipment.update(editingItem.id, payload);
                notifications.success(language === 'ar' ? 'تم التعديل بنجاح' : "Modifié avec succès");
            } else {
                await db.equipment.add(payload);
                notifications.success(language === 'ar' ? 'تمت الإضافة بنجاح' : "Ajouté avec succès");
            }

            setIsDialogOpen(false);
            setEditingItem(null);
            setFormData({ name: "", price: "", supplier: "", machine: "", date: new Date().toISOString().split('T')[0], notes: "" });
            refreshData();
        } catch (e) {
            console.error(e);
            notifications.error(language === 'ar' ? 'حدث خطأ ما' : "Une erreur s'est produite");
        }
    }

    const handleDeleteClick = (id: number) => {
        setItemToDelete(id)
        setDeleteConfirmOpen(true)
    }

    const handleConfirmDelete = async () => {
        if (itemToDelete === null) return
        try {
            await db.equipment.delete(itemToDelete)
            notifications.success(language === 'ar' ? 'تم الحذف' : 'Supprimé avec succès')
            refreshData()
        } catch (e) {
            notifications.error(language === 'ar' ? 'خطأ' : "Une erreur s'est produite")
        } finally {
            setDeleteConfirmOpen(false)
            setItemToDelete(null)
        }
    }

    const openEdit = (item: EquipmentItem) => {
        setEditingItem(item);
        setFormData({
            name: item.name,
            price: item.price.toString(),
            supplier: item.supplier,
            machine: item.machine,
            date: item.date,
            notes: item.notes || ""
        });
        setIsDialogOpen(true);
    }

    return (
        <div className="max-w-6xl mx-auto space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-5 duration-500">
            {/* Header Area */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button
                        onClick={onBack}
                        className="p-2.5 bg-slate-50 text-slate-600 rounded-xl hover:bg-slate-100 transition-all border border-slate-200"
                    >
                        <ArrowLeft className="size-5" />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            {language === 'ar' ? 'إدارة المعدات' : 'Gestion des Équipements'}
                        </h1>
                        <p className="text-xs text-slate-500 font-medium">
                            {language === 'ar' ? 'تم شراء قطع غيار وصيانة الآلات' : 'Suivi des achats et maintenance des machines'}
                        </p>
                    </div>
                </div>

                <GlassButton
                    onClick={() => {
                        setEditingItem(null);
                        setFormData({ name: "", price: "", supplier: "", machine: "", date: new Date().toISOString().split('T')[0], notes: "" });
                        setIsDialogOpen(true);
                    }}
                    className="bg-slate-900 text-white hover:bg-black border-none shadow-none"
                    size="sm"
                >
                    <Plus className="size-4" />
                    <span>{language === 'ar' ? 'شراء جديد' : 'Nouvel achat'}</span>
                </GlassButton>
            </div>

            {/* Premium Stats Grid - 4 Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Total Expenses */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm relative overflow-hidden group hover:shadow-md transition-all duration-300">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-slate-50 rounded-full -mr-12 -mt-12 opacity-50" />
                    <div className="relative z-10 space-y-3">
                        <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
                            <DollarSign className="size-5" />
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                {language === 'ar' ? 'إجمالي المصاريف' : 'Total Dépenses'}
                            </p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-slate-950 tabular-nums lowercase tracking-tighter">
                                    {totalSpent.toLocaleString()}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">DH</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Monthly Expenses */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm relative overflow-hidden group hover:shadow-md transition-all duration-300">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-50 rounded-full -mr-12 -mt-12 opacity-50" />
                    <div className="relative z-10 space-y-3">
                        <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center text-white">
                            <TrendingUp className="size-5" />
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                {language === 'ar' ? 'مصاريف الشهر' : 'Dépenses du Mois'}
                            </p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-slate-950 tabular-nums tracking-tighter">
                                    {monthlySpent.toLocaleString()}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">DH</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. Number of Pieces */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm relative overflow-hidden group hover:shadow-md transition-all duration-300">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50 rounded-full -mr-12 -mt-12 opacity-50" />
                    <div className="relative z-10 space-y-3">
                        <div className="w-10 h-10 bg-white border border-amber-100 rounded-xl flex items-center justify-center text-amber-500 shadow-sm">
                            <Wrench className="size-5" />
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                {language === 'ar' ? 'عدد المشتريات' : 'Nombre d\'achats'}
                            </p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-slate-950 tabular-nums">
                                    {items.length}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                    {language === 'ar' ? 'عملية' : 'Achats'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 4. Top Machine (Most Maintenance Cost) */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm relative overflow-hidden group hover:shadow-md transition-all duration-300">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-full -mr-12 -mt-12 opacity-50" />
                    <div className="relative z-10 space-y-3">
                        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
                            <Truck className="size-5" />
                        </div>
                        <div className="space-y-0.5">
                            <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider overflow-hidden text-ellipsis whitespace-nowrap">
                                {language === 'ar' ? 'الآلة الأكثر صيانة' : 'Top Maintenance'}
                            </p>
                            <div className="flex items-baseline gap-1 overflow-hidden">
                                <span className="text-lg font-black text-slate-950 truncate max-w-[120px] uppercase">
                                    {topMachine.name}
                                </span>
                                <span className="text-[9px] font-bold text-indigo-500 uppercase whitespace-nowrap">
                                    ({topMachine.total.toLocaleString()} DH)
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden min-h-[500px]">
                <div className="overflow-x-auto" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-500 text-[10px] uppercase font-black tracking-widest border-b border-slate-100">
                            <tr>
                                <th className="p-4 w-[30%]">{language === 'ar' ? 'القطعة / المعدات' : 'Pièce / Équipement'}</th>
                                <th className="p-4 w-[15%] text-center">{language === 'ar' ? 'الثمن' : 'Prix'}</th>
                                <th className="p-4 w-[20%] text-center">{language === 'ar' ? 'الآلة / الشاحنة' : 'Machine / Camion'}</th>
                                <th className="p-4 w-[20%] text-center">{language === 'ar' ? 'المورد' : 'Fournisseur'}</th>
                                <th className="p-4 w-[10%] text-center">{language === 'ar' ? 'التاريخ' : 'Date'}</th>
                                <th className="p-4 w-[5%]"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {items.map((item) => (
                                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100 group-hover:bg-white group-hover:text-amber-500 transition-colors">
                                                <Wrench className="h-4 w-4" />
                                            </div>
                                            <span className="font-bold text-slate-900">{item.name}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 text-center font-black text-slate-950 font-mono">
                                        {item.price.toLocaleString()}
                                    </td>
                                    <td className="p-4 text-center">
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-50 text-slate-950 rounded-lg text-[10px] font-black border border-slate-200 uppercase tracking-tight">
                                            <Truck className="h-3 w-3 text-slate-400" />
                                            {item.machine}
                                        </span>
                                    </td>
                                    <td className="p-4 text-center text-slate-600 text-sm font-medium">
                                        <span className="inline-flex items-center gap-1.5">
                                            <Store className="h-3.5 w-3.5 text-slate-300" />
                                            {item.supplier}
                                        </span>
                                    </td>
                                    <td className="p-4 text-center text-slate-400 font-bold text-[10px]">
                                        {item.date}
                                    </td>
                                    <td className="p-4 text-right">
                                        <div className="flex items-center justify-end gap-1 opacity-10 md:opacity-0 group-hover:opacity-100 transition-opacity">
                                            <GlassButton onClick={() => openEdit(item)} size="sm" className="p-0 h-8 w-8 text-slate-600 border-none shadow-none bg-slate-100 hover:bg-slate-200">
                                                <Pencil className="h-3.5 w-3.5" />
                                            </GlassButton>
                                            <button
                                                onClick={() => handleDeleteClick(item.id!)}
                                                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {items.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="p-12 text-center text-slate-400 flex flex-col items-center justify-center">
                                        <Wrench className="h-12 w-12 mb-3 text-slate-200" />
                                        {language === 'ar' ? 'لا توجد بيانات' : 'Aucune donnée disponible'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add/Edit Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[500px]" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                    <DialogHeader>
                        <DialogTitle className="text-xl font-black text-slate-900">
                            {editingItem
                                ? (language === 'ar' ? 'تعديل البيانات' : 'Modifier les données')
                                : (language === 'ar' ? 'تسجيل شراء جديد' : 'Enregistrer un nouvel achat')}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-6 py-4">
                        <div className="grid gap-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                {language === 'ar' ? 'اسم القطعة / المعدات' : 'Nom de la pièce / équipement'}
                            </Label>
                            <Input
                                placeholder={language === 'ar' ? 'مثال: مصفاة زيت، عجلات...' : "Ex: Filtre à huile, pneu..."}
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                autoFocus
                                className="bg-slate-50 border-slate-200 focus:border-slate-400 rounded-xl"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                    {language === 'ar' ? 'الثمن (DH)' : 'Prix (DH)'}
                                </Label>
                                <Input
                                    type="number"
                                    placeholder="0.00"
                                    value={formData.price}
                                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                    className="bg-slate-50 border-slate-200 focus:border-slate-400 rounded-xl font-mono"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                    {language === 'ar' ? 'التاريخ' : 'Date'}
                                </Label>
                                <Input
                                    type="date"
                                    value={formData.date}
                                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                    className="bg-slate-50 border-slate-200 focus:border-slate-400 rounded-xl"
                                />
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                {language === 'ar' ? 'الآلة المعنية' : 'Machine concernée'}
                            </Label>
                            <Input
                                placeholder={language === 'ar' ? 'مثال: الشاحنة 1، Caterpillar...' : "Ex: CAT 966, Volvo..."}
                                value={formData.machine}
                                onChange={(e) => setFormData({ ...formData, machine: e.target.value })}
                                className="bg-slate-50 border-slate-200 focus:border-slate-400 rounded-xl"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                {language === 'ar' ? 'المورد' : 'Fournisseur'}
                            </Label>
                            <Input
                                placeholder={language === 'ar' ? 'أين تم الشراء؟' : "Où a été effectué l'achat?"}
                                value={formData.supplier}
                                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                                className="bg-slate-50 border-slate-200 focus:border-slate-400 rounded-xl"
                            />
                        </div>
                    </div>
                    <DialogFooter className="flex gap-2">
                        <GlassButton
                            onClick={() => setIsDialogOpen(false)}
                            className="bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200 flex-1 shadow-none"
                        >
                            {language === 'ar' ? 'إلغاء' : 'Annuler'}
                        </GlassButton>
                        <GlassButton
                            onClick={handleSubmit}
                            className="bg-slate-900 text-white hover:bg-black border-none flex-1 shadow-none"
                        >
                            <Save className="size-4 mr-2" />
                            <span>{editingItem ? (language === 'ar' ? 'حفظ التعديلات' : 'Enregistrer') : (language === 'ar' ? 'إضافة' : 'Ajouter')}</span>
                        </GlassButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <DialogContent className="sm:max-w-[400px]" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                    <DialogHeader>
                        <DialogTitle className="text-xl font-black text-slate-900">
                            {language === 'ar' ? 'تأكيد الحذف' : 'Confirmation de suppression'}
                        </DialogTitle>
                        <DialogDescription className="text-slate-500 font-medium pt-2 text-sm">
                            {language === 'ar'
                                ? 'هل أنت متأكد من رغبتك في حذف هذا التسجيل؟ لا يمكن التراجع عن هذا الإجراء.'
                                : 'Êtes-vous sûr de vouloir supprimer cet enregistrement ? Cette action est irréversible.'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex gap-2 pt-6">
                        <GlassButton
                            onClick={() => setDeleteConfirmOpen(false)}
                            className="flex-1 bg-slate-100 text-slate-600 border-slate-200 shadow-none border"
                        >
                            {language === 'ar' ? 'إلغاء' : 'Annuler'}
                        </GlassButton>
                        <GlassButton
                            onClick={handleConfirmDelete}
                            className="flex-1 bg-red-600 text-white border-none hover:bg-red-700 shadow-none"
                        >
                            {language === 'ar' ? 'حذف نهائي' : 'Supprimer'}
                        </GlassButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
