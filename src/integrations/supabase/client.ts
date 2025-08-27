import { createClient } from "@supabase/supabase-js"
import type { Database } from "./types"

// Enhanced environment variable handling with fallbacks and validation
const getEnv = (key: string, fallback?: string): string => {
  // Try different ways to access environment variables
  let value: string | undefined;
  
  // Check for process.env (Node.js/Next.js)
  if (typeof process !== "undefined" && process.env?.[key]) {
    value = process.env[key];
  }
  // Check for import.meta.env (Vite)
  else if (typeof import.meta !== "undefined" && import.meta.env?.[key]) {
    value = import.meta.env[key];
  }
  // Check for globalThis (browser)
  else if (typeof globalThis !== "undefined" && (globalThis as any)[key]) {
    value = (globalThis as any)[key];
  }
  
  // Return value or fallback
  return value || fallback || '';
};

// Get environment variables with validation
const supabaseUrl = getEnv(
  "NEXT_PUBLIC_SUPABASE_URL", 
  getEnv("VITE_SUPABASE_URL", "https://jtdtzkpqncpmmenywnlw.supabase.co")
);

const supabaseAnonKey = getEnv(
  "NEXT_PUBLIC_SUPABASE_ANON_KEY", 
  getEnv("VITE_SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp0ZHR6a3BxbmNwbW1lbnl3bmx3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE3OTkzODcsImV4cCI6MjA2NzM3NTM4N30.VYVxYuQAvFSmsctT1PDBqAHTRNwnxIHiOF1IfbCx944")
);

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  const errorMsg = "Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY (Next.js) OR VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (Vite).";
  
  // Throw error in development, but allow fallbacks in production
  if (import.meta.env?.MODE === 'development' || process.env?.NODE_ENV === 'development') {
    throw new Error(errorMsg);
  } else {
    console.error(errorMsg);
    // In production, we'll use the fallback values above
  }
}

// Enhanced Supabase client with better error handling and debugging
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
  db: {
    schema: 'public',
  },
  global: {
    headers: { 
      'x-application-name': 'constructly-ai',
      'x-application-version': '1.0.0'
    }
  },
  // Add realtime options if needed
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

// Debounced auth state change handler to reduce duplicate events
let authStateChangeTimer: NodeJS.Timeout | null = null;
const AUTH_DEBOUNCE_TIME = 100; // 100ms debounce

supabase.auth.onAuthStateChange((event, session) => {
  // Clear any existing timer
  if (authStateChangeTimer) {
    clearTimeout(authStateChangeTimer);
  }
  
  // Set a new timer
  authStateChangeTimer = setTimeout(() => {
    console.log(`Auth state changed: ${event}`, session);
    
    // Handle specific auth events
    switch (event) {
      case 'SIGNED_IN':
        console.log('User signed in successfully');
        break;
      case 'SIGNED_OUT':
        console.log('User signed out');
        break;
      case 'TOKEN_REFRESHED':
        console.log('Token refreshed');
        break;
      case 'USER_UPDATED':
        console.log('User updated');
        break;
      default:
        console.log(`Auth event: ${event}`);
    }
  }, AUTH_DEBOUNCE_TIME);
});

// Add error event listener for better debugging
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT' || event === 'USER_DELETED') {
    console.log('Auth error or user signed out');
  }
});

// Utility function to handle Supabase errors consistently
export const handleSupabaseError = (error: any, context = 'operation') => {
  console.error(`Supabase ${context} error:`, error);
  
  let userMessage = 'An unexpected error occurred';
  
  if (error.code === 'PGRST301') {
    userMessage = 'The requested resource was not found';
  } else if (error.code === '42501') {
    userMessage = 'You do not have permission to perform this action';
  } else if (error.code === '23505') {
    userMessage = 'This record already exists';
  } else if (error.message?.includes('JWT')) {
    userMessage = 'Authentication error. Please log in again.';
  } else if (error.message) {
    userMessage = error.message;
  }
  
  return {
    error: true,
    message: userMessage,
    code: error.code,
    details: error.details
  };
};

// Enhanced query builder with error handling
export const safeQuery = async (query: Promise<any>, context = 'query') => {
  try {
    const { data, error } = await query;
    
    if (error) {
      return { data: null, error: handleSupabaseError(error, context) };
    }
    
    return { data, error: null };
  } catch (err) {
    return { data: null, error: handleSupabaseError(err, context) };
  }
};

// Additional utility for handling storage operations
export const handleStorageError = (error: any, context = 'storage operation') => {
  console.error(`Supabase ${context} error:`, error);
  
  let userMessage = 'Storage operation failed';
  
  if (error.message?.includes('Bucket not found')) {
    userMessage = 'Storage bucket not found. Please contact support.';
  } else if (error.message?.includes('The resource was not found')) {
    userMessage = 'The requested file was not found.';
  } else if (error.message) {
    userMessage = error.message;
  }
  
  return {
    error: true,
    message: userMessage,
    code: error.code,
    details: error.details
  };
};

// Storage utility with error handling
export const safeStorageOperation = async (
  operation: Promise<any>, 
  context = 'storage operation'
) => {
  try {
    const { data, error } = await operation;
    
    if (error) {
      return { data: null, error: handleStorageError(error, context) };
    }
    
    return { data, error: null };
  } catch (err) {
    return { data: null, error: handleStorageError(err, context) };
  }
};

// Example usage:
// const { data, error } = await safeQuery(
//   supabase.from('quotes').insert(quoteData),
//   'save quote'
// );