"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useLanguage } from "@/contexts/language-context"
import {
    Plus,
    ArrowLeft,
    Table2,
    Save,
    Trash2,
    Pencil,
    Check,
    X,
    History,
    Coins,
    Search,
    AlertCircle
} from "lucide-react"
import { db, SandPrice } from "@/lib/db"
import { GlassButton } from "@/components/ui/glass-button"
import { Input } from "@/components/ui/input"
import { notifications } from "@/lib/notifications"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"

interface SandPriceManagementProps {
    onBack: () => void
}

export function SandPriceManagement({ onBack }: SandPriceManagementProps) {
    const { language } = useLanguage()
    const [prices, setPrices] = useState<SandPrice[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [editingId, setEditingId] = useState<number | null>(null)
    const [editName, setEditName] = useState("")
    const [editPrice, setEditPrice] = useState("")

    // New item states
    const [isAdding, setIsAdding] = useState(false)
    const [newName, setNewName] = useState("")
    const [newPrice, setNewPrice] = useState("")

    // Delete Confirmation states
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
    const [itemToDelete, setItemToDelete] = useState<number | null>(null)

    // Load data
    useEffect(() => {
        const loadData = async () => {
            try {
                // 1. Cleanup existing duplicates in DB first
                await cleanupDuplicates()

                // 2. Load fresh data
                const existingPrices = await db.sand_prices.toArray()
                setPrices(existingPrices)

                // 3. Proactively discover new materials from loads
                await discoverNewMaterials(existingPrices)
            } catch (error) {
                console.error("Error loading prices:", error)
            } finally {
                setIsLoading(false)
            }
        }
        loadData()
    }, [])

    const cleanupDuplicates = async () => {
        const all = await db.sand_prices.toArray()
        const seen = new Set<string>()
        const toDelete: number[] = []

        all.forEach(item => {
            const normalized = item.name.trim().toLowerCase()
            if (seen.has(normalized)) {
                if (item.id) toDelete.push(item.id)
            } else {
                seen.add(normalized)
            }
        })

        if (toDelete.length > 0) {
            await db.sand_prices.bulkDelete(toDelete)
        }
    }

    const discoverNewMaterials = async (currentPrices: SandPrice[]) => {
        try {
            const activeLoads = await db.loads.toArray()
            const archivedLoads = await db.archived_loads.toArray()

            // Get unique normalized types from history
            const allHistoryTypes = new Set([
                ...activeLoads.map(l => l.type?.trim()),
                ...archivedLoads.map(l => l.type?.trim())
            ].filter(Boolean))

            const existingNamesNormalized = new Set(currentPrices.map(p => p.name.trim().toLowerCase()))
            const newMaterials: SandPrice[] = []
            const localSeen = new Set<string>()

            allHistoryTypes.forEach(type => {
                if (!type) return
                const normalized = type.toLowerCase()

                if (!existingNamesNormalized.has(normalized) && !localSeen.has(normalized)) {
                    newMaterials.push({
                        name: type, // Keep original casing for display
                        price: 0,
                        updated_at: new Date().toISOString()
                    })
                    localSeen.add(normalized)
                }
            })

            if (newMaterials.length > 0) {
                await db.sand_prices.bulkAdd(newMaterials)
                const updated = await db.sand_prices.toArray()
                setPrices(updated)
            }
        } catch (error) {
            console.error("Error discovering materials:", error)
        }
    }

    const handleSaveNew = async () => {
        if (!newName.trim() || !newPrice) {
            notifications.error(language === 'ar' ? 'يرجى ملء جميع الحقول' : 'Veuillez remplir tous les champs')
            return
        }

        try {
            const newItem: SandPrice = {
                name: newName,
                price: parseFloat(newPrice),
                updated_at: new Date().toISOString()
            }
            await db.sand_prices.add(newItem)
            const updated = await db.sand_prices.toArray()
            setPrices(updated)
            setIsAdding(false)
            setNewName("")
            setNewPrice("")
            notifications.success(language === 'ar' ? 'تمت الإضافة بنجاح' : 'Ajouté avec succès')
        } catch (error) {
            notifications.error(language === 'ar' ? 'خطأ في الحفظ' : 'Erreur de sauvegarde')
        }
    }

    const startEditing = (price: SandPrice) => {
        setEditingId(price.id!)
        setEditName(price.name)
        setEditPrice(price.price.toString())
    }

    const handleUpdate = async (id: number) => {
        try {
            await db.sand_prices.update(id, {
                name: editName,
                price: parseFloat(editPrice),
                updated_at: new Date().toISOString()
            })
            const updated = await db.sand_prices.toArray()
            setPrices(updated)
            setEditingId(null)
            notifications.success(language === 'ar' ? 'تم التحديث بنجاح' : 'Mis à jour avec succès')
        } catch (error) {
            notifications.error(language === 'ar' ? 'خطأ في التحديث' : 'Erreur de mise à jour')
        }
    }

    const handleDeleteClick = (id: number) => {
        setItemToDelete(id)
        setDeleteConfirmOpen(true)
    }

    const handleConfirmDelete = async () => {
        if (itemToDelete === null) return

        try {
            await db.sand_prices.delete(itemToDelete)
            setPrices(prices.filter(p => p.id !== itemToDelete))
            notifications.success(language === 'ar' ? 'تم الحذف' : 'Supprimé')
        } catch (error) {
            notifications.error(language === 'ar' ? 'خطأ في الحذف' : 'Erreur de suppression')
        } finally {
            setDeleteConfirmOpen(false)
            setItemToDelete(null)
        }
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-20">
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
                            {language === 'ar' ? 'تسعير المواد والرمال' : 'Prix des Matériaux & Sables'}
                        </h1>
                        <p className="text-xs text-slate-500 font-medium">
                            {language === 'ar' ? 'تحديد ثمن المتر المكعب لكل نوع' : 'Définir le prix par m³ pour chaque type'}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <GlassButton
                        onClick={() => setIsAdding(true)}
                        className="bg-slate-900 text-white hover:bg-black border-none shadow-none"
                        size="sm"
                    >
                        <Plus className="size-4" />
                        <span>{language === 'ar' ? 'إضافة نوع' : 'Ajouter'}</span>
                    </GlassButton>
                </div>
            </div>

            {/* Price Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Add New Item Form Card */}
                {isAdding && (
                    <div className="bg-indigo-50 border-2 border-dashed border-indigo-200 rounded-2xl p-6 animate-in zoom-in-95 duration-200">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-indigo-900">{language === 'ar' ? 'نوع جديد' : 'Nouveau Type'}</h3>
                                <button onClick={() => setIsAdding(false)} className="text-slate-400 hover:text-slate-600">
                                    <X className="size-4" />
                                </button>
                            </div>
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-indigo-400">{language === 'ar' ? 'الاسم' : 'Nom'}</label>
                                    <input
                                        autoFocus
                                        className="w-full bg-white border border-indigo-100 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        placeholder="ex: Sable 0/4"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-indigo-400">{language === 'ar' ? 'الثمن (DH/m³)' : 'Prix (DH/m³)'}</label>
                                    <input
                                        type="number"
                                        className="w-full bg-white border border-indigo-100 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 font-mono"
                                        value={newPrice}
                                        onChange={(e) => setNewPrice(e.target.value)}
                                        placeholder="0.00"
                                    />
                                </div>
                            </div>
                            <GlassButton
                                onClick={handleSaveNew}
                                className="w-full bg-indigo-600 text-white border-none shadow-md mt-2"
                                size="sm"
                            >
                                <Check className="size-4" />
                                <span>{language === 'ar' ? 'إضافة' : 'Confirmer'}</span>
                            </GlassButton>
                        </div>
                    </div>
                )}

                {/* Listing Items */}
                {prices.map((item) => (
                    <div
                        key={item.id}
                        className={`bg-white border rounded-2xl p-6 transition-all duration-300 shadow-sm ${editingId === item.id ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-slate-200 hover:border-slate-300 hover:shadow-md'
                            }`}
                    >
                        {editingId === item.id ? (
                            <div className="space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[9px] font-black uppercase text-slate-400">{language === 'ar' ? 'اسم المادة' : 'Nom du matériau'}</label>
                                    <input
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[9px] font-black uppercase text-slate-400">{language === 'ar' ? 'الثمن (DH)' : 'Prix (DH)'}</label>
                                    <input
                                        type="number"
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono font-bold outline-none focus:border-slate-400 text-slate-900"
                                        value={editPrice}
                                        onChange={(e) => setEditPrice(e.target.value)}
                                    />
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <GlassButton
                                        onClick={() => handleUpdate(item.id!)}
                                        size="sm"
                                        className="flex-1 bg-slate-900 text-white border-none"
                                    >
                                        <Save className="size-3.5" />
                                        <span>{language === 'ar' ? 'حفظ' : 'Sauver'}</span>
                                    </GlassButton>
                                    <GlassButton
                                        onClick={() => setEditingId(null)}
                                        size="sm"
                                        className="bg-slate-100 text-slate-600 border-slate-200"
                                    >
                                        <X className="size-3.5" />
                                    </GlassButton>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col h-full gap-5">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold text-slate-900 truncate">
                                            {item.name}
                                        </h3>
                                        <div className="flex items-center gap-1.5 mt-1 text-slate-400">
                                            <History className="size-3" />
                                            <span className="text-[10px] font-medium">
                                                {language === 'ar' ? 'تحديث: ' : 'Maj: '}
                                                {new Date(item.updated_at).toLocaleDateString(language === 'ar' ? 'ar-MA' : 'fr-FR')}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                                        <Coins className="size-5 text-amber-500" />
                                    </div>
                                </div>

                                <div className="flex items-baseline gap-1.5 mt-auto">
                                    <span className="text-3xl font-black text-slate-950 tabular-nums">
                                        {item.price.toFixed(2)}
                                    </span>
                                    <span className="text-xs font-bold text-slate-400 uppercase">DH / m³</span>
                                </div>

                                <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                                    <GlassButton
                                        onClick={() => startEditing(item)}
                                        size="sm"
                                        className="text-[11px] font-bold text-slate-700 border-slate-200"
                                    >
                                        <Pencil className="size-3.5" />
                                        <span>{language === 'ar' ? 'تعديل الثمن' : 'Modifier'}</span>
                                    </GlassButton>
                                    <button
                                        onClick={() => handleDeleteClick(item.id!)}
                                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                        title={language === 'ar' ? 'حذف' : 'Supprimer'}
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {/* Empty State / Help */}
            {prices.length === 0 && !isAdding && (
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-[32px] p-20 flex flex-col items-center text-center">
                    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
                        <AlertCircle className="size-10 text-slate-300" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">
                        {language === 'ar' ? 'لا توجد أسعار معرفة' : 'Aucun prix défini'}
                    </h3>
                    <p className="text-slate-500 max-w-sm font-medium mb-8">
                        {language === 'ar'
                            ? 'لم يتم إضافة أسعار للمواد بعد. انقر على الزر أعلاه لإضافة أول سعر.'
                            : 'Commencez par ajouter le prix du m³ pour vos matériaux de construction.'}
                    </p>
                    <GlassButton
                        onClick={() => setIsAdding(true)}
                        className="bg-indigo-600 text-white border-none px-10"
                    >
                        <Plus className="size-5" />
                        <span>{language === 'ar' ? 'إضافة أول سعر' : 'Ajouter un prix'}</span>
                    </GlassButton>
                </div>
            )}
            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                <DialogContent className="sm:max-w-[400px]">
                    <DialogHeader>
                        <DialogTitle>{language === 'ar' ? 'تأكيد الحذف' : 'Confirmation de suppression'}</DialogTitle>
                        <DialogDescription>
                            {language === 'ar'
                                ? 'هل أنت متأكد من رغبتك في حذف هذا السعر؟ لا يمكن التراجع عن هذا الإجراء.'
                                : 'Êtes-vous sûr de vouloir supprimer ce prix ? Cette action est irréversible.'}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex gap-2 pt-4">
                        <GlassButton
                            onClick={() => setDeleteConfirmOpen(false)}
                            className="flex-1 bg-slate-100 text-slate-600 border-slate-200"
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
