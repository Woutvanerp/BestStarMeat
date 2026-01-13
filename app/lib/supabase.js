import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Validate environment variables
if (!supabaseUrl || supabaseUrl === 'your_supabase_url') {
  console.warn('⚠️ NEXT_PUBLIC_SUPABASE_URL is not set in .env.local')
}

if (!supabaseAnonKey || supabaseAnonKey === 'your_supabase_anon_key') {
  console.warn('⚠️ NEXT_PUBLIC_SUPABASE_ANON_KEY is not set in .env.local')
}

// Create Supabase client
// Note: Supabase client requires valid URL and key, so we provide fallbacks
// but the app will show errors if these are not properly configured
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
)

