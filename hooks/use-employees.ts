import { useState, useCallback, useEffect } from "react"
import { db, EmployeeRecord } from "@/lib/db"
import { notifications } from "@/lib/notifications"

export interface Employee extends Omit<EmployeeRecord, 'id'> {
    id: string; // UI uses string IDs
    workDays: number; // Derived
}

export function useEmployees(language: string) {
    const [employees, setEmployees] = useState<Employee[]>([])
    const [isLoading, setIsLoading] = useState(true)

    const refreshEmployees = useCallback(async () => {
        try {
            let data = await db.employees.toArray()
            const wasSeeded = localStorage.getItem('employees_seeded')

            // If we have data but no flag, set the flag now (migration)
            if (data.length > 0 && !wasSeeded) {
                localStorage.setItem('employees_seeded', 'true')
            }

            // Seed initial data ONLY if both empty AND never seeded before
            if (data.length === 0 && !wasSeeded) {
                localStorage.setItem('employees_seeded', 'true')
                const initialEmployees: any[] = [
                    {
                        fullName: 'أحمد بن علي',
                        nationalId: 'AB123456',
                        phone: '0612345678',
                        position: 'سائق شاحنة',
                        salary: 5500,
                        advance: 1000,
                        paymentStatus: 'paid',
                        attendance: [],
                        created_at: new Date().toISOString()
                    },
                    {
                        fullName: 'محمد الإدريسي',
                        nationalId: 'CD789012',
                        phone: '0623456789',
                        position: 'عامل مقلع',
                        salary: 4200,
                        advance: 500,
                        paymentStatus: 'partial',
                        attendance: [],
                        created_at: new Date().toISOString()
                    },
                    {
                        fullName: 'يوسف المرابط',
                        nationalId: 'EF345678',
                        phone: '0634567890',
                        position: 'مشرف عمليات',
                        salary: 7800,
                        advance: 2000,
                        paymentStatus: 'pending',
                        attendance: [],
                        created_at: new Date().toISOString()
                    }
                ]
                await db.employees.bulkAdd(initialEmployees)
                data = await db.employees.toArray()
            }

            const formatted = data.map(emp => ({
                ...emp,
                id: emp.id!.toString(),
                workDays: emp.attendance.filter(a => a.status === 'present').length
            }))
            setEmployees(formatted)
            setIsLoading(false)
        } catch (e) {
            console.error("Failed to load employees", e)
        }
    }, [])

    useEffect(() => {
        refreshEmployees()
    }, [refreshEmployees])

    const handleAddEmployee = async (formData: any) => {
        try {
            await db.employees.add({
                ...formData,
                advance: 0,
                attendance: [],
                created_at: new Date().toISOString()
            })
            notifications.success(language === 'ar' ? "تمت الإضافة بنجاح" : "Ajouté avec succès")
            refreshEmployees()
        } catch (e) {
            console.error(e)
            notifications.error("Error adding employee")
        }
    }

    const handleUpdateEmployee = async (id: string, updates: any) => {
        try {
            await db.employees.update(parseInt(id), updates)
            notifications.success(language === 'ar' ? "تم التحديث" : "Mis à jour")
            refreshEmployees()
        } catch (e) {
            console.error(e)
        }
    }

    const handleDeleteEmployee = async (id: string) => {
        try {
            await db.employees.delete(parseInt(id))
            notifications.success(language === 'ar' ? "تم الحذف" : "Supprimé")
            refreshEmployees()
        } catch (e) {
            console.error(e)
        }
    }

    const toggleAttendance = async (employeeId: string, status: 'present' | 'absent') => {
        try {
            const emp = await db.employees.get(parseInt(employeeId))
            if (!emp) return

            const now = new Date()
            const todayStr = now.toISOString().split('T')[0]
            const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

            let newAttendance = [...emp.attendance]
            const existingIndex = newAttendance.findIndex(a => a.date === todayStr)

            if (existingIndex > -1) {
                if (newAttendance[existingIndex].status === status) {
                    newAttendance.splice(existingIndex, 1)
                } else {
                    newAttendance[existingIndex] = { date: todayStr, time: timeStr, status }
                }
            } else {
                newAttendance.push({ date: todayStr, time: timeStr, status })
            }

            await db.employees.update(parseInt(employeeId), { attendance: newAttendance })
            refreshEmployees()
        } catch (e) {
            console.error(e)
        }
    }

    const addAdvance = async (employeeId: string, amount: number) => {
        try {
            const emp = await db.employees.get(parseInt(employeeId))
            if (!emp) return
            await db.employees.update(parseInt(employeeId), { advance: (emp.advance || 0) + amount })
            notifications.success(language === 'ar' ? "تم تسجيل السلفة" : "Avance enregistrée")
            refreshEmployees()
        } catch (e) {
            console.error(e)
        }
    }

    const updatePaymentStatus = async (employeeId: string, status: 'paid' | 'pending' | 'partial') => {
        try {
            await db.employees.update(parseInt(employeeId), { paymentStatus: status })
            refreshEmployees()
        } catch (e) {
            console.error(e)
        }
    }

    return {
        employees,
        isLoading,
        handleAddEmployee,
        handleUpdateEmployee,
        handleDeleteEmployee,
        toggleAttendance,
        addAdvance,
        updatePaymentStatus
    }
}
