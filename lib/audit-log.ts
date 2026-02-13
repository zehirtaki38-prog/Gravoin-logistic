import { supabase } from './supabase'

export type AuditAction =
    | 'CREATE_LOAD'
    | 'UPDATE_LOAD'
    | 'DELETE_LOAD'
    | 'EXPORT_DATA'
    | 'LOGIN'
    | 'LOGOUT'

interface LoadDetails {
    truck?: string
    driver?: string
    volume?: number | string
    type?: string
    deleted_truck?: string
    deleted_driver?: string
    changes?: Record<string, unknown>
    format?: string
    period?: string
    record_count?: number
}

interface AuditLogEntry {
    action: AuditAction
    entity_type?: string
    entity_id?: string
    details?: LoadDetails
    user_id?: string
    user_email?: string
    ip_address?: string
}

export const auditLog = {
    /**
     * Log an action to the audit trail
     */
    async log(entry: AuditLogEntry) {
        try {
            const { error } = await supabase.from('audit_logs').insert([{
                action: entry.action,
                entity_type: entry.entity_type || null,
                entity_id: entry.entity_id || null,
                details: entry.details || {},
                user_id: entry.user_id || null,
                user_email: entry.user_email || null,
                ip_address: entry.ip_address || null,
                timestamp: new Date().toISOString()
            }])

            if (error) {
                console.error('Audit log error:', error)
            }
        } catch (e) {
            console.error('Failed to write audit log:', e)
        }
    },

    /**
     * Log load creation
     */
    async logCreateLoad(loadId: string, loadData: LoadDetails, userId?: string) {
        await this.log({
            action: 'CREATE_LOAD',
            entity_type: 'load',
            entity_id: loadId,
            details: {
                truck: loadData.truck,
                driver: loadData.driver,
                volume: loadData.volume,
                type: loadData.type
            },
            user_id: userId
        })
    },

    /**
     * Log load update
     */
    async logUpdateLoad(loadId: string, changes: Record<string, unknown>, userId?: string) {
        await this.log({
            action: 'UPDATE_LOAD',
            entity_type: 'load',
            entity_id: loadId,
            details: { changes },
            user_id: userId
        })
    },

    /**
     * Log load deletion
     */
    async logDeleteLoad(loadId: string, loadData: LoadDetails, userId?: string) {
        await this.log({
            action: 'DELETE_LOAD',
            entity_type: 'load',
            entity_id: loadId,
            details: {
                deleted_truck: loadData.truck,
                deleted_driver: loadData.driver
            },
            user_id: userId
        })
    },

    /**
     * Log data export
     */
    async logExport(format: string, period: string, recordCount: number, userId?: string) {
        await this.log({
            action: 'EXPORT_DATA',
            details: {
                format,
                period,
                record_count: recordCount
            },
            user_id: userId
        })
    },

    /**
     * Get recent audit logs
     */
    async getRecentLogs(limit: number = 50) {
        const { data, error } = await supabase
            .from('audit_logs')
            .select('*')
            .order('timestamp', { ascending: false })
            .limit(limit)

        if (error) {
            console.error('Error fetching audit logs:', error)
            return []
        }

        return data || []
    },

    /**
     * Get logs for specific entity
     */
    async getEntityLogs(entityType: string, entityId: string) {
        const { data, error } = await supabase
            .from('audit_logs')
            .select('*')
            .eq('entity_type', entityType)
            .eq('entity_id', entityId)
            .order('timestamp', { ascending: false })

        if (error) {
            console.error('Error fetching entity logs:', error)
            return []
        }

        return data || []
    },

    /**
     * Get logs for specific user
     */
    async getUserLogs(userId: string, limit: number = 100) {
        const { data, error } = await supabase
            .from('audit_logs')
            .select('*')
            .eq('user_id', userId)
            .order('timestamp', { ascending: false })
            .limit(limit)

        if (error) {
            console.error('Error fetching user logs:', error)
            return []
        }

        return data || []
    }
}

// SQL لإنشاء جدول audit_logs في Supabase:
/*
CREATE TABLE audit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  user_id TEXT,
  user_email TEXT,
  ip_address TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
*/
