
import { supabase } from './lib/supabase.js';

async function test() {
    const { error } = await supabase.from('archived_loads').select('id').limit(1);
    if (error) {
        console.log('❌ archived_loads table does not exist:', error.message);
    } else {
        console.log('✅ archived_loads table exists');
    }
}
test();
