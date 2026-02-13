export interface Load {
    id: string // Internal DB ID
    receipt_id: string // Editable receipt number
    driver: string
    truck: string
    date: string
    time: string
    type: string
    volume: string
    company?: string
    year?: number
}
