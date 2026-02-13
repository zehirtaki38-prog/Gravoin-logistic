import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://nhrhtuielzialsnokdul.supabase.co'
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ocmh0dWllbHppYWxzbm9rZHVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5ODk0MTUsImV4cCI6MjA4MTU2NTQxNX0.s4yV6mtX6kNozvBxUAIWIMjt4tf3s17CqIHsq6Q7Q0Y'

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

async function checkCloudData() {
    console.log('🔍 Checking Supabase (Cloud) for January 2026 data...')

    try {
        // 1. Check if any loads match January 2026 date pattern ("2026-01%")
        const { data: activeLoads, error: activeError, count: activeCount } = await supabase
            .from('loads')
            .select('*', { count: 'exact', head: false }) // Select all fields to inspect if needed
            .ilike('date', '2026-01%')

        if (activeError) {
            console.error('❌ Error hitting loads table:', activeError.message)
            return
        }

        console.log(`☁️ Cloud (Active Table): Found ${activeLoads?.length || 0} loads for Jan 2026`)

        // 2. Check general count for context
        const { count: totalCount } = await supabase
            .from('loads')
            .select('*', { count: 'exact', head: true })

        console.log(`📊 Total loads in Cloud: ${totalCount}`)

        if (activeLoads && activeLoads.length > 0) {
            console.log('Sample load:', activeLoads[0])
        }

    } catch (e) {
        console.error('Crash checking Supabase:', e)
    }
}

checkCloudData()
