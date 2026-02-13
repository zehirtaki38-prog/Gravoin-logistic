"use client"

import { QRCodeSVG } from "qrcode.react"
import { Button } from "@/components/ui/button"
import { GlassButton } from "@/components/ui/glass-button"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { QrCode, Download, Printer } from "lucide-react"
import { useRef } from "react"

interface TruckQRGeneratorProps {
    trucks: Array<{
        truck: string
        driver: string
        company?: string
    }>
}

export function TruckQRGenerator({ trucks }: TruckQRGeneratorProps) {
    const printRef = useRef<HTMLDivElement>(null)

    // Get unique trucks
    const uniqueTrucks = Array.from(
        new Map(trucks.map(t => [t.truck, t])).values()
    )

    const handlePrint = () => {
        const printContent = printRef.current
        if (!printContent) return

        const printWindow = window.open('', '', 'width=800,height=600')
        if (!printWindow) return

        printWindow.document.write(`
            <html>
                <head>
                    <title>Truck QR Codes</title>
                    <style>
                        body { 
                            font-family: Arial, sans-serif; 
                            padding: 20px;
                        }
                        .qr-grid {
                            display: grid;
                            grid-template-columns: repeat(3, 1fr);
                            gap: 30px;
                            page-break-inside: avoid;
                        }
                        .qr-item {
                            border: 2px solid #e2e8f0;
                            border-radius: 12px;
                            padding: 20px;
                            text-align: center;
                            page-break-inside: avoid;
                        }
                        .qr-item h3 {
                            margin: 10px 0 5px 0;
                            font-size: 18px;
                            font-weight: bold;
                        }
                        .qr-item p {
                            margin: 3px 0;
                            font-size: 14px;
                            color: #64748b;
                        }
                        @media print {
                            .qr-grid {
                                grid-template-columns: repeat(3, 1fr);
                            }
                        }
                    </style>
                </head>
                <body>
                    ${printContent.innerHTML}
                </body>
            </html>
        `)
        printWindow.document.close()
        printWindow.print()
    }

    const downloadQR = (truck: string) => {
        const canvas = document.getElementById(`qr-${truck}`) as HTMLCanvasElement
        if (!canvas) return

        const svg = canvas.querySelector('svg')
        if (!svg) return

        const svgData = new XMLSerializer().serializeToString(svg)
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
        const url = URL.createObjectURL(svgBlob)

        const link = document.createElement('a')
        link.href = url
        link.download = `QR-${truck}.svg`
        link.click()

        URL.revokeObjectURL(url)
    }

    return (
        <Dialog>
            <DialogTrigger asChild>
                <GlassButton size="sm" className="gap-2">
                    <QrCode className="h-4 w-4" />
                    <span>Generate QR Codes</span>
                </GlassButton>
            </DialogTrigger>
            <DialogContent className="!max-w-6xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-3 text-xl font-bold">
                        <div className="p-2 bg-indigo-100 rounded-xl">
                            <QrCode className="size-5 text-indigo-600" />
                        </div>
                        Truck QR Codes
                        <Button
                            onClick={handlePrint}
                            variant="outline"
                            size="sm"
                            className="ml-auto gap-2"
                        >
                            <Printer className="size-4" />
                            Print All
                        </Button>
                    </DialogTitle>
                </DialogHeader>

                <div ref={printRef}>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
                        {uniqueTrucks.map((item) => {
                            const qrData = JSON.stringify({
                                truck: item.truck,
                                driver: item.driver,
                                company: item.company || "Abdrahim"
                            })

                            return (
                                <div
                                    key={item.truck}
                                    className="qr-item border-2 border-slate-200 rounded-2xl p-6 text-center hover:border-indigo-300 transition-colors"
                                >
                                    <div id={`qr-${item.truck}`} className="flex justify-center mb-4">
                                        <QRCodeSVG
                                            value={qrData}
                                            size={180}
                                            level="H"
                                            includeMargin={true}
                                        />
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-800 mb-1">
                                        {item.truck}
                                    </h3>
                                    <p className="text-sm text-slate-600 mb-1">
                                        Driver: {item.driver}
                                    </p>
                                    <p className="text-xs text-slate-500 mb-3">
                                        {item.company || "Abdrahim"}
                                    </p>
                                    <Button
                                        onClick={() => downloadQR(item.truck)}
                                        variant="outline"
                                        size="sm"
                                        className="w-full gap-2"
                                    >
                                        <Download className="size-3" />
                                        Download
                                    </Button>
                                </div>
                            )
                        })}
                    </div>
                </div>

                {uniqueTrucks.length === 0 && (
                    <div className="text-center py-12 text-slate-400">
                        No trucks found. Add some loads first.
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
