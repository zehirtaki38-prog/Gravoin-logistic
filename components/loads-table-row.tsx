"use client"

import React, { memo } from "react"
import { Truck, Pencil, Save, X, ChevronDown } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { useLanguage } from "@/contexts/language-context"
import { TranslationKey } from "@/lib/translations"
import { cn } from "@/lib/utils"
import { Load } from "@/types"
import { formatDateDisplay, formatTime24, renderTruckNumber } from "@/lib/formatters"

interface MemoizedLoadsRowProps {
    item: Load
    isLast: boolean
    isSelected: boolean
    isEditing: boolean
    editForm: Load | null
    onToggleSelect: (id: string) => void
    onStartEdit: (item: Load) => void
    onSaveEdit: () => void
    onCancelEdit: () => void
    onEditChange: (id: string, field: keyof Load, value: string) => void
    onDelete: (id: string) => void
    t: (key: TranslationKey) => string
    readOnly?: boolean
}

export const MemoizedLoadsRow = memo(function LoadsRow({
    item, isLast, isSelected, isEditing, editForm, onToggleSelect, onStartEdit, onSaveEdit, onCancelEdit, onEditChange, onDelete, t, readOnly = false
}: MemoizedLoadsRowProps) {
    const { language } = useLanguage()

    return (
        <tr className={cn(
            "group transition-colors duration-150",
            !isSelected && !isEditing && "hover:bg-slate-50/80",
            isEditing && "bg-blue-50/30",
            isSelected && !isEditing && "bg-indigo-100/80 hover:bg-indigo-200/60",
            !isLast && "border-b border-slate-300"
        )}>
            {!readOnly && (
                <td className="p-3 border-l border-slate-300 text-center">
                    <input type="checkbox" checked={isSelected} onChange={() => onToggleSelect(item.id)} className="h-4 w-4 rounded border-gray-300 text-primary cursor-pointer accent-primary" />
                </td>
            )}
            <td className="p-3 border-l border-slate-300">
                {isEditing ? (
                    <Input
                        value={editForm?.driver}
                        onChange={(e) => onEditChange(item.id, 'driver', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSaveEdit()}
                        className="h-10 text-base font-bold text-right"
                        autoFocus
                    />
                ) : (
                    <span className="font-bold text-base text-gray-900 whitespace-nowrap" style={{ fontFamily: 'var(--font-cairo)' }}>
                        {item.driver}
                    </span>
                )}
            </td>
            <td className="p-3 border-l border-slate-300 font-bold text-slate-800 whitespace-nowrap">
                {isEditing ? (
                    <Input
                        value={editForm?.truck}
                        onChange={(e) => onEditChange(item.id, 'truck', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSaveEdit()}
                        className="h-10 text-base font-bold"
                    />
                ) : (
                    <div className="flex items-center gap-2">
                        <Truck className="h-5 w-5 text-slate-400" />
                        <div dir="ltr" className="flex items-center text-xl font-bold text-slate-900 tracking-tight">
                            {(() => {
                                const val = renderTruckNumber(item.truck)
                                if (val.includes('|')) {
                                    const parts = val.split('|')
                                    return parts.map((part, i) => (
                                        <React.Fragment key={i}>
                                            <span className="px-0.5">{part.trim()}</span>
                                            {i < parts.length - 1 && (
                                                <span className="text-slate-300 font-light mx-0.5">|</span>
                                            )}
                                        </React.Fragment>
                                    ))
                                }
                                return val
                            })()}
                        </div>
                    </div>
                )}
            </td>
            <td className="p-3 border-l border-slate-300 text-center" dir="ltr">
                {isEditing ? (
                    <div className="relative group">
                        <select
                            className={cn(
                                "h-11 w-full rounded-xl border-2 px-3 pr-8 text-xs font-black transition-all appearance-none cursor-pointer focus:outline-none focus:ring-4 focus:ring-indigo-500/10",
                                (editForm?.company === "FEDAB")
                                    ? "bg-purple-50 text-purple-700 border-purple-200"
                                    : "bg-blue-50 text-blue-700 border-blue-200"
                            )}
                            value={editForm?.company || "Abdrahim"}
                            onChange={(e) => onEditChange(item.id, 'company', e.target.value)}
                        >
                            <option value="Abdrahim">Abdrahim</option>
                            <option value="FEDAB">FEDAB</option>
                        </select>
                        <ChevronDown className="absolute right-2 top-3.5 pointer-events-none size-4 opacity-50 text-current" />
                    </div>
                ) : (
                    <span className={cn(
                        "font-bold text-base",
                        (item.company === "FEDAB")
                            ? "text-purple-700"
                            : "text-blue-700"
                    )}>
                        {item.company === "FEDAB" ? "FEDAB" : (item.company || "Abdrahim")}
                    </span>
                )}
            </td>
            <td className="p-3 border-l border-slate-300 text-center">
                {isEditing ? (
                    <select
                        className="h-10 w-full rounded-md border border-input px-2 text-sm font-bold"
                        value={editForm?.type}
                        onChange={(e) => onEditChange(item.id, 'type', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSaveEdit()}
                    >
                        <option value="0/4">0/4</option>
                        <option value="0/8">0/8</option>
                        <option value="GNF">GNF</option>
                        <option value="G1">G1</option>
                    </select>
                ) : (
                    <Badge variant="outline" className="font-medium text-base px-3 py-1">{item.type}</Badge>
                )}
            </td>
            <td className="p-3 border-l border-slate-300 text-center font-bold text-base text-slate-700">
                {isEditing ? (
                    <Input
                        type="number"
                        value={editForm?.volume}
                        onChange={(e) => onEditChange(item.id, 'volume', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSaveEdit()}
                        className="h-10 w-24 text-center text-base font-bold"
                    />
                ) : (
                    item.volume
                )}
            </td>
            <td className="p-3 border-l border-slate-300 text-center text-slate-600 font-bold text-base">
                {isEditing ? (
                    <Input
                        value={editForm?.time}
                        onChange={(e) => onEditChange(item.id, 'time', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSaveEdit()}
                        className="h-10 w-28 text-center text-sm font-bold"
                    />
                ) : (
                    formatTime24(item.time)
                )}
            </td>
            <td className="p-3 border-l border-slate-300 text-center text-slate-600 font-bold text-base whitespace-nowrap">
                {isEditing ? (
                    <Input
                        value={editForm?.date}
                        onChange={(e) => onEditChange(item.id, 'date', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSaveEdit()}
                        className="h-10 w-full text-center text-sm font-bold"
                    />
                ) : (
                    formatDateDisplay(item.date, language)
                )}
            </td>
            <td className="p-3 border-l border-slate-300 text-left font-bold text-base text-blue-600" dir="ltr">
                {isEditing ? (
                    <Input
                        value={editForm?.receipt_id}
                        onChange={(e) => onEditChange(item.id, 'receipt_id', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && onSaveEdit()}
                        className="h-10 w-24 text-left font-bold text-blue-600"
                    />
                ) : (
                    item.receipt_id
                )}
            </td>
        </tr>
    )
})
