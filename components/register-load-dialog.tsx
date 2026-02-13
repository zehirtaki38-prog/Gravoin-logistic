"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { GlassButton } from "@/components/ui/glass-button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar as CalendarIcon, Clock, Pencil, Truck } from "lucide-react"
import { format } from "date-fns"
import { useLanguage } from "@/contexts/language-context"
import AnimatedButton from "@/components/ui/animated-button"
import { QRScanner } from "@/components/qr-scanner"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { db } from "@/lib/db"

interface LoadData {
    id?: string
    receipt_id: string
    driver: string
    truck: string
    type: string
    volume: string
    date: string
    time: string
    company?: string
}

interface RegisterLoadDialogProps {
    onSave?: (load: LoadData) => void | Promise<void>
    initialData?: LoadData
    trigger?: React.ReactNode
    allLoads?: any[]
}


export function RegisterLoadDialog({ onSave, initialData, trigger, allLoads }: RegisterLoadDialogProps) {
    const { t, language } = useLanguage()
    const [date, setDate] = React.useState("")
    const [time, setTime] = React.useState("")
    const [open, setOpen] = React.useState(false)

    // Form States
    const [driver, setDriver] = React.useState("")
    const [truck, setTruck] = React.useState("")
    const [material, setMaterial] = React.useState("")
    const [volume, setVolume] = React.useState("")
    const [receipt, setReceipt] = React.useState("")
    const [company, setCompany] = React.useState("FEDAB")
    const [showScanner, setShowScanner] = React.useState(false)
    const [manualDateEdit, setManualDateEdit] = React.useState(false)
    const [manualTimeEdit, setManualTimeEdit] = React.useState(false)
    const [showDateTimeDialog, setShowDateTimeDialog] = React.useState(false)
    const [tempDate, setTempDate] = React.useState("")
    const [tempTime, setTempTime] = React.useState("")
    const [archivedLoads, setArchivedLoads] = React.useState<any[]>([])

    // Load archived loads for suggestions
    React.useEffect(() => {
        const loadArchivedLoads = async () => {
            try {
                const loads = await db.archived_loads.toArray()
                setArchivedLoads(loads)
            } catch (error) {
                console.error('Error loading archived loads:', error)
            }
        }
        loadArchivedLoads()
    }, [])

    // Combine current and archived loads for suggestions
    const allLoadsForSuggestions = React.useMemo(() => {
        return [...(allLoads || []), ...archivedLoads]
    }, [allLoads, archivedLoads])

    // Handle QR Code Scan
    const handleQRScan = (data: string) => {
        try {
            const parsed = JSON.parse(data)
            if (parsed.truck) setTruck(parsed.truck)
            if (parsed.driver) setDriver(parsed.driver)
            if (parsed.company) setCompany(parsed.company)
            setShowScanner(false)
        } catch (err) {
            console.error("Invalid QR code data:", err)
            setShowScanner(false)
        }
    }

    // List of default materials (to ensure they always exist)
    const defaultMaterials = React.useMemo(() => [
        { value: "sand", label: t("sand") },
        { value: "gravel_04", label: "0/4" },
        { value: "gravel_08", label: "0/8" }
    ], [t])

    // Extract unique materials from history that aren't in defaults
    const dynamicMaterials = React.useMemo(() => {
        if (!allLoadsForSuggestions || allLoadsForSuggestions.length === 0) return []

        const knownLabels = new Set(defaultMaterials.map(m => m.label.toLowerCase()))
        const uniqueFromHistory = new Set<string>()

        allLoadsForSuggestions.forEach(load => {
            if (load.type && !knownLabels.has(load.type.toLowerCase())) {
                uniqueFromHistory.add(load.type)
            }
        })

        return Array.from(uniqueFromHistory).map(type => ({
            value: type.toLowerCase().replace(/[\s/]/g, '_'),
            label: type
        }))
    }, [allLoadsForSuggestions, defaultMaterials])

    // Extract unique drivers from history
    const uniqueDrivers = React.useMemo(() => {
        if (!allLoadsForSuggestions || allLoadsForSuggestions.length === 0) return []
        const drivers = new Set<string>()
        allLoadsForSuggestions.forEach(load => {
            if (load.driver && load.driver.trim()) {
                drivers.add(load.driver.trim())
            }
        })
        return Array.from(drivers).sort()
    }, [allLoadsForSuggestions])

    // Extract unique trucks from history
    const uniqueTrucks = React.useMemo(() => {
        if (!allLoadsForSuggestions || allLoadsForSuggestions.length === 0) return []
        const trucks = new Set<string>()
        allLoadsForSuggestions.forEach(load => {
            if (load.truck && load.truck.trim()) {
                trucks.add(load.truck.trim().toUpperCase())
            }
        })
        return Array.from(trucks).sort()
    }, [allLoadsForSuggestions])

    // Filtered suggestions for autocomplete
    const [driverSuggestions, setDriverSuggestions] = React.useState<string[]>([])
    const [truckSuggestions, setTruckSuggestions] = React.useState<string[]>([])
    const [showDriverSuggestions, setShowDriverSuggestions] = React.useState(false)
    const [showTruckSuggestions, setShowTruckSuggestions] = React.useState(false)

    // Filter driver suggestions
    React.useEffect(() => {
        if (driver.length > 0) {
            const filtered = uniqueDrivers.filter(d =>
                d.toLowerCase().includes(driver.toLowerCase())
            ).slice(0, 5)
            setDriverSuggestions(filtered)
        } else {
            setDriverSuggestions([])
        }
    }, [driver, uniqueDrivers])

    // Filter truck suggestions
    React.useEffect(() => {
        if (truck.length > 0) {
            const filtered = uniqueTrucks.filter(t =>
                t.toLowerCase().includes(truck.toLowerCase())
            ).slice(0, 5)
            setTruckSuggestions(filtered)
        } else {
            setTruckSuggestions([])
        }
    }, [truck, uniqueTrucks])

    const allMaterialOptions = React.useMemo(() => [...defaultMaterials, ...dynamicMaterials], [defaultMaterials, dynamicMaterials])

    // Simple helper to map current database types back to form values
    const mapTypeToValue = (type: string) => {
        if (!type) return 'sand'
        const t = type.toLowerCase()
        if (t.includes('0/4')) return 'gravel_04'
        if (t.includes('0/8')) return 'gravel_08'
        if (t.includes('sand') || t.includes('رمل')) return 'sand'

        // Match against dynamic values
        const match = dynamicMaterials.find(m => m.label.toLowerCase() === t)
        return match ? match.value : 'sand'
    }

    // Effect to handle "Smart Memory" auto-fill
    React.useEffect(() => {
        if (!truck || initialData || !allLoadsForSuggestions || allLoadsForSuggestions.length === 0) return

        // Try to find the most recent load for this truck
        // Normalize truck ID for comparison (remove spaces/dashes if necessary)
        const normalizedTruck = truck.trim().toLowerCase()
        if (normalizedTruck.length < 3) return // Don't trigger too early

        const history = allLoadsForSuggestions.find(l =>
            l.truck.toLowerCase().replace(/[-\s]/g, '') === normalizedTruck.replace(/[-\s]/g, '')
        )

        if (history) {
            // Found a match! Auto-fill if current fields are empty
            if (!driver) setDriver(history.driver)
            if (!material) setMaterial(mapTypeToValue(history.type))
            if (!volume) setVolume(history.volume)
            if (history.company && !company) setCompany(history.company)
        }
    }, [truck, allLoadsForSuggestions, initialData, driver, material, volume, company])

    // Effect to handle auto-incrementing receipt number
    React.useEffect(() => {
        if (!open) {
            setManualDateEdit(false)
            setManualTimeEdit(false)
            return
        }
        if (initialData) return

        const calculateNextReceipt = async () => {
            let maxReceipt = 0;

            // 1. Check current loads
            if (allLoads && allLoads.length > 0) {
                for (const load of allLoads) {
                    const cleanId = (load.receipt_id || "").replace(/[^0-9]/g, '');
                    const num = parseInt(cleanId);
                    if (!isNaN(num) && num > maxReceipt) {
                        maxReceipt = num;
                    }
                }
            }

            // 2. Check archived loads from previous month
            try {
                const archivedLoads = await db.archived_loads.toArray();
                for (const load of archivedLoads) {
                    const cleanId = (load.receipt_id || "").replace(/[^0-9]/g, '');
                    const num = parseInt(cleanId);
                    if (!isNaN(num) && num > maxReceipt) {
                        maxReceipt = num;
                    }
                }
            } catch (error) {
                console.error('Error fetching archived loads:', error);
            }

            // Set next receipt number
            setReceipt(maxReceipt > 0 ? (maxReceipt + 1).toString() : "1001");
        };

        calculateNextReceipt();
    }, [open, allLoads, initialData])

    // Update time continuously when dialog is open ONLY for fields NOT in manual edit mode
    React.useEffect(() => {
        if (initialData) return;
        if (manualDateEdit && manualTimeEdit) return; // Both locked

        const updateTime = () => {
            const now = new Date()

            // Format to Morocco Time (Africa/Casablanca) using 'sv-SE' and explicit h23 cycle
            const moroccoDate = now.toLocaleDateString('sv-SE', { timeZone: 'Africa/Casablanca' })
            const moroccoTime = now.toLocaleTimeString('sv-SE', {
                timeZone: 'Africa/Casablanca',
                hourCycle: 'h23',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            })

            if (!manualDateEdit) setDate(moroccoDate)
            if (!manualTimeEdit) setTime(moroccoTime)
        }

        updateTime()
        const timer = setInterval(updateTime, 1000)
        return () => clearInterval(timer)
    }, [initialData, manualDateEdit, manualTimeEdit])


    // Effect to populate data if initialData is provided (Edit Mode)
    React.useEffect(() => {
        if (initialData) {
            setDriver(initialData.driver || "")
            setTruck(initialData.truck || "")
            // Map type display back to value roughly
            const rawType = initialData.type === "Sand" || initialData.type === "رمل" ? "sand" :
                (initialData.type === "0/4" ? "gravel_04" :
                    (initialData.type === "0/8" ? "gravel_08" : "sand"))
            setMaterial(rawType)
            setVolume(initialData.volume || "")
            setReceipt(initialData.receipt_id || "")
            setDate(initialData.date || "")
            setTime(initialData.time || "")
            setCompany(initialData.company || "FEDAB")
        }
    }, [initialData])

    const handleSubmit = () => {
        if (onSave) {
            const now = new Date()
            // USE ISO FORMAT INTERNALLY YYYY-MM-DD
            const dateStr = date || format(now, 'yyyy-MM-dd')
            const timeStr = time || format(now, 'HH:mm:ss')

            const newLoad = {
                id: initialData?.id || receipt,
                receipt_id: receipt,
                driver: driver,
                truck: truck,
                date: dateStr,
                time: timeStr,
                type: allMaterialOptions.find(opt => opt.value === material)?.label || material,
                volume: volume,
                company: company,
                rawDate: now
            }
            onSave(newLoad)
            setOpen(false)

            // Reset fields
            setDriver("")
            setTruck("")
            setMaterial("")
            setVolume("")
            setReceipt("")
            setCompany("FEDAB") // Reset to default
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger ? trigger : (
                    <AnimatedButton className="w-full sm:w-auto" />
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto border-none shadow-2xl">
                <DialogHeader className="pb-4">
                    <DialogTitle className="text-xl flex items-center gap-2 text-indigo-950">
                        <div className="p-2 bg-indigo-50 rounded-lg">
                            <Truck className="h-5 w-5 text-indigo-600" />
                        </div>
                        {t("registerLoadTitle")}
                    </DialogTitle>
                </DialogHeader>
                <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
                    <div className="grid gap-3 py-2">

                        {/* Company Selection - Quick Toggle Buttons */}
                        <div className="flex items-center justify-between py-3 px-4 bg-slate-50 rounded-xl border border-slate-200">
                            <Label className="font-bold text-slate-800 text-sm">
                                {language === 'ar' ? 'الشركة' : 'Société'}
                            </Label>
                            <div className="flex items-center gap-1 bg-slate-200/50 p-1 rounded-lg">
                                <button
                                    type="button"
                                    onClick={() => setCompany("FEDAB")}
                                    className={cn(
                                        "px-5 py-1.5 rounded-md text-xs font-black transition-all duration-200",
                                        company === "FEDAB"
                                            ? "bg-indigo-600 text-white shadow-md"
                                            : "text-slate-500 hover:bg-white/50"
                                    )}
                                >
                                    FEDAB
                                </button>
                                <div className="w-px h-4 bg-slate-300 mx-1" />
                                <button
                                    type="button"
                                    onClick={() => setCompany("Abdrahim")}
                                    className={cn(
                                        "px-5 py-1.5 rounded-md text-xs font-black transition-all duration-200",
                                        company === "Abdrahim"
                                            ? "bg-indigo-600 text-white shadow-md"
                                            : "text-slate-500 hover:bg-white/50"
                                    )}
                                >
                                    Abdrahim
                                </button>
                            </div>
                        </div>

                        {/* Row 1: Driver Name */}
                        <div className="flex flex-col gap-2 relative">
                            <Label htmlFor="driver" className="font-semibold text-slate-700 text-sm">
                                {t("driverName")}
                            </Label>
                            <Input
                                id="driver"
                                value={driver}
                                onChange={(e) => setDriver(e.target.value)}
                                onFocus={() => setShowDriverSuggestions(true)}
                                onBlur={() => setTimeout(() => setShowDriverSuggestions(false), 200)}
                                placeholder={t("driverNamePlaceholder")}
                                className="h-11 text-base font-medium border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                                dir="auto"
                                autoComplete="off"
                            />
                            {showDriverSuggestions && driverSuggestions.length > 0 && (
                                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                                    {driverSuggestions.map((suggestion, index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            onClick={() => {
                                                setDriver(suggestion)
                                                setShowDriverSuggestions(false)
                                            }}
                                            className="w-full text-left px-4 py-2 hover:bg-blue-50 transition-colors text-sm font-medium text-slate-700 first:rounded-t-lg last:rounded-b-lg"
                                        >
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Row 2: Truck & Receipt */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-2 relative">
                                <Label htmlFor="truck-id" className="font-semibold text-slate-700 text-sm">
                                    {t("truckId")}
                                </Label>
                                <Input
                                    id="truck-id"
                                    value={truck}
                                    onChange={(e) => setTruck(e.target.value.toUpperCase())}
                                    onFocus={() => setShowTruckSuggestions(true)}
                                    onBlur={() => setTimeout(() => setShowTruckSuggestions(false), 200)}
                                    placeholder={t("truckIdPlaceholder")}
                                    className="h-11 text-base font-mono uppercase border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                                    autoComplete="off"
                                />
                                {showTruckSuggestions && truckSuggestions.length > 0 && (
                                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                                        {truckSuggestions.map((suggestion, index) => (
                                            <button
                                                key={index}
                                                type="button"
                                                onClick={() => {
                                                    setTruck(suggestion)
                                                    setShowTruckSuggestions(false)
                                                }}
                                                className="w-full text-left px-4 py-2 hover:bg-blue-50 transition-colors text-sm font-mono font-medium text-slate-700 first:rounded-t-lg last:rounded-b-lg"
                                            >
                                                {suggestion}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="receipt" className="font-semibold text-slate-700 text-sm">
                                    {t("receiptNumber")}
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="receipt"
                                        value={receipt}
                                        onChange={(e) => setReceipt(e.target.value)}
                                        placeholder="Enter receipt number..."
                                        className="h-11 text-base font-mono bg-white border-slate-200 text-slate-900 font-semibold focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                                    />
                                    <div className="absolute right-3 top-3.5">
                                        <div className="bg-slate-100 p-1 rounded-md">
                                            <Pencil className="w-3.5 h-3.5 text-slate-400" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Row 3: Material & Volume */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="material" className="font-semibold text-slate-700 text-sm">
                                    {t("materialType")}
                                </Label>
                                <Select value={material} onValueChange={setMaterial}>
                                    <SelectTrigger id="material" className="h-11 text-sm border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100">
                                        <SelectValue placeholder={t("materialType")} />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white z-[9999] shadow-xl border border-slate-100">
                                        {allMaterialOptions.map(option => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex flex-col gap-2">
                                <Label htmlFor="volume" className="font-semibold text-slate-700 text-sm">
                                    {t("volumeM3")}
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="volume"
                                        type="number"
                                        value={volume}
                                        onChange={(e) => setVolume(e.target.value)}
                                        placeholder={t("volumePlaceholder")}
                                        className="h-11 pr-10 text-base font-semibold border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                                    />
                                    <span className="absolute right-3 top-3 text-sm text-slate-400 font-medium">m³</span>
                                </div>
                            </div>
                        </div>

                        {/* Row 4: Date & Time - Unified */}
                        <div className="pt-2 border-t border-slate-100 mt-2">
                            <div className="flex items-center justify-between py-3 px-4 bg-slate-50 rounded-lg border border-slate-200">
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-2">
                                        <CalendarIcon className="h-5 w-5 text-slate-500" />
                                        <span className="text-sm font-medium text-slate-700">{date || format(new Date(), 'yyyy-MM-dd')}</span>
                                    </div>
                                    <div className="h-5 w-px bg-slate-300" />
                                    <div className="flex items-center gap-2">
                                        <Clock className="h-5 w-5 text-slate-500" />
                                        <span className="text-sm font-mono font-medium text-slate-700">
                                            {time ? time.substring(0, 5) : format(new Date(), 'HH:mm')}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTempDate(date || format(new Date(), 'yyyy-MM-dd'))
                                        setTempTime(time ? time.substring(0, 5) : format(new Date(), 'HH:mm'))
                                        setShowDateTimeDialog(true)
                                    }}
                                    className="p-2 rounded-full hover:bg-red-50 transition-all text-red-500 hover:text-red-600 hover:scale-110 active:scale-95"
                                    title="تعديل"
                                >
                                    <Pencil className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="flex gap-2 sm:gap-2 pt-2">
                        <GlassButton onClick={() => setOpen(false)} size="sm" className="w-full sm:w-auto opacity-70 hover:opacity-100 h-9 text-xs" type="button">
                            {t("cancel")}
                        </GlassButton>
                        <GlassButton type="submit" size="sm" className="w-full sm:w-auto font-bold text-blue-700 border-blue-200 h-9 text-xs">
                            {t("save")}
                        </GlassButton>
                    </DialogFooter>
                </form>
            </DialogContent>

            {/* QR Scanner */}
            {showScanner && (
                <QRScanner
                    onScan={handleQRScan}
                    onClose={() => setShowScanner(false)}
                />
            )}

            {/* Date & Time Edit Dialog */}
            <Dialog open={showDateTimeDialog} onOpenChange={setShowDateTimeDialog}>
                <DialogContent className="sm:max-w-[400px]">
                    <DialogHeader>
                        <DialogTitle className="text-base">تعديل التاريخ والوقت</DialogTitle>
                        <DialogDescription className="text-xs">
                            قم بتعديل التاريخ والوقت حسب الحاجة
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="edit-date" className="text-xs font-semibold text-slate-600">
                                التاريخ / Date
                            </Label>
                            <Input
                                id="edit-date"
                                type="date"
                                value={tempDate}
                                onChange={(e) => setTempDate(e.target.value)}
                                className="h-10 text-sm border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                        </div>
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="edit-time" className="text-xs font-semibold text-slate-600">
                                الوقت / Time
                            </Label>
                            <Input
                                id="edit-time"
                                type="time"
                                value={tempTime}
                                onChange={(e) => setTempTime(e.target.value)}
                                className="h-10 text-sm font-mono border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <GlassButton
                            type="button"
                            onClick={() => setShowDateTimeDialog(false)}
                            className="opacity-70"
                        >
                            إلغاء
                        </GlassButton>
                        <GlassButton
                            type="button"
                            onClick={() => {
                                setDate(tempDate)
                                setTime(tempTime)
                                setManualDateEdit(true)
                                setManualTimeEdit(true)
                                setShowDateTimeDialog(false)
                            }}
                            className="text-blue-700 border-blue-200"
                        >
                            حفظ
                        </GlassButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Dialog>
    )
}
