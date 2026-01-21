import { createClient } from '@supabase/supabase-js';
import { config } from './env.js';

// Cliente Supabase com chave anônima (para uso com RLS)
export const supabase = createClient(
  config.supabase.url,
  config.supabase.anonKey,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: false,
    },
  }
);

// Cliente Supabase com service role key (para operações admin, bypass RLS)
export const supabaseAdmin = createClient(
  config.supabase.url,
  config.supabase.serviceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

// Helper para criar cliente autenticado com token do usuário
export const createAuthenticatedClient = (accessToken) => {
  return createClient(config.supabase.url, config.supabase.anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: true,
      persistSession: false,
    },
  });
};
