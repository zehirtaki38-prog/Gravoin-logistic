"use client"

import { useOfflineSync } from "@/hooks/use-offline-sync"
import { useLanguage } from "@/contexts/language-context"
import { cn } from "@/lib/utils"
import { Wifi, WifiOff, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SyncStatusProps {
    className?: string
    showText?: boolean
    minimal?: boolean
}

export function SyncStatus({ className, showText = true, minimal = false }: SyncStatusProps) {
    const { t } = useLanguage()
    const { syncStatus, pendingCount, syncData, isOnline } = useOfflineSync()

    // Determine config based on status
    const config: Record<string, { icon: any, color: string, bgColor: string, borderColor: string, label: string, canClick: boolean, spin?: boolean, showDot?: boolean }> = {
        online: {
            icon: Wifi,
            color: "text-emerald-500",
            bgColor: "bg-emerald-50/50",
            borderColor: "border-emerald-100",
            label: t("online") || "Online",
            canClick: false,
            spin: false,
            showDot: true
        },
        offline: {
            icon: WifiOff,
            color: "text-slate-400",
            bgColor: "bg-slate-50",
            borderColor: "border-slate-200",
            label: t("offline") || "Offline",
            canClick: false,
            spin: false
        },
        syncing: {
            icon: RefreshCw,
            color: "text-blue-500",
            bgColor: "bg-blue-50",
            borderColor: "border-blue-100",
            label: t("syncing") || "Syncing...",
            spin: true,
            canClick: false
        },
        synced: {
            icon: CheckCircle2,
            color: "text-blue-600",
            bgColor: "bg-blue-50",
            borderColor: "border-blue-200",
            label: t("synced") || "Synced",
            canClick: true,
            spin: false
        },
        error: {
            icon: AlertCircle,
            color: "text-rose-500",
            bgColor: "bg-rose-50",
            borderColor: "border-rose-100",
            label: t("syncError") || "Sync Error",
            canClick: true,
            spin: false
        }
    }

    // Custom logic to match user request
    let statusToUse = syncStatus
    if (isOnline) {
        if (pendingCount > 0) {
            statusToUse = 'synced' // User wants to see "Synced" when items are pending and he is online to click it
        } else if (syncStatus === 'synced' || syncStatus === 'online') {
            statusToUse = 'online'
        }
    } else {
        statusToUse = 'offline'
    }

    const currentConfig = config[statusToUse] || config.online
    const Icon = currentConfig.icon

    if (minimal) {
        return (
            <div className={cn("relative", className)}>
                <Icon
                    className={cn(
                        "h-4 w-4",
                        currentConfig.color,
                        currentConfig.spin && "animate-spin"
                    )}
                />
                {!isOnline && (
                    <div className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-rose-500 ring-1 ring-white" />
                )}
            </div>
        )
    }

    return (
        <Button
            variant="outline"
            size="sm"
            onClick={() => currentConfig.canClick && syncData()}
            className={cn(
                "h-8 gap-2 rounded-full border px-3 transition-all duration-300",
                currentConfig.bgColor,
                currentConfig.borderColor,
                currentConfig.canClick && "hover:bg-blue-100 hover:border-blue-300 shadow-sm cursor-pointer active:scale-95",
                !currentConfig.canClick && "cursor-default",
                className
            )}
            disabled={!currentConfig.canClick && statusToUse !== 'online'}
        >
            <div className="relative flex items-center">
                {currentConfig.showDot ? (
                    <div className="flex items-center justify-center mr-1.5">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 scale-125"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_4px_rgba(16,185,129,0.4)]"></span>
                        </span>
                    </div>
                ) : (
                    <Icon
                        className={cn(
                            "h-3.5 w-3.5",
                            currentConfig.color,
                            currentConfig.spin && "animate-spin"
                        )}
                    />
                )}

                {pendingCount > 0 && statusToUse !== 'synced' && (
                    <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-rose-500 text-[8px] font-bold text-white">
                        {pendingCount > 9 ? '9+' : pendingCount}
                    </span>
                )}
            </div>

            {showText && (
                <span className={cn("text-[11px] font-bold tracking-tight", currentConfig.color)}>
                    {statusToUse === 'synced' ? (
                        <span className="flex items-center gap-1.5">
                            {t("synced") || "Synced"}
                            <span className="bg-blue-600 text-white px-1.5 py-0.5 rounded-md text-[9px] min-w-[18px] text-center">
                                {pendingCount}
                            </span>
                        </span>
                    ) : (
                        currentConfig.label
                    )}
                </span>
            )}
        </Button>
    )
}
