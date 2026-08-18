import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  try {
    // 1. Verify admin authorization
    const auth = await verifyAdminRequest(request);
    if (!auth.isAdmin) {
      return NextResponse.json({ error: auth.errorMessage || 'Unauthorized admin access' }, { status: 403 });
    }

    const body = await request.json();
    const { filePath } = body;

    if (!filePath || filePath === '[DELETED_FOR_PRIVACY]') {
      return NextResponse.json({ error: 'Invalid or deleted file path' }, { status: 400 });
    }

    // Path traversal guard — only allow valid UUID-based STL paths like: userId/orderId.stl
    const SAFE_PATH_REGEX = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.stl$/i;
    if (!SAFE_PATH_REGEX.test(filePath)) {
      return NextResponse.json({ error: 'Invalid file path format.' }, { status: 400 });
    }

    const adminSupabase = createAdminClient();

    // 2. Generate Signed URL using the Service Role Key (bypasses RLS)
    const { data, error } = await adminSupabase.storage
      .from('stl-uploads')
      .createSignedUrl(filePath, 60 * 60); // 1 hour expiry

    if (error || !data) {
      console.error('Error generating signed URL:', error);
      return NextResponse.json({ error: 'Failed to generate signed URL from storage.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, signedUrl: data.signedUrl });

  } catch (err: any) {
    console.error('Download API error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
