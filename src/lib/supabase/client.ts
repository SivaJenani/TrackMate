import { createBrowserClient } from '@supabase/ssr';
import { supabaseConfig } from './config';

export function createClient() {
  const config = supabaseConfig();
  if (!config) throw new Error("Authentication is unavailable");
  return createBrowserClient(config.url, config.key);
}
