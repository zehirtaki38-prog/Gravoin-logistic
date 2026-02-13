"use client"

import React, { useState, useMemo, useTransition, useEffect, useRef } from "react"
import { format } from "date-fns"
import { GlassButton } from "@/components/ui/glass-button"
import { LayoutDashboard, ChevronLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/contexts/language-context"
import { Input } from "@/components/ui/input"
import { Load } from "@/types"
import { MemoizedLoadsRow } from "@/components/loads-table-row"
import { LoadsHeader } from "@/components/loads-header"
import { FloatingActionBar } from "@/components/floating-action-bar"
import { EmployeesManagement } from "@/components/employees-management"
import { AnalyticsStatsPage } from "@/components/analytics-stats-page"
import { FuelManagement } from "@/components/fuel-management"
import { EquipmentManagement } from "@/components/equipment-management"
import { MotorOilManagement } from "@/components/motor-oil-management"
import { SandPriceManagement } from "@/components/sand-price-management"
import { FilesManagement } from "@/components/files-management"
import { SettingsPage } from "@/components/settings-page"
import { useLoads } from "@/hooks/use-loads"
import { useLoadsFilters } from "@/hooks/use-loads-filters"
import { notifications } from "@/lib/notifications"
import { exportLoadsToPDFFast } from "@/lib/export-pdf-fast"
import dynamic from "next/dynamic"
import { formatDateDisplay } from "@/lib/formatters"
import { FilterDialog, FilterValues } from "@/components/filter-dialog"

import { MainHeader } from "@/components/main-header"
import { useRouter } from "next/navigation"

const ExportCalendarDialog = dynamic(() => import("@/components/export-calendar-dialog").then(mod => mod.ExportCalendarDialog), { ssr: false })

interface LoadsListProps {
    data: any[]
    readOnly?: boolean
}

export function LoadsList({ data, readOnly = false }: LoadsListProps) {
    const { t, language } = useLanguage()
    const router = useRouter()
    const [isMounted, setIsMounted] = useState(false)
    const [currentUser, setCurrentUser] = useState<any>(null)

    useEffect(() => {
        let user = localStorage.getItem('currentUser')
        if (!user && !readOnly) {
            // Automatically bypass login for development/convenience
            const defaultUser = { id: '1', name: 'Admin', email: 'admin@fedab.com', password: 'admin', role: 'admin' };
            localStorage.setItem('currentUser', JSON.stringify(defaultUser));
            setCurrentUser(defaultUser);
        } else if (user) {
            setCurrentUser(JSON.parse(user))
        }
    }, [readOnly])

    const handleLogout = () => {
        localStorage.removeItem('currentUser')
        window.location.reload() // Reload to trigger AuthBypass and restart session
    }

    // Use useLoads only when NOT in readOnly mode
    const loadsHook = useLoads(readOnly ? [] : data, isMounted && !readOnly, language)

    // Use data directly in readOnly mode, otherwise use loads from hook
    const loads = readOnly ? data : loadsHook.loads
    const isLoading = readOnly ? false : loadsHook.isLoading
    const handleAddLoad = loadsHook.handleAddLoad
    const handleDeleteLoad = loadsHook.handleDeleteLoad
    const handleUpdateLoad = loadsHook.handleUpdateLoad
    const handleBulkDelete = loadsHook.handleBulkDelete
    const handleBulkUpdate = loadsHook.handleBulkUpdate


    const [searchQuery, setSearchQuery] = useState("")
    const [isPending, startTransition] = useTransition()

    // Multi-Edit State
    const [editingIds, setEditingIds] = useState<Set<string>>(new Set())
    const [editForms, setEditForms] = useState<Record<string, Load>>({})

    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [currentView, setCurrentView] = useState<'loads' | 'dashboard'>('loads')
    const [dashboardSection, setDashboardSection] = useState<string | null>(null)
    const [showAnalytics, setShowAnalytics] = useState(false)
    const [isSearchOpen, setIsSearchOpen] = useState(false)
    const [selectedDates, setSelectedDates] = useState<string[]>([])
    const [showExportDialog, setShowExportDialog] = useState(false)
    const [showFilterDialog, setShowFilterDialog] = useState(false)
    const [filters, setFilters] = useState<FilterValues>({ truckNumber: '', materialType: '', company: '' })
    const [isExporting, setIsExporting] = useState(false)
    const searchInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => { setIsMounted(true) }, [])
    useEffect(() => { if (isSearchOpen) searchInputRef.current?.focus() }, [isSearchOpen])

    const getAvailableDates = useMemo(() => Array.from(new Set(loads.map(l => l.date))).sort(), [loads])
    const { normalizeDate, getCurrentMonthDays, getQuickSelectDates } = useLoadsFilters(loads, getAvailableDates)

    const filteredData = useMemo(() => {
        const query = searchQuery.toLowerCase()
        return loads.filter(l => {
            // Search filter
            const matchesSearch = l.truck.toLowerCase().includes(query) || l.driver.toLowerCase().includes(query)

            // Truck number filter
            const matchesTruck = !filters.truckNumber || l.truck.toLowerCase().includes(filters.truckNumber.toLowerCase())

            // Material type filter
            const matchesMaterial = !filters.materialType || l.type === filters.materialType

            // Company filter
            const matchesCompany = !filters.company || (l.company && l.company.trim().toLowerCase() === filters.company.trim().toLowerCase())

            return matchesSearch && matchesTruck && matchesMaterial && matchesCompany
        })
            .sort((a, b) => new Date(`${b.date} ${b.time}`).getTime() - new Date(`${a.date} ${a.time}`).getTime())
    }, [loads, searchQuery, filters])

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        startTransition(() => setSearchQuery(e.target.value))
    }

    // --- Multi-Editing Logic ---
    const startEditing = (items: Load[]) => {
        const newEditForms: Record<string, Load> = {}
        const newEditingIds = new Set<string>()

        items.forEach(item => {
            newEditForms[item.id] = { ...item }
            newEditingIds.add(item.id)
        })

        setEditForms(newEditForms)
        setEditingIds(newEditingIds)
    }

    const cancelEditing = () => {
        setEditingIds(new Set())
        setEditForms({})
    }

    const saveEditing = async () => {
        const idsToSave = Array.from(editingIds);
        if (idsToSave.length === 0) return;

        try {
            await handleBulkUpdate(editForms);
            cancelEditing();
            setSelectedIds([]);
        } catch (e) {
            console.error("Bulk save error", e);
        }
    }

    const handleEditChange = (id: string, field: keyof Load, value: string) => {
        setEditForms(prev => ({
            ...prev,
            [id]: { ...prev[id], [field]: value }
        }))
    }
    // ---------------------------


    const handleExportPDF = async (company: 'ABDRAHIM' | 'FEDAB') => {
        if (selectedDates.length === 0) return notifications.error(language === 'ar' ? 'تاريخ مطلوب' : 'Date required')
        try {
            // Filter by selected dates AND company (using robust matching)
            const dataToExport = loads.filter(l => {
                if (!l.date || !l.company) return false;

                // Normalize dates for stable comparison (YYYY-MM-DD)
                const loadDate = l.date.split('T')[0];
                const isSelectedDate = selectedDates.some(sd => sd.split('T')[0] === loadDate);

                // Case-insensitive and trimmed company comparison
                const matchCompany = l.company.trim().toUpperCase() === company.toUpperCase();

                return isSelectedDate && matchCompany;
            })

            // Check if there are any loads for the selected company
            if (dataToExport.length === 0) {
                notifications.error(
                    language === 'ar'
                        ? `لا توجد حمولات لشركة ${company} في التواريخ المحددة`
                        : `Aucune charge pour ${company} aux dates sélectionnées`
                )
                return
            }

            setIsExporting(true)

            // حساب مجموع المتر مكعب الشهري للشهر المختار والشركة المختارة
            // حساب الإحصائيات المطلوبة
            const todayStr = new Date().toISOString().split('T')[0]
            const todayLoads = loads.filter(l =>
                l.company?.trim().toUpperCase() === company.toUpperCase() &&
                l.date.startsWith(todayStr)
            )
            const todayTotalCount = todayLoads.length

            const currentMonthPrefix = selectedDates[0].substring(0, 7) // مثال: "2026-02"
            const monthlyLoads = loads.filter(l =>
                l.company?.trim().toUpperCase() === company.toUpperCase() &&
                l.date.startsWith(currentMonthPrefix)
            )
            const monthlyTotal = monthlyLoads.reduce((sum, l) => sum + parseFloat(l.volume?.toString() || '0'), 0)
            const monthlyTotalCount = monthlyLoads.length

            await exportLoadsToPDFFast({
                loads: dataToExport,
                language: language as any,
                company,
                monthlyVolume: monthlyTotal,
                monthlyLoadsCount: monthlyTotalCount,
                todayLoadsCount: todayTotalCount,
                texts: {
                    title: 'Report',
                    receipt: t('receipt'),
                    truck: t('truck'),
                    driver: t('driver'),
                    time: t('time'),
                    volume: t('volume'),
                    type: t('type'),
                    date: t('date'),
                    total: 'Total',
                    monthlyVolume: language === 'ar' ? 'المجموع الشهري' : 'Performance Mensuelle'
                } as any
            })
            setShowExportDialog(false); setSelectedDates([])
        } catch (e) { console.error(e) } finally {
            setIsExporting(false)
        }
    }

    if (!isMounted) return null

    const toggleSelection = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
    const toggleSelectAll = (items: Load[]) => setSelectedIds(selectedIds.length === items.length ? [] : items.map(i => i.id))

    const dashboardItems = [
        { id: 'expeditions', name: 'Expéditions', icon: '/icons/expeditions.png', color: 'from-yellow-400 to-orange-500' },
        { id: 'employes', name: 'Employés', icon: '/icons/employees.png', color: 'from-blue-400 to-indigo-500' },
        { id: 'paiements-effectues', name: 'Paiements effectués', icon: '/icons/payments-completed.png', color: 'from-green-400 to-emerald-500' },
        { id: 'paiements-incomplets', name: 'Paiements incomplets', icon: '/icons/payments-incomplete.png', color: 'from-red-400 to-rose-500' },
        { id: 'prix-sable', name: 'Prix du sable', icon: '/icons/sand-price.png', color: 'from-amber-400 to-yellow-500' },
        { id: 'carburants', name: language === 'ar' ? 'المحروقات' : 'Carburants', icon: '/icons/fuel.png', color: 'from-purple-400 to-pink-500' },
        { id: 'huile-moteur', name: language === 'ar' ? 'زيت المحرك' : 'Huile Moteur', icon: '/icons/motor-oil.png', color: 'from-cyan-400 to-blue-500' },
        { id: 'equipement', name: 'Équipement', icon: '/icons/equipment.png', color: 'from-teal-400 to-green-500' },
        { id: 'fichiers', name: 'Fichiers', icon: '/icons/folder.png', color: 'from-indigo-400 to-purple-500' },
        { id: 'settings', name: 'Paramètres', icon: '/icons/settings.png', color: 'from-slate-400 to-slate-600' },
    ]

    return (
        <div className="bg-gray-50/50 min-h-screen relative pb-24">

            {isLoading && (
                <div className="absolute inset-0 z-[100] flex items-center justify-center bg-white/50 backdrop-blur-[2px]">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
                </div>
            )}

            {!readOnly && (
                <div className="px-6 pt-2">
                    <LoadsHeader
                        loads={loads}
                        onAddLoad={handleAddLoad}
                        onShowExport={() => setShowExportDialog(true)}
                        onShowAnalytics={() => setShowAnalytics(true)}
                        onShowFilter={() => setShowFilterDialog(true)}
                        onArchiveComplete={() => {
                            window.location.reload()
                        }}
                        currentView={currentView}
                        onViewChange={(view) => {
                            setCurrentView(view)
                            if (view === 'dashboard') {
                                setDashboardSection(null)
                                setShowAnalytics(false)
                            }
                        }}
                        userRole={currentUser?.role || 'admin'}
                    />
                </div>
            )}

            <div className="px-6">

                {showAnalytics ? (
                    <div className="animate-in fade-in zoom-in duration-300">
                        <AnalyticsStatsPage loads={loads} language={language} t={t as any} />
                    </div>
                ) : currentView === 'loads' ? (
                    <>
                        {!readOnly && (
                            <FloatingActionBar
                                selectedCount={selectedIds.length}
                                // We pass true if ANY item is being edited, to show 'Save' button.
                                editingId={editingIds.size > 0 ? "multi-edit-active" : null}
                                onSave={saveEditing}
                                onStartEdit={(item) => {
                                    // If user clicked edit on a single selection from FloatingBar, editingIds is empty
                                    if (selectedIds.length > 0) {
                                        // Multi-Edit Mode
                                        const itemsToEdit = loads.filter(l => selectedIds.includes(l.id))
                                        startEditing(itemsToEdit)
                                    } else {
                                        // Single Edit Mode (fallback)
                                        startEditing([item])
                                    }
                                }}
                                onCancelEdit={cancelEditing}
                                onDelete={async () => {
                                    if (editingIds.size > 0) return cancelEditing()
                                    if (confirm(language === 'ar' ? 'حذف؟' : 'Supprimer?')) {
                                        await handleBulkDelete(selectedIds)
                                        setSelectedIds([])
                                    }
                                }}
                                onClearSelection={() => setSelectedIds([])}
                                loads={loads}
                                selectedIds={selectedIds}
                                t={t}
                                userRole={currentUser?.role || 'admin'}
                            />
                        )}

                        <div className="rounded-xl border border-slate-300 bg-white shadow-sm overflow-hidden" dir="rtl">
                            <div className="overflow-x-auto">
                                <table className="w-full text-right border-collapse">
                                    <thead className="bg-slate-50/50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                        <tr>
                                            {!readOnly && (
                                                <th className="p-3 border-l border-b border-slate-300 w-[40px] text-center">
                                                    <input type="checkbox" checked={filteredData.length > 0 && selectedIds.length === filteredData.length} onChange={() => toggleSelectAll(filteredData)} className="h-4 w-4 rounded border-gray-300 text-primary cursor-pointer accent-primary align-middle" />
                                                </th>
                                            )}
                                            <th className="p-3 border-l border-b border-slate-300 w-[180px]">{t("driver")}</th>
                                            <th className="p-3 border-l border-b border-slate-300 w-[140px]">{t("truck")}</th>
                                            <th className="p-3 border-l border-b border-slate-300 text-center w-[80px]">{language === 'ar' ? 'الشركة' : 'Company'}</th>
                                            <th className="p-3 border-l border-b border-slate-300 text-center w-[70px]">{t("type")}</th>
                                            <th className="p-3 border-l border-b border-slate-300 text-center whitespace-nowrap w-[80px]">{t("volume")} (m³)</th>
                                            <th className="p-3 border-l border-b border-slate-300 text-center w-[70px]">{t("time")}</th>
                                            <th className="p-3 border-l border-b border-slate-300 text-center w-[140px]">{t("date")}</th>
                                            <th className="p-3 text-left border-l border-b border-slate-300 w-[90px]">{t("receipt")}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredData.map((item: Load, idx: number) => {
                                            const showDateHeader = idx === 0 || item.date !== filteredData[idx - 1].date;
                                            return (
                                                <React.Fragment key={item.id}>
                                                    {showDateHeader && (
                                                        <tr className="bg-slate-100/80 sticky top-0 z-10 shadow-sm">
                                                            <td colSpan={9} className="py-2 px-4 text-center border-b border-t border-slate-300">
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <div className="h-px w-12 bg-slate-300"></div>
                                                                    <span className="font-bold text-slate-700 text-sm bg-white/50 px-3 py-0.5 rounded-full border border-slate-200 shadow-sm backdrop-blur-sm">
                                                                        {formatDateDisplay(item.date, language)}
                                                                    </span>
                                                                    <div className="h-px w-12 bg-slate-300"></div>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                    <MemoizedLoadsRow
                                                        item={item}
                                                        isLast={idx === filteredData.length - 1}
                                                        isSelected={selectedIds.includes(item.id)}
                                                        isEditing={editingIds.has(item.id)}
                                                        editForm={editForms[item.id] || null}
                                                        onToggleSelect={toggleSelection}
                                                        onStartEdit={() => startEditing([item])}
                                                        onSaveEdit={saveEditing}
                                                        onCancelEdit={cancelEditing}
                                                        onEditChange={handleEditChange}
                                                        onDelete={handleDeleteLoad}
                                                        t={t}
                                                        readOnly={readOnly}
                                                    />
                                                </React.Fragment>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                ) : dashboardSection ? (
                    <div className="animate-in fade-in zoom-in duration-300">
                        <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 min-h-[70vh]">
                            {dashboardSection === 'employes' ? (
                                <EmployeesManagement onBack={() => setDashboardSection(null)} />
                            ) : dashboardSection === 'carburants' ? (
                                <FuelManagement onBack={() => setDashboardSection(null)} />
                            ) : dashboardSection === 'huile-moteur' ? (
                                <MotorOilManagement onBack={() => setDashboardSection(null)} />
                            ) : dashboardSection === 'equipement' ? (
                                <EquipmentManagement onBack={() => setDashboardSection(null)} />
                            ) : dashboardSection === 'prix-sable' ? (
                                <SandPriceManagement onBack={() => setDashboardSection(null)} />
                            ) : dashboardSection === 'fichiers' ? (
                                <FilesManagement onBack={() => setDashboardSection(null)} />
                            ) : dashboardSection === 'settings' ? (
                                <SettingsPage onBack={() => setDashboardSection(null)} />
                            ) : (
                                <div className="flex flex-col items-center justify-center py-20">
                                    <div className="p-6 bg-slate-50 rounded-full mb-6">
                                        <img
                                            src={dashboardItems.find(item => item.id === dashboardSection)?.icon || '/icons/default.png'}
                                            alt={dashboardSection}
                                            className="h-20 w-20 object-contain"
                                        />
                                    </div>
                                    <h2 className="text-3xl font-extrabold text-slate-900 mb-3 tracking-tight">
                                        {dashboardItems.find(item => item.id === dashboardSection)?.name}
                                    </h2>
                                    <p className="text-slate-500 font-medium text-lg max-w-md text-center">
                                        {language === 'ar' ? 'المحتوى قيد التطوير...' : 'Contenu en cours de développement...'}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="animate-in fade-in zoom-in duration-300 flex items-center justify-center min-h-[60vh]">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto w-full">
                            {dashboardItems.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        if (item.id === 'expeditions') {
                                            setCurrentView('loads')
                                        } else {
                                            setDashboardSection(item.id)
                                        }
                                    }}
                                    className="group relative flex flex-col items-center justify-center p-3 bg-white rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden aspect-square"
                                >
                                    <div className={cn(
                                        "absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-10 transition-opacity duration-300",
                                        item.color
                                    )} />
                                    <div className="relative z-10 flex flex-col items-center gap-3">
                                        <div className="p-2 bg-slate-50 rounded-xl transition-transform duration-300 ring-1 ring-slate-100">
                                            <img
                                                src={item.icon}
                                                alt={item.name}
                                                className="h-12 w-12 object-contain"
                                            />
                                        </div>
                                        <h3 className="text-xs font-bold text-slate-700 text-center leading-tight">
                                            {item.name}
                                        </h3>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <ExportCalendarDialog
                    isOpen={showExportDialog}
                    onClose={() => { setShowExportDialog(false); setSelectedDates([]) }}
                    selectedDates={selectedDates}
                    onToggleDate={(date) => setSelectedDates(prev => prev.includes(date) ? prev.filter(d => d !== date) : [...prev, date])}
                    onQuickSelect={(period, company) => {
                        const dates = getQuickSelectDates(period)
                        if (company) {
                            const filtered = dates.filter(date =>
                                loads.some(l => l.date === date && l.company === company)
                            )
                            setSelectedDates(filtered)
                        } else {
                            setSelectedDates(dates)
                        }
                    }}
                    availableDates={getAvailableDates}
                    monthDays={getCurrentMonthDays}
                    loads={loads}
                    onExportPDF={handleExportPDF}
                />

                <FilterDialog
                    isOpen={showFilterDialog}
                    onClose={() => setShowFilterDialog(false)}
                    onApplyFilters={(newFilters) => setFilters(newFilters)}
                    currentFilters={filters}
                    allLoads={loads}
                />

                <div className={cn("fixed inset-0 z-[100] flex items-center justify-center p-4 transition-all duration-300", isSearchOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none")}>
                    <div className="absolute inset-0 bg-black/10 backdrop-blur-sm" onClick={() => setIsSearchOpen(false)} />
                    <div className="relative w-full max-w-md bg-white rounded-2xl p-4 shadow-2xl">
                        <form onSubmit={(e) => { e.preventDefault(); setIsSearchOpen(false) }} className="flex gap-3">
                            <Input autoFocus ref={searchInputRef} placeholder={t("enterTruckNumber")} value={searchQuery} onChange={handleSearchChange} />
                        </form>
                    </div>
                </div>

                {/* --- Loading Overlay for PDF Export --- */}
                {isExporting && (
                    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-white/90 backdrop-blur-md animate-in fade-in duration-500">
                        <div className="bg-white p-12 rounded-[2.5rem] shadow-2xl border border-slate-100 flex flex-col items-center">
                            <div className="typewriter mb-8 scale-125">
                                <div className="slide"><i></i></div>
                                <div className="paper"></div>
                                <div className="keyboard"></div>
                            </div>
                            <div className="flex flex-col items-center gap-2">
                                <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                                    {language === 'ar' ? 'جاري تحضير التقرير...' : 'Préparation du rapport...'}
                                </h3>
                                <p className="text-slate-500 font-bold text-sm uppercase tracking-widest opacity-60">
                                    {language === 'ar' ? 'يرجى الانتظار قليلاً' : 'Veuillez patienter...'}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
