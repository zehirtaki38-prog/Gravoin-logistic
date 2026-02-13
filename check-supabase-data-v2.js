const { createClient } = require('@supabase/supabase-js')

const SUPABASE_URL = 'https://nhrhtuielzialsnokdul.supabase.co'
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ocmh0dWllbHppYWxzbm9rZHVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5ODk0MTUsImV4cCI6MjA4MTU2NTQxNX0.s4yV6mtX6kNozvBxUAIWIMjt4tf3s17CqIHsq6Q7Q0Y'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

async function checkCloudData() {
    console.log('🔍 Checking Supabase (Cloud) for January 2026 data...')

    try {
        // 1. Check Active Loads (Using Range)
        const { data: activeLoads, error: activeError } = await supabase
            .from('loads')
            .select('count', { count: 'exact', head: true })
            .gte('date', '2026-01-01')
            .lt('date', '2026-02-01')

        if (activeError) {
            console.log('⚠️ Error checking active loads:', activeError.message)
        } else {
            console.log(`☁️ Active Loads (Jan 2026): ${activeLoads}`) // count returned in head response if available? Wait, count: 'exact' returns {count, data, ...}
            // Actually, select('count') is invalid syntax likely for count only.
            // Correct: .select('*', { count: 'exact', head: true })
        }

        const { count: activeCount } = await supabase
            .from('loads')
            .select('*', { count: 'exact', head: true })
            .gte('date', '2026-01-01')
            .lt('date', '2026-02-01')

        console.log(`☁️ Active Loads Count (Jan 2026): ${activeCount}`)


        // 2. Check Archived Loads Table (if exists)
        console.log('🔍 Checking for archived_loads table in Supabase...')
        const { count: archivedCount, error: archiveError } = await supabase
            .from('archived_loads')
            .select('*', { count: 'exact', head: true })
            .gte('date', '2026-01-01')
            .lt('date', '2026-02-01') // Assuming it has date column

        if (archiveError) {
            console.log('❌ archived_loads table check failed (likely does not exist):', archiveError.message)
        } else {
            console.log(`📦 Archived Loads Count (Jan 2026): ${archivedCount}`)
        }

    } catch (e) {
        console.error('Crash checking Supabase:', e)
    }
}

checkCloudData()
