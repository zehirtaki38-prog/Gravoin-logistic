import Dexie, { type Table } from 'dexie';

export interface LocalLoad {
    id?: number;
    receipt_id: string;
    driver: string;
    truck: string;
    date: string;
    time: string;
    type: string;
    volume: number;
    year?: number;
    notes?: string;
    company?: string;
    synced: boolean;
    created_at: string;
}

export interface FuelTransaction {
    id?: number;
    date: string;
    time: string;
    type: 'refill' | 'dispense'; // refill: ملء الخزان الرئيسي, dispense: تعبئة آلية
    category?: 'interne' | 'location' | 'transport' | 'extern';
    bon_number?: string;
    vehicle_id: string; // اسم الشاحنة أو رقمها
    driver_name: string;
    amount: number; // الكمية باللتر
    initial_level?: number; // المستوى قبل
    final_level?: number; // المستوى بعد
    notes?: string;
    created_at: string;
}

export interface EquipmentItem {
    id?: number;
    name: string;
    price: number;
    supplier: string;
    machine: string;
    date: string;
    notes?: string;
    synced: boolean;
    created_at: string;
}

export interface OilType {
    id?: number;
    name: string;
    capacity: number;
    created_at: string;
}

export interface OilTransaction {
    id?: number;
    oil_type: string; // Changed from enum to string to support dynamic types
    date: string;
    time: string;
    type: 'refill' | 'dispense';
    amount: number;
    vehicle_id?: string;
    driver_name?: string;
    category?: 'interne' | 'location' | 'transport' | 'extern';
    company?: string; // For dispense: customer company
    supplier?: string; // For refill: where it was bought from
    bon_number?: string;
    created_at: string;
}

export interface SandPrice {
    id?: number;
    name: string;
    price: number;
    updated_at: string;
}

export interface EmployeeRecord {
    id?: number;
    fullName: string;
    nationalId: string;
    phone: string;
    position: string;
    salary: number;
    advance: number;
    paymentStatus: 'paid' | 'pending' | 'partial';
    attendance: {
        date: string;
        time: string;
        status: 'present' | 'absent';
    }[];
    created_at: string;
}

export interface ArchivedLoad extends LocalLoad {
    archived_at: string;
    archive_month: number; // 1-12
    archive_year: number;
}

export interface ArchiveMetadata {
    id?: number;
    month: number; // 1-12
    year: number;
    archived_at: string;
    loads_count: number;
    total_volume: number;
}

export class OfflineDatabase extends Dexie {
    loads!: Table<LocalLoad>;
    tombstones!: Table<{ receipt_id: string, deleted_at: string }>;
    fuel_transactions!: Table<FuelTransaction>;
    equipment!: Table<EquipmentItem>;
    oil_transactions!: Table<OilTransaction>;
    oil_types!: Table<OilType>;
    sand_prices!: Table<SandPrice>;
    employees!: Table<EmployeeRecord>;
    archived_loads!: Table<ArchivedLoad>;
    archive_metadata!: Table<ArchiveMetadata>;

    constructor() {
        super('GravionOfflineDB');
        this.version(11).stores({
            loads: '++id, receipt_id, synced, date, truck, year',
            tombstones: 'receipt_id',
            fuel_transactions: '++id, date, type, vehicle_id, category, bon_number',
            equipment: '++id, date, machine, supplier, synced',
            oil_transactions: '++id, date, oil_type, type',
            oil_types: '++id, name',
            sand_prices: '++id, name',
            employees: '++id, fullName, nationalId'
        });
        this.version(12).stores({
            loads: '++id, receipt_id, synced, date, truck, year',
            tombstones: 'receipt_id',
            fuel_transactions: '++id, date, type, vehicle_id, category, bon_number',
            equipment: '++id, date, machine, supplier, synced',
            oil_transactions: '++id, date, oil_type, type',
            oil_types: '++id, name',
            sand_prices: '++id, name',
            employees: '++id, fullName, nationalId',
            archived_loads: '++id, receipt_id, archive_month, archive_year, date',
            archive_metadata: '++id, [month+year], year'
        });
    }
}

export const db = new OfflineDatabase();
