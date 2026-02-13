"use client"

import React, { useState, useMemo } from "react"
import { GlassButton } from "@/components/ui/glass-button"
import { Input } from "@/components/ui/input"
import { useLanguage } from "@/contexts/language-context"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

interface FilterDialogProps {
    isOpen: boolean
    onClose: () => void
    onApplyFilters: (filters: FilterValues) => void
    currentFilters: FilterValues
    allLoads?: any[]
}

export interface FilterValues {
    truckNumber: string
    materialType: string
    company: string
}

export function FilterDialog({ isOpen, onClose, onApplyFilters, currentFilters, allLoads }: FilterDialogProps) {
    const { t, language } = useLanguage()
    const [filters, setFilters] = useState<FilterValues>(currentFilters)

    // Extract unique material types and companies from loads
    const { materialTypes, companies } = useMemo(() => {
        const types = new Set<string>()
        const comps = new Set<string>()

        if (allLoads) {
            allLoads.forEach(load => {
                if (load.type && load.type.trim()) {
                    types.add(load.type.trim())
                }
                if (load.company && load.company.trim()) {
                    comps.add(load.company.trim())
                }
            })
        }

        return {
            materialTypes: Array.from(types).sort(),
            companies: Array.from(comps).sort()
        }
    }, [allLoads])

    const handleApply = () => {
        onApplyFilters(filters)
        onClose()
    }

    const handleClear = () => {
        const emptyFilters = { truckNumber: '', materialType: '', company: '' }
        setFilters(emptyFilters)
        onApplyFilters(emptyFilters)
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[480px] border-none shadow-2xl">
                <DialogHeader className="pb-4">
                    <DialogTitle className="text-xl flex items-center gap-2 text-indigo-950">
                        <div className="p-2 bg-indigo-50 rounded-lg">
                            <svg className="h-5 w-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                            </svg>
                        </div>
                        {language === 'ar' ? 'فلترة الحمولات' : 'Filtrer les charges'}
                    </DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-2">
                    {/* Truck Number Filter */}
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="filter-truck" className="font-semibold text-slate-700 text-sm">
                            {language === 'ar' ? 'رقم الشاحنة' : 'Numéro de camion'}
                        </Label>
                        <Input
                            id="filter-truck"
                            placeholder={language === 'ar' ? 'مثال: 1234-أ-50' : 'Ex: 1234-A-50'}
                            value={filters.truckNumber}
                            onChange={(e) => setFilters({ ...filters, truckNumber: e.target.value })}
                            className="h-11 text-base border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                    </div>

                    {/* Material Type Filter */}
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="filter-material" className="font-semibold text-slate-700 text-sm">
                            {language === 'ar' ? 'نوع المادة' : 'Type de matériau'}
                        </Label>
                        <select
                            id="filter-material"
                            value={filters.materialType}
                            onChange={(e) => setFilters({ ...filters, materialType: e.target.value })}
                            className="h-11 px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 bg-white text-slate-900 transition-all text-base font-bold"
                        >
                            <option value="">{language === 'ar' ? 'الكل' : 'Tous'}</option>
                            {materialTypes.map((type) => (
                                <option key={type} value={type}>
                                    {type}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Company Filter */}
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="filter-company" className="font-semibold text-slate-700 text-sm">
                            {language === 'ar' ? 'الشركة' : 'Entreprise'}
                        </Label>
                        <select
                            id="filter-company"
                            value={filters.company}
                            onChange={(e) => setFilters({ ...filters, company: e.target.value })}
                            className="h-11 px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 bg-white text-slate-900 transition-all text-base font-bold"
                        >
                            <option value="">{language === 'ar' ? 'الكل' : 'Toutes'}</option>
                            {companies.map((comp) => (
                                <option key={comp} value={comp}>
                                    {comp}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Active Filters Info */}
                    {(filters.truckNumber || filters.materialType) && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-2">
                            <p className="text-sm text-blue-700 font-medium mb-2">
                                {language === 'ar' ? 'الفلاتر النشطة:' : 'Filtres actifs:'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {filters.truckNumber && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white rounded-lg text-xs font-medium text-slate-700 border border-blue-200 shadow-sm">
                                        {language === 'ar' ? 'شاحنة:' : 'Camion:'} {filters.truckNumber}
                                    </span>
                                )}
                                {filters.materialType && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white rounded-lg text-xs font-medium text-slate-700 border border-blue-200 shadow-sm">
                                        {language === 'ar' ? 'نوع:' : 'Type:'} {filters.materialType}
                                    </span>
                                )}
                                {filters.company && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white rounded-lg text-xs font-medium text-slate-700 border border-blue-200 shadow-sm">
                                        {language === 'ar' ? 'شركة:' : 'Entr:'} {filters.company}
                                    </span>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex gap-2 pt-2">
                    <GlassButton
                        onClick={handleClear}
                        size="sm"
                        className="flex-1 opacity-70 hover:opacity-100 h-9 text-xs"
                        type="button"
                    >
                        {language === 'ar' ? 'مسح الكل' : 'Effacer tout'}
                    </GlassButton>
                    <GlassButton
                        onClick={handleApply}
                        size="sm"
                        className="flex-1 font-bold text-blue-700 border-blue-200 h-9 text-xs"
                        type="button"
                    >
                        {language === 'ar' ? 'تطبيق' : 'Appliquer'}
                    </GlassButton>
                </div>
            </DialogContent>
        </Dialog>
    )
}
