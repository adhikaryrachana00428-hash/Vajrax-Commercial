import { createServerSupabaseClient } from './supabase/server';

export interface AdminAuthVerification {
  isAdmin: boolean;
  userId?: string;
  errorMessage?: string;
}

/**
 * Verifies if the incoming request is authenticated as an Admin.
 * Checks user metadata (role === 'admin' or is_admin === true) or x-admin-secret header for server/dev tests.
 */
export async function verifyAdminRequest(request: Request): Promise<AdminAuthVerification> {
  // 1. Check development/system admin secret header
  const adminSecretHeader = request.headers.get('x-admin-secret');
  if (adminSecretHeader && adminSecretHeader === (process.env.ADMIN_SECRET_KEY || 'dev-admin-secret-key')) {
    return { isAdmin: true, userId: 'system-admin' };
  }

  try {
    // 2. Check Supabase server auth session
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return { isAdmin: false, errorMessage: 'Authentication required. No active session.' };
    }

    // Check metadata for admin role
    const userRole = user.user_metadata?.role || user.app_metadata?.role;
    const isAdmin =
      userRole === 'admin' ||
      user.user_metadata?.is_admin === true ||
      user.app_metadata?.is_admin === true;

    if (!isAdmin) {
      return { isAdmin: false, userId: user.id, errorMessage: 'Forbidden. Admin privileges required.' };
    }

    return { isAdmin: true, userId: user.id };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Auth verification error';
    return { isAdmin: false, errorMessage: message };
  }
}
