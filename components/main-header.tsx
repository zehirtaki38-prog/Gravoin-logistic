"use client"

import React, { useState, useEffect } from "react"
import { useLanguage } from "@/contexts/language-context"
import { LogOut, User as UserIcon, Building2 } from "lucide-react"
import { GlassButton } from "@/components/ui/glass-button"

interface MainHeaderProps {
    onLogout: () => void
}

export function MainHeader({ onLogout }: MainHeaderProps) {
    const { language } = useLanguage()
    const [settings, setSettings] = useState<any>(null)
    const [user, setUser] = useState<any>(null)

    useEffect(() => {
        const storedSettings = localStorage.getItem('generalSettings')
        if (storedSettings) {
            setSettings(JSON.parse(storedSettings))
        }

        const storedUser = localStorage.getItem('currentUser')
        if (storedUser) {
            setUser(JSON.parse(storedUser))
        }
    }, [])

    const quarryName = settings?.quarryName || "FEDAB"
    const logo = settings?.logo

    return (
        <div className="px-6 py-3 flex items-center justify-end sticky top-0 z-[50]">
            <button
                onClick={onLogout}
                className="text-slate-400 hover:text-red-500 transition-colors"
                title={language === 'ar' ? 'تسجيل الخروج' : 'Se déconnecter'}
            >
                <LogOut className="w-4 h-4" />
            </button>
        </div>
    )
}
