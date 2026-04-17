import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://awvagcnjtygzajlkluba.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF3dmFnY25qdHlnemFqbGtsdWJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxNDk2MTgsImV4cCI6MjA5MTcyNTYxOH0.wBs_UDQFuJqwIqKiVrz_y4Tdl6NGMMEQXGZy9NLxvzs';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
