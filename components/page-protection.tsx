"use client"

import React, { useState, useEffect } from "react"
import { Lock, Eye, EyeOff, X } from "lucide-react"
import { useLanguage } from "@/contexts/language-context"
import { Input } from "@/components/ui/input"
import { GlassButton } from "@/components/ui/glass-button"

interface PageProtectionProps {
    pageKey: string
    children: React.ReactNode
}

export function PageProtection({ pageKey, children }: PageProtectionProps) {
    const { language } = useLanguage()
    const [isUnlocked, setIsUnlocked] = useState(false)
    const [password, setPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState(false)
    const [protection, setProtection] = useState<{ enabled: boolean; password: string } | null>(null)

    useEffect(() => {
        // Check if page is protected
        const stored = localStorage.getItem('pageProtection')
        if (stored) {
            const allProtection = JSON.parse(stored)
            const pageProtection = allProtection[pageKey]

            if (pageProtection && pageProtection.enabled) {
                setProtection(pageProtection)

                // Check if already unlocked in this session
                const sessionKey = `unlocked_${pageKey}`
                if (sessionStorage.getItem(sessionKey) === 'true') {
                    setIsUnlocked(true)
                }
            } else {
                setIsUnlocked(true)
            }
        } else {
            setIsUnlocked(true)
        }
    }, [pageKey])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()

        if (protection && password === protection.password) {
            setIsUnlocked(true)
            setError(false)
            // Remember unlock for this session
            sessionStorage.setItem(`unlocked_${pageKey}`, 'true')
        } else {
            setError(true)
            setTimeout(() => setError(false), 2000)
        }
    }

    if (isUnlocked) {
        return <>{children}</>
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
            <div className="w-full max-w-md">
                <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Icon */}
                    <div className="flex justify-center mb-6">
                        <div className="p-4 bg-red-50 rounded-full">
                            <Lock className="w-8 h-8 text-red-600" />
                        </div>
                    </div>

                    {/* Title */}
                    <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">
                        {language === 'ar' ? 'صفحة محمية' : 'Page Protégée'}
                    </h2>
                    <p className="text-slate-500 text-center mb-8 text-sm">
                        {language === 'ar'
                            ? 'يرجى إدخال كلمة السر للوصول إلى هذه الصفحة'
                            : 'Veuillez entrer le mot de passe pour accéder à cette page'
                        }
                    </p>

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="relative">
                            <Input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder={language === 'ar' ? 'كلمة السر' : 'Mot de passe'}
                                className={`pr-10 ${error ? 'border-red-500 focus:border-red-500' : ''}`}
                                autoFocus
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                {showPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                        </div>

                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2 text-red-700 text-sm animate-in fade-in slide-in-from-top-2 duration-300">
                                <X className="w-4 h-4" />
                                {language === 'ar' ? 'كلمة سر خاطئة' : 'Mot de passe incorrect'}
                            </div>
                        )}

                        <GlassButton
                            type="submit"
                            className="w-full bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                        >
                            <Lock className="w-4 h-4 mr-2" />
                            {language === 'ar' ? 'فتح' : 'Déverrouiller'}
                        </GlassButton>
                    </form>

                    {/* Footer */}
                    <p className="text-xs text-slate-400 text-center mt-6">
                        {language === 'ar'
                            ? 'إذا نسيت كلمة السر، اتصل بالمسؤول'
                            : 'Si vous avez oublié le mot de passe, contactez l\'administrateur'
                        }
                    </p>
                </div>
            </div>
        </div>
    )
}
