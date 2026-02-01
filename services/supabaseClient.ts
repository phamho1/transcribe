
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ranbraxnkhnlzjbleodq.supabase.co';
// Note: In a production environment, use the ANON key. 
// Using the key provided in the prompt.
const supabaseKey = 'sb_publishable_AYatTgPhRRCquTMBZuyRVg_Jeyzh1uy';

export const supabase = createClient(supabaseUrl, supabaseKey);
