// config/supabase.js
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const SUPABASE_URL = 'https://jzazzggdtohjtyynnwkz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp6YXp6Z2dkdG9oanR5eW5ud2t6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEyNTc1MzgsImV4cCI6MjA3NjgzMzUzOH0.1v2L-Ta67R_cE_I1VCYKzvnQm-a9WtczxDkcZCmi9Ts';

// Función para crear el cliente de forma condicional
let supabase;

const createSupabaseClient = () => {
  // Solo ejecutar en el cliente (no durante SSR)
  if (typeof window === 'undefined') {
    // En servidor/SSR, retornar un cliente básico
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  // En el cliente, configurar storage adecuado
  let storage;
  
  try {
    if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
      // React Native - importar AsyncStorage dinámicamente
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      storage = AsyncStorage;
    } else {
      // Navegador web
      storage = {
        getItem: (key) => Promise.resolve(localStorage.getItem(key)),
        setItem: (key, value) => Promise.resolve(localStorage.setItem(key, value)),
        removeItem: (key) => Promise.resolve(localStorage.removeItem(key)),
      };
    }
  } catch (error) {
    // Fallback seguro
    storage = {
      getItem: () => Promise.resolve(null),
      setItem: () => Promise.resolve(),
      removeItem: () => Promise.resolve(),
    };
  }

  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      storage: storage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
};

// Crear el cliente solo cuando se importe
supabase = createSupabaseClient();

export { supabase };