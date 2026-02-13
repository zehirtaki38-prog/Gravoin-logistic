"use client"

import React, { createContext, useContext, useState } from "react"
import { translations, Language, TranslationKey } from "@/lib/translations"

interface LanguageContextType {
    language: Language
    setLanguage: (lang: Language) => void
    t: (key: TranslationKey) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    // Initialize state from localStorage if available (lazy initialization)
    const [language, setLanguageState] = useState<Language>("fr")

    React.useEffect(() => {
        const saved = localStorage.getItem("language") as Language
        if (saved && translations[saved]) {
            setLanguageState(saved)
        }
    }, [])

    const applyLanguageSettings = React.useCallback((lang: Language) => {
        const htmlElement = document.documentElement
        if (lang === "ar") {
            htmlElement.setAttribute("dir", "rtl")
            htmlElement.setAttribute("lang", "ar")
        } else {
            htmlElement.setAttribute("dir", "ltr")
            htmlElement.setAttribute("lang", lang)
        }
    }, [])

    // Apply language settings on mount and when language changes
    React.useLayoutEffect(() => {
        applyLanguageSettings(language)
    }, [language, applyLanguageSettings])

    const setLanguage = (lang: Language) => {
        setLanguageState(lang)
        localStorage.setItem("language", lang)
        applyLanguageSettings(lang)
    }

    const t = (key: TranslationKey): string => {
        const currentTranslations = translations[language] as Record<string, string>
        if (key in currentTranslations) {
            return currentTranslations[key]
        }
        return key
    }

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    )
}

export function useLanguage() {
    const context = useContext(LanguageContext)
    if (context === undefined) {
        throw new Error("useLanguage must be used within a LanguageProvider")
    }
    return context
}
