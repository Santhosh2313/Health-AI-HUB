import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ymgotywdrgrwjjvtfjul.supabase.co';
const supabaseKey = 'sb_publishable_eBFjQY5yRB6sP_D41cTGFQ_JwqHd-rS'; // Removed trailing dot

export const supabase = createClient(supabaseUrl, supabaseKey);