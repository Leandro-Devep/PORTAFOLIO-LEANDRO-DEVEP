import { createClient as supabaseCreateClientOriginal } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = (supabaseUrl && supabaseKey)
  ? supabaseCreateClientOriginal(supabaseUrl, supabaseKey)
  : null;

export const getSupabase = () => {
  if (!supabase) {
    console.warn("⚠️ Supabase no está inicializado. Usando datos de prueba.");
  }
  return supabase;
};
