"use client"

import React, { useState, useMemo, useEffect } from "react"
import { db, OilTransaction, OilType } from "@/lib/db"
import { useLanguage } from "@/contexts/language-context"
import { notifications } from "@/lib/notifications"
import {
    Droplets,
    Plus,
    History,
    ArrowUpCircle,
    ArrowDownCircle,
    CheckCircle2,
    X,
    Edit2,
    Trash2,
    Beaker,
    Building2,
    ShoppingCart
} from "lucide-react"
import { GlassButton } from "@/components/ui/glass-button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"

interface MotorOilManagementProps {
    onBack?: () => void
}

export function MotorOilManagement({ onBack }: MotorOilManagementProps) {
    const { language } = useLanguage()
    const [transactions, setTransactions] = useState<OilTransaction[]>([])
    const [oilTypes, setOilTypes] = useState<OilType[]>([])
    const [showForm, setShowForm] = useState(false)
    const [showTypeForm, setShowTypeForm] = useState(false)
    const [formType, setFormType] = useState<'refill' | 'dispense'>('dispense')
    const [selectedOilName, setSelectedOilName] = useState("")
    const [isLoading, setIsLoading] = useState(true)

    // Form states for transaction
    const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
    const [formTime, setFormTime] = useState(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))
    const [formAmount, setFormAmount] = useState("")
    const [formVehicle, setFormVehicle] = useState("")
    const [formDriver, setFormDriver] = useState("")
    const [formCategory, setFormCategory] = useState<'interne' | 'location' | 'transport' | 'extern'>('interne')
    const [formCompany, setFormCompany] = useState("")
    const [formSupplier, setFormSupplier] = useState("")
    const [formBon, setFormBon] = useState("")
    const [editingId, setEditingId] = useState<number | null>(null)

    // Form states for new oil type
    const [newTypeName, setNewTypeName] = useState("")
    const [newTypeCapacity, setNewTypeCapacity] = useState("200")
    const [newTypeInitialQty, setNewTypeInitialQty] = useState("0")

    useEffect(() => {
        const init = async () => {
            await ensureDefaultTypes()
            fetchData()
        }
        init()
    }, [])

    const ensureDefaultTypes = async () => {
        const defaults = [
            { name: '15W40', capacity: 200 },
            { name: '68', capacity: 200 },
            { name: '80W90', capacity: 200 }
        ]

        for (const def of defaults) {
            const exists = await db.oil_types.where('name').equals(def.name).first()
            if (!exists) {
                await db.oil_types.add({
                    ...def,
                    created_at: new Date().toISOString()
                })
            }
        }

        // Cleanup existing duplicates by name if any exist from previous runs
        const allTypes = await db.oil_types.toArray()
        const seen = new Set()
        for (const type of allTypes) {
            if (seen.has(type.name)) {
                await db.oil_types.delete(type.id!)
            } else {
                seen.add(type.name)
            }
        }
    }

    const fetchData = async () => {
        try {
            const [types, trans] = await Promise.all([
                db.oil_types.toArray(),
                db.oil_transactions.orderBy('date').reverse().toArray()
            ])
            setOilTypes(types)
            setTransactions(trans)
        } catch (error) {
            console.error("Failed to fetch data:", error)
        } finally {
            setIsLoading(false)
        }
    }

    const oilLevels = useMemo(() => {
        const levels: Record<string, number> = {}
        oilTypes.forEach(type => levels[type.name] = 0)

        transactions.forEach(t => {
            if (levels[t.oil_type] !== undefined) {
                if (t.type === 'refill') {
                    levels[t.oil_type] += t.amount
                } else {
                    levels[t.oil_type] -= t.amount
                }
            }
        })
        return levels
    }, [transactions, oilTypes])

    const handleAddType = async () => {
        if (!newTypeName) return notifications.error("Name required")
        try {
            const id = await db.oil_types.add({
                name: newTypeName,
                capacity: Number(newTypeCapacity) || 200,
                created_at: new Date().toISOString()
            })

            if (Number(newTypeInitialQty) > 0) {
                await db.oil_transactions.add({
                    oil_type: newTypeName,
                    amount: Number(newTypeInitialQty),
                    type: 'refill',
                    date: new Date().toISOString().split('T')[0],
                    time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                    supplier: "Initial Stock",
                    created_at: new Date().toISOString()
                })
            }

            notifications.success("Type added")
            setShowTypeForm(false)
            setNewTypeName("")
            setNewTypeInitialQty("0")
            fetchData()
        } catch (e) {
            notifications.error("Error adding type")
        }
    }

    const handleDeleteType = async (id: number, name: string) => {
        if (confirm(language === 'ar' ? `هل أنت متأكد من حذف ${name}؟ سيمسح هذا جميع سجلات هذا النوع.` : `Supprimer ${name}? Cela effacera tout l'historique.`)) {
            await Promise.all([
                db.oil_types.delete(id),
                db.oil_transactions.where('oil_type').equals(name).delete()
            ])
            fetchData()
        }
    }

    const handleAddTransaction = async () => {
        if (!formAmount || isNaN(Number(formAmount))) {
            return notifications.error(language === 'ar' ? 'الرجاء إدخال كمية صالحة' : 'Veuillez entrer une quantité valide')
        }

        const amount = Number(formAmount)
        const newTransaction: OilTransaction = {
            oil_type: selectedOilName,
            date: formDate,
            time: formTime,
            type: formType,
            amount,
            vehicle_id: formType === 'dispense' ? formVehicle : undefined,
            driver_name: formType === 'dispense' ? formDriver : undefined,
            category: formType === 'dispense' ? formCategory : undefined,
            company: formType === 'dispense' ? formCompany : undefined,
            supplier: formType === 'refill' ? formSupplier : undefined,
            bon_number: formBon,
            created_at: new Date().toISOString()
        }

        try {
            if (editingId) {
                await db.oil_transactions.update(editingId, newTransaction)
                notifications.success(language === 'ar' ? 'تم التعديل بنجاح' : 'Modifié avec succès')
            } else {
                await db.oil_transactions.add(newTransaction)
                notifications.success(language === 'ar' ? 'تمت الإضافة بنجاح' : 'Ajouté avec succès')
            }
            setShowForm(false)
            resetForm()
            fetchData()
        } catch (error) {
            notifications.error("Database error")
        }
    }

    const handleDelete = async (id: number) => {
        if (confirm(language === 'ar' ? 'هل أنت متأكد من الحذف؟' : 'Confirmer la suppression?')) {
            await db.oil_transactions.delete(id)
            fetchData()
        }
    }

    const resetForm = () => {
        setFormAmount("")
        setFormVehicle("")
        setFormDriver("")
        setFormCategory('interne')
        setFormCompany("")
        setFormSupplier("")
        setFormBon("")
        setEditingId(null)
        setFormDate(new Date().toISOString().split('T')[0])
        setFormTime(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))
    }

    const handleEdit = (t: OilTransaction) => {
        setSelectedOilName(t.oil_type)
        setFormType(t.type)
        setFormAmount(t.amount.toString())
        setFormVehicle(t.vehicle_id || "")
        setFormDriver(t.driver_name || "")
        setFormCategory(t.category || 'interne')
        setFormCompany(t.company || "")
        setFormSupplier(t.supplier || "")
        setFormBon(t.bon_number || "")
        setFormDate(t.date)
        setFormTime(t.time)
        setEditingId(t.id!)
        setShowForm(true)
    }

    return (
        <div className="flex flex-col gap-8 animate-in fade-in duration-500 pb-12">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-6">
                <div className="flex items-center gap-4">
                    <div>
                        <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                            <Droplets className="w-8 h-8 text-cyan-500" />
                            {language === 'ar' ? 'إدارة الزيوت' : 'Gestion des Huiles'}
                        </h2>
                        <p className="text-slate-500 font-medium">
                            {language === 'ar' ? 'تتبع مستويات زيت المحرك والهيدروليك' : 'Suivi des niveaux d\'huile moteur et hydraulique'}
                        </p>
                    </div>
                </div>
                <GlassButton
                    onClick={() => setShowTypeForm(true)}
                    className="bg-cyan-600 text-white hover:bg-cyan-700 border-cyan-600 shadow-lg shadow-cyan-200"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    {language === 'ar' ? 'نوع جديد' : 'Nouveau Type'}
                </GlassButton>
            </div>

            {/* Oil Containers Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {oilTypes.map((type) => {
                    const level = oilLevels[type.name] || 0
                    const percentage = Math.max(0, Math.min(100, (level / type.capacity) * 100))

                    return (
                        <div key={type.id} className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col items-center group/card relative">
                            {/* Delete Type Button */}
                            <button
                                onClick={() => handleDeleteType(type.id!, type.name)}
                                className="absolute top-6 right-6 p-2 text-slate-300 hover:text-red-500 opacity-0 group-hover/card:opacity-100 transition-all rounded-full hover:bg-red-50"
                                title="Delete Tank"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>

                            <h3 className="text-2xl font-black text-slate-800 mb-6">{type.name}</h3>

                            {/* Barrel/Container Visualization */}
                            <div className="relative w-40 h-56 bg-slate-100 rounded-3xl border-4 border-slate-200 overflow-hidden shadow-inner">
                                {/* Liquid Fill */}
                                <motion.div
                                    initial={{ height: 0 }}
                                    animate={{ height: `${percentage}%` }}
                                    transition={{ duration: 1, ease: "easeOut" }}
                                    className={cn(
                                        "absolute bottom-0 left-0 right-0",
                                        type.name.includes('15W') ? "bg-amber-500" :
                                            type.name === '68' ? "bg-blue-500" : "bg-orange-600"
                                    )}
                                >
                                    <div className="absolute top-0 left-0 right-0 h-4 -translate-y-1/2 overflow-hidden opacity-30">
                                        <div className="w-[200%] h-full bg-white/50 rounded-[100%] absolute animate-ripple" />
                                    </div>
                                </motion.div>

                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full border border-white/50 shadow-sm">
                                        <span className="text-lg font-black text-slate-800">{level.toLocaleString()} <small className="text-[10px] text-slate-500">L</small></span>
                                    </div>
                                </div>
                            </div>

                            <p className="mt-4 text-sm font-bold text-slate-400 uppercase tracking-widest">
                                Capacity: {type.capacity}L
                            </p>

                            <div className="grid grid-cols-2 gap-3 w-full mt-8">
                                <GlassButton
                                    onClick={() => {
                                        setSelectedOilName(type.name)
                                        setFormType('refill')
                                        setShowForm(true)
                                    }}
                                    className="text-green-600 border-green-100 bg-green-50/50 hover:bg-green-100"
                                >
                                    <ArrowUpCircle className="w-4 h-4 mr-2" />
                                    Refill
                                </GlassButton>
                                <GlassButton
                                    onClick={() => {
                                        setSelectedOilName(type.name)
                                        setFormType('dispense')
                                        setShowForm(true)
                                    }}
                                    className="text-cyan-600 border-cyan-100 bg-cyan-50/50 hover:bg-cyan-100"
                                >
                                    <ArrowDownCircle className="w-4 h-4 mr-2" />
                                    Dispense
                                </GlassButton>
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Separator Line with Label */}
            <div className="relative py-12">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t-2 border-slate-200"></div>
                </div>
                <div className="relative flex justify-center">
                    <span className="bg-[#f8fafc] px-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">
                        {language === 'ar' ? 'السجل الزمني للعمليات' : 'Historique & Flux'}
                    </span>
                </div>
            </div>

            {/* History Section */}
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900">{language === 'ar' ? 'سجل عمليات الزيوت' : 'Historique des Huiles'}</h3>
                        <p className="text-slate-500 font-medium mt-1">آخر 20 عملية مسجلة</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {transactions.length === 0 ? (
                        <div className="col-span-full py-20 text-center">
                            <div className="flex flex-col items-center gap-3 opacity-30">
                                <Beaker className="w-12 h-12" />
                                <p className="font-bold">Aucune transaction</p>
                            </div>
                        </div>
                    ) : (
                        transactions.slice(0, 20).map((t) => (
                            <motion.div
                                layout
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                key={t.id}
                                className={cn(
                                    "relative p-6 rounded-[2rem] border transition-all hover:shadow-lg group",
                                    t.type === 'refill'
                                        ? "bg-slate-100 border-slate-200 shadow-sm"
                                        : "bg-white border-slate-50 shadow-sm shadow-slate-100"
                                )}
                            >
                                {/* Action Buttons (Floating) */}
                                <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => handleEdit(t)} className="p-2 hover:bg-white/80 rounded-full text-slate-400 hover:text-blue-600 transition-colors shadow-sm"><Edit2 size={14} /></button>
                                    <button onClick={() => handleDelete(t.id!)} className="p-2 hover:bg-white/80 rounded-full text-slate-400 hover:text-red-600 transition-colors shadow-sm"><Trash2 size={14} /></button>
                                </div>

                                {/* Header: Type & Bon */}
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex flex-col">
                                        <span className="text-sm font-black text-slate-900">{t.oil_type}</span>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">#{t.bon_number || '---'}</span>
                                    </div>
                                    <div className={cn(
                                        "p-2 rounded-2xl",
                                        t.type === 'refill' ? "bg-green-500/10 text-green-600" : "bg-cyan-500/10 text-cyan-600"
                                    )}>
                                        {t.type === 'refill' ? <ArrowUpCircle size={18} /> : <ArrowDownCircle size={18} />}
                                    </div>
                                </div>

                                {/* Amount */}
                                <div className="mb-4">
                                    <span className={cn(
                                        "text-3xl font-black tracking-tighter",
                                        t.type === 'refill' ? "text-green-600" : "text-slate-900"
                                    )}>
                                        {t.type === 'refill' ? '+' : '-'}{t.amount}
                                        <small className="text-xs ml-1 text-slate-400">L</small>
                                    </span>
                                </div>

                                {/* Details Area */}
                                <div className="space-y-3 py-4 border-y border-slate-200/50 mb-4">
                                    {t.type === 'dispense' ? (
                                        <>
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                                                    <Building2 size={14} className="text-slate-500" />
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase leading-none">Véhicule & Société</span>
                                                    <span className="text-xs font-black text-slate-700 truncate">{t.vehicle_id} {t.company ? `• ${t.company}` : ''}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                                                    <span className="text-[10px] font-black text-slate-500">{t.driver_name?.charAt(0) || 'D'}</span>
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase leading-none">Chauffeur / Cat.</span>
                                                    <span className="text-xs font-black text-slate-700 truncate">
                                                        {t.driver_name || '---'}
                                                        <span className="text-[9px] px-1.5 py-0.5 bg-slate-800 text-white rounded-md ml-2">{t.category}</span>
                                                    </span>
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                                                <ShoppingCart size={14} className="text-green-600" />
                                            </div>
                                            <div className="flex flex-col min-w-0">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase leading-none">Fournisseur</span>
                                                <span className="text-xs font-black text-slate-700 truncate">{t.supplier || 'Ravitaillement'}</span>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Footer: Date/Time */}
                                <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                                    <div className="flex items-center gap-1.5">
                                        <History size={12} />
                                        <span>{t.date}</span>
                                    </div>
                                    <span>{t.time}</span>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>

            {/* Modal Form Transaction */}
            <AnimatePresence>
                {showForm && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden"
                            dir={language === 'ar' ? 'rtl' : 'ltr'}
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="text-2xl font-black text-slate-900">
                                    {formType === 'refill' ? (language === 'ar' ? 'إضافة زيت' : 'Ajouter de l\'huile') : (language === 'ar' ? 'صرف زيت' : 'Consommer de l\'huile')}
                                    <span className="ml-2 text-primary">[{selectedOilName}]</span>
                                </h3>
                                <button onClick={() => { setShowForm(false); resetForm(); }} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6 text-slate-400" /></button>
                            </div>

                            <div className="p-8 space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'التاريخ' : 'Date'}</label>
                                            <Input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'الوقت' : 'Heure'}</label>
                                            <Input type="time" value={formTime} onChange={e => setFormTime(e.target.value)} />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'رقم الوصل' : 'N° Bon'}</label>
                                        <Input placeholder="123456" value={formBon} onChange={e => setFormBon(e.target.value)} />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'الكمية (L)' : 'Quantité (L)'}</label>
                                    <Input type="number" placeholder="0" value={formAmount} onChange={e => setFormAmount(e.target.value)} className="text-lg font-black" />
                                </div>

                                {formType === 'refill' && (
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-600 ml-1 flex items-center gap-2">
                                            <Building2 className="w-4 h-4 text-slate-400" />
                                            {language === 'ar' ? 'المورد / الشركة' : 'Fournisseur / Société'}
                                        </label>
                                        <Input placeholder="Nom du fournisseur..." value={formSupplier} onChange={e => setFormSupplier(e.target.value)} />
                                    </div>
                                )}

                                {formType === 'dispense' && (
                                    <>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'التصنيف' : 'Catégorie'}</label>
                                                <select
                                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                                    value={formCategory}
                                                    onChange={(e) => setFormCategory(e.target.value as any)}
                                                >
                                                    <option value="interne">Interne</option>
                                                    <option value="location">Location</option>
                                                    <option value="transport">Transport</option>
                                                    <option value="extern">Extern</option>
                                                </select>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'الشركة' : 'Société'}</label>
                                                <Input placeholder="Company..." value={formCompany} onChange={e => setFormCompany(e.target.value)} />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'الآلية' : 'Véhicule'}</label>
                                                <Input placeholder="Truck ID..." value={formVehicle} onChange={e => setFormVehicle(e.target.value)} />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'السائق' : 'Chauffeur'}</label>
                                                <Input placeholder="Driver Name..." value={formDriver} onChange={e => setFormDriver(e.target.value)} />
                                            </div>
                                        </div>
                                    </>
                                )}

                                <div className="pt-4 flex gap-3">
                                    <GlassButton onClick={() => { setShowForm(false); resetForm(); }} className="flex-1">Cancel</GlassButton>
                                    <GlassButton onClick={handleAddTransaction} className="flex-1 bg-slate-900 text-white hover:bg-slate-800">
                                        <CheckCircle2 className="w-4 h-4 mr-2" />
                                        Confirm
                                    </GlassButton>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Modal Form New Type */}
            <AnimatePresence>
                {showTypeForm && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden"
                        >
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <h3 className="text-2xl font-black text-slate-900">
                                    {language === 'ar' ? 'إضافة نوع زيت جديد' : 'Nouveau Type d\'Huile'}
                                </h3>
                                <button onClick={() => setShowTypeForm(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-6 h-6 text-slate-400" /></button>
                            </div>

                            <div className="p-8 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'اسم النوع' : 'Nom du type'}</label>
                                    <Input placeholder="e.g. 10W40" value={newTypeName} onChange={e => setNewTypeName(e.target.value)} />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'سعة البرميل' : 'Capacité du baril'}</label>
                                        <Input type="number" value={newTypeCapacity} onChange={e => setNewTypeCapacity(e.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-slate-600 ml-1">{language === 'ar' ? 'الكمية الحالية' : 'Quantité initiale'}</label>
                                        <Input type="number" value={newTypeInitialQty} onChange={e => setNewTypeInitialQty(e.target.value)} />
                                    </div>
                                </div>

                                <div className="pt-4 flex gap-3">
                                    <GlassButton onClick={() => setShowTypeForm(false)} className="flex-1">Cancel</GlassButton>
                                    <GlassButton onClick={handleAddType} className="flex-1 bg-cyan-600 text-white hover:bg-cyan-700 border-cyan-600">
                                        <CheckCircle2 className="w-4 h-4 mr-2" />
                                        Create
                                    </GlassButton>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <style jsx global>{`
                @keyframes ripple {
                    from { transform: translateX(-50%) skewX(-10deg); }
                    to { transform: translateX(0%) skewX(10deg); }
                }
                .animate-ripple {
                    animation: ripple 3s infinite linear alternate;
                }
            `}</style>
        </div >
    )
}
