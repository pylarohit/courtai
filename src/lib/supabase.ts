import { createClient } from "@supabase/supabase-js";

// ============================================================================
// SUPABASE CLIENT INITIALIZATION
// File: src/lib/supabase.ts
//
// Connected Project: https://xengpvxzeyctgweerrcr.supabase.co
// Reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from .env.local
// ============================================================================

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://xengpvxzeyctgweerrcr.supabase.co";

// Fallback placeholder token to ensure Next.js build-time prerendering passes
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});
