"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

export function AuthBypass({ children }: { children: React.ReactNode }) {
    const [isBypassed, setIsBypassed] = useState(false)
    const router = useRouter()

    useEffect(() => {
        const user = localStorage.getItem('currentUser')
        if (!user) {
            const defaultUser = {
                id: '1',
                name: 'Admin',
                email: 'admin@fedab.com',
                password: 'admin',
                role: 'admin'
            };
            localStorage.setItem('currentUser', JSON.stringify(defaultUser));
        }
        setIsBypassed(true)
    }, [])

    if (!isBypassed) return null

    return <>{children}</>
}
