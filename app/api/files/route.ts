import { NextRequest, NextResponse } from 'next/server';
import { listDemoFiles } from '@/lib/demo';
import { errorResponse } from '@/lib/errors';
import { getRole, unauthorizedResponse } from '@/lib/session';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const role = getRole(request);
  if (!role) return unauthorizedResponse();

  try {
    if (role === 'demo') {
      return NextResponse.json({ success: true, files: await listDemoFiles() });
    }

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
