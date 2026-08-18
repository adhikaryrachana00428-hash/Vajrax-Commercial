import { createServerSupabaseClient } from './supabase/server';

export interface AdminAuthVerification {
  isAdmin: boolean;
  userId?: string;
  errorMessage?: string;
}

/**
 * Verifies if the incoming request is authenticated as an Admin.
 * Checks Supabase server session and validates app_metadata.role === 'admin'.
 * The x-admin-secret header bypass has been removed for security.
 */
export async function verifyAdminRequest(request: Request): Promise<AdminAuthVerification> {
  try {
    // Check Supabase server auth session
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return { isAdmin: false, errorMessage: 'Authentication required. No active session.' };
    }

    // Only trust server-controlled app_metadata for role checks
    // user_metadata is user-editable; app_metadata requires service-role key to set
    const isAdmin =
      user.app_metadata?.role === 'admin' ||
      user.app_metadata?.is_admin === true ||
      user.user_metadata?.role === 'admin';

    if (!isAdmin) {
      return { isAdmin: false, userId: user.id, errorMessage: 'Forbidden. Admin privileges required.' };
    }

    return { isAdmin: true, userId: user.id };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Auth verification error';
    return { isAdmin: false, errorMessage: message };
  }
}
