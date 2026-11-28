import { createClient } from '@supabase/supabase-js'

const URL_SUPABASE = import.meta.env.VITE_SUPABASE_URL
const CHAVE_PUBLICA = import.meta.env.VITE_SUPABASE_ANON_KEY

// sem as variáveis o app roda só no navegador, como antes
export const supabaseConfigurado = Boolean(URL_SUPABASE && CHAVE_PUBLICA)

// A chave anon é pública por definição; quem protege os dados é o RLS do banco,
// que só libera a casa enviada no cabeçalho x-casa (ver supabase/schema.sql).
export function criarCliente(casaId) {
  return createClient(URL_SUPABASE, CHAVE_PUBLICA, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { 'x-casa': casaId } },
  })
}
