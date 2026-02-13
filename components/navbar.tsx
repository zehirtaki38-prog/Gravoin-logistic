"use client"

import * as React from "react"
import { Pickaxe } from "lucide-react"
import { SyncStatus } from "@/components/sync-status"

export function Navbar() {

    // Time Logic (24h format)
    const [formattedTime, setFormattedTime] = React.useState<string>("")

    const [isMounted, setIsMounted] = React.useState(false)

    React.useEffect(() => {
        setIsMounted(true)
        const updateTime = () => {
            const now = new Date()

            // Force Morocco Time (Africa/Casablanca) and 24h Cycle
            const timeString = now.toLocaleTimeString('en-GB', {
                timeZone: 'Africa/Casablanca',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hourCycle: 'h23' // Explicitly force 24h cycle
            })

            const dayString = now.toLocaleDateString('en-GB', {
                timeZone: 'Africa/Casablanca',
                day: 'numeric',
                month: 'short',
                weekday: 'short'
            })

            setFormattedTime(`${timeString} | ${dayString}`)
        }

        updateTime()
        const interval = setInterval(updateTime, 1000)
        return () => clearInterval(interval)
    }, [])



    if (!isMounted) return <header className="h-16 bg-slate-100 border-b border-slate-300" />

    return (
        <header className="fixed top-0 left-0 right-0 z-50 w-full bg-slate-100 backdrop-blur supports-[backdrop-filter]:bg-slate-100/95 border-b border-slate-300">
            <div className="flex h-16 items-center justify-between px-4 md:px-8 max-w-7xl mx-auto w-full">

                {/* Logo Section */}
                <div className="flex items-center gap-2 font-bold text-lg min-w-fit text-foreground/80">
                    <div className="flex items-center justify-center rounded-lg bg-primary/10 p-1.5 text-primary">
                        <Pickaxe className="size-4" />
                    </div>
                    <div className="hidden sm:flex items-baseline gap-1.5">
                        <span className="font-bold tracking-tight text-primary">Carrier Bouezrfan</span>
                        <span className="text-[10px] text-muted-foreground font-medium bg-muted/50 px-1.5 py-0.5 rounded-full border border-border/50">
                            (beta 1.1.2)
                        </span>
                    </div>
                </div>

                <div className="flex-1" />

                {/* Right Side Actions */}
                <div className="flex items-center justify-end gap-3 min-w-fit">
                    {/* Simple Digital Clock */}
                    <div className="hidden lg:flex items-center border border-slate-200 rounded-lg px-3 py-1.5 gap-3">
                        {/* Time Display */}
                        <div className="flex items-center" dir="ltr">
                            {/* Hours */}
                            <span className="clock-digits text-2xl font-bold text-slate-700 tracking-tight">
                                {formattedTime.split(' | ')[0].split(':')[0]}
                            </span>
                            {/* Blinking Colon */}
                            <span className="clock-digits text-2xl font-bold text-slate-700 animate-blink mx-0.5">
                                :
                            </span>
                            {/* Minutes */}
                            <span className="clock-digits text-2xl font-bold text-slate-700 tracking-tight">
                                {formattedTime.split(' | ')[0].split(':')[1]}
                            </span>
                            {/* Blinking Colon */}
                            <span className="clock-digits text-2xl font-bold text-slate-700 animate-blink mx-0.5">
                                :
                            </span>
                            {/* Seconds */}
                            <span className="clock-digits text-2xl font-bold text-slate-700 tracking-tight">
                                {formattedTime.split(' | ')[0].split(':')[2]}
                            </span>
                        </div>

                        {/* Vertical Divider */}
                        <div className="h-8 w-px bg-slate-300"></div>

                        {/* Date Display */}
                        <div className="text-sm font-medium text-slate-600 tracking-wide">
                            {formattedTime.split(' | ')[1]}
                        </div>
                    </div>
                    <SyncStatus />
                </div>
            </div>
        </header>
    )
}
