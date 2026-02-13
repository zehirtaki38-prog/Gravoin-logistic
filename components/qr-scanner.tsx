"use client"

import { useEffect, useRef, useState } from "react"
import { Html5Qrcode } from "html5-qrcode"
import { Button } from "@/components/ui/button"
import { X, Camera } from "lucide-react"

interface QRScannerProps {
    onScan: (data: string) => void
    onClose: () => void
}

export function QRScanner({ onScan, onClose }: QRScannerProps) {
    const scannerRef = useRef<Html5Qrcode | null>(null)
    const [isScanning, setIsScanning] = useState(false)
    const [error, setError] = useState<string>("")

    useEffect(() => {
        const qrCodeScanner = new Html5Qrcode("qr-reader")
        scannerRef.current = qrCodeScanner

        const startScanner = async () => {
            try {
                await qrCodeScanner.start(
                    { facingMode: "environment" }, // Use back camera
                    {
                        fps: 10,
                        qrbox: { width: 250, height: 250 }
                    },
                    (decodedText) => {
                        // Success callback
                        onScan(decodedText)
                        stopScanner()
                    },
                    (errorMessage) => {
                        // Error callback (can be ignored for continuous scanning)
                    }
                )
                setIsScanning(true)
            } catch (err) {
                setError("Unable to access camera. Please check permissions.")
                console.error("QR Scanner error:", err)
            }
        }

        const stopScanner = async () => {
            if (scannerRef.current && isScanning) {
                try {
                    await scannerRef.current.stop()
                    setIsScanning(false)
                } catch (err) {
                    console.error("Error stopping scanner:", err)
                }
            }
        }

        startScanner()

        return () => {
            stopScanner()
        }
    }, [])

    const handleClose = async () => {
        if (scannerRef.current && isScanning) {
            try {
                await scannerRef.current.stop()
            } catch (err) {
                console.error("Error stopping scanner:", err)
            }
        }
        onClose()
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="relative w-full max-w-md mx-4">
                {/* Close Button */}
                <Button
                    onClick={handleClose}
                    variant="ghost"
                    size="icon"
                    className="absolute -top-12 right-0 text-white hover:bg-white/20 rounded-full"
                >
                    <X className="size-6" />
                </Button>

                {/* Scanner Container */}
                <div className="bg-white rounded-3xl p-6 shadow-2xl">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-indigo-100 rounded-xl">
                            <Camera className="size-5 text-indigo-600" />
                        </div>
                        <h2 className="text-xl font-bold text-slate-800">Scan QR Code</h2>
                    </div>

                    {error && (
                        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
                            {error}
                        </div>
                    )}

                    {/* QR Reader */}
                    <div id="qr-reader" className="rounded-2xl overflow-hidden border-4 border-indigo-200"></div>

                    <p className="mt-4 text-sm text-slate-500 text-center">
                        Position the QR code within the frame
                    </p>
                </div>
            </div>
        </div>
    )
}
