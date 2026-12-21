// Re-exports your existing client from src/services/supabase.js.
// Works whether that file uses `export const supabase = ...` or `export default supabase`.
import * as client from '../services/supabase';

export const supabase = client.supabase ?? client.default;
