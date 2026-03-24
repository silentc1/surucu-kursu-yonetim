import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://naejlgtrgwyyquxnmtgp.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5hZWpsZ3RyZ3d5eXF1eG5tdGdwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQyMjQxNTIsImV4cCI6MjA4OTgwMDE1Mn0.0A0QzNhAlz8sgw1ZkoLh0M8RTfj-UXPOsFQ5J-V-pv0'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
