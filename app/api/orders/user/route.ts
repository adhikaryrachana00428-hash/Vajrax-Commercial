import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function getOrCreateAuthUserId(
  adminSupabase: ReturnType<typeof createAdminClient>,
  email: string,
  preferredUserId?: string | null
): Promise<string> {
  const cleanEmail = email.toLowerCase().trim();
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (preferredUserId && uuidRegex.test(preferredUserId)) {
    try {
      const { data: userData } = await adminSupabase.auth.admin.getUserById(preferredUserId);
      if (userData?.user?.id) {
        return userData.user.id;
      }
    } catch {}
  }

  try {
    const { data: listData } = await adminSupabase.auth.admin.listUsers();
    const existing = listData?.users?.find(
      (u) => u.email?.toLowerCase().trim() === cleanEmail
    );
    if (existing?.id) {
      return existing.id;
    }
  } catch {}

  try {
    const createPayload: any = {
      email: cleanEmail,
      email_confirm: true,
      user_metadata: { email: cleanEmail },
    };
    if (preferredUserId && uuidRegex.test(preferredUserId)) {
      createPayload.id = preferredUserId;
    }
    const { data: createdUser } = await adminSupabase.auth.admin.createUser(createPayload);
    if (createdUser?.user?.id) {
      return createdUser.user.id;
    }
  } catch {}

  if (preferredUserId && uuidRegex.test(preferredUserId)) {
    return preferredUserId;
  }

  return '00000000-0000-0000-0000-000000000123';
}

export async function GET(request: Request) {
  try {
    let rawUserId: string | null = null;
    let userEmail: string | null = null;

    // 1. Check live Supabase Auth session
    try {
      const supabase = await createServerSupabaseClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id) {
        rawUserId = user.id;
        userEmail = user.email || null;
      }
    } catch {}

    // 2. Check vajrax-mock-user session cookie
    if (!userEmail) {
      const cookieHeader = request.headers.get('cookie') || '';
      const match = cookieHeader.match(/vajrax-mock-user=([^;]+)/);
      if (match) {
        try {
          const mockUser = JSON.parse(decodeURIComponent(match[1]));
          if (mockUser?.email) {
            userEmail = mockUser.email;
            rawUserId = mockUser.id || null;
          }
        } catch {}
      }
    }

    // 3. Check x-dev-user headers
    if (!userEmail) {
      const devUserId = request.headers.get('x-dev-user-id');
      const devUserEmail = request.headers.get('x-dev-user-email');
      if (devUserEmail || devUserId) {
        userEmail = devUserEmail || null;
        rawUserId = devUserId || null;
      }
    }

    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const adminSupabase = createAdminClient();
    const userId = await getOrCreateAuthUserId(adminSupabase, userEmail, rawUserId);
    const { data: orders, error } = await adminSupabase
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Map delivery_type='DELIVERED' → status='DELIVERED' since the DB enum may not include DELIVERED
    const enrichedOrders = (orders || []).map((order) => ({
      ...order,
      status: order.delivery_type === 'DELIVERED' ? 'DELIVERED' : order.status,
    }));

    return NextResponse.json({
      success: true,
      orders: enrichedOrders,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to fetch user orders' }, { status: 500 });
  }
}
