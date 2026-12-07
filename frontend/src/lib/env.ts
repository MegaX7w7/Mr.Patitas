declare const __DEMO_OFFLINE__: boolean;

export interface AppEnvConfig {
  isOfflineDemo: boolean;
  supabaseUrl: string;
  supabasePublishableKey: string;
  isSupabaseConfigured: boolean;
  missingVars: string[];
  searchMemoryThreshold: number;
}

function cleanEnvValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function getAppEnv(): AppEnvConfig {
  const isOfflineDemo =
    (typeof __DEMO_OFFLINE__ !== 'undefined' && __DEMO_OFFLINE__ === true) ||
    cleanEnvValue(import.meta.env.VITE_DEMO_OFFLINE) === 'true';

  const supabaseUrl = isOfflineDemo ? '' : cleanEnvValue(import.meta.env.VITE_SUPABASE_URL);
  const supabasePublishableKey = isOfflineDemo
    ? ''
    : cleanEnvValue(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
      cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

  const missingVars: string[] = [];
  if (!isOfflineDemo) {
    if (!supabaseUrl) missingVars.push('VITE_SUPABASE_URL');
    if (!supabasePublishableKey) missingVars.push('VITE_SUPABASE_PUBLISHABLE_KEY');
  }

  const rawThreshold = Number(cleanEnvValue(import.meta.env.VITE_SEARCH_MEMORY_THRESHOLD));
  const searchMemoryThreshold =
    Number.isFinite(rawThreshold) && rawThreshold >= 20 ? rawThreshold : 1000;

  return {
    isOfflineDemo,
    supabaseUrl,
    supabasePublishableKey,
    isSupabaseConfigured: !isOfflineDemo && missingVars.length === 0,
    missingVars,
    searchMemoryThreshold,
  };
}
