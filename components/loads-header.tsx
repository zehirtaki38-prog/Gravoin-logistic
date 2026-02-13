"use client"

import React, { useState } from "react"
import { GlassButton } from "@/components/ui/glass-button"
import { Download, BarChart3, X, LayoutDashboard, QrCode, Filter } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import { cn } from "@/lib/utils"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import { Load } from "@/types"

const RegisterLoadDialog = dynamic(() => import("@/components/register-load-dialog").then(mod => mod.RegisterLoadDialog), { ssr: false })

interface LoadsHeaderProps {
    loads: Load[]
    onAddLoad: (load: Omit<Load, 'id'>) => void
    onShowExport: () => void
    onShowAnalytics: () => void
    onShowFilter?: () => void
    onArchiveComplete?: () => void
    currentView: 'loads' | 'dashboard'
    onViewChange: (view: 'loads' | 'dashboard') => void
    userRole?: 'admin' | 'pointor'
}

export function LoadsHeader({ loads, onAddLoad, onShowExport, onShowAnalytics, onShowFilter, onArchiveComplete, currentView, onViewChange, userRole = 'admin' }: LoadsHeaderProps) {
    const { t, language } = useLanguage()
    const router = useRouter()
    const [showQRMessage, setShowQRMessage] = useState(false)

    const handleQRClick = () => {
        setShowQRMessage(true)
        setTimeout(() => setShowQRMessage(false), 3000)
    }



    return (
        <div className="flex flex-wrap items-center justify-center gap-3 mb-4 pt-2 relative">
            {userRole === 'admin' && (
                <GlassButton
                    size="sm"
                    onClick={() => onViewChange('dashboard')}
                    className={cn(
                        "transition-all duration-300",
                        currentView === 'dashboard'
                            ? "bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-200 scale-105"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100"
                    )}
                >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>{t("dashboard") || "Dashboard"}</span>
                </GlassButton>
            )}

            <div
                onClick={() => currentView === 'loads' && onViewChange('loads')}
                className={cn(
                    currentView === 'dashboard' && "opacity-50 cursor-not-allowed pointer-events-none"
                )}
            >
                <RegisterLoadDialog onSave={onAddLoad} allLoads={loads} />
            </div>

            <GlassButton
                size="sm"
                onClick={onShowExport}
                disabled={currentView === 'dashboard'}
                className={cn(
                    currentView === 'dashboard' && "opacity-50 cursor-not-allowed"
                )}
            >
                <Download className="h-4 w-4" />
                <span>{t("export") || "Export"}</span>
            </GlassButton>

            <GlassButton
                size="sm"
                onClick={onShowAnalytics}
                disabled={currentView === 'dashboard'}
                className={cn(
                    currentView === 'dashboard' && "opacity-50 cursor-not-allowed"
                )}
            >
                <BarChart3 className="h-4 w-4" />
                <span>{t("analytics") || "Analytics"}</span>
            </GlassButton>

            {onShowFilter && (
                <GlassButton
                    size="sm"
                    onClick={onShowFilter}
                    disabled={currentView === 'dashboard'}
                    className={cn(
                        currentView === 'dashboard' && "opacity-50 cursor-not-allowed"
                    )}
                >
                    <Filter className="h-4 w-4" />
                    <span>{language === 'ar' ? 'فلترة' : 'Filtrer'}</span>
                </GlassButton>
            )}


            <GlassButton
                size="sm"
                onClick={handleQRClick}
                disabled={currentView === 'dashboard'}
                className={cn(
                    currentView === 'dashboard' && "opacity-50 cursor-not-allowed"
                )}
            >
                <QrCode className="h-4 w-4" />
                <span>QR Code</span>
            </GlassButton>

            {showQRMessage && (
                <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] animate-in fade-in zoom-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl border-2 border-indigo-200 p-6 max-w-sm">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-indigo-100 rounded-xl">
                                <QrCode className="h-6 w-6 text-indigo-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-lg font-bold text-slate-900 mb-1">
                                    {language === 'ar' ? 'قيد التطوير' : 'En développement'}
                                </h3>
                                <p className="text-sm text-slate-600">
                                    {language === 'ar'
                                        ? 'هذه الميزة قيد التطوير حالياً وستكون متاحة قريباً'
                                        : 'Cette fonctionnalité est en cours de développement et sera bientôt disponible'}
                                </p>
                            </div>
                            <button
                                onClick={() => setShowQRMessage(false)}
                                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                                <X className="h-4 w-4 text-slate-400" />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
