import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// These are the public Supabase project URL and anon key. They are intentionally
// safe for browser use; database access is still enforced by Supabase RLS.
// Pages Functions also receive the same values through production bindings.
const DEFAULT_SUPABASE_URL = 'https://eybpgjribbesqigodytt.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5YnBnanJpYmJlc3FpZ29keXR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MzU3MzQsImV4cCI6MjExMTIxMTczNH0.DPTNvSjtmvsg5203ta3sqMBPiy27O8JyO54v_8ZXhp0';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    supabaseAnonKey.length > 10
);

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey);
  }
  return client;
}
