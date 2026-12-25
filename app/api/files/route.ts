import { NextRequest, NextResponse } from 'next/server';
import { errorResponse } from '@/lib/errors';
import { hasValidSession, unauthorizedResponse } from '@/lib/session';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  if (!hasValidSession(request)) return unauthorizedResponse();

  try {
    // Fetch all files sorted by latest upload
    const { data: files, error } = await supabase
      .from('files')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, files });
  } catch (error) {
    return errorResponse(error, 'Failed to retrieve files');
  }
}
