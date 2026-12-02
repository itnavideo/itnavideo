import { NextResponse } from 'next/server';
import { getRecentPublicFeedback } from '@/services/supabase/feedbackStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const items = await getRecentPublicFeedback(4);
    return NextResponse.json({ ok: true, items });
  } catch (error: any) {
    console.error('Error in /api/feedback/recent:', error);
    return NextResponse.json({ ok: false, items: [], error: 'Failed to load recent feedback.' }, { status: 500 });
  }
}

