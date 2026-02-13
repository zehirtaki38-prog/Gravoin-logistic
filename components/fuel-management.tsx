"use client"

import React, { useState, useMemo, useEffect } from "react"
import { db, FuelTransaction } from "@/lib/db"
import { useLanguage } from "@/contexts/language-context"
import { notifications } from "@/lib/notifications"
import {
    Droplets,
    Plus,
    History,
    ArrowUpCircle,
    ArrowDownCircle,
    TrendingUp,
    ChevronLeft,
    Fuel,
    AlertTriangle,
    CheckCircle2,
    X,
    Edit2,
    Trash2,
    Gauge
} from "lucide-react"
import { GlassButton } from "@/components/ui/glass-button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from "recharts"

interface FuelManagementProps {
    onBack: () => void
}

const TANK_CAPACITY = 10000;

export function FuelManagement({ onBack }: FuelManagementProps) {
    const { t, language } = useLanguage()
    const [transactions, setTransactions] = useState<FuelTransaction[]>([])
    const [showRefillForm, setShowRefillForm] = useState(false)
    const [showDispenseForm, setShowDispenseForm] = useState(false)
    const [isLoading, setIsLoading] = useState(true)

    // Form states
    const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
    const [formTime, setFormTime] = useState(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))
    const [formAmount, setFormAmount] = useState("")
    const [formVehicle, setFormVehicle] = useState("")
    const [formDriver, setFormDriver] = useState("")
    const [formNotes, setFormNotes] = useState("")
    const [formCategory, setFormCategory] = useState<'interne' | 'location' | 'transport' | 'extern'>('interne')
    const [formBon, setFormBon] = useState("")
    const [editingId, setEditingId] = useState<number | null>(null)

    useEffect(() => {
        fetchTransactions()
    }, [])

    const fetchTransactions = async () => {
        try {
            const data = await db.fuel_transactions.orderBy('date').reverse().toArray()
            setTransactions(data)
        } catch (error) {
            console.error("Failed to fetch fuel data:", error)
        } finally {
            setIsLoading(false)
        }
    }

    const currentLevel = useMemo(() => {
        return transactions.reduce((acc, curr) => {
            if (curr.type === 'refill') return acc + curr.amount
            return acc - curr.amount
        }, 0)
    }, [transactions])

    const stats = useMemo(() => {
        const today = new Date().toISOString().split('T')[0]
        const todayTransactions = transactions.filter(t => t.date === today && t.type === 'dispense')
        const todayUsage = todayTransactions.reduce((acc, curr) => acc + curr.amount, 0)

        const lastRefill = transactions.find(t => t.type === 'refill')

        // Calculate total dispensed all time
        const totalDispensed = transactions
            .filter(t => t.type === 'dispense')
            .reduce((acc, curr) => acc + curr.amount, 0)

        return {
            todayUsage,
            totalDispensed,
            lastRefill: lastRefill?.date || '---',
            levelPercentage: Math.max(0, Math.min(100, (currentLevel / TANK_CAPACITY) * 100))
        }
    }, [transactions, currentLevel])

    const chartData = useMemo(() => {
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const d = new Date()
            d.setDate(d.getDate() - i)
            return d.toISOString().split('T')[0]
        }).reverse()

        return last7Days.map(date => {
            const dayUsage = transactions
                .filter(t => t.date === date && t.type === 'dispense')
                .reduce((acc, curr) => acc + curr.amount, 0)
            return {
                name: date,
                amount: dayUsage
            }
        })
    }, [transactions])

    const handleAddTransaction = async (type: 'refill' | 'dispense') => {
        if (!formAmount || isNaN(parseFloat(formAmount))) {
            return notifications.error(language === 'ar' ? "يرجى إدخال كمية صحيحة" : "Quantité invalide")
        }

        if (type === 'dispense' && !formVehicle) {
            return notifications.error(language === 'ar' ? "يرجى تحديد الآلية" : "Véhicule requis")
        }

        try {
            const data = {
                date: formDate,
                time: formTime,
                type,
                category: type === 'dispense' ? formCategory : undefined,
                bon_number: formBon,
                vehicle_id: type === 'refill' ? 'MAIN_TANK' : formVehicle,
                driver_name: formDriver || '---',
                amount: parseFloat(formAmount),
                notes: formNotes,
                created_at: new Date().toISOString()
            };

            if (editingId) {
                await db.fuel_transactions.update(editingId, data);
                notifications.success(language === 'ar' ? "تم التحديث بنجاح" : "Mis à jour avec succès");
            } else {
                await db.fuel_transactions.add(data);
                notifications.success(language === 'ar' ? "تم التسجيل بنجاح" : "Enregistré avec succès");
            }

            setShowRefillForm(false)
            setShowDispenseForm(false)
            setEditingId(null)
            resetForm()
            fetchTransactions()
        } catch (error) {
            notifications.error("Error")
        }
    }

    const resetForm = () => {
        setFormAmount("")
        setFormVehicle("")
        setFormDriver("")
        setFormNotes("")
        setFormBon("")
        setFormDate(new Date().toISOString().split('T')[0])
        setFormTime(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))
        setFormCategory('interne')
    }

    const handleEdit = (t: FuelTransaction) => {
        setEditingId(t.id || null);
        setFormDate(t.date);
        setFormTime(t.time);
        setFormAmount(t.amount.toString());
        setFormVehicle(t.vehicle_id === 'MAIN_TANK' ? '' : t.vehicle_id);
        setFormDriver(t.driver_name === '---' ? '' : t.driver_name);
        setFormNotes(t.notes || "");
        setFormBon(t.bon_number || "");
        if (t.category) setFormCategory(t.category);

        if (t.type === 'refill') {
            setShowRefillForm(true);
            setShowDispenseForm(false);
        } else {
            setShowDispenseForm(true);
            setShowRefillForm(false);
        }
    }

    const handleDelete = async (id?: number) => {
        if (!id) return;
        if (confirm(language === 'ar' ? "هل أنت متأكد من حذف هذه العملية؟" : "Supprimer cette opération ?")) {
            await db.fuel_transactions.delete(id);
            notifications.success(language === 'ar' ? "تم الحذف" : "Supprimé");
            fetchTransactions();
        }
    }

    return (
        <div className="space-y-8 bg-slate-50/50 p-6 rounded-3xl">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Gauge Card - Redesigned */}
                <div className="lg:col-span-1 bg-white rounded-[2rem] border border-slate-200 p-8 shadow-xl shadow-slate-300/50 flex flex-col items-center relative overflow-hidden">

                    <h3 className="text-lg font-bold text-slate-800 mb-8 w-full text-center tracking-tight">
                        {language === 'ar' ? 'مستوى الوقود' : 'Niveau Carburant'}
                    </h3>

                    {/* Premium Sport Gauge */}
                    <div className="relative h-64 w-64 flex items-center justify-center">
                        <svg className="w-full h-full" viewBox="0 0 240 240">
                            <defs>
                                <linearGradient id="metal-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#f8fafc" />
                                    <stop offset="100%" stopColor="#e2e8f0" />
                                </linearGradient>
                                <filter id="drop-shadow" x="-50%" y="-50%" width="200%" height="200%">
                                    <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000" floodOpacity="0.1" />
                                </filter>
                                <filter id="inner-glow" x="-50%" y="-50%" width="200%" height="200%">
                                    <feGaussianBlur stdDeviation="2" result="coloredBlur" />
                                    <feMerge>
                                        <feMergeNode in="coloredBlur" />
                                        <feMergeNode in="SourceGraphic" />
                                    </feMerge>
                                </filter>
                            </defs>

                            {/* Bezel */}
                            <circle cx="120" cy="120" r="110" fill="url(#metal-gradient)" stroke="#cbd5e1" strokeWidth="1" filter="url(#drop-shadow)" />
                            <circle cx="120" cy="120" r="95" fill="white" stroke="#e2e8f0" strokeWidth="1" />

                            {/* Color Zones (Thicker and cleaner) */}
                            {/* Critical (0-15%) - Enhanced Red */}
                            <path d="M 68 185 A 85 85 0 0 1 35 120" fill="none" stroke="#fecaca" strokeWidth="14" strokeLinecap="butt" />
                            <path d="M 68 185 A 85 85 0 0 1 35 120" fill="none" stroke="#dc2626" strokeWidth="14" strokeLinecap="butt" strokeDasharray="6 6" className="opacity-60" />

                            {/* Low (15-40%) - Enhanced Orange */}
                            <path d="M 35 120 A 85 85 0 0 1 65 60" fill="none" stroke="#fed7aa" strokeWidth="14" strokeLinecap="butt" />
                            <path d="M 35 120 A 85 85 0 0 1 65 60" fill="none" stroke="#ea580c" strokeWidth="3" strokeLinecap="butt" className="opacity-50" />

                            {/* Normal (40-100%) - Enhanced Green */}
                            <path d="M 65 60 A 85 85 0 0 1 205 120" fill="none" stroke="#bbf7d0" strokeWidth="14" strokeLinecap="butt" />
                            <path d="M 205 120 A 85 85 0 0 1 172 185" fill="none" stroke="#bbf7d0" strokeWidth="14" strokeLinecap="butt" />
                            <path d="M 65 60 A 85 85 0 0 1 205 120" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="butt" className="opacity-50" />
                            <path d="M 205 120 A 85 85 0 0 1 172 185" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="butt" className="opacity-50" />

                            {/* Ticks */}
                            <g transform="translate(120, 120)">
                                {[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((t) => {
                                    const angle = 150 + (t / 100) * 240; // 240 degree span (150 to 390)
                                    const isMajor = t % 20 === 0;
                                    const rad = (angle * Math.PI) / 180;

                                    const startR = 88;
                                    const endR = isMajor ? 80 : 84;

                                    const x1 = startR * Math.cos(rad);
                                    const y1 = startR * Math.sin(rad);
                                    const x2 = endR * Math.cos(rad);
                                    const y2 = endR * Math.sin(rad);

                                    // Calculate Liters for label
                                    const literValue = (t / 100) * TANK_CAPACITY;
                                    // Format number (e.g. 2000, 4000) - maybe divide by 1000 and add 'k' if big, or just simple numbers
                                    const label = literValue === 0 ? '0' : literValue === TANK_CAPACITY ? (literValue / 1000) + 'k' : literValue.toString();

                                    return (
                                        <g key={t}>
                                            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={isMajor ? "#475569" : "#94a3b8"} strokeWidth={isMajor ? 2.5 : 1} />
                                            {isMajor && (
                                                <text
                                                    x={65 * Math.cos(rad)}
                                                    y={65 * Math.sin(rad)}
                                                    textAnchor="middle"
                                                    dy="4"
                                                    className="text-[9px] font-bold fill-slate-600 font-mono"
                                                    transform={`rotate(0)`}
                                                >
                                                    {label}
                                                </text>
                                            )}
                                        </g>
                                    )
                                })}
                            </g>

                            {/* Needle */}
                            <g
                                style={{
                                    transformOrigin: "120px 120px",
                                    transform: `rotate(${(Math.min(100, Math.max(0, stats.levelPercentage)) / 100) * 240 - 120}deg)`,
                                    transition: "transform 1s cubic-bezier(0.2, 0.8, 0.2, 1)"
                                }}
                            >
                                <circle cx="120" cy="120" r="14" fill="#0f172a" className="drop-shadow-lg" />
                                <path d="M 120 120 L 116 120 L 120 25 L 124 120 Z" fill="#0f172a" className="drop-shadow-md" />
                                <circle cx="120" cy="120" r="5" fill="#dc2626" className="drop-shadow-sm" />
                            </g>
                        </svg>

                        {/* Digital Readout */}
                        <div className="absolute bottom-16 text-center">
                            <div className="text-2xl font-black text-slate-800 font-mono tracking-tighter">
                                {currentLevel.toLocaleString()}
                                <span className="text-xs text-slate-400 ml-1 font-bold">L</span>
                            </div>
                        </div>
                    </div>

                    <div className="mt-2 text-center w-full px-8">
                        <div className="flex justify-center pt-4 mt-2">
                            <GlassButton
                                onClick={() => { setShowRefillForm(true); setShowDispenseForm(false); }}
                                className="bg-green-600/90 text-white hover:bg-green-700 border-green-500"
                            >
                                <Droplets className="w-4 h-4 mr-2" />
                                {language === 'ar' ? 'ملء الخزان' : 'Remplir Réservoir'}
                            </GlassButton>
                        </div>
                    </div>

                    {/* Mechanical Counter - Grey Theme (Moved Here) */}
                    <div className="mt-8 w-full flex justify-center">
                        <div className="bg-slate-50 px-6 py-4 rounded-xl shadow-inner border border-slate-200 flex items-center gap-1.5 relative group hover:-translate-y-0.5 transition-transform duration-300">
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 bg-slate-50 text-slate-400 text-[9px] font-bold px-2 py-0.5 rounded-full tracking-widest border border-slate-200 shadow-sm whitespace-nowrap z-20">
                                {language === 'ar' ? 'إجمالي المصروف' : 'TOTAL DISTRIBUÉ'}
                            </div>

                            {/* Digits */}
                            {stats.totalDispensed.toFixed(0).padStart(7, '0').split('').map((digit, i) => (
                                <div key={i} className="relative w-7 h-10 bg-slate-900 rounded flex items-center justify-center overflow-hidden shadow-md border border-slate-700 perspective-1000">
                                    <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/20 opacity-80 z-20" />
                                    <span className="text-2xl font-mono font-bold text-slate-100 z-10" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.5)' }}>
                                        {digit}
                                    </span>
                                    <div className="absolute top-1/2 w-full h-[1px] bg-white/10 z-0" />
                                </div>
                            ))}
                            <div className="ml-1 flex flex-col justify-end h-9 pb-1">
                                <span className="text-slate-400 font-bold text-sm">L</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Historique Récent - Next to Gauge - DISPENSE ONLY */}
                <div className="lg:col-span-2 bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
                    <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h3 className="text-lg font-black text-slate-800">{language === 'ar' ? 'سجل تعبئة الآليات' : 'Historique Alimentations'}</h3>
                            <p className="text-slate-400 text-sm font-medium mt-1">
                                {language === 'ar' ? 'عمليات تعبئة الشاحنات والآليات' : 'Opérations de ravitaillement des véhicules'}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <GlassButton
                                onClick={() => { setShowDispenseForm(true); setShowRefillForm(false); }}
                                className="bg-purple-600/90 text-white hover:bg-purple-700 border-purple-500"
                            >
                                <Fuel className="w-4 h-4 mr-2" />
                                {language === 'ar' ? 'تعبئة آلية' : 'Alimenter Véhicule'}
                            </GlassButton>
                        </div>
                    </div>

                    <div className="p-6 max-h-[500px] overflow-y-auto">
                        {transactions.filter(t => t.type === 'dispense').length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 gap-3">
                                <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300">
                                    <Fuel className="w-8 h-8" />
                                </div>
                                <div className="text-slate-400 font-medium">
                                    {language === 'ar' ? 'لا توجد عمليات تعبئة' : 'Aucune opération d\'alimentation'}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {transactions.filter(t => t.type === 'dispense').slice(0, 10).map((t, i) => (
                                    <div
                                        key={t.id || i}
                                        className="group relative rounded-xl p-3 transition-all duration-200 hover:shadow-md bg-white hover:bg-slate-50 border border-slate-100"
                                    >
                                        <div className="flex items-center gap-3">
                                            {/* Fuel Icon */}
                                            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-purple-50 text-purple-600">
                                                <Droplets className="w-4 h-4" />
                                            </div>

                                            {/* Amount Section */}
                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                <div className="h-10 w-1 bg-gradient-to-b rounded-full from-purple-400 to-purple-600" />
                                                <div className="text-left">
                                                    <div className="font-black text-lg font-mono tracking-tight leading-none text-purple-600">
                                                        -{t.amount.toLocaleString()}
                                                        <span className="text-[10px] text-slate-400 ml-0.5">L</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Bon Number */}
                                            <div className="flex-shrink-0">
                                                <span className="font-mono text-[10px] font-bold text-slate-500 bg-white px-2 py-1 rounded-md border border-slate-200">
                                                    #{t.bon_number || '---'}
                                                </span>
                                            </div>

                                            {/* Details Section */}
                                            <div className="flex items-center gap-2 flex-1 min-w-0">
                                                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-purple-50 text-purple-600">
                                                    <ArrowDownCircle className="w-4 h-4" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-xs text-slate-800 truncate">
                                                        {t.vehicle_id === 'MAIN_TANK' || t.vehicle_id === 'main_tank'
                                                            ? (language === 'ar' ? 'خزان رئيسي' : 'Réservoir Principal')
                                                            : t.vehicle_id
                                                        }
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 font-medium">
                                                        {language === 'ar' ? 'صرف' : 'Dispense'}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Driver */}
                                            <div className="hidden lg:block flex-shrink-0 text-center min-w-[80px]">
                                                <div className="font-medium text-xs text-slate-600 truncate">{t.driver_name || '---'}</div>
                                            </div>

                                            {/* Date & Time */}
                                            <div className="flex-shrink-0 text-right min-w-[90px]">
                                                <div className="font-semibold text-xs text-slate-700">{format(new Date(t.date), 'dd MMM yyyy')}</div>
                                                <div className="text-[10px] text-slate-400">{t.time}</div>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                                <button
                                                    onClick={() => handleEdit(t)}
                                                    className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 transition-colors"
                                                >
                                                    <Edit2 className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(t.id!)}
                                                    className="p-1.5 hover:bg-red-50 rounded-lg text-red-600 transition-colors"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Historique Récent - Bottom - REFILL ONLY */}
            <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-black text-slate-800">{language === 'ar' ? 'سجل تعبئة الخزان' : 'Historique Ravitaillements'}</h3>
                        <p className="text-slate-400 text-sm font-medium mt-1">
                            {language === 'ar' ? 'عمليات ملء الخزان الرئيسي' : 'Opérations de remplissage du réservoir principal'}
                        </p>
                    </div>
                </div>

                <div className="p-6 max-h-[500px] overflow-y-auto">
                    {transactions.filter(t => t.type === 'refill').length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 gap-3">
                            <div className="h-16 w-16 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300">
                                <Droplets className="w-8 h-8" />
                            </div>
                            <div className="text-slate-400 font-medium">
                                {language === 'ar' ? 'لا توجد عمليات تعبئة' : 'Aucune opération de ravitaillement'}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {transactions.filter(t => t.type === 'refill').slice(0, 10).map((t, i) => (
                                <div
                                    key={t.id || i}
                                    className="group relative rounded-xl p-3 transition-all duration-200 hover:shadow-md bg-slate-100 hover:bg-slate-200"
                                >
                                    <div className="flex items-center gap-3">
                                        {/* Fuel Icon */}
                                        <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-slate-200 text-slate-600">
                                            <Droplets className="w-4 h-4" />
                                        </div>

                                        {/* Amount Section */}
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            <div className="h-10 w-1 bg-gradient-to-b rounded-full from-slate-400 to-slate-600" />
                                            <div className="text-left">
                                                <div className="font-black text-lg font-mono tracking-tight leading-none text-slate-700">
                                                    +{t.amount.toLocaleString()}
                                                    <span className="text-[10px] text-slate-400 ml-0.5">L</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Bon Number */}
                                        <div className="flex-shrink-0">
                                            <span className="font-mono text-[10px] font-bold text-slate-500 bg-white px-2 py-1 rounded-md border border-slate-200">
                                                #{t.bon_number || '---'}
                                            </span>
                                        </div>

                                        {/* Details Section */}
                                        <div className="flex items-center gap-2 flex-1 min-w-0">
                                            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-slate-200 text-slate-600">
                                                <ArrowUpCircle className="w-4 h-4" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="font-bold text-xs text-slate-800 truncate">
                                                    {t.vehicle_id === 'MAIN_TANK' || t.vehicle_id === 'main_tank'
                                                        ? (language === 'ar' ? 'خزان رئيسي' : 'Réservoir Principal')
                                                        : t.vehicle_id
                                                    }
                                                </div>
                                                <div className="text-[10px] text-slate-400 font-medium">
                                                    {language === 'ar' ? 'ملء' : 'Ravitaillement'}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Driver */}
                                        <div className="hidden lg:block flex-shrink-0 text-center min-w-[80px]">
                                            <div className="font-medium text-xs text-slate-600 truncate">{t.driver_name || '---'}</div>
                                        </div>

                                        {/* Date & Time */}
                                        <div className="flex-shrink-0 text-right min-w-[90px]">
                                            <div className="font-semibold text-xs text-slate-700">{format(new Date(t.date), 'dd MMM yyyy')}</div>
                                            <div className="text-[10px] text-slate-400">{t.time}</div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                                            <button
                                                onClick={() => handleEdit(t)}
                                                className="p-1.5 hover:bg-blue-50 rounded-lg text-blue-600 transition-colors"
                                            >
                                                <Edit2 className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(t.id!)}
                                                className="p-1.5 hover:bg-red-50 rounded-lg text-red-600 transition-colors"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Form Overlay - Unified Design */}
            {(showRefillForm || showDispenseForm) && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl animate-in zoom-in duration-300" dir={language === 'ar' ? 'rtl' : 'ltr'}>
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-slate-200">
                            <h3 className="text-2xl font-bold text-slate-900">
                                {editingId
                                    ? (language === 'ar' ? 'تعديل البيانات' : 'Modifier les données')
                                    : (showRefillForm
                                        ? (language === 'ar' ? 'ملء الخزان' : 'Ravitaillement')
                                        : (language === 'ar' ? 'صرف وقود' : 'Alimenter Véhicule')
                                    )
                                }
                            </h3>
                            <button
                                onClick={() => { setShowRefillForm(false); setShowDispenseForm(false); setEditingId(null); resetForm(); }}
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                            >
                                <X className="h-5 w-5 text-slate-500" />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="p-6 space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">{language === 'ar' ? 'التاريخ' : 'Date'}</label>
                                    <Input
                                        type="date"
                                        value={formDate}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormDate(e.target.value)}
                                        className="font-medium"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">{language === 'ar' ? 'الوقت' : 'Heure'}</label>
                                    <Input
                                        type="time"
                                        value={formTime}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormTime(e.target.value)}
                                        className="font-medium"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">{language === 'ar' ? 'رقم الوصل' : 'N° Bon'}</label>
                                    <Input
                                        type="text"
                                        placeholder="123456"
                                        value={formBon}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormBon(e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">{language === 'ar' ? 'الكمية (L)' : 'Quantité (L)'}</label>
                                    <Input
                                        type="number"
                                        placeholder="0"
                                        value={formAmount}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormAmount(e.target.value)}
                                    />
                                </div>

                                {showDispenseForm && (
                                    <>
                                        <div>
                                            <label className="block text-sm font-semibold text-slate-700 mb-2">{language === 'ar' ? 'التصنيف' : 'Catégorie'}</label>
                                            <select
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                                value={formCategory}
                                                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFormCategory(e.target.value as any)}
                                            >
                                                <option value="interne">Interne</option>
                                                <option value="location">Location</option>
                                                <option value="transport">Transport</option>
                                                <option value="extern">Extern</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-slate-700 mb-2">{language === 'ar' ? 'الآلية' : 'Véhicule'}</label>
                                            <Input
                                                type="text"
                                                placeholder="Vehicle ID..."
                                                value={formVehicle}
                                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormVehicle(e.target.value)}
                                            />
                                        </div>
                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-semibold text-slate-700 mb-2">{language === 'ar' ? 'السائق' : 'Chauffeur'}</label>
                                            <Input
                                                type="text"
                                                placeholder="Driver Name..."
                                                value={formDriver}
                                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormDriver(e.target.value)}
                                            />
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Footer Buttons */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 mt-6">
                                <GlassButton
                                    onClick={() => { setShowRefillForm(false); setShowDispenseForm(false); setEditingId(null); resetForm(); }}
                                >
                                    {language === 'ar' ? 'إلغاء' : 'Annuler'}
                                </GlassButton>
                                <GlassButton
                                    onClick={() => handleAddTransaction(showRefillForm ? 'refill' : 'dispense')}
                                    className={cn(
                                        showRefillForm
                                            ? "text-green-600 border-green-200"
                                            : "text-purple-600 border-purple-200"
                                    )}
                                >
                                    <CheckCircle2 className="w-4 h-4 mr-2" />
                                    {editingId
                                        ? (language === 'ar' ? 'حفظ التعديلات' : 'Enregistrer')
                                        : (language === 'ar' ? 'تأكيد العملية' : 'Confirmer')
                                    }
                                </GlassButton>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}
