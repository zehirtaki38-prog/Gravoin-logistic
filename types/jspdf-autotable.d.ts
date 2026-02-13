declare module 'jspdf-autotable' {
    import { jsPDF } from 'jspdf'

    export interface UserOptions {
        startY?: number
        head?: any[][]
        body?: any[][]
        columns?: any[]
        theme?: 'striped' | 'grid' | 'plain'
        headStyles?: any
        bodyStyles?: any
        styles?: any
        alternateRowStyles?: any
        columnStyles?: any
        margin?: any
        didDrawPage?: (data: any) => void
        didDrawCell?: (data: any) => void
        didParseCell?: (data: any) => void
    }

    export default function autoTable(doc: jsPDF, options: UserOptions): void
}
