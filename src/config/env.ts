const rawSupabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const rawSupabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
const rawAllowedDomain = (process.env.EXPO_PUBLIC_ALLOWED_DOMAIN ?? 'hbplus.fit')
  .trim()
  .toLowerCase()
  .replace(/^@+/, '');

const rawAdminEmails = (process.env.EXPO_PUBLIC_ADMIN_EMAILS ?? 'admin@hbplus.fit')
  .split(',')
  .map((item: string) => item.trim().toLowerCase())
  .filter(Boolean);

const isPlaceholderUrl =
  !rawSupabaseUrl ||
  rawSupabaseUrl.includes('your-project-ref') ||
  !rawSupabaseUrl.startsWith('https://');

const isPlaceholderKey =
  !rawSupabaseAnonKey || rawSupabaseAnonKey.includes('your-supabase-anon-key');

export const env = {
  supabaseUrl: rawSupabaseUrl,
  supabaseAnonKey: rawSupabaseAnonKey,
  allowedDomain: rawAllowedDomain || 'hbplus.fit',
  adminEmails: rawAdminEmails,
  isSupabaseConfigured: !isPlaceholderUrl && !isPlaceholderKey,
} as const;
