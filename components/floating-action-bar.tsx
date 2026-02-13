"use client"

import React from "react"
import { GlassButton } from "@/components/ui/glass-button"
import { Pencil, Save, X, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/contexts/language-context"
import { TranslationKey } from "@/lib/translations"
import { Load } from "@/types"

interface FloatingActionBarProps {
    selectedCount: number
    editingId: string | null
    onSave: () => void
    onStartEdit: (item: Load) => void
    onCancelEdit: () => void
    onDelete: () => Promise<void>
    onClearSelection: () => void
    loads: Load[]
    selectedIds: string[]
    t: (key: TranslationKey) => string
    userRole?: 'admin' | 'pointor'
}

export function FloatingActionBar({
    selectedCount, editingId, onSave, onStartEdit, onCancelEdit, onDelete, onClearSelection, loads, selectedIds, t, userRole = 'admin'
}: FloatingActionBarProps) {
    const { language } = useLanguage()

    if (selectedCount === 0) return null

    return (
        <div id="custom-action-bar" className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-[9999] animate-in slide-in-from-bottom-5">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 px-6 py-4 flex items-center gap-4">
                <span className="text-sm font-semibold text-slate-700">
                    {selectedCount} {language === 'ar' ? 'محدد' : 'sélectionné(s)'}
                </span>
                <div className="h-6 w-px bg-slate-300"></div>

                <GlassButton
                    size="sm"
                    onClick={() => {
                        if (editingId) {
                            onSave();
                        } else if (selectedIds.length > 0) {
                            // Logic handled by parent onStartEdit
                            // We just need to trigger it with ANY item to start the process, 
                            // logically the parent (LoadsList) will check selectedIds
                            // But wait, onStartEdit expects an 'item'.
                            // We should update the interface or pass a dummy/first item.
                            // Actually, in LoadsList rewrite:
                            // onStartEdit={(item) => { if (selectedIds.length > 0) ... } }
                            // So passing the first item is fine.
                            const item = loads.find(l => l.id === selectedIds[0]);
                            if (item) onStartEdit(item);
                        }
                    }}
                    disabled={!editingId && selectedIds.length === 0}
                    className={cn(
                        !editingId && selectedIds.length === 0 ? 'opacity-50 cursor-not-allowed' : '',
                        editingId ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100 shadow-sm" : ""
                    )}
                >
                    {editingId ? <Save className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                    <span>{editingId ? (language === 'ar' ? 'حفظ' : 'Enregistrer') : t('edit')}</span>
                </GlassButton>

                {editingId && (
                    <GlassButton
                        size="sm"
                        onClick={onCancelEdit}
                        className="bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    >
                        <X className="h-4 w-4" />
                        <span>{language === 'ar' ? 'إلغاء' : 'Annuler'}</span>
                    </GlassButton>
                )}

                {userRole === 'admin' && (
                    <GlassButton
                        size="sm"
                        className="bg-red-600 text-white hover:bg-red-700 hover:text-white border-red-600 shadow-md"
                        onClick={onDelete}
                    >
                        <Trash2 className="h-4 w-4" />
                        <span>{t('delete')}</span>
                    </GlassButton>
                )}

                <button
                    onClick={onClearSelection}
                    className="ml-2 p-2 hover:bg-slate-100 rounded-lg transition-colors"
                >
                    <X className="h-4 w-4 text-slate-500" />
                </button>
            </div>
        </div>
    )
}
